# 02 · Đặc tả nghiệp vụ và kỹ thuật — HOLO Daycare

Tiền lưu **số nguyên đồng**. Mốc thời gian (đến, về, lên / xuống xe, báo nghỉ, tạo, sửa, hủy) lưu **mili-giây UTC**.
Ngày là dữ liệu lịch: lưu `YYYY-MM-DD` theo múi giờ của trung tâm; giờ chốt, giờ xe chạy lưu `HH:MM`. Mỗi quy tắc có
mã `BR-xx`; test trong `tests/daycare.test.ts` đặt tên theo mã.

Dựng từ khuôn HOLO Preschool. Năm khối lõi: *nhóm bán trú theo buổi*, *hồ sơ trẻ + trường ngoài + người đón*,
*điểm danh theo buổi / giao trẻ / suất ăn*, *tuyến xe đưa đón*, *phí gói tháng hoặc theo buổi*.

## 1. Quy trình một ngày, một tháng
```
Hồ sơ trẻ (trường / lớp đang học, phụ huynh, người được đón có ảnh, dị ứng) → xếp vào nhóm bán trú, chọn gói
  (tháng hoặc theo buổi, các thứ đăng ký) → gán tuyến xe + điểm đón nếu đi xe
Mỗi ngày: phụ huynh báo nghỉ (trước giờ chốt suất ăn) → bếp xem số suất trưa / xế + cảnh báo dị ứng
  → 11:00 chuyến xe đón trẻ tan học buổi sáng ở trường (xác nhận lên xe, xuống xe = vào buổi trưa)
  → ăn trưa, nghỉ trưa → 13:30 chuyến đưa trẻ về trường (lên xe = kết thúc buổi trưa)
  → 16:30 đón trẻ tan học buổi chiều → học bài, ăn xế, hoạt động → giao trẻ cho người được ủy quyền
    hoặc chuyến xe đưa về nhà (xuống xe phải giao đúng người) → phí đón muộn
Mỗi tháng: lập phí (gói tháng: phí gói + tiền ăn thu trước; theo buổi: số buổi tháng trước × giá buổi; buổi phát
  sinh ngoài lịch; phụ phí xe) → hoàn tiền ăn ngày nghỉ có báo → phiếu báo phí VietQR → thu từng phần → công nợ
```

## 2. Danh mục
- **Cơ sở** `branches`, **phòng** `rooms` (sức chứa), **năm học** `school_years` (dùng làm kỳ hoạt động: năm học,
  hè), **phụ phí** `services` (đồ dùng, năng khiếu, xe đưa đón, khác; tháng / một lần; áp mọi trẻ hay chỉ trẻ đăng ký).
- **Nhân sự** `staff`: tên, SĐT, tài khoản gắn kèm, là giáo viên trông trẻ; lương cứng có lịch sử. Phụ xe / tài xế là
  nhân sự gắn tài khoản vai trò `driver`.

## 3. Nhóm bán trú
- `classes` (gọi là **nhóm**): mã, tên, năm học / kỳ hè, cơ sở, phòng, **cấp** (`primary` Tiểu học lớp 1–5, `secondary`
  THCS lớp 6–9, `mixed` ghép, `summer` giữ trẻ hè), **các buổi** nhóm phục vụ (`lunch` bán trú trưa, `afternoon` giữ
  chiều + học bài, `full` cả ngày — hè, ngày trường nghỉ), giáo viên phụ trách + phụ, sĩ số tối đa, **phí gói tháng**,
  **giá một buổi** (theo buổi, buổi phát sinh), **tiền ăn trưa** một suất, **tiền ăn xế** một suất.
- **BR-01** Sĩ số: xếp nhóm, chuyển nhóm vượt sĩ số bị chặn; không hạ sĩ số dưới số trẻ đang có (`CAPACITY_BELOW`).
- **BR-02** Một phòng chỉ dùng cho một nhóm đang hoạt động trong cùng kỳ (`ROOM_TAKEN`); mã nhóm không trùng.
- **BR-03** Lớp đang học ở trường của trẻ lệch cấp của nhóm (tiểu học 1–5, THCS 6–9): **cảnh báo**, không chặn.
- **BR-35** Buổi `full` không đi chung với `lunch` / `afternoon` trong một nhóm (nhóm hè chỉ có cả ngày).

