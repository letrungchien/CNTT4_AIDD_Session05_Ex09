# Tài liệu bàn giao (Handoff) – Ex09: Đổi phòng booking (Giai đoạn 1 → Giai đoạn 2)

## 1. Mục tiêu tính năng

- **Bối cảnh:** Phòng Mai sắp sửa máy chiếu. Người dùng cần chuyển lịch đặt phòng hiện có sang một phòng họp khác trong khi **giữ nguyên ngày, giờ bắt đầu và giờ kết thúc**.
- **Phạm vi hai giai đoạn:**
  - **Giai đoạn 1 (đã hoàn thành):** Chỉ dựng giao diện đổi phòng, không sửa backend, không lưu database, không giả lập lưu thành công.
  - **Giai đoạn 2 (đã hoàn thành code, kiểm thử & tài liệu):** Đã triển khai endpoint `PATCH /api/bookings/:id/transfer` có transaction `BEGIN IMMEDIATE`, kết nối `RoomTransferForm` với API thật (gỡ `SAMPLE_ROOMS`), viết và chạy 7 automated tests (`npm test`: 7/7 PASS), kiểm chứng dữ liệu thực tế bằng `npm run show:bookings`, tạo `ai-log.md`, `docs/student-explanation.md`, `evidence/README.md`. Chỉ còn bước chụp 8 ảnh thật và commit/push sau khi sinh viên xác nhận.

## 2. Các file đã tạo / chỉnh sửa trong Giai đoạn 1

- **Tạo mới:** `src/RoomTransferForm.jsx` – Component biểu mẫu đổi phòng hiển thị ngay trong thẻ booking của màn hình "Lịch của tôi".
- **Chỉnh sửa:** `src/MyBookings.jsx` – Thêm nút **"Đổi phòng"** bên cạnh "Đổi giờ" và "Hủy lịch"; tải danh sách phòng từ `GET /api/rooms` (có `SAMPLE_ROOMS` làm fallback nếu API phòng chưa sẵn sàng); mở/đóng `RoomTransferForm` mà **chưa truyền `onSubmit`** để đảm bảo Giai đoạn 1 không gọi API lưu và không thay đổi dữ liệu.
- **Chỉnh sửa:** `src/styles.css` – Bổ sung style cho `.booking-transfer-form`, `.transfer-header`, `.transfer-grid`, `.transfer-feedback`, `.transfer-status-notice` đồng nhất với giao diện hiện có.
- **Không chỉnh sửa:** Toàn bộ thư mục `server/` (`server/db.js`, `server/index.js`, `server/show-bookings.js`) được giữ nguyên hoàn toàn ở Giai đoạn 1.

## 3. Những việc đã hoàn thành (Giai đoạn 1)

- Khảo sát toàn bộ dự án `starter-booking-app` (`server/db.js`, `server/index.js`, `src/MyBookings.jsx`, `src/main.jsx`, `src/styles.css`, `package.json`).
- Dựng giao diện đổi phòng (`src/RoomTransferForm.jsx`) tích hợp trong `src/MyBookings.jsx` với đầy đủ các thành phần yêu cầu:
  1. Thông tin booking hiện tại (tiêu đề cuộc họp, người đặt).
  2. Phòng hiện tại (chỉ đọc / disabled).
  3. Phòng đích (dropdown lọc bỏ phòng hiện tại, hiển thị tên phòng và sức chứa; dữ liệu ưu tiên từ `GET /api/rooms`, fallback `SAMPLE_ROOMS` gồm Phòng Sen, Phòng Trúc, Phòng Mai).
  4. Ngày đặt phòng (chỉ đọc / disabled).
  5. Giờ bắt đầu (chỉ đọc / disabled).
  6. Giờ kết thúc (chỉ đọc / disabled).
  7. Nút xác nhận (**"Xác nhận đổi phòng"**).
  8. Nút hủy (**"Hủy"**).
  9. Khu vực thông báo lỗi (`role="alert"`) và thông báo kết quả/trạng thái (`role="status"`).
- Ràng buộc Giai đoạn 1 được tuân thủ nghiêm ngặt:
  - Khi bấm **"Xác nhận đổi phòng"** ở Giai đoạn 1, form chỉ kiểm tra hợp lệ cơ bản ở client rồi hiển thị thông báo rõ ràng rằng API backend chưa được kết nối và dữ liệu chưa bị thay đổi.
  - Không giả lập lưu thành công, không sửa state `bookings`, không `UPDATE`/`INSERT` vào SQLite.

## 4. Trạng thái Giai đoạn 2 (Đã hoàn thành & phần còn lại thủ công)

