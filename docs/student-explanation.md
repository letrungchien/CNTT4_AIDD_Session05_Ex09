# Giải thích cá nhân của sinh viên – Tính năng đổi phòng booking (Ex09)

## 1. Vì sao bài toán cần đổi phòng nhưng giữ nguyên giờ?

Trong tình huống thực tế của đề bài, **Phòng Mai sắp sửa máy chiếu**, nên các cuộc họp đã lên lịch ở Phòng Mai cần được chuyển sang phòng họp khác (ví dụ Phòng Trúc hoặc Phòng Sen) mà không làm xáo trộn lịch trình của người tham gia. Vì vậy, giao diện khóa chỉ đọc (disabled) các trường **Ngày đặt phòng**, **Giờ bắt đầu**, **Giờ kết thúc**, và backend sao chép nguyên `date`, `start_time`, `end_time` từ booking cũ sang booking mới.

## 2. Vì sao không được UPDATE trực tiếp booking cũ?

Nếu chạy câu lệnh `UPDATE bookings SET room_id = ? WHERE id = ?`, hệ thống sẽ ghi đè phòng cũ (Phòng Mai) bằng phòng mới ngay trên dòng dữ liệu ban đầu. Khi đó toàn bộ dấu vết lịch sử rằng cuộc họp từng được đặt ở Phòng Mai và đã chuyển phòng lúc nào sẽ biến mất, gây khó khăn khi cần đối soát hoặc thống kê.

## 3. Soft delete có ý nghĩa gì?

**Soft delete** (hủy mềm) là đánh dấu bản ghi booking cũ là đã hủy bằng cách gán thời điểm hủy vào cột `cancelled_at` (`UPDATE bookings SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL`) thay vì xóa dòng khỏi bảng.
- Lịch sử booking cũ ở Phòng Mai vẫn được giữ nguyên trong database.
- Vì các truy vấn danh sách đang hoạt động (`GET /api/bookings`) và kiểm tra trùng lịch đều lọc `cancelled_at IS NULL`, bản ghi đã hủy không xuất hiện trên màn hình "Lịch của tôi" và không cản trở việc đặt lại phòng cũ sau này.

## 4. Vì sao phải tạo booking mới?

Sau khi đánh dấu booking cũ là đã hủy để lưu lịch sử, hệ thống cần `INSERT` một dòng booking mới với `id` mới, `room_id` là phòng đích, `cancelled_at = NULL`, và giữ nguyên `owner`, `title`, `date`, `start_time`, `end_time`. Như vậy database luôn thể hiện rõ ràng quá trình chuyển đổi: 1 dòng cũ đã hủy ở phòng nguồn và 1 dòng mới đang hoạt động ở phòng đích (tổng số dòng tăng thêm 1).

## 5. Cách kiểm tra hai khoảng thời gian có bị trùng

Hai khoảng thời gian `[A_start, A_end)` và `[B_start, B_end)` trong cùng một phòng và cùng một ngày giao nhau khi và chỉ khi:

```sql
start_time < existing.end_time AND end_time > existing.start_time
```

Ví dụ: booking cần chuyển là `09:00–10:00`, phòng đích đang có booking `09:30–10:30`:
- `09:30 < 10:00` (đúng) và `10:30 > 09:00` (đúng) → **bị trùng**!
- Nếu phòng đích có booking `10:00–11:00` (kề sát, không giao nhau): `10:00 < 10:00` (sai) → **không trùng**.

Đồng thời câu truy vấn bắt buộc có `AND cancelled_at IS NULL` để bỏ qua các booking đã hủy ở phòng đích.

## 6. Transaction bảo vệ dữ liệu như thế nào?

Trong hàm `transferBookingRoom` tại `server/index.js`, toàn bộ 6 bước (tìm booking cũ đang hoạt động → kiểm tra phòng đích tồn tại → kiểm tra khác phòng hiện tại → kiểm tra xung đột lịch → hủy mềm booking cũ → tạo booking mới) được đặt trong cùng một SQLite transaction `BEGIN IMMEDIATE ... COMMIT`:
- **Tính nguyên tử (Atomicity):** Nếu bước tạo booking mới gặp lỗi, khối `catch` gọi `ROLLBACK`, hoàn tác cả bước hủy mềm booking cũ.
- **Chống xung đột đồng thời:** `BEGIN IMMEDIATE` (kết hợp `PRAGMA busy_timeout = 5000`) khóa ghi ngay từ đầu giao dịch, buộc các yêu cầu đổi phòng đồng thời phải thực hiện tuần tự nên không thể có hai booking trùng nhau cùng lọt vào một phòng đích.

