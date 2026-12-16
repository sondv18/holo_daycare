# HOLO Daycare — ghi chú cho Claude

- Phần mềm quản lý **trung tâm bán trú, giữ trẻ sau giờ học** (tiểu học, THCS), sao chép từ HOLO Preschool. Nghiệp vụ
  và mã quy tắc `BR-xx` (BR-01..47) ở `docs/02-dac-ta.md`; test đặt tên theo mã (`tests/daycare.test.ts`).
- Khối lõi:
  - **Nhóm theo cấp + buổi** (`classes.band`, `sessions_json`: `lunch` / `afternoon` / `full`; `full` không đi chung) —
    `app/classes.ts`; xếp nhóm, chuyển, bảo lưu, thôi gửi (`class_members`, `child_pauses`) — `app/children.ts`.
  - **Hồ sơ trẻ + người đón** (`children` có `school_name`, `school_class`, `grade`, `plan` month / session,
    `plan_days_json` thứ 1..7; `guardians`) — `app/children.ts`.
  - **Điểm danh theo buổi** (`attendance` một dòng / trẻ / ngày / buổi; `scheduled`, `makeup_of` 'ngày|buổi',
    `in_source`, `out_mode` guardian / school / bus), báo nghỉ, học bù, giao trẻ — `app/attendance.ts`; suất trưa / xế —
    `app/meals.ts`.
  - **Đưa đón** (`bus_routes`, `bus_stops`, `bus_riders`, `trips`, `trip_riders`) — `app/transport.ts`. Xuống xe chuyến
    `to_center` = nhận vào buổi; lên xe chuyến `to_school` / `to_home` = rời trung tâm; xuống xe chuyến về nhà phải qua
    kiểm người đón (`assertPickup`), không có thì `return` về trung tâm.
  - **Phí** (`fee_charges` phải thu, `fee_payments` thu / hoàn; công nợ = phải thu − thu + hoàn) — `app/fees.ts`. Gói
    tháng thu trước theo ngày đăng ký; kind `session` (BR-47) tính tháng trước.
- **Dữ liệu trẻ em là dữ liệu nhạy cảm**: mọi API kiểm quyền ở máy chủ; kế toán, bếp, phụ xe không xem hồ sơ trẻ; giáo
  viên chỉ nhóm mình (`classScope` trong `app/scope.ts`); phụ xe chỉ tuyến có `assistant_id` = nhân sự của mình
  (`canSeeRoute`); mở hồ sơ ghi `child.view`; giao trẻ sai người ghi `pickup.denied`.
- Ngày lưu `YYYY-MM-DD` theo múi giờ của trung tâm; giờ chốt `HH:MM`; mốc thời gian khác lưu ms UTC. Tiền số nguyên đồng.
  Test không phụ thuộc múi giờ máy: chạy `TZ=UTC pnpm test`.
- Monorepo pnpm: `apps/server` (Fastify 5 + node:sqlite), `apps/web` (React 19 + Vite + Tailwind 4), `packages/shared`
  (`@daycare/shared`, nghiệp vụ ở `daycare.ts`).
- Tên kỹ thuật `DaycareHoloAI`; tiền tố biến `DC_`; cổng 48200; localStorage `dc.`; cookie `dcsid`;
  repo `sondv18/holo_daycare`.
- Node 26 portable trên máy dev: `export PATH="/d/ai_code/pos_local/.tools/node:$PATH"` (dùng `pnpm exec`, không `npx`).
- Trước khi commit: `pnpm typecheck && pnpm lint && TZ=UTC pnpm test && pnpm build`.
- Giao diện tiếng Việt qua `t()`; câu mới phải có bản tiếng Anh: `node scripts/i18n.mjs missing thieu.json` rồi
  `node scripts/i18n.mjs merge thieu.json "Nhóm"`. Thông báo lỗi máy chủ dịch qua `tMsg` (mẫu `{x}`). Không bọc tiếng
  Việt trong dấu nháy kép trang trí; không font-weight 800 (dùng 700).
- Mọi route API trong `apps/server/src/http/routes.ts`; kiểm quyền `requirePerm` (`app/perm.ts`) theo
  `packages/shared/src/roles.ts`; phạm vi cơ sở qua `app/scope.ts`. Thông báo đổi dữ liệu: `ctx.notify(kind)` →
  `apps/web/src/lib/live.ts`.
- Migration chỉ thêm mới sau khi phát hành. Máy chủ đọc `index.html` một lần lúc khởi động.
- Giấy phép & miễn trừ bắt buộc (MIEN-TRU-TRACH-NHIEM / DIEU-KHOAN-BO-SUNG / SECURITY + ô đồng ý ở Thiết lập
  lần đầu). Không nhúng khóa / mật khẩu mặc định vào mã.
- Dữ liệu mẫu để thử: `node scripts/seed-demo.mjs <địa-chỉ>` (tạo qua API; mật khẩu ngẫu nhiên ghi vào
  `.devdata/tai-khoan-mau.txt`, không in ra màn hình).