## 4. Hồ sơ trẻ, trường ngoài, người đón — dữ liệu nhạy cảm
- `children`: mã tự cấp `TR0001`, họ tên, tên ở nhà, giới tính, ngày sinh, **trường đang học**, **lớp ở trường** (3A),
  **khối lớp** (1–9), địa chỉ, dị ứng (nhãn) + ghi chú, lưu ý sức khỏe, ảnh, **gói** (`month` gói tháng / `session` theo
  buổi), **các thứ đăng ký** (T2–T7), trạng thái `pending` · `active` · `reserved` bảo lưu · `withdrawn` thôi ·
  `graduated` kết thúc.
- `guardians`: họ tên, quan hệ, SĐT, liên lạc chính, **được đón**, giấy tờ đối chiếu, **ủy quyền đến ngày**, ảnh, ngừng.
- **BR-04** Tìm trẻ không dấu theo tên, tên ở nhà, mã, trường, tên / SĐT phụ huynh.
- **BR-05** Chỉ quyền `child.manage` (chủ, quản lý, văn phòng) thêm / sửa người đón; mỗi thay đổi ghi nhật ký.
- **BR-06** Mở hồ sơ chi tiết ghi nhật ký `child.view`. Ảnh trẻ chỉ tải khi mở hồ sơ.
- **BR-36** Lịch bán trú của trẻ: ngày **theo lịch** = thứ đăng ký ∩ ngày mở cửa (không lễ), từ ngày vào nhóm, không
  bảo lưu; buổi theo lịch = các buổi của nhóm. Bếp, xe, danh sách điểm danh dựa trên lịch này.

## 5. Vòng đời trong nhóm
- **BR-22** Thôi học / kết thúc: đóng nhóm từ ngày thôi; ghi có phí gói ngày còn lại × tỷ lệ hoàn + tiền ăn ngày còn
  lại đã thu trước; gỡ trẻ khỏi các tuyến xe.
- **BR-23** Chuyển nhóm: kiểm sĩ số nhóm mới, có lý do; từ ngày chuyển điểm danh theo nhóm mới.
- **BR-24** Bảo lưu từ – đến có lý do: ngày bảo lưu không điểm danh, không tính phí, không lên danh sách xe.

## 6. Điểm danh theo buổi, báo nghỉ, giao trẻ
- `attendance` một dòng mỗi trẻ mỗi ngày **mỗi buổi** (UNIQUE `child_id, day, session`): trạng thái, giờ đến + người
  nhận + **nguồn** (`school` cô đón tại trường, `bus` xe đón, `parent` phụ huynh đưa tới) + người đưa; giờ về + người
  giao + **cách về** (`guardian` giao người đón, `school` đưa về trường, `bus` lên xe về nhà) + người đón (chụp tên,
  quan hệ lúc giao), số phút muộn, **theo lịch** hay phát sinh, **buổi bù cho ngày** (`makeup_of`).
- Trạng thái trong buổi: `present` đang ở trung tâm · `out` đã về · `notice` nghỉ có báo · `absent` nghỉ không báo ·
  `pending` chưa đến (chỉ trẻ có buổi đó theo lịch).
- **BR-07** Không điểm danh ngày chưa tới; trẻ không thuộc nhóm nào ngày đó, đang bảo lưu, hoặc buổi không thuộc nhóm
  của trẻ: chặn.
- **BR-08** Trẻ đã đến buổi đó thì không đánh nghỉ; đã đánh nghỉ mà trẻ tới vẫn bấm Đến được.
- **BR-09** **Chỉ giao trẻ cho người trong danh sách** của chính trẻ đó, đang ủy quyền, còn hạn. Người khác: chặn
  (`PICKUP_NOT_AUTHORIZED`) **và vẫn ghi nhật ký** `pickup.denied`. Áp dụng cả khi xuống xe về nhà (BR-44).
