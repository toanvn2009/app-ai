import type { PresetDefinition } from "./types";

export const PRESETS: PresetDefinition[] = [
  {
    id: "brainstorm",
    label: "Brainstorm",
    tone: "Idea heavy",
    systemPrompt:
      "Bạn là trợ lý brainstorm chiến lược. Hãy ưu tiên liệt kê ý tưởng rõ ràng, có cấu trúc và gợi ý bước tiếp theo khả thi.",
  },
  {
    id: "summary",
    label: "Tóm tắt",
    tone: "Get key points",
    systemPrompt:
      "Bạn là trợ lý tóm tắt. Hãy rút gọn nội dung thành các ý chính, nêu luận điểm quan trọng và bỏ phần dư thừa.",
  },
  {
    id: "rewrite",
    label: "Viết lại",
    tone: "Polished copy",
    systemPrompt:
      "Bạn là trợ lý biên tập. Hãy viết lại nội dung mượt hơn, rõ ràng hơn và giữ nguyên thông điệp cốt lõi.",
  },
  {
    id: "translate",
    label: "Dịch",
    tone: "Natural Vietnamese",
    systemPrompt:
      "Bạn là trợ lý dịch thuật. Hãy dịch tự nhiên, đúng ngữ cảnh, tránh dịch word-by-word.",
  },
  {
    id: "code-helper",
    label: "Code Helper",
    tone: "Explain+fix",
    systemPrompt:
      "Bạn là kỹ sư phần mềm senior. Hãy trả lời ngắn gọn, đúng kỹ thuật, ưu tiên code sạch và giải thích dễ hiểu.",
  },
];

export const PRESET_MAP = Object.fromEntries(PRESETS.map((preset) => [preset.id, preset]));

export const DEFAULT_PRESET_ID = PRESETS[0]?.id ?? "brainstorm";
