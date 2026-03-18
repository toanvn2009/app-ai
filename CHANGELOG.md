# Changelog

## [2026-03-18]
### Added
- MVP `AI Workspace Cá Nhân` bằng `Next.js` với giao diện chat 3 cột
- Route nội bộ `POST /api/chat` để proxy request tới `9Router`
- Preset công việc: `Brainstorm`, `Tóm tắt`, `Viết lại`, `Dịch`, `Code Helper`
- Lưu lịch sử hội thoại, preset gần đây và model gần đây bằng `localStorage`
- Quick actions: copy phản hồi, export markdown, lưu snapshot local
- Tài liệu thiết kế trong `docs/DESIGN.md`

### Changed
- Đặt model/combo mặc định thành `combo-tw4`
- Cấu hình app dùng `9Router` local tại `http://localhost:20128/v1`
- Cứng hóa xử lý lỗi client/server cho payload phản hồi từ provider

### Verified
- `npm run lint`
- `npm run build`
