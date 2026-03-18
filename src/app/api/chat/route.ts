import { NextResponse } from "next/server";

import type { ChatRequestBody, MessageRole } from "@/lib/types";

export const runtime = "nodejs";

const BASE_URL =
  process.env.NINEROUTER_BASE_URL ?? process.env.NINE_ROUTER_BASE_URL ?? "";
const API_KEY =
  process.env.NINEROUTER_API_KEY ?? process.env.NINE_ROUTER_API_KEY ?? "";
const CHAT_PATH = process.env.NINEROUTER_CHAT_PATH ?? "/v1/chat/completions";
const REQUEST_TIMEOUT_MS = Number(process.env.NINEROUTER_TIMEOUT_MS ?? 60000);

const VALID_ROLES: MessageRole[] = ["system", "user", "assistant"];

const isValidRole = (value: unknown): value is MessageRole => {
  return typeof value === "string" && VALID_ROLES.includes(value as MessageRole);
};

const normalizeBaseUrl = (value: string): string => value.replace(/\/+$/, "");

const parseContentFromProvider = (payload: unknown): string => {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const data = payload as {
    content?: unknown;
    choices?: Array<{
      message?: {
        content?: unknown;
      };
    }>;
  };

  if (typeof data.content === "string") {
    return data.content.trim();
  }

  const content = data.choices?.[0]?.message?.content;

  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    const normalized = content
      .map((part) => {
        if (!part || typeof part !== "object") {
          return "";
        }

        const typedPart = part as { text?: unknown };
        return typeof typedPart.text === "string" ? typedPart.text : "";
      })
      .join("\n")
      .trim();

    return normalized;
  }

  return "";
};

const parseProviderError = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as {
    error?: unknown;
    message?: unknown;
  };

  if (typeof data.message === "string") {
    return data.message;
  }

  if (typeof data.error === "string") {
    return data.error;
  }

  if (data.error && typeof data.error === "object") {
    const errorObject = data.error as { message?: unknown };
    if (typeof errorObject.message === "string") {
      return errorObject.message;
    }
  }

  return null;
};

const validateRequestBody = (
  body: unknown,
): { valid: true; value: ChatRequestBody } | { valid: false; message: string } => {
  if (!body || typeof body !== "object") {
    return { valid: false, message: "Body request không hợp lệ." };
  }

  const payload = body as ChatRequestBody;

  if (!payload.model || typeof payload.model !== "string") {
    return { valid: false, message: "Thiếu trường `model`." };
  }

  if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
    return { valid: false, message: "Thiếu danh sách `messages`." };
  }

  const hasInvalidMessage = payload.messages.some(
    (message) =>
      !message ||
      typeof message !== "object" ||
      !isValidRole(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim(),
  );

  if (hasInvalidMessage) {
    return { valid: false, message: "`messages` chứa phần tử không hợp lệ." };
  }

  return { valid: true, value: payload };
};

export async function POST(request: Request) {
  if (!BASE_URL || !API_KEY) {
    return NextResponse.json(
      {
        error:
          "Thiếu cấu hình 9Router. Hãy thiết lập NINEROUTER_BASE_URL và NINEROUTER_API_KEY.",
      },
      { status: 500 },
    );
  }

  const requestBody = await request.json().catch(() => null);
  const validation = validateRequestBody(requestBody);

  if (!validation.valid) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const upstreamResponse = await fetch(`${normalizeBaseUrl(BASE_URL)}${CHAT_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
        "x-request-source": "ai-workspace-mvp",
      },
      body: JSON.stringify({
        model: validation.value.model,
        messages: validation.value.messages,
        temperature: validation.value.temperature,
        max_tokens: validation.value.maxTokens,
      }),
      signal: controller.signal,
    });

    const upstreamJson = (await upstreamResponse.json().catch(() => null)) as unknown;

    if (!upstreamResponse.ok) {
      const upstreamMessage = parseProviderError(upstreamJson);
      return NextResponse.json(
        {
          error:
            upstreamMessage ??
            `9Router trả lỗi (${upstreamResponse.status}). Vui lòng thử lại sau.`,
        },
        { status: upstreamResponse.status },
      );
    }

    const content = parseContentFromProvider(upstreamJson);

    if (!content) {
      return NextResponse.json(
        { error: "Provider không trả về nội dung phản hồi hợp lệ." },
        { status: 502 },
      );
    }

    return NextResponse.json({ content }, { status: 200 });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return NextResponse.json(
        { error: "Request tới 9Router bị timeout. Vui lòng thử lại." },
        { status: 504 },
      );
    }

    return NextResponse.json(
      { error: "Không thể kết nối tới 9Router ở thời điểm hiện tại." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeoutHandle);
  }
}
