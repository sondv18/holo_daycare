# HOLO Daycare

Phần mềm quản lý **trung tâm bán trú, giữ trẻ sau giờ học** cho học sinh tiểu học và THCS: nhóm theo cấp và buổi (bán trú trưa, giữ chiều, cả ngày hè), hồ sơ trẻ có trường / lớp đang học, gói tháng hoặc theo buổi, **xe đưa đón** (tuyến, điểm đón, danh sách trẻ từng chuyến, xác nhận lên / xuống xe), điểm danh theo buổi, **giao trẻ chỉ cho người được ủy quyền**, phí đón muộn, báo nghỉ, **học bù**, **suất trưa / suất xế theo điểm danh**, thực đơn tuần và cảnh báo dị ứng, sổ liên lạc có mục học bài, **phí gói tháng / theo buổi**, phiếu báo phí có VietQR, công nợ. Chạy trên máy Windows không cần mạng (máy khác trong trung tâm vào qua Wi-Fi) hoặc trên VPS gắn tên miền.

Thuộc bộ HOLO, sao chép từ HOLO Preschool. Giấy phép: GPL-3.0-or-later.

> **Dữ liệu trẻ em là dữ liệu nhạy cảm.** Kế toán, bếp, phụ xe không mở được hồ sơ trẻ; giáo viên chỉ thấy nhóm mình; phụ xe chỉ thấy chuyến của tuyến mình; mỗi lần mở hồ sơ được ghi nhật ký. Trung tâm chịu trách nhiệm xin đồng ý của cha mẹ và bảo vệ dữ liệu: xem [SECURITY.md](SECURITY.md) và [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md).

## Cách trung tâm dùng

```
Đầu năm / đầu hè: Năm học / kỳ → Nhóm theo cấp + buổi → Hồ sơ trẻ (trường, lớp, gói, thứ) + người đón (ảnh)
                  → Xếp nhóm → Tuyến xe, điểm đón, gán trẻ vào tuyến
Mỗi ngày: phụ huynh báo nghỉ trước giờ chốt → 11h phụ xe chạy chuyến đón ở trường (lên xe / vắng / xuống xe = nhận trẻ)
          → bếp xem suất trưa, xế + dị ứng → sau bữa trưa đưa trẻ về trường → chiều nhận trẻ, kèm học bài, sổ liên lạc
          → giao trẻ cho người được ủy quyền hoặc chuyến xe về nhà (giao đúng người, không có người thì đưa về trung tâm)
Cuối tháng: Lập phí tháng (gói tháng thu trước, buổi phát sinh / theo buổi tính tháng trước) → phiếu báo phí VietQR
            → thu từng phần → công nợ → kiểm két, báo cáo, chốt lương
```

Quy tắc nghiệp vụ (mã BR-xx, test đặt tên theo mã): [docs/02-dac-ta.md](docs/02-dac-ta.md). Kế hoạch: [docs/03-ke-hoach.md](docs/03-ke-hoach.md).

## Trạng thái

Bản 0.1.0 (Giai đoạn 1): cơ sở, phòng, năm học / kỳ hè, phụ phí; nhóm theo cấp và buổi; hồ sơ trẻ (trường, lớp, khối, gói, thứ đăng ký) + phụ huynh + người đón có ảnh và hạn ủy quyền; tuyến xe, điểm đón, chuyến hằng ngày, lên / xuống xe, trẻ vắng ở điểm đón, giao trẻ ở điểm trả; điểm danh theo buổi, báo nghỉ, đưa về trường, giao trẻ đúng người, phí đón muộn; buổi phát sinh, học bù; suất trưa / xế, thực đơn tuần, cảnh báo dị ứng; chuyển nhóm, bảo lưu, thôi gửi; phí gói tháng, phí theo buổi, miễn giảm có giới hạn, hoàn tiền ăn, phiếu báo phí VietQR, phiếu thu / hoàn chống gửi trùng, công nợ; sổ liên lạc có học bài, sự cố; thu chi, kiểm két, bảng lương; báo cáo, xuất Excel; nhật ký thao tác; 7 vai trò (chủ trung tâm, quản lý, văn phòng, kế toán, giáo viên, bếp, phụ xe) và phạm vi cơ sở; sao lưu; tiếng Việt / English; bản Windows và bản VPS.

