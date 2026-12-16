# 03 · Kế hoạch xây dựng — HOLO Daycare

Nguyên tắc:
- **Dựng từ khuôn HOLO Preschool** (`D:/ai_code/holo_preschool`, chỉ đọc; chính nó dựng từ HOLO Center): giữ đăng nhập,
  phân quyền, i18n, sáng / tối & màu, launcher Windows, bộ cài, Docker, CI, hồ sơ trẻ + người đón có ảnh, giao trẻ đúng
  người, phí đón muộn, báo nghỉ, suất ăn + dị ứng, phí tháng, phiếu báo phí VietQR, thu / hoàn, công nợ, nhân sự,
  lương, thu chi, kiểm két, nhật ký; bỏ khối tuổi mầm non, bữa sáng, cân đo; thêm nhóm theo cấp + buổi, trường / lớp
  ngoài của trẻ, gói tháng / theo buổi, lịch theo thứ, điểm danh theo buổi, đưa về trường, xe đưa đón, học bù.
- Quy tắc nghiệp vụ theo mã `BR-xx` trong `02-dac-ta.md`; test đặt tên theo mã (`tests/daycare.test.ts`).
- Giấy phép & miễn trừ bắt buộc: `MIEN-TRU-TRACH-NHIEM.md`, `DIEU-KHOAN-BO-SUNG.md`, `SECURITY.md`, ô đồng ý ở
  Thiết lập lần đầu.

## Tên

| | Giá trị |
|---|---|
| Tên hiển thị | HOLO Daycare |
| Tên kỹ thuật (exe, thư mục dữ liệu, registry, mutex) | `DaycareHoloAI` |
| Repo | `sondv18/holo_daycare` (thư mục máy `D:/ai_code/holo_daycare`) — chưa tạo |
| Thư mục dữ liệu Windows | `%LOCALAPPDATA%\DaycareHoloAI\data`, file `daycare.db` |
| Tiền tố biến môi trường | `DC_` (`DC_DATA_DIR`, `DC_WEB_DIR`, `DC_PORT`, `DC_MODE`, `DC_ALLOW_LAN`, `DC_PUBLIC_HOSTS`…) |
| Khóa localStorage | `dc.` (`dc.lang`, `dc.mode`, `dc.accent`, `dc.menu`, `dc.nav`) |
| Cookie phiên | `dcsid` |
| Gói | `@daycare/shared`, `@daycare/web`, `@daycare/server` |
| Cổng mặc định | 48200 |
| Ảnh Docker | `ghcr.io/sondv18/holo_daycare` |

> Đã phát hành thì **không đổi tên kỹ thuật**. Chỉ đổi tên hiển thị.

## Giai đoạn 0 — Dựng khung ✅
- Sao chép holo_preschool (không node_modules, release, .git, .devdata, dist) → đổi tên theo bảng.
- Menu: Tổng quan, Điểm danh, Đưa đón, Nhóm bán trú, Trẻ, Suất ăn, Phí bán trú, Danh mục (năm học / kỳ, phụ phí,
  phòng, cơ sở), Nhân sự, Thu chi, Tiền lương, Nhật ký, Cài đặt.
- Vai trò owner / manager / office / cashier / teacher / kitchen / **driver**; biểu tượng xe buýt (favicon, đăng nhập,
  `launcher/assets/app.ico`).

**Xong khi:** typecheck, lint, test, build qua; chạy được; đăng nhập được.

## Giai đoạn 1 — MVP → bản 0.1 ✅
| STT | Phần | Quy tắc |
|---|---|---|
| 1 | Cơ sở, phòng, năm học / kỳ hè, phụ phí, nhân sự | |
| 2 | Nhóm theo cấp + buổi, sĩ số, giá gói / buổi / suất trưa / suất xế | BR-01..03, BR-35 |
| 3 | Hồ sơ trẻ: trường, lớp ở trường, khối, gói, thứ đăng ký; người đón; nhật ký xem hồ sơ | BR-04..06, BR-36 |
| 4 | Điểm danh theo buổi, đưa về trường, giao trẻ đúng người, phí đón muộn, hủy lượt | BR-07..11, BR-37 |
| 5 | Báo nghỉ, giờ chốt suất ăn; buổi phát sinh, học bù | BR-12..13, BR-38..40 |
| 6 | Suất trưa / xế theo lịch và điểm danh, thực đơn tuần, cảnh báo dị ứng | BR-14..16 |
| 7 | Phí gói tháng, phí theo buổi, hoàn tiền ăn, giảm trừ, miễn giảm có mức | BR-17..21, BR-47 |
| 8 | Thôi gửi, chuyển nhóm, bảo lưu | BR-22..24 |
| 9 | Phiếu báo phí VietQR, thu từng phần, chống gửi trùng, hủy phiếu, hoàn tiền dư | BR-25..29 |
| 10 | Phân quyền vai trò + cơ sở, sổ liên lạc có học bài, sự cố, báo cáo, bảng lương | BR-30..34 |
| 11 | Tuyến xe, điểm đón, trẻ trên tuyến; chuyến hằng ngày, lên / xuống xe, vắng, giao về nhà, phụ xe chỉ tuyến mình | BR-41..46 |

**Xong khi:** một tháng của trung tâm chạy trọn trên dữ liệu mẫu (`scripts/seed-demo.mjs`): xếp nhóm, tuyến xe,
chuyến đón trưa, báo nghỉ, điểm danh theo buổi, giao trẻ, suất trưa / xế, lập phí, thu tiền, công nợ; test theo mã BR
qua với `TZ=UTC`.

## Giai đoạn 2 — Mở rộng → bản 0.2
1. Báo phụ huynh khi trẻ lên / xuống xe, đến trung tâm, được giao (Zalo / SMS / email; mẫu tin, lịch sử gửi).
2. Lịch giữ trẻ hè theo tuần: hoạt động, dã ngoại, phí theo tuần; danh sách mang theo khi đi ngoài.
3. Kèm học bài: danh sách bài theo môn, giáo viên đánh dấu đã kiểm, ghi chú gửi phụ huynh; nhóm học theo khối.
4. In thẻ đưa đón có ảnh + mã QR; quét mã khi giao trẻ, khi lên xe.
5. Điều phối xe: nhiều chuyến một tuyến trong ngày, đổi điểm đón tạm thời theo ngày, phụ xe thay thế.
6. Tuyển sinh đầu năm / đầu hè: danh sách chờ, học thử, giữ chỗ đặt cọc.

## Giai đoạn 3 — Hoàn thiện & phát hành → 1.0
- Cổng phụ huynh (bản VPS): xem điểm danh, chuyến xe, sổ liên lạc, phí, báo nghỉ trực tuyến.
- Hướng dẫn nhanh, dữ liệu mẫu + nút xóa; kiểm thử ở trung tâm thật; phát hành `v1.0.0`.

## Ghi chú kỹ thuật
- Cookie phiên `dcsid` (`SESSION_COOKIE` trong `apps/server/src/http/app.ts`) khác các sản phẩm HOLO khác: cookie không
  phân biệt cổng, hai sản phẩm cùng chạy trên `127.0.0.1` mà trùng tên cookie sẽ đăng xuất lẫn nhau.
- Chưa phát hành nên migration `0001` / `0002` sửa thẳng; từ bản 0.1.0 trở đi chỉ thêm migration mới.