## 7. Nếu phòng đích bị trùng thì điều gì xảy ra?

Khi truy vấn kiểm tra trùng tìm thấy một booking đang hoạt động ở phòng đích giao thời gian với booking cần chuyển:
- Backend gọi `ROLLBACK` và trả về HTTP `409` kèm `{ "error": "Phòng đích đã có người đặt trong khung giờ này" }`.
- Không chạy lệnh hủy booking cũ, không chạy lệnh `INSERT` booking mới.
- Frontend nhận lỗi và hiển thị thông báo đỏ ngay trong biểu mẫu đổi phòng, đồng thời giữ nguyên danh sách booking hiện tại.

## 8. Vì sao booking cũ phải giữ nguyên khi đổi phòng thất bại?

Vì việc chuyển sang phòng mới không thành công (phòng đích đã có người hoặc phát sinh lỗi hệ thống). Nếu booking cũ bị hủy trong khi booking mới chưa được tạo, người dùng sẽ bị mất luôn lịch họp vốn đã đặt hợp lệ trước đó. Do đó hệ thống phải kiểm tra xung đột **trước** khi hủy mềm và bọc trong transaction để đảm bảo nếu thất bại thì booking cũ vẫn giữ `cancelled_at = NULL`.

## 9. API và form giao tiếp với nhau như thế nào?

1. Khi mở tab **"Lịch của tôi"**, `src/MyBookings.jsx` gọi `GET /api/bookings?owner=Nam` và `GET /api/rooms` để nạp dữ liệu thật từ backend.
2. Người dùng bấm **"Đổi phòng"** → mở `src/RoomTransferForm.jsx` hiển thị thông tin booking hiện tại, danh sách phòng đích (đã lọc bỏ phòng hiện tại) và ngày/giờ chỉ đọc.
3. Khi bấm **"Xác nhận đổi phòng"**, form chuyển nút sang trạng thái loading (`Đang xử lý...`) và gọi `transferRoom(booking.id, targetRoomId)` → gửi `PATCH /api/bookings/:id/transfer` với body `{ "targetRoomId": ... }`.
4. Nếu API trả lỗi (`400`/`404`/`409`/`500`), form hiển thị đúng thông báo lỗi từ server trong vùng `role="alert"`.
5. Nếu API trả `200` kèm `{ ok: true, booking, cancelledBookingId }`, `MyBookings.jsx` thay thế booking cũ bằng `result.booking` mới từ server, đóng form và hiển thị banner thông báo thành công.

## 10. Các test đã chứng minh được điều gì?

Bộ 7 test tự động trong `server/transfer.test.js` (`npm test` – 7/7 PASS) cùng kiểm chứng thực tế bằng `npm run show:bookings` đã chứng minh:
- **Trường hợp A (thành công):** Booking cũ ở Phòng Mai còn nguyên với `cancelled_at`, booking mới tạo ở Phòng Trúc giữ nguyên `09:00–10:00`, tổng số dòng tăng 1, không ảnh hưởng booking khác.
- **Trường hợp B (trùng một phần thời gian):** Trả `409`, booking cũ ở Phòng Mai vẫn hoạt động (`cancelled_at = null`), booking ở Phòng Sen không đổi, không tạo dòng mới.
- **Loại trừ booking đã hủy ở phòng đích:** Đổi phòng thành công khi khung giờ ở phòng đích chỉ có lịch đã hủy.
- **Lỗi biên (`400`/`404`), transaction rollback (`500` khi `INSERT` lỗi), xung đột đồng thời (`Promise.all`: 1 thành công `200` – 1 nhận `409`), và không làm hỏng các API cũ** đều đã được kiểm chứng thực tế.

