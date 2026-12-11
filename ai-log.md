# Nhật ký giao việc (`ai-log.md`) – Ex09: Đổi phòng booking (Giai đoạn 2)

## 1. Lời giao đã dùng *(theo mẫu `templates/ai-log.md`)*

| Lần | Lời giao (chép nguyên văn / tóm tắt trung thực) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 (Giai đoạn 2) | `TASK: HOÀN THIỆN AIDD SESSION05 – EX09 (GIAI ĐOẠN 2)` – yêu cầu đọc `docs/handoff.md`, triển khai API đổi phòng có kiểm tra trùng + soft delete + tạo booking mới + transaction, kết nối `RoomTransferForm` với API thật (bỏ mock fallback), viết và chạy test (Case A, Case B, rollback, đồng thời), tạo `ai-log.md`, `evidence/README.md`, `docs/student-explanation.md`, cập nhật `docs/handoff.md`, chưa commit/push. | Triển khai `PATCH /api/bookings/:id/transfer` trong `server/index.js`, cập nhật `server/db.js`, kết nối `src/MyBookings.jsx` và `src/RoomTransferForm.jsx` với API thật, viết 7 test tự động tại `server/transfer.test.js`, chạy `npm run build`, `npm test` (7/7 PASS) và kiểm chứng `npm run show:bookings` cho Case A & Case B. | AI đã chạy `npm run build`, `npm test` và `npm run show:bookings`. Sinh viên cần tự chạy lại trên máy, kiểm tra giao diện `http://localhost:5190`, chụp 8 ảnh thật lưu vào `evidence/` và kiểm tra diff trước khi commit/push. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu *(theo mẫu `templates/ai-log.md`)*

- **Lệch / thiếu gì:** Trong môi trường CLI không tự chụp được ảnh màn hình thực tế từ trình duyệt/IDE nên 8 file PNG trong `evidence/` chưa thể tự tạo (không tạo ảnh giả). Ngoài ra, ở Giai đoạn 1 trước đó `src/MyBookings.jsx` có mảng `SAMPLE_ROOMS` làm fallback khi API phòng chưa sẵn sàng.
- **Phát hiện bằng cách nào:** Đối chiếu trực tiếp với yêu cầu mục 5 (không dùng dữ liệu mock thay thế API thực tế) và mục 8 (không tạo ảnh PNG giả) khi kiểm tra code Giai đoạn 2.
- **Đã xử lý và kiểm lại ra sao:** Đã gỡ bỏ hoàn toàn `SAMPLE_ROOMS` khỏi `src/MyBookings.jsx` để luôn lấy danh sách phòng thật từ `GET /api/rooms`, biên dịch lại bằng `npm run build` thành công; đồng thời tạo `evidence/README.md` hướng dẫn chi tiết cách sinh viên tự chụp đủ 8 ảnh thật.

---

## 3. Thông tin bổ sung chi tiết Giai đoạn 2

### 3.1. Thông tin bài tập & công cụ AI
- **Repository:** `CNTT4_AIDD_Session05_Ex09` (thư mục local: `starter-booking-app`).
- **Công cụ AI:** Antigravity IDE (AI Coding Agent).

### 3.2. Nội dung bản bàn giao đã đọc (`docs/handoff.md`)
- Đã đọc toàn bộ 9 mục của `docs/handoff.md` từ Giai đoạn 1, nắm rõ:
  - Giao diện `src/RoomTransferForm.jsx` đã dựng xong, không cần làm lại.
  - Quy tắc nghiệp vụ 7 điểm: không sửa bản ghi cũ, hủy mềm bằng `cancelled_at`, tạo booking mới ở phòng đích giữ nguyên ngày/giờ, kiểm tra xung đột thời gian trả `409`, giữ nguyên booking cũ khi lỗi, bọc trong transaction `BEGIN IMMEDIATE`.
  - Hợp đồng API đề xuất: `PATCH /api/bookings/:id/transfer` với body `{ "targetRoomId": <number> }`.

