"use client";

import { useEffect, useMemo, useState } from "react";
import type { KeyboardEventHandler } from "react";

import { requestChatCompletion } from "@/lib/api";
import { conversationToMarkdown } from "@/lib/export";
import { DEFAULT_PRESET_ID, PRESETS, PRESET_MAP } from "@/lib/presets";
import {
  createConversation,
  createEmptyWorkspaceState,
  generateId,
  loadWorkspaceState,
  saveWorkspaceState,
  withRecentItem,
} from "@/lib/storage";
import type {
  ChatMessage,
  ChatRequestBody,
  PersistedWorkspaceState,
} from "@/lib/types";

import styles from "./page.module.css";

const MODEL_OPTIONS = [
  { id: "combo-tw4", label: "combo-tw4" },
  { id: "gpt-4o-mini", label: "gpt-4o-mini" },
  { id: "claude-3-5-sonnet", label: "claude-3-5-sonnet" },
  { id: "gemini-2.5-flash", label: "gemini-2.5-flash" },
];

const DEFAULT_CHAT_TITLE = "Cuộc chat mới";
const MAX_TITLE_LENGTH = 48;

const formatRelativeTime = (value: string): string => {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) {
    return "vừa xong";
  }

  const deltaMs = Date.now() - timestamp;
  const deltaMinutes = Math.floor(deltaMs / 60000);

  if (deltaMinutes < 1) {
    return "vừa xong";
  }

  if (deltaMinutes < 60) {
    return `${deltaMinutes} phút trước`;
  }

  const deltaHours = Math.floor(deltaMinutes / 60);
  if (deltaHours < 24) {
    return `${deltaHours} giờ trước`;
  }

  const deltaDays = Math.floor(deltaHours / 24);
  return `${deltaDays} ngày trước`;
};

const truncateTitle = (content: string): string => {
  const normalized = content.trim().replace(/\s+/g, " ");
  if (!normalized) {
    return DEFAULT_CHAT_TITLE;
  }

  if (normalized.length <= MAX_TITLE_LENGTH) {
    return normalized;
  }

  return `${normalized.slice(0, MAX_TITLE_LENGTH - 1)}…`;
};

const sanitizeFileName = (value: string): string => {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/gi, "")
    .replace(/\s+/g, "-")
    .slice(0, 42);
};

const mapConversationMessagesToApi = (
  messages: ChatMessage[],
  presetId: string,
  latestUserInput: string,
): ChatRequestBody["messages"] => {
  const systemPrompt = PRESET_MAP[presetId]?.systemPrompt ?? PRESET_MAP[DEFAULT_PRESET_ID].systemPrompt;

  const history = messages
    .filter(
      (message) =>
        message.status === "done" && (message.role === "user" || message.role === "assistant"),
    )
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  return [
    {
      role: "system",
      content: systemPrompt,
    },
    ...history,
    {
      role: "user",
      content: latestUserInput,
    },
  ];
};

