# 🎨 DESIGN: AI Workspace Cá Nhân

Ngày tạo: 2026-03-18  
Dựa trên: [implementation_plan.md](file:///C:/Users/pc/.gemini/antigravity/brain/a0587d3e-9a42-4644-99c9-ae0645faf822/implementation_plan.md)

---

## 1. Cách lưu thông tin

MVP này là app cho **1 người dùng, không đăng nhập**, nên cách lưu thông tin được giữ rất gọn.

### 1.1 Sơ đồ lưu trữ

```text
┌──────────────────────────────────────────────┐
│ 💬 CONVERSATIONS (Danh sách cuộc chat)       │
│ - id                                         │
│ - title                                      │
│ - presetId                                   │
│ - modelId                                    │
│ - createdAt                                  │
│ - updatedAt                                  │
└───────────────────┬──────────────────────────┘
                    │ 1 cuộc chat có nhiều tin nhắn
                    ▼
┌──────────────────────────────────────────────┐
│ 📨 MESSAGES (Tin nhắn trong cuộc chat)       │
│ - id                                         │
│ - conversationId                             │
│ - role (user/assistant/system)               │
│ - content                                    │
│ - status (done/loading/error)                │
│ - createdAt                                  │
└──────────────────────────────────────────────┘

┌──────────────────────────────────────────────┐
│ ⚙️ APP SETTINGS (Cài đặt nhanh)              │
│ - activeConversationId                       │
│ - defaultPresetId                            │
│ - defaultModelId                             │
│ - recentPresets[]                            │
│ - recentModels[]                             │
└──────────────────────────────────────────────┘
```

### 1.2 Ghi chú triển khai

- `Conversations` giống như danh sách file làm việc của bạn.
- `Messages` là toàn bộ nội dung trong từng cuộc chat.
- `App Settings` là phần app “ghi nhớ thói quen” để lần sau mở lên dùng nhanh hơn.
- Bản đầu nên lưu bằng `localStorage` để làm nhanh, dễ debug, dễ dùng ngay.

---

## 2. Danh sách màn hình

| # | Tên màn hình | Mục đích | Thành phần chính |
|---|---|---|---|
| 1 | Workspace | Màn hình dùng hằng ngày | Sidebar lịch sử, chat area, preset/model panel |
| 2 | Empty State | Trạng thái khi chưa có chat | Hero ngắn, preset gợi ý, nút tạo chat mới |
| 3 | Error/Loading States | Hiển thị khi đang gửi hoặc lỗi mạng | Skeleton, retry, toast lỗi |
| 4 | Export Sheet / Quick Actions | Xuất markdown, copy nhanh | Nút copy, export markdown |

### Bố cục màn hình chính

```text
┌───────────────┬───────────────────────────────┬─────────────────────┐
│ Sidebar       │ Chat Workspace                │ Utility Panel       │
│ - New Chat    │ - Header cuộc chat            │ - Preset picker     │
│ - History     │ - Message list                │ - Model/combo       │
│ - Search sau  │ - Composer                    │ - Quick actions     │
│   này         │ - Sending state               │ - Export / Copy     │
└───────────────┴───────────────────────────────┴─────────────────────┘
```

---

## 3. Luồng hoạt động

### Luồng 1: Lần đầu mở app

1. Mở app.
2. Thấy màn hình trống với các preset gợi ý.
3. Bấm `New Chat` hoặc chọn nhanh một preset.
4. App tạo cuộc chat mới.
5. User nhập prompt đầu tiên.
6. App gửi request qua route nội bộ rồi đi tới `9Router`.
7. Nhận câu trả lời và lưu cả prompt + response vào lịch sử cục bộ.

### Luồng 2: Dùng hằng ngày

1. Mở app.
2. App tự mở lại cuộc chat gần nhất.
3. User đổi preset hoặc model/combo nếu muốn.
4. Gõ prompt mới.
5. App hiển thị trạng thái đang gửi.
6. Khi có kết quả, response được thêm vào cuối cuộc chat.
7. User có thể copy riêng câu trả lời hoặc export cả cuộc chat ra markdown.

### Luồng 3: Khi API lỗi

1. User gửi prompt.
2. Route nội bộ gọi `9Router` nhưng bị lỗi/timeout.
3. App hiển thị message lỗi ngay trong conversation.
4. User có nút `Retry` để gửi lại.
5. Không làm mất dữ liệu chat trước đó.

---

## 4. Checklist kiểm tra

### Tính năng: Tạo chat mới
- [ ] Bấm `New Chat` tạo được conversation mới.
- [ ] Conversation mới xuất hiện ngay ở sidebar.
- [ ] Nếu chưa có title, app dùng tiêu đề tạm từ prompt đầu tiên.
- [ ] Reload trang vẫn còn conversation vừa tạo.

### Tính năng: Gửi prompt
- [ ] Nhập được prompt và bấm gửi.
- [ ] Trong lúc gửi có trạng thái loading rõ ràng.
- [ ] Response trả về được thêm đúng cuộc chat đang mở.
- [ ] Nếu lỗi mạng, hiển thị lỗi dễ hiểu.

### Tính năng: Chọn preset
- [ ] Chọn được một preset trước khi gửi.
- [ ] Preset được ánh xạ sang system behavior đúng.
- [ ] Preset vừa dùng được lưu vào danh sách gần đây.

### Tính năng: Chọn model/combo
- [ ] User đổi được model/combo trước khi gửi.
- [ ] Request gửi đi chứa model/combo đã chọn.
- [ ] Reload trang vẫn nhớ lựa chọn mặc định gần nhất.

### Tính năng: Export / Copy
- [ ] Copy được từng câu trả lời.
- [ ] Export được toàn bộ cuộc chat sang markdown.
- [ ] File export giữ đúng thứ tự tin nhắn.

---

## 5. Test cases outline

### TC-01: Happy path tạo chat và hỏi lần đầu
**Given:** App mới mở, chưa có conversation  
**When:** User bấm `New Chat`, chọn preset `Brainstorm`, nhập prompt và gửi  
**Then:**
- Tạo được conversation mới
- Hiển thị loading
- Nhận được response assistant
- Sidebar có item chat mới

### TC-02: Đổi model trước khi gửi
**Given:** User đang ở workspace  
**When:** User chọn model/combo khác rồi gửi prompt  
**Then:**
- Request mang đúng model/combo đã chọn
- Response được lưu vào đúng conversation
- App nhớ model đã chọn cho lần sau

### TC-03: Reload giữ lịch sử
**Given:** User đã có ít nhất 1 conversation  
**When:** Reload trang  
**Then:**
- Sidebar vẫn có lịch sử cũ
- Mở lại được conversation gần nhất
- Nội dung messages không bị mất

### TC-04: API lỗi
**Given:** `9Router` trả lỗi hoặc timeout  
**When:** User gửi prompt  
**Then:**
- App hiển thị lỗi trong UI
- Không mất prompt đã nhập
- Có thể retry

### TC-05: Export markdown
**Given:** Conversation đã có nhiều messages  
**When:** User bấm export markdown  
**Then:**
- Tạo được file markdown
- Nội dung đúng thứ tự
- Có phân biệt `user` và `assistant`

---

## 6. Component list cho bước code

- `WorkspaceShell`
- `ConversationSidebar`
- `ConversationListItem`
- `ChatHeader`
- `MessageList`
- `MessageBubble`
- `ChatComposer`
- `PresetPicker`
- `ModelSwitcher`
- `QuickActionsPanel`
- `EmptyWorkspaceState`
- `ErrorNotice`

---

## 7. Chốt thiết kế để sang code

### Quyết định mặc định
- Stack: `Next.js`
- Lưu local: `localStorage`
- UI direction: `premium dark futuristic workspace`
- MVP: không login, không upload file, không multi-model compare

### Cửa nói chuyện với `9Router`
- Frontend **không gọi thẳng** `9Router`.
- Frontend gọi route nội bộ của app, ví dụ `/api/chat`.
- Route nội bộ sẽ gắn header / auth và chuyển tiếp request tới `9Router`.
- Cách này giúp an toàn hơn và dễ đổi cấu hình về sau.

---

*Tạo trong pha `/design` để chuẩn bị cho `/code`.*