### 3.3. Những thay đổi thực tế được áp dụng
- `server/db.js`: Tách hàm `createDatabase(dbPath)` hỗ trợ DB bộ nhớ `':memory:'` cho test cô lập; bật `PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`.
- `server/index.js`: Thêm hàm `transferBookingRoom(database, id, {targetRoomId})` và endpoint `PATCH /api/bookings/:id/transfer` dùng transaction `BEGIN IMMEDIATE ... COMMIT` / `ROLLBACK`; `POST /api/bookings` trả thêm `id`.
- `src/MyBookings.jsx`: Xóa `SAMPLE_ROOMS`, luôn nạp phòng từ `GET /api/rooms`; thêm hàm `transferRoom` gọi `PATCH /api/bookings/:id/transfer`, cập nhật danh sách từ `result.booking` và hiển thị thông báo thành công `.success-banner`; truyền `onSubmit={transferRoom}` vào `RoomTransferForm`.
- `src/RoomTransferForm.jsx`: Gỡ thông báo placeholder Giai đoạn 1, luôn gọi `onSubmit` thật với trạng thái loading và hiển thị lỗi từ API.
- `src/styles.css`: Bổ sung style `.success-banner`.
- `package.json`: Bổ sung script `"test": "node --test"`.
- `server/transfer.test.js`: Tạo mới bộ 7 kịch bản kiểm thử tự động.
- `docs/student-explanation.md`, `evidence/README.md`, `docs/handoff.md`, `ai-log.md`: Hoàn thiện toàn bộ tài liệu.

### 3.4. Những đề xuất không sử dụng và lý do
- **Không thay đổi thiết kế giao diện `RoomTransferForm.jsx`:** Giao diện Giai đoạn 1 đã được giảng viên đánh giá tốt và có đủ 9 thành phần yêu cầu.
- **Không cài thêm thư viện test ngoài:** Dùng sẵn `node:test` và `node:assert/strict` của Node.js 22.
- **Không tạo file PNG giả trong `evidence/`:** Chỉ cung cấp `evidence/README.md` để sinh viên chụp ảnh thật từ môi trường chạy dự án.

### 3.5. Kết quả kiểm thử thực tế
- **`npm run build`:** Thành công (`32 modules transformed`, `726 ms`).
- **`npm test`:** **7/7 PASS, 0 FAIL** (`183.1 ms`):
  1. Trường hợp A – Đổi phòng thành công (`200`, hủy mềm cũ, tạo mới, giữ ngày/giờ, tăng 1 dòng).
  2. Trường hợp B – Phòng đích bị trùng một phần thời gian (`409`, giữ nguyên booking cũ và booking phòng đích).
  3. Loại trừ booking đã hủy ở phòng đích khi kiểm tra xung đột (`200`).
  4. Lỗi biên: booking không tồn tại (`404`), booking đã hủy (`404`), phòng đích không tồn tại (`404`), trùng phòng hiện tại (`400`), `targetRoomId` sai kiểu (`400`).
  5. Rollback transaction khi `INSERT` lỗi (SQLite `BEFORE INSERT` trigger → `500`, booking cũ vẫn có `cancelled_at = null`).
  6. Hai yêu cầu đổi phòng đồng thời vào cùng phòng đích cùng khung giờ (`Promise.all` → đúng 1 `200`, đúng 1 `409`, chỉ 1 booking hoạt động tại phòng đích).
  7. Không làm hỏng các API cũ (`GET /api/rooms`, `POST /api/bookings`, `PATCH /api/bookings/:id/reschedule`, `PATCH /api/bookings/:id/cancel`).
- **`npm run show:bookings` trên `server/data.db`:**
  - **Trường hợp A:** `id = 4` (Phòng Mai, `2026-12-16`, `09:00–10:00`) đổi sang Phòng Trúc → `200`; tổng số dòng tăng từ 4 lên **5**: `id = 4` còn nguyên với `cancelled_at = '2026-12-11T08:59:24.228Z'`, `id = 5` mới ở Phòng Trúc (`room_id = 2`) giữ nguyên `09:00–10:00`, `cancelled_at = null`.
  - **Trường hợp B:** `id = 6` (Phòng Mai, `2026-12-17`, `09:00–10:00`) đổi sang Phòng Sen (đã có `id = 7`, `09:30–10:30`) → `409`; tổng số dòng giữ nguyên **7**, `id = 6` vẫn hoạt động (`cancelled_at = null`), `id = 7` không thay đổi.

### 3.6. Kiến thức sinh viên học được
- Cách làm việc tiếp nối từ tài liệu bàn giao (`docs/handoff.md`) qua hai giai đoạn mà không làm mất quyết định nghiệp vụ.
- Cách kiểm tra giao nhau giữa hai khoảng thời gian (`start_time < target_end AND end_time > target_start`) và loại trừ bản ghi đã hủy (`cancelled_at IS NULL`).
- Cách kết hợp soft delete + insert bản ghi mới trong transaction `BEGIN IMMEDIATE` để vừa bảo toàn lịch sử, vừa ngăn xung đột khi nhiều người đổi vào cùng một phòng cùng lúc.

