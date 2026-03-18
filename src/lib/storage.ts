import { DEFAULT_PRESET_ID } from "./presets";
import type {
  AppSettings,
  Conversation,
  PersistedWorkspaceState,
} from "./types";

const STORAGE_KEY = "ai-workspace::state:v1";
const DEFAULT_MODEL_ID = "combo-tw4";

const isBrowser = typeof window !== "undefined";

const nowIso = () => new Date().toISOString();

const createDefaultSettings = (): AppSettings => ({
  activeConversationId: null,
  defaultPresetId: DEFAULT_PRESET_ID,
  defaultModelId: DEFAULT_MODEL_ID,
  recentPresets: [DEFAULT_PRESET_ID],
  recentModels: [DEFAULT_MODEL_ID],
});

export const createEmptyWorkspaceState = (): PersistedWorkspaceState => ({
  conversations: [],
  messagesByConversation: {},
  settings: createDefaultSettings(),
});

export const loadWorkspaceState = (): PersistedWorkspaceState => {
  if (!isBrowser) {
    return createEmptyWorkspaceState();
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return createEmptyWorkspaceState();
    }

    const parsed = JSON.parse(rawValue) as PersistedWorkspaceState;

    return {
      conversations: parsed.conversations ?? [],
      messagesByConversation: parsed.messagesByConversation ?? {},
      settings: {
        ...createDefaultSettings(),
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createEmptyWorkspaceState();
  }
};

export const saveWorkspaceState = (state: PersistedWorkspaceState): void => {
  if (!isBrowser) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const createConversation = (
  partial: Pick<Conversation, "title" | "presetId" | "modelId">,
): Conversation => {
  const createdAt = nowIso();

  return {
    id: generateId("conv"),
    title: partial.title,
    presetId: partial.presetId,
    modelId: partial.modelId,
    createdAt,
    updatedAt: createdAt,
  };
};

export const generateId = (prefix: string): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const withRecentItem = (items: string[], value: string, max = 5): string[] => {
  const deduped = [value, ...items.filter((item) => item !== value)];
  return deduped.slice(0, max);
};
