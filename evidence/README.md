# Hướng dẫn chụp ảnh minh chứng (`evidence/`) – Ex09 (Giai đoạn 2)

Môi trường CLI không tự chụp được ảnh màn hình thực tế từ trình duyệt/IDE/terminal, và theo quy tắc trung thực **không tạo file PNG giả hay file rỗng**. Sinh viên vui lòng thực hiện các bước bên dưới trên máy của mình và lưu đủ 8 ảnh chụp thật vào thư mục `evidence/` với đúng tên file.

## Danh sách 8 ảnh cần bổ sung

| Tên file | Nội dung cần chụp | Cách tái hiện |
|---|---|---|
| `evidence/01-project-structure.png` | Cấu trúc thư mục `starter-booking-app` gồm `server/`, `src/`, `docs/`, `evidence/`, `ai-log.md`, `package.json` | Mở `starter-booking-app` trong IDE (cây thư mục Explorer) hoặc chạy `tree /F` (trừ `node_modules`) rồi chụp ảnh. |
| `evidence/02-room-change-form.png` | Form đổi phòng trên giao diện web (`http://localhost:5190`) | Chạy `npm run server` (Terminal 1) và `npm run dev` (Terminal 2), mở `http://localhost:5190` → tab **Lịch của tôi** → bấm **Đổi phòng** trên thẻ lịch (ví dụ **Demo cho khách** ở **Phòng Mai**) → chụp rõ toàn bộ form. |
| `evidence/03-booking-before.png` | Dữ liệu database **trước khi đổi phòng** | Xóa `server/data.db` để reset sạch, khởi động `npm run server`, tạo booking ở Phòng Mai (`2026-12-16`, `09:00–10:00`), chạy `npm run show:bookings` và chụp bảng kết quả (`cancelled_at = null`). |
| `evidence/04-successful-room-change.png` | Kết quả **đổi phòng thành công** trên giao diện web | Trên form đổi phòng ở `http://localhost:5190`, chọn phòng đích còn trống (ví dụ **Phòng Trúc**) → bấm **Xác nhận đổi phòng** → chụp rõ banner thông báo thành công màu xanh và thẻ lịch đã chuyển sang Phòng Trúc (giữ nguyên ngày/giờ). |
| `evidence/05-conflict-error.png` | Kết quả **lỗi xung đột phòng đích bị trùng** trên giao diện web | Tạo lịch ở Phòng Mai (`2026-12-17`, `09:00–10:00`) và lịch chặn ở Phòng Sen (`2026-12-17`, `09:30–10:30`). Mở **Đổi phòng** trên lịch Phòng Mai, chọn **Phòng Sen** → bấm **Xác nhận đổi phòng** → chụp rõ thông báo lỗi đỏ `Phòng đích đã có người đặt trong khung giờ này`. |
| `evidence/06-database-after-success.png` | Dữ liệu database **sau khi đổi phòng thành công** | Ngay sau bước Trường hợp A, chạy `npm run show:bookings` → chụp rõ dòng cũ ở Phòng Mai có `cancelled_at` khác `null` và dòng mới ở Phòng Trúc có `cancelled_at = null`, giữ nguyên ngày/giờ, tổng số dòng tăng 1. |
| `evidence/07-database-after-conflict.png` | Dữ liệu database **sau khi đổi phòng thất bại do trùng** | Ngay sau bước Trường hợp B, chạy `npm run show:bookings` → chụp rõ dòng booking ở Phòng Mai vẫn có `cancelled_at = null`, dòng ở Phòng Sen không đổi và không có dòng mới nào được tạo. |
| `evidence/08-test-results.png` | Kết quả chạy toàn bộ automated tests `npm test` | Chạy `npm test` trong thư mục `starter-booking-app` → chụp rõ kết quả **7/7 PASS, 0 FAIL** (gồm Case A, Case B, loại trừ lịch hủy, lỗi biên, rollback transaction, đồng thời và regression). |

## Cấu trúc thư mục `evidence/` sau khi bổ sung đủ ảnh

```text
evidence/
├── 01-project-structure.png
├── 02-room-change-form.png
├── 03-booking-before.png
├── 04-successful-room-change.png
├── 05-conflict-error.png
├── 06-database-after-success.png
├── 07-database-after-conflict.png
├── 08-test-results.png
└── README.md
```

