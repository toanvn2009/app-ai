import type { ChatMessage, Conversation } from "./types";

const ROLE_LABEL: Record<ChatMessage["role"], string> = {
  system: "System",
  user: "User",
  assistant: "Assistant",
};

export const conversationToMarkdown = (
  conversation: Conversation,
  messages: ChatMessage[],
): string => {
  const lines: string[] = [];

  lines.push(`# ${conversation.title}`);
  lines.push("");
  lines.push(`- Preset: ${conversation.presetId}`);
  lines.push(`- Model: ${conversation.modelId}`);
  lines.push(`- Created: ${conversation.createdAt}`);
  lines.push(`- Updated: ${conversation.updatedAt}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  for (const message of messages) {
    lines.push(`## ${ROLE_LABEL[message.role]}`);
    lines.push("");
    lines.push(message.content.trim());
    lines.push("");
  }

  return lines.join("\n");
};