- **BR-10** Đón muộn: buổi chiều / cả ngày giao cho người đón sau *giờ đón muộn nhất + ân hạn* tính phí theo khối phút
  (làm tròn lên) × phí mỗi khối, thành khoản `late` vào kỳ tháng sau. Đưa về trường, xe đưa về: không tính phí muộn.
- **BR-11** Hủy lượt điểm danh (quyền `attendance.undo`, có lý do) hủy luôn phí đón muộn; lượt đã gắn chuyến xe phải
  hủy ở chuyến trước.
- **BR-12** Báo nghỉ `leaves` từ – đến có lý do, nguồn báo; không trùng đợt đang mở; hủy báo nghỉ có lý do.
- **BR-13** Báo **trước giờ chốt suất ăn** của ngày nghỉ đầu tiên = nghỉ có báo (được hoàn tiền ăn, được học bù); báo
  muộn hơn: ngày đó như nghỉ không báo, các ngày sau trong đợt vẫn có báo.
- **BR-37** Đưa về trường chỉ cho buổi trưa; buổi chiều / cả ngày phải giao người đón hoặc lên xe về nhà.
- **BR-38** Buổi phát sinh (trẻ đến vào ngày / buổi không theo lịch) vẫn điểm danh được, ghi `scheduled = 0`.

## 7. Học bù, nghỉ bù (gói tháng)
- **BR-39** Mỗi buổi theo lịch của trẻ gói tháng mà nghỉ có báo kịp giờ chốt sinh **một buổi bù** cùng loại buổi, dùng
  trong *số ngày hiệu lực* (cài đặt, mặc định 30; 0 = tắt học bù).
- **BR-40** Buổi phát sinh của trẻ gói tháng tự dùng buổi bù cũ nhất còn hạn cùng loại (`makeup_of = ngày|buổi`); một
  buổi bù chỉ dùng một lần; hủy lượt điểm danh trả lại buổi bù. Không còn buổi bù: buổi phát sinh tính giá một buổi.

## 8. Suất ăn, thực đơn, dị ứng
- Suất trưa cho buổi `lunch` và `full`; suất xế cho buổi `afternoon` và `full`.
- **BR-14** Số suất của một bữa = trẻ đã đến buổi tương ứng + trẻ có buổi đó theo lịch, chưa đến, chưa báo nghỉ
  (bếp nấu dư thay vì thiếu); theo nhóm.
- **BR-15** Thực đơn tuần (`menu_items`: ngày, bữa trưa / xế, món, chất gây dị ứng); lưu thay cả tuần.
- **BR-16** Cảnh báo dị ứng: đối chiếu nhãn dị ứng của trẻ ăn hôm đó với món (không dấu, không phân biệt hoa thường).

## 9. Tuyến xe đưa đón
- `bus_routes` **tuyến / chuyến mẫu**: cơ sở, tên, **chiều** (`to_center` đón ở trường về trung tâm, `to_school` đưa
  về trường sau buổi trưa, `to_home` đưa về nhà), **buổi phục vụ**, giờ xe chạy, biển số, tài xế + SĐT, phụ xe (nhân sự),
  sức chứa. `bus_stops` điểm đón / trả theo thứ tự, giờ dự kiến. `bus_riders` trẻ đi tuyến ở điểm nào.
- `trips` chuyến trong ngày của một tuyến (`open` → `done`); `trip_riders` danh sách trẻ trên chuyến: `waiting` chờ ·
  `boarded` đã lên xe · `alighted` đã xuống · `missed` không có ở điểm đón · `returned` không giao được, đưa về trung tâm.
- **BR-41** Gán trẻ vào tuyến: điểm đón thuộc tuyến; trẻ đang học; tuyến không vượt sức chứa; mỗi trẻ một tuyến cho mỗi
  chiều + buổi.
