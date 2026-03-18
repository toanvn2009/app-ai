export type MessageRole = "system" | "user" | "assistant";

export type MessageStatus = "done" | "loading" | "error";

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  presetId: string;
  modelId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  activeConversationId: string | null;
  defaultPresetId: string;
  defaultModelId: string;
  recentPresets: string[];
  recentModels: string[];
}

export interface PresetDefinition {
  id: string;
  label: string;
  tone: string;
  systemPrompt: string;
}

export interface ChatRequestBody {
  model: string;
  messages: Array<{
    role: MessageRole;
    content: string;
  }>;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatResponseBody {
  content: string;
}

export interface PersistedWorkspaceState {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
  settings: AppSettings;
}
