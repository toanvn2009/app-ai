# AI Workspace Cá Nhân

Workspace chat cá nhân theo phong cách ChatGPT/Gemini, kết nối tới `9Router` qua route nội bộ `/api/chat`.

## Tính năng hiện có

- Chat đa phiên với lịch sử lưu cục bộ bằng `localStorage`
- Preset công việc: brainstorm, tóm tắt, viết lại, dịch, code helper
- Chọn model/combo nhanh, mặc định là `combo-tw4`
- Proxy request qua `9Router` local để giữ API key ở server route
- Copy phản hồi, export toàn bộ hội thoại sang Markdown
- Giao diện dark workspace 3 cột cho nhu cầu dùng hằng ngày

## Tech stack

- `Next.js 16`
- `React 19`
- `TypeScript 5`
- `ESLint 9`
- `9Router` OpenAI-compatible endpoint

## Cấu hình môi trường

Tạo `.env.local` theo mẫu sau:

```bash
NINEROUTER_BASE_URL=http://localhost:20128/v1
NINEROUTER_API_KEY=your_local_9router_api_key
NINEROUTER_CHAT_PATH=/chat/completions
NINEROUTER_TIMEOUT_MS=60000
```

> Không commit API key thật lên git.

## Chạy local

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Kiểm tra nhanh

```bash
npm run lint
npm run build
```

## Cấu trúc thư mục chính

- `src/app/page.tsx`: giao diện workspace chính
- `src/app/api/chat/route.ts`: proxy tới `9Router`
- `src/lib/storage.ts`: lưu trạng thái cục bộ
- `src/lib/presets.ts`: preset và system prompt
- `docs/DESIGN.md`: thiết kế dữ liệu, luồng và acceptance criteria
- `.brain/brain.json`: kiến thức tĩnh của dự án
- `.brain/session.json`: trạng thái phiên làm việc gần nhất