- **BR-42** Lập chuyến trong ngày (chạy lại không trùng): danh sách = trẻ của tuyến có buổi đó theo lịch hôm nay, trừ
  trẻ báo nghỉ có báo, bảo lưu. Lập lại thêm trẻ mới gán, không xóa trẻ đã xác nhận.
- **BR-43** Xác nhận lên / xuống theo thứ tự: chỉ xuống sau khi lên. Chiều `to_center`: xuống xe ở trung tâm = điểm
  danh đến buổi (nguồn `bus`). Chiều `to_school` / `to_home`: lên xe = trẻ rời trung tâm (cách về `school` / `bus`),
  trẻ phải đang có mặt buổi đó.
- **BR-44** Xuống xe chiều `to_home` phải chọn người nhận trong danh sách được ủy quyền (BR-09); không có người hợp lệ
  thì *đưa về trung tâm* (`returned`): trẻ trở lại có mặt, ghi nhật ký, giao sau theo BR-09.
- **BR-45** **Không kết thúc chuyến khi còn trẻ ở trên xe** (`boarded`); trẻ không có ở điểm đón phải ghi lý do
  (`missed`) và hiện cảnh báo trên Tổng quan cho tới khi trẻ được điểm danh hoặc có báo nghỉ.
- **BR-46** Phụ xe chỉ thấy chuyến của tuyến mình (tên, mã, lớp ở trường, điểm đón, dị ứng, người đón có ảnh); không xem
  hồ sơ, sức khỏe, học phí.

## 10. Phí bán trú, miễn giảm, phiếu thu
- `fee_charges` khoản phải thu: `tuition` phí gói tháng · `meal` tiền ăn · `session` phí theo buổi / buổi phát sinh ·
  `service` phụ phí · `late` đón muộn · `meal_refund` hoàn tiền ăn · `tuition_refund` giảm trừ · `adjust` · `credit`.
- **BR-17** Lập phí kỳ P (chạy lại không trùng): gói tháng = phí gói × ngày theo lịch trong P ÷ ngày mở cửa trong P
  (vào giữa tháng, bảo lưu, ít thứ đăng ký); tiền ăn **thu trước** = ngày theo lịch × (tiền ăn trưa nếu có buổi trưa /
  cả ngày + tiền ăn xế nếu có buổi chiều / cả ngày); phụ phí áp mọi trẻ + đăng ký.
- **BR-47** Kỳ P còn tính **phí theo buổi của tháng trước**: trẻ gói theo buổi = số buổi có mặt × giá buổi (đã gồm ăn);
  trẻ gói tháng = buổi phát sinh không dùng buổi bù × giá buổi.
- **BR-18** Quyết toán tháng trước: hoàn tiền ăn ngày nghỉ có báo + ngày bảo lưu (`meal_refund`).
- **BR-19** Giảm trừ phí gói khi số ngày nghỉ có báo ≥ ngưỡng (mặc định tắt), theo %.
- **BR-20** Miễn giảm phí gói (`child_discounts`) theo % hoặc số tiền, từ kỳ – đến kỳ, có lý do.
- **BR-21** Văn phòng / thu ngân miễn giảm quá *mức tối đa* bị chặn; quản lý, chủ không giới hạn.
- **BR-25** Phiếu báo phí: nợ cũ + khoản kỳ này = phải nộp; VietQR đúng số tiền, nội dung `<mã trẻ> BT <yyyymm>`.
- **BR-26** Thu từng phần; công nợ = phải thu − đã thu + đã hoàn.
- **BR-27** Chống gửi trùng: phiếu thu / hoàn mang `clientKey`; gửi lại cùng khóa trả phiếu cũ.
- **BR-28** Hủy phiếu có lý do; ngày đã kiểm két thì không hủy, điều chỉnh bằng phiếu liên kết.
- **BR-29** Hoàn tiền chỉ khi trẻ đang dư, tối đa bằng số dư.