## Chạy khi phát triển

Cần Node 26 và pnpm 10.

```bash
pnpm install
pnpm dev          # máy chủ :48200 (tsx watch) + giao diện Vite :5180
pnpm typecheck && pnpm lint && pnpm test
pnpm build        # apps/web/dist + apps/server/dist/main.cjs
```

Chạy bản đã build:

```bash
DC_WEB_DIR=apps/web/dist node apps/server/dist/main.cjs
```

Mở trình duyệt tại địa chỉ máy chủ in ra, tạo tài khoản chủ trung tâm. Dữ liệu mẫu để thử: `node scripts/seed-demo.mjs http://127.0.0.1:48200` (mật khẩu tài khoản mẫu ghi vào `.devdata/tai-khoan-mau.txt`).

## Cài trên VPS

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/holo_daycare/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Docker + Caddy (HTTPS tự động), sao lưu hằng ngày. Chi tiết: [docs/04-cai-dat-vps.md](docs/04-cai-dat-vps.md).

## Biến môi trường

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `DC_DATA_DIR` | Thư mục dữ liệu (`daycare.db`, `secret.key`, log) | `%LOCALAPPDATA%\DaycareHoloAI\data` hoặc `~/.local/share/DaycareHoloAI/data` |
| `DC_PORT` | Cổng | 48200 (chế độ máy tự tìm cổng trống) |
| `DC_WEB_DIR` | Thư mục giao diện đã build | — |
| `DC_SECRET` | Chuỗi bí mật để mã hóa thông tin nhạy cảm (nên đặt trên VPS); nếu trống tự sinh `secret.key` | — |
| `DC_MODE` | `desktop` hoặc `server` (VPS) | desktop |
| `DC_PUBLIC_HOSTS` | Tên miền được phép (chế độ server) | — |
| `DC_SETUP_TOKEN` | Mã bắt buộc khi tạo tài khoản chủ trên VPS | sinh ngẫu nhiên, in ra log và file `setup-token.txt` |
| `DC_HOST`, `DC_ALLOW_LAN` | Địa chỉ lắng nghe (server); cho máy khác trong LAN truy cập (desktop) | 127.0.0.1 ở desktop, 0.0.0.0 ở server |
| `DC_SECURE_COOKIE`, `DC_TRUST_PROXY` | Cookie chỉ qua HTTPS; IP proxy tin cậy (sau Caddy/Nginx) | 1; loopback,uniquelocal |
| `DC_BACKUP_DIR`, `DC_BACKUP_KEEP` | Thư mục sao lưu hằng ngày; số bản giữ lại | `<dữ liệu>/backups`; 14 |

## Cấu trúc

```
apps/server     Fastify 5 + node:sqlite, API /api/v1
apps/web        React 19 + Vite + Tailwind 4 + TanStack Query
packages/shared Kiểu dữ liệu, Zod, vai trò/quyền, bản dịch
tests           Test API bằng vitest
docs            Mô tả, đặc tả, kế hoạch
```

Tài liệu chi tiết: [docs/README.md](docs/README.md).

## Miễn trừ trách nhiệm, điều khoản bổ sung, bảo mật

HOLO Daycare được cung cấp **nguyên trạng, không có bảo hành**. Tác giả chỉ chịu trách nhiệm về bản phát hành chính thức tại kho mã này; **bản do người khác sửa đổi, đóng gói lại hoặc tải từ nguồn khác thuộc trách nhiệm của người sửa đổi, phân phối**, kể cả lỗi bảo mật do họ gây ra.

- [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md): miễn trừ trách nhiệm (tiếng Việt, có tóm tắt tiếng Anh).
- [DIEU-KHOAN-BO-SUNG.md](DIEU-KHOAN-BO-SUNG.md): điều khoản bổ sung theo Điều 7 GPL-3 (bản sửa đổi phải ghi rõ, không dùng tên và thương hiệu HOLO, bồi hoàn).
- [SECURITY.md](SECURITY.md): cơ chế bảo mật và cách báo lỗ hổng (báo riêng, không mở issue công khai).

The additional terms under GPLv3 section 7 in `DIEU-KHOAN-BO-SUNG.md` apply to this program and all modified versions.
