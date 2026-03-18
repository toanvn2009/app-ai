import type { ChatRequestBody, ChatResponseBody } from "./types";

type ErrorPayload = {
  error?: unknown;
  message?: unknown;
};

const extractErrorMessage = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const typedPayload = payload as ErrorPayload;

  if (typeof typedPayload.message === "string" && typedPayload.message.trim()) {
    return typedPayload.message;
  }

  if (typeof typedPayload.error === "string" && typedPayload.error.trim()) {
    return typedPayload.error;
  }

  if (typedPayload.error && typeof typedPayload.error === "object") {
    const nestedError = typedPayload.error as { message?: unknown };
    if (typeof nestedError.message === "string" && nestedError.message.trim()) {
      return nestedError.message;
    }
  }

  return null;
};

export const requestChatCompletion = async (
  payload: ChatRequestBody,
): Promise<ChatResponseBody> => {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const responseData = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    throw new Error(extractErrorMessage(responseData) ?? "Không thể kết nối tới AI provider.");
  }

  if (!responseData || typeof responseData !== "object") {
    throw new Error("AI không trả về payload hợp lệ.");
  }

  const content = (responseData as { content?: unknown }).content;

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("AI không trả về nội dung hợp lệ.");
  }

  return {
    content,
  };
};