## 11. Sổ liên lạc, học bài, sự cố
- **BR-32** Sổ liên lạc mỗi trẻ mỗi ngày (ăn, nghỉ trưa, **học bài**: xong / chưa xong / không có bài, hoạt động, nhận
  xét), sự cố (giờ, loại, mô tả, xử lý, đã báo phụ huynh) ghi người ghi; giáo viên chỉ ghi cho trẻ nhóm mình.

## 12. Phân quyền, cơ sở, nhật ký
| Vai trò | Được làm |
|---|---|
| Chủ trung tâm `owner` | Mọi việc, tài khoản, cài đặt, mở chốt kỳ lương |
| Quản lý `manager` | Mọi nghiệp vụ trừ tài khoản, cài đặt, chốt kỳ lương |
| Văn phòng `office` | Nhóm, hồ sơ trẻ, người đón, xếp / chuyển / bảo lưu, điểm danh, tuyến xe, chuyến xe, thu phí |
| Kế toán `cashier` | Phí, phiếu thu, công nợ, thu chi — **không xem hồ sơ trẻ** |
| Giáo viên `teacher` | Chỉ nhóm mình: điểm danh, giao trẻ, sổ liên lạc, sự cố, xem suất ăn |
| Bếp `kitchen` | Suất ăn, thực đơn, cảnh báo dị ứng |
| Phụ xe `driver` | Chỉ chuyến của tuyến mình (BR-46) |
- **BR-30** Kiểm quyền ở máy chủ cho từng API (`requirePerm`); giao diện chỉ ẩn bớt nút.
- **BR-31** Tài khoản gắn cơ sở chỉ thấy nhóm, trẻ, tuyến, phiếu của cơ sở đó.
- **BR-33** Báo cáo kỳ: sĩ số, chuyên cần theo buổi, suất trưa / xế đã phục vụ, chi phí thực phẩm mỗi suất, đón muộn,
  chuyến xe (số chuyến, lượt trẻ, lượt vắng ở điểm đón), phải thu theo khoản, thực thu, công nợ; xuất Excel.
- **BR-34** Bảng lương: lương cứng chia theo ngày + thưởng − phạt − tạm ứng; chủ chốt kỳ, mở chốt có lý do.
- Nhật ký `audit_log` ghi người, thời điểm, hành động, đối tượng, dữ liệu kèm.

## 13. Chính sách (Cài đặt › Trung tâm & chính sách)
Ngày mở cửa (mặc định T2–T6), ngày nghỉ lễ, giờ chốt suất ăn (09:30), tỷ lệ hoàn tiền ăn (100 %), giờ đón muộn nhất
(18:00), ân hạn (10 phút), khối phút (15), phí mỗi khối (20.000 đ), số ngày hiệu lực buổi bù (30), ngưỡng giảm trừ
(0 = tắt), % giảm trừ (50), hoàn phí khi thôi (100 %), miễn giảm tối đa không cần quản lý (10 %).

## 14. Kỹ thuật
- Route trong `apps/server/src/http/routes.ts` (`/api/v1/...`), quyền `app/perm.ts`, phạm vi `app/scope.ts`.
- Module: `catalog.ts`, `classes.ts`, `children.ts`, `attendance.ts` (báo nghỉ, điểm danh theo buổi, giao trẻ, buổi bù),
  `transport.ts` (tuyến, điểm, trẻ đi xe, chuyến), `meals.ts`, `fees.ts`, `cash.ts`, `payroll.ts`, `reports.ts`.
- Màn hình: Tổng quan, Điểm danh, Đưa đón, Nhóm, Trẻ, Suất ăn, Phí bán trú, Danh mục, Nhân sự, Thu chi, Tiền lương,
  Báo cáo, Nhật ký, Cài đặt; in phiếu thu (80/58 mm), phiếu báo phí (A5).
- Cập nhật trực tiếp giữa các máy qua SSE (`classes`, `children`, `attendance`, `transport`, `meals`, `fees`…).
