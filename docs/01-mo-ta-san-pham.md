# 01 · Mô tả sản phẩm — HOLO Daycare

## Vấn đề
Trung tâm bán trú, giữ trẻ sau giờ học cho học sinh tiểu học và THCS thường quản lý bằng sổ tay, Excel và nhóm chat.
Cô phải ra cổng trường đón trẻ buổi trưa, đếm trẻ lên xe bằng trí nhớ; bé không có ở cổng trường thì đến chiều mới biết.
Trẻ đi buổi trưa, buổi chiều, có bé chỉ đi vài thứ trong tuần, có bé tính theo buổi; bếp không biết nấu bao nhiêu suất
trưa, bao nhiêu suất xế. Phụ huynh báo nghỉ qua tin nhắn nên tiền ăn hoàn sai, buổi học bù không ai nhớ. Cuối buổi
chiều, trẻ được giao cho người lạ vì cô mới không nhận ra người đón. Cuối tháng ngồi cộng tay phí gói + tiền ăn + xe +
buổi phát sinh rồi nhắn từng phụ huynh.

## Giải pháp
Phần mềm chạy ngay trên một máy Windows của trung tâm (không cần mạng Internet, máy khác vào qua Wi-Fi) hoặc trên VPS:
- **Nhóm bán trú theo cấp** (Tiểu học, THCS, ghép cấp, giữ trẻ hè) và **theo buổi**: bán trú trưa, giữ chiều, cả ngày
  (hè). Mỗi trẻ ghi **trường đang học, lớp ở trường, khối lớp**, gói **tháng** hoặc **theo buổi**, các **thứ đăng ký**.
- **Đưa đón bằng xe**: tuyến xe (đón ở trường về trung tâm, đưa về trường sau bữa trưa, đưa về nhà buổi chiều), điểm
  đón, danh sách trẻ từng chuyến theo lịch; phụ xe xác nhận **lên xe / xuống xe** trên điện thoại. Xuống xe ở trung tâm
  là trẻ được nhận vào buổi; trẻ vắng ở điểm đón hiện cảnh báo ngay cho văn phòng; chuyến về nhà chỉ giao trẻ cho
  người được ủy quyền, không có người thì đưa trẻ về trung tâm.
- **Điểm danh theo buổi**: nhận trẻ (cô đón ở trường, xe đón, phụ huynh đưa), báo nghỉ, đưa trẻ về trường sau buổi
  trưa, **giao trẻ chỉ cho người được ủy quyền** (xem ảnh đối chiếu), phí đón muộn tự tính.
- **Báo nghỉ** trước giờ chốt → **số suất trưa / suất xế** đúng cho bếp, **cảnh báo dị ứng** theo thực đơn tuần, được
  **học bù** (gói tháng) trong hạn.
- **Phí**: gói tháng theo số ngày đăng ký, tiền ăn trưa / xế thu trước, phụ phí (xe, đồ dùng, ngoại khóa), phí theo buổi
  và buổi phát sinh tính sau, hoàn tiền ăn ngày nghỉ có báo, miễn giảm; **phiếu báo phí** có mã VietQR; thu từng phần;
  công nợ.
- **Sổ liên lạc** hằng ngày có mục **học bài** (đã xong, chưa xong, không làm), sự cố; chuyển nhóm, bảo lưu, thôi gửi.
- Thu chi, kiểm két, bảng lương, báo cáo chuyên cần / suất ăn / chuyến xe / công nợ, nhật ký thao tác, xuất Excel,
  sao lưu.

## Người dùng
Chủ trung tâm, quản lý, văn phòng / điều phối, kế toán, giáo viên trông trẻ (kèm học bài), nhà bếp, **phụ xe / tài xế**.

## Dữ liệu trẻ em là dữ liệu nhạy cảm
Phân quyền chặt như khuôn: kế toán và bếp không mở được hồ sơ trẻ; giáo viên chỉ thấy nhóm mình; **phụ xe chỉ thấy
chuyến của tuyến mình** (tên, lớp ở trường, điểm đón, người được ủy quyền khi trả trẻ), không mở được hồ sơ; mỗi lần mở
hồ sơ ghi nhật ký. Trung tâm chịu trách nhiệm xin đồng ý của cha mẹ và bảo vệ dữ liệu theo pháp luật (xem
`SECURITY.md`, `MIEN-TRU-TRACH-NHIEM.md`).

## Ngoài phạm vi bản 0.1
Ứng dụng / cổng cho phụ huynh, gửi tin nhắn Zalo / SMS tự động khi trẻ lên / xuống xe, định vị GPS xe, chấm điểm bài tập
và kết nối sổ điểm của trường, lịch giữ trẻ hè theo tuần với hoạt động ngoại khóa, hóa đơn điện tử.