export default function Home() {
  const [workspaceState, setWorkspaceState] = useState<PersistedWorkspaceState>(
    createEmptyWorkspaceState,
  );
  const [composerText, setComposerText] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadedState = loadWorkspaceState();
    const fallbackActiveId = loadedState.settings.activeConversationId ?? loadedState.conversations[0]?.id ?? null;

    setWorkspaceState({
      ...loadedState,
      settings: {
        ...loadedState.settings,
        activeConversationId: fallbackActiveId,
      },
    });
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    saveWorkspaceState(workspaceState);
  }, [workspaceState, isHydrated]);

  useEffect(() => {
    if (!feedbackMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setFeedbackMessage(null);
    }, 2200);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [feedbackMessage]);

  const activeConversation = useMemo(() => {
    const activeId = workspaceState.settings.activeConversationId;
    if (!activeId) {
      return null;
    }

    return workspaceState.conversations.find((conversation) => conversation.id === activeId) ?? null;
  }, [workspaceState.conversations, workspaceState.settings.activeConversationId]);

  const activeMessages = useMemo(() => {
    if (!activeConversation) {
      return [] as ChatMessage[];
    }

    return workspaceState.messagesByConversation[activeConversation.id] ?? [];
  }, [activeConversation, workspaceState.messagesByConversation]);

  const activePresetId = activeConversation?.presetId ?? workspaceState.settings.defaultPresetId;
  const activeModelId = activeConversation?.modelId ?? workspaceState.settings.defaultModelId;

  const createNewChat = () => {
    setErrorMessage(null);

    setWorkspaceState((previousState) => {
      const conversation = createConversation({
        title: DEFAULT_CHAT_TITLE,
        presetId: previousState.settings.defaultPresetId,
        modelId: previousState.settings.defaultModelId,
      });

      return {
        ...previousState,
        conversations: [conversation, ...previousState.conversations],
        messagesByConversation: {
          ...previousState.messagesByConversation,
          [conversation.id]: [],
        },
        settings: {
          ...previousState.settings,
          activeConversationId: conversation.id,
        },
      };
    });
  };

  const selectConversation = (conversationId: string) => {
    setErrorMessage(null);

    setWorkspaceState((previousState) => ({
      ...previousState,
      settings: {
        ...previousState.settings,
        activeConversationId: conversationId,
      },
    }));
  };

  const selectPreset = (presetId: string) => {
    setWorkspaceState((previousState) => {
      const activeId = previousState.settings.activeConversationId;
      const conversations =
        activeId === null
          ? previousState.conversations
          : previousState.conversations.map((conversation) =>
              conversation.id === activeId
                ? {
                    ...conversation,
                    presetId,
                    updatedAt: new Date().toISOString(),
                  }
                : conversation,
            );

      return {
        ...previousState,
        conversations,
        settings: {
          ...previousState.settings,
          defaultPresetId: presetId,
          recentPresets: withRecentItem(previousState.settings.recentPresets, presetId),
        },
      };
    });
  };

  const selectModel = (modelId: string) => {
    setWorkspaceState((previousState) => {
      const activeId = previousState.settings.activeConversationId;
      const conversations =
        activeId === null
          ? previousState.conversations
          : previousState.conversations.map((conversation) =>
              conversation.id === activeId
                ? {
                    ...conversation,
                    modelId,
                    updatedAt: new Date().toISOString(),
                  }
                : conversation,
            );

      return {
        ...previousState,
        conversations,
        settings: {
          ...previousState.settings,
          defaultModelId: modelId,
          recentModels: withRecentItem(previousState.settings.recentModels, modelId),
        },
      };
    });
  };

  const sendMessage = async () => {
    const prompt = composerText.trim();
    if (!prompt || isSending) {
      return;
    }

    setErrorMessage(null);
    setComposerText("");
    setIsSending(true);

    const stateSnapshot = workspaceState;
    let conversations = [...stateSnapshot.conversations];
    const messagesByConversation = { ...stateSnapshot.messagesByConversation };
    const settings = { ...stateSnapshot.settings };

    if (!settings.activeConversationId) {
      const createdConversation = createConversation({
        title: truncateTitle(prompt),
        presetId: settings.defaultPresetId,
        modelId: settings.defaultModelId,
      });

      conversations = [createdConversation, ...conversations];
      messagesByConversation[createdConversation.id] = [];
      settings.activeConversationId = createdConversation.id;
    }

    let targetConversation =
      conversations.find((conversation) => conversation.id === settings.activeConversationId) ?? null;

    if (!targetConversation) {
      setIsSending(false);
      return;
    }

    const existingMessages = messagesByConversation[targetConversation.id] ?? [];

    const userMessage: ChatMessage = {
      id: generateId("msg"),
      conversationId: targetConversation.id,
      role: "user",
      content: prompt,
      status: "done",
      createdAt: new Date().toISOString(),
    };

    const assistantLoadingMessage: ChatMessage = {
      id: generateId("msg"),
      conversationId: targetConversation.id,
      role: "assistant",
      content: "Đang xử lý yêu cầu qua 9Router...",
      status: "loading",
      createdAt: new Date().toISOString(),
    };

    messagesByConversation[targetConversation.id] = [
      ...existingMessages,
      userMessage,
      assistantLoadingMessage,
    ];

    const nextTitle =
      targetConversation.title === DEFAULT_CHAT_TITLE
        ? truncateTitle(prompt)
        : targetConversation.title;

    targetConversation = {
      ...targetConversation,
      title: nextTitle,
      updatedAt: new Date().toISOString(),
    };

    conversations = conversations.map((conversation) =>
      conversation.id === targetConversation?.id ? targetConversation : conversation,
    );

    const apiMessages = mapConversationMessagesToApi(
      existingMessages,
      targetConversation.presetId,
      prompt,
    );

    const nextState: PersistedWorkspaceState = {
      ...stateSnapshot,
      conversations,
      messagesByConversation,
      settings: {
        ...settings,
        recentPresets: withRecentItem(settings.recentPresets, targetConversation.presetId),
        recentModels: withRecentItem(settings.recentModels, targetConversation.modelId),
      },
    };

    setWorkspaceState(nextState);

    try {
      const response = await requestChatCompletion({
        model: targetConversation.modelId,
        messages: apiMessages,
        temperature: 0.4,
        maxTokens: 1400,
      });

      setWorkspaceState((previousState) => {
        const messages = previousState.messagesByConversation[targetConversation.id] ?? [];

        const updatedMessages = messages.map((message) =>
          message.id === assistantLoadingMessage.id
            ? {
                ...message,
                content: response.content,
                status: "done" as const,
              }
            : message,
        );

        return {
          ...previousState,
          messagesByConversation: {
            ...previousState.messagesByConversation,
            [targetConversation.id]: updatedMessages,
          },
          conversations: previousState.conversations.map((conversation) =>
            conversation.id === targetConversation.id
              ? {
                  ...conversation,
                  updatedAt: new Date().toISOString(),
                }
              : conversation,
          ),
        };
      });

      setFeedbackMessage("Đã nhận phản hồi từ AI");
    } catch (error) {
      const fallbackError =
        error instanceof Error ? error.message : "Có lỗi xảy ra khi gọi mô hình qua 9Router.";

      setWorkspaceState((previousState) => {
        const messages = previousState.messagesByConversation[targetConversation.id] ?? [];

        const updatedMessages = messages.map((message) =>
          message.id === assistantLoadingMessage.id
            ? {
                ...message,
                content: `Lỗi: ${fallbackError}`,
                status: "error" as const,
              }
            : message,
        );

        return {
          ...previousState,
          messagesByConversation: {
            ...previousState.messagesByConversation,
            [targetConversation.id]: updatedMessages,
          },
          conversations: previousState.conversations.map((conversation) =>
            conversation.id === targetConversation.id
              ? {
                  ...conversation,
                  updatedAt: new Date().toISOString(),
                }
              : conversation,
          ),
        };
      });

      setErrorMessage(fallbackError);
    } finally {
      setIsSending(false);
    }
  };

  const copyLatestAssistantMessage = async () => {
    const latestAssistantMessage = [...activeMessages]
      .reverse()
      .find((message) => message.role === "assistant" && message.status === "done");

    if (!latestAssistantMessage) {
      setFeedbackMessage("Chưa có phản hồi để copy");
      return;
    }

    try {
      await navigator.clipboard.writeText(latestAssistantMessage.content);
      setFeedbackMessage("Đã copy phản hồi gần nhất");
    } catch {
      setFeedbackMessage("Không thể copy trong môi trường hiện tại");
    }
  };

  const exportCurrentConversation = () => {
    if (!activeConversation) {
      setFeedbackMessage("Chưa có cuộc chat để export");
      return;
    }

    const markdown = conversationToMarkdown(activeConversation, activeMessages);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${sanitizeFileName(activeConversation.title || "conversation") || "conversation"}.md`;
    link.click();

    URL.revokeObjectURL(url);
    setFeedbackMessage("Đã export markdown");
  };

  const saveSnapshot = () => {
    saveWorkspaceState(workspaceState);
    setFeedbackMessage("Đã lưu snapshot local");
  };

  const handleComposerKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  if (!isHydrated) {
    return (
      <div className={styles.page}>
        <main className={styles.workspace}>
          <section className={styles.chatArea}>
            <div className={styles.emptyWorkspace}>
              <h1 className={styles.emptyTitle}>Đang tải AI Workspace…</h1>
              <p className={styles.emptyDescription}>Khởi động dữ liệu cục bộ và thiết lập phiên làm việc.</p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.workspace}>
        <aside className={styles.sidebar}>
          <header className={styles.sidebarHeader}>
            <span className={styles.sidebarHeaderLabel}>AI Workspace</span>
            <button id="new-chat-button" className={styles.newChatButton} onClick={createNewChat}>
              New Chat
            </button>
          </header>
          <section className={styles.sidebarTagline}>
            <p>Workspace history</p>
            <small>Lưu trữ và tái sử dụng mọi conversation</small>
          </section>
          <section className={styles.conversations}>
            {workspaceState.conversations.length === 0 ? (
              <div className={styles.emptyWorkspace}>
                <p className={styles.emptyDescription}>Chưa có chat nào. Bấm New Chat để bắt đầu.</p>
              </div>
            ) : (
              workspaceState.conversations.map((conversation) => {
                const isActive = activeConversation?.id === conversation.id;

                return (
                  <button
                    id={`conversation-${conversation.id}`}
                    key={conversation.id}
                    className={`${styles.conversationCard} ${isActive ? styles.activeConversation : ""}`}
                    onClick={() => selectConversation(conversation.id)}
                  >
                    <div>
                      <p className={styles.conversationTitle}>{conversation.title}</p>
                      <span className={styles.conversationPreset}>
                        {PRESET_MAP[conversation.presetId]?.label ?? conversation.presetId}
                      </span>
                    </div>
                    <div className={styles.conversationMeta}>
                      <span>{formatRelativeTime(conversation.updatedAt)}</span>
                      {isActive ? <span className={styles.unreadBadge}>LIVE</span> : null}
                    </div>
                  </button>
                );
              })
            )}
          </section>
        </aside>

        <section className={styles.chatArea}>
          <div className={styles.chatHeader}>
            <div>
              <p className={styles.chatHeading}>{activeConversation?.title ?? "Sẵn sàng tạo cuộc chat mới"}</p>
              <span className={styles.chatSubheading}>
                Preset · {PRESET_MAP[activePresetId]?.label ?? "Brainstorm"}
              </span>
            </div>
            <p
              className={`${styles.chatStatus} ${
                isSending ? styles.statusSending : errorMessage ? styles.statusError : ""
              }`}
            >
              {isSending
                ? "Đang gọi 9Router..."
                : errorMessage
                  ? "Có lỗi kết nối model"
                  : "Kết nối 9Router sẵn sàng"}
            </p>
          </div>

          <div className={styles.messageList}>
            {activeMessages.length === 0 ? (
              <div className={styles.emptyWorkspace}>
                <h2 className={styles.emptyTitle}>Bắt đầu phiên làm việc mới</h2>
                <p className={styles.emptyDescription}>
                  Chọn preset phù hợp, nhập prompt và gửi để bắt đầu hội thoại với AI.
                </p>
                <div className={styles.emptyActions}>
                  <button id="empty-new-chat" className={styles.sendButton} onClick={createNewChat}>
                    Tạo chat mới
                  </button>
                </div>
              </div>
            ) : (
              activeMessages.map((message) => {
                const roleClassName =
                  message.role === "assistant"
                    ? styles.assistantBubble
                    : message.role === "system"
                      ? styles.systemBubble
                      : "";

                const statusClassName =
                  message.status === "error"
                    ? styles.errorBubble
                    : message.status === "loading"
                      ? styles.loadingBubble
                      : "";

                return (
                  <article
                    key={message.id}
                    className={`${styles.messageBubble} ${roleClassName} ${statusClassName}`}
                  >
                    <div className={styles.messageMeta}>
                      <span>{message.role.toUpperCase()}</span>
                      <span>{formatRelativeTime(message.createdAt)}</span>
                    </div>
                    <p>{message.content}</p>
                  </article>
                );
              })
            )}
          </div>

          <div className={styles.composer}>
            <div className={styles.composerStatus}>Model: {activeModelId} · Enter để gửi</div>
            <textarea
              id="prompt-composer"
              className={styles.composerInput}
              value={composerText}
              onChange={(event) => setComposerText(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder="Gõ prompt, chọn preset và nhấn Enter để gửi"
              disabled={isSending}
            />
            <div className={styles.composerActions}>
              <button
                id="send-message-button"
                className={styles.sendButton}
                onClick={() => void sendMessage()}
                disabled={isSending || composerText.trim().length === 0}
              >
                {isSending ? "Đang gửi..." : "Gửi"}
              </button>
              <button id="new-chat-secondary" className={styles.secondaryButton} onClick={createNewChat}>
                New Chat
              </button>
              <span className={styles.hintText}>Shift + Enter để xuống dòng</span>
            </div>
            {feedbackMessage ? <p className={styles.feedbackText}>{feedbackMessage}</p> : null}
            {errorMessage ? <p className={styles.errorBubble}>Lỗi: {errorMessage}</p> : null}
          </div>
        </section>

        <aside className={styles.utilityPanel}>
          <div className={styles.utilitySection}>
            <h3 className={styles.sectionTitle}>Presets</h3>
            <div className={styles.presetGrid}>
              {PRESETS.map((preset) => (
                <button
                  id={`preset-${preset.id}`}
                  key={preset.id}
                  className={`${styles.presetChip} ${
                    activePresetId === preset.id ? styles.chipActive : ""
                  }`}
                  onClick={() => selectPreset(preset.id)}
                >
                  <span>{preset.label}</span>
                  <small>{preset.tone}</small>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.utilitySection}>
            <h3 className={styles.sectionTitle}>Model / Combo</h3>
            <div className={styles.modelList}>
              {MODEL_OPTIONS.map((model) => (
                <button
                  id={`model-${model.id}`}
                  key={model.id}
                  className={`${styles.modelButton} ${
                    activeModelId === model.id ? styles.chipActive : ""
                  }`}
                  onClick={() => selectModel(model.id)}
                >
                  {model.label}
                </button>
              ))}
            </div>
            <p className={styles.modelInfo}>Switch models anytime · combo + fallback ready</p>
          </div>

          <div className={styles.utilitySection}>
            <h3 className={styles.sectionTitle}>Quick Actions</h3>
            <div className={styles.quickActions}>
              <button
                id="quick-action-copy"
                className={styles.quickActionButton}
                onClick={() => void copyLatestAssistantMessage()}
              >
                <span>Copy response</span>
                <small>Ctrl/Cmd + C</small>
              </button>
              <button
                id="quick-action-export"
                className={styles.quickActionButton}
                onClick={exportCurrentConversation}
              >
                <span>Export markdown</span>
                <small>Ctrl + E</small>
              </button>
              <button id="quick-action-snapshot" className={styles.quickActionButton} onClick={saveSnapshot}>
                <span>Save snapshot</span>
                <small>Auto</small>
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