### Đã hoàn thành trong Giai đoạn 2
1. Đã cập nhật `server/db.js` (tách `createDatabase(dbPath)`, bật `PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`).
2. Đã triển khai `transferBookingRoom` và endpoint `PATCH /api/bookings/:id/transfer` trong `server/index.js` với transaction SQLite `BEGIN IMMEDIATE ... COMMIT` / `ROLLBACK`, kiểm tra tồn tại, kiểm tra xung đột thời gian (loại trừ booking đã hủy), soft delete booking cũ (`cancelled_at`), và `INSERT` booking mới giữ nguyên ngày/giờ.
3. Đã kết nối `RoomTransferForm` trong `src/MyBookings.jsx` với `PATCH /api/bookings/:id/transfer`, gỡ bỏ `SAMPLE_ROOMS` để luôn lấy phòng thật từ `GET /api/rooms`, cập nhật state từ `result.booking` và hiển thị thông báo thành công/lỗi rõ ràng.
4. Đã thêm `"test": "node --test"` vào `package.json`, viết và chạy 7 test tự động tại `server/transfer.test.js` (**7/7 PASS, 0 FAIL**), chạy `npm run build` thành công (`726 ms`).
5. Đã kiểm chứng thực tế trên `server/data.db` với `npm run show:bookings` cho cả Trường hợp A (thành công: 4 → 5 dòng, `id = 4` có `cancelled_at`, `id = 5` ở Phòng Trúc giữ nguyên `09:00–10:00`) và Trường hợp B (trùng phòng `409`: giữ nguyên 7 dòng, `id = 6` vẫn có `cancelled_at = null`).
6. Đã tạo `ai-log.md`, `docs/student-explanation.md`, `evidence/README.md`.

### Còn lại (thủ công bởi sinh viên trước khi nộp)
1. Tự chụp 8 ảnh thật đặt vào `evidence/` theo hướng dẫn tại `evidence/README.md`.
2. Tự chạy lại `npm test`, `npm run server`, `npm run dev` và kiểm tra giao diện tại `http://localhost:5190`.
3. Xác nhận và thực hiện `git commit` / `git push` lên `CNTT4_AIDD_Session05_Ex09`.

## 5. Những gì đã thực sự thử nghiệm ở Giai đoạn 1

- Đã đối chiếu trực tiếp mã nguồn `src/RoomTransferForm.jsx`, `src/MyBookings.jsx`, `src/styles.css` và xác nhận thư mục `server/` chưa hề bị thay đổi.
- Đã chạy thực tế `npm install` và `npm run build` (`vite build`): biên dịch thành công (`32 modules transformed`, tạo `dist/index.html`, `dist/assets/index-*.css`, `dist/assets/index-*.js`, không có lỗi cú pháp hay lỗi import).
- Chưa thử nghiệm lưu đổi phòng xuống database vì Giai đoạn 1 không triển khai backend.

## 6. Cách chạy và kiểm tra giao diện

```bash
# Cài đặt dependencies (nếu chưa có)
npm install

# Terminal 1: Chạy API server (http://localhost:5191)
npm run server

# Terminal 2: Chạy giao diện web (http://localhost:5190)
npm run dev

# Kiểm tra dữ liệu thực tế trong bảng bookings
npm run show:bookings

# Chạy toàn bộ automated tests
npm test
```

Cách xem giao diện đổi phòng:
1. Mở `http://localhost:5190`.
2. Chọn tab **"Lịch của tôi"**.
3. Trên thẻ lịch (ví dụ **"Demo cho khách"** ở **Phòng Mai**), bấm nút **"Đổi phòng"**.
4. Kiểm tra các trường thông tin hiện tại, dropdown **Phòng đích**, nút **Xác nhận đổi phòng**, nút **Hủy** và khu vực thông báo.

## 7. API / Backend cần triển khai ở Giai đoạn 2

Đề xuất endpoint REST thống nhất với `/cancel` và `/reschedule` hiện có trong `server/index.js`:

- **Endpoint:** `PATCH /api/bookings/:id/transfer` (hoặc `/api/bookings/:id/change-room` — thống nhất giữa `server/index.js` và `src/MyBookings.jsx`).
- **Request Body (JSON):**
  ```json
  { "targetRoomId": 2 }
  ```
- **Validation & lỗi:**
  - `targetRoomId` thiếu, không phải số nguyên dương → HTTP `400` (`{ "error": "Thông tin phòng đích chưa hợp lệ" }`).
  - Booking `:id` không tồn tại hoặc đã bị hủy (`cancelled_at IS NOT NULL`) → HTTP `404` (`{ "error": "Không tìm thấy lịch đặt phòng" }`).
  - Phòng đích không tồn tại trong bảng `rooms` → HTTP `404` (`{ "error": "Không tìm thấy phòng đích" }`).
  - `targetRoomId === existing.room_id` (trùng phòng hiện tại) → HTTP `400` (`{ "error": "Phòng đích phải khác phòng hiện tại" }`).
  - Phòng đích có booking đang hoạt động xung đột thời gian (`room_id = targetRoomId AND date = existing.date AND cancelled_at IS NULL AND start_time < existing.end_time AND end_time > existing.start_time`) → HTTP `409` (`{ "error": "Phòng đích đã có người đặt trong khung giờ này" }`).
- **Response thành công (HTTP `200`):**
  ```json
  {
    "ok": true,
    "booking": {
      "id": 5,
      "roomId": 2,
      "roomName": "Phòng Trúc",
      "owner": "Nam",
      "title": "Demo cho khách",
      "date": "2026-12-15",
      "startTime": "14:00",
      "endTime": "15:30"
    },
    "cancelledBookingId": 2
  }
  ```
- **Kiểm soát xung đột đồng thời:**
  - Sử dụng `BEGIN IMMEDIATE` trong SQLite transaction (kết hợp `PRAGMA busy_timeout = 5000` trong `server/db.js`) để tuần tự hóa các giao dịch ghi đồng thời, đảm bảo khi hai yêu cầu cùng chuyển/đặt vào cùng một phòng đích cùng khung giờ thì chỉ một yêu cầu thành công (`200`/`201`) và yêu cầu còn lại nhận `409` mà không tạo bản ghi trùng.

## 8. Quy tắc nghiệp vụ bắt buộc

1. **Đổi phòng không sửa bản ghi booking cũ:** Tuyệt đối không `UPDATE room_id` trên dòng booking cũ.
2. **Booking cũ được đánh dấu hủy bằng `cancelled_at`:** Cập nhật `cancelled_at = new Date().toISOString()` cho bản ghi cũ (`WHERE id = ? AND cancelled_at IS NULL`).
3. **Tạo booking mới ở phòng đích:** `INSERT` một dòng mới vào bảng `bookings` với `room_id = targetRoomId`, giữ nguyên `owner`, `title`, và `cancelled_at = NULL`.
4. **Giữ nguyên ngày và giờ:** Bản ghi mới bắt buộc giữ nguyên `date`, `start_time`, `end_time` của booking cũ.
5. **Báo lỗi khi phòng đích bị trùng thời gian:** Nếu phòng đích có bất kỳ booking đang hoạt động nào (`cancelled_at IS NULL`) giao thời gian (`start_time < existing.end_time AND end_time > existing.start_time`) trong cùng ngày `existing.date`, phải trả lỗi HTTP `409`.
6. **Khi bị trùng, booking cũ phải giữ nguyên trạng thái hoạt động:** `cancelled_at` của booking cũ vẫn phải là `NULL` và không có booking mới nào được tạo.
7. **Đảm bảo tính toàn vẹn dữ liệu bằng transaction:** Kiểm tra booking cũ, kiểm tra phòng đích, kiểm tra xung đột thời gian, đánh dấu hủy booking cũ, và tạo booking mới phải nằm trọn trong một transaction (`BEGIN IMMEDIATE ... COMMIT`, rollback khi có lỗi).

## 9. Các trường hợp kiểm thử cho Giai đoạn 2

### Trường hợp A – Đổi phòng thành công
1. Tạo booking ở phòng A (ví dụ Phòng Mai, `roomId: 3`, ngày `2026-12-16`, `09:00–10:00`).
2. Thực hiện đổi sang phòng B còn trống (ví dụ Phòng Trúc, `roomId: 2`).
3. Xác minh:
   - API trả HTTP `200` với booking mới ở Phòng Trúc.
   - Chạy `npm run show:bookings`:
     - Booking cũ ở Phòng Mai vẫn tồn tại và có `cancelled_at` khác `NULL`.
     - Booking mới được tạo ở Phòng Trúc (`cancelled_at = NULL`).
     - Ngày (`2026-12-16`) và giờ (`09:00–10:00`) không thay đổi.
     - Tổng số dòng trong bảng `bookings` tăng đúng 1.

### Trường hợp B – Phòng đích bị trùng
1. Tạo booking ở phòng A (ví dụ Phòng Mai, `roomId: 3`, ngày `2026-12-17`, `10:00–11:00`).
2. Tạo booking khác ở phòng B (ví dụ Phòng Sen, `roomId: 1`, ngày `2026-12-17`, `10:30–11:30` – xung đột thời gian).
3. Thử đổi booking từ phòng A sang phòng B.
4. Xác minh:
   - API trả HTTP `409` và giao diện hiển thị thông báo lỗi rõ ràng.
   - Chạy `npm run show:bookings`:
     - Booking ở phòng A vẫn đang hoạt động (`cancelled_at` vẫn là `NULL`).
     - Không tạo thêm booking mới (tổng số dòng không đổi).

### Trường hợp C – Kiểm soát xung đột đồng thời & lỗi biên
- Gửi 2 yêu cầu đổi phòng / đặt phòng vào cùng một phòng đích và cùng khung giờ đồng thời (`Promise.all`) → chỉ 1 yêu cầu thành công, 1 yêu cầu nhận `409`, không phát sinh 2 booking hoạt động trùng nhau.
- Đổi phòng sang chính phòng hiện tại → HTTP `400`.
- Đổi phòng cho booking không tồn tại hoặc đã bị hủy → HTTP `404`.
- Đổi sang `targetRoomId` không tồn tại → HTTP `404`.
