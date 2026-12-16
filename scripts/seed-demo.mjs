// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ liệu mẫu để thử phần mềm, tạo qua API như người dùng thật (không ghi thẳng vào DB).
//   node scripts/seed-demo.mjs http://127.0.0.1:48200 [tệp-tài-khoản]
// Máy chủ chưa thiết lập: script tạo tài khoản chủ (tên DC_SEED_USER, mặc định chutrungtam; mật khẩu DC_SEED_PASS, trống thì ngẫu nhiên).
// Đã thiết lập: đặt DC_SEED_USER và DC_SEED_PASS là tài khoản chủ.
// Mật khẩu các tài khoản mẫu chỉ ghi vào tệp (mặc định .devdata/tai-khoan-mau.txt), không in ra màn hình.
// CHỈ DÙNG ĐỂ THỬ: đừng chạy trên dữ liệu thật của trung tâm. Tên, ảnh trẻ trong dữ liệu mẫu đều là giả.
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:48200').replace(/\/$/, '');
const outFile = resolve(process.argv[3] || '.devdata/tai-khoan-mau.txt');
const API = `${base}/api/v1`;
const pw = () => randomBytes(9).toString('base64url');

let cookie = '';
let csrf = '';
async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrf, origin: base },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text}`);
  const sc = res.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  return data;
}
const get = (p) => call('GET', p);
const post = (p, b) => call('POST', p, b ?? {});
const put = (p, b) => call('PUT', p, b ?? {});
const key = () => randomBytes(12).toString('hex');

const accounts = [];
const saveAccounts = () => {
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(
    outFile,
    `Tài khoản mẫu HOLO Daycare (${base}) — CHỈ ĐỂ THỬ, xóa tệp này sau khi dùng.\n\n` + accounts.map(([n, u, p]) => `${n}\n  tên đăng nhập: ${u}\n  mật khẩu: ${p}\n`).join('\n'),
    { mode: 0o600 },
  );
};
const status = await get('/setup/status');
let ownerUser = process.env.DC_SEED_USER;
let ownerPass = process.env.DC_SEED_PASS;
if (!status.setup) {
  ownerUser = ownerUser || 'chutrungtam';
  ownerPass = ownerPass || pw();
  await post('/setup', { fullName: 'Chủ trung tâm (mẫu)', username: ownerUser, password: ownerPass, setupToken: process.env.DC_SETUP_TOKEN });
  accounts.push(['Chủ trung tâm', ownerUser, ownerPass]);
  saveAccounts();
} else if (!ownerUser || !ownerPass) {
  console.error('Máy chủ đã thiết lập: đặt DC_SEED_USER và DC_SEED_PASS (tài khoản chủ) rồi chạy lại.');
  process.exit(1);
}
const me = await post('/auth/login', { username: ownerUser, password: ownerPass });
csrf = me.csrfToken;
const { day: today } = await get('/today');
const addDays = (d, n) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

const isoWd = (d) => ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7) + 1; // 1 = thứ Hai … 7 = Chủ nhật

// ---------- trung tâm, phòng, năm học, phụ phí
await put('/shop', { ...(await get('/shop')), name: 'Trung tâm bán trú HOLO (mẫu)', address: '12 Nguyễn Trãi, Thanh Xuân, Hà Nội', phone: '0243 555 0101' });
const [branch] = await get('/branches');
const rooms = {};
for (const name of ['Phòng Ong Vàng', 'Phòng Sơn Ca', 'Phòng Họa Mi']) rooms[name] = (await post('/rooms', { branchId: branch.id, name, capacity: 30, active: true })).id;
const y = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 8 ? 1 : 0);
const year = await post('/school-years', { name: `${y}-${y + 1}`, fromDay: `${y}-08-15`, toDay: `${y + 1}-05-31`, active: true });
const svc = async (name, kind, amount, applyAll) => (await post('/services', { name, kind, amount, cycle: 'month', applyAll, active: true })).id;
await svc('Vở, đồ dùng học tập', 'supply', 100_000, true);
const sBus = await svc('Xe đưa đón', 'bus', 600_000, false);
const sEng = await svc('Tiếng Anh giao tiếp buổi chiều', 'extra', 300_000, false);

// ---------- nhân sự + tài khoản
const user = async (username, fullName, role) => {
  const password = pw();
  const u = await post('/users', { username, fullName, role, branchId: null, password, active: true });
  accounts.push([fullName, username, password]);
  saveAccounts();
  return u.id;
};
const staff = async (name, phone, isTeacher, userId = null) => (await post('/staff', { name, phone, userId, isTeacher, sort: 0, active: true })).id;
const tLan = await staff('Cô Nguyễn Thu Lan', '0912000111', true, await user('colan', 'Cô Nguyễn Thu Lan', 'teacher'));
const tHa = await staff('Cô Trần Minh Hà', '0912000222', true);
const tMai = await staff('Thầy Lê Văn Mạnh', '0912000333', true);
const aBinh = await staff('Cô Đỗ Thị Bình', '0912000555', true);
await staff('Vũ Thu Trang', '0912000666', false, await user('vanphong', 'Vũ Thu Trang', 'office'));
await staff('Lê Văn Nam', '0912000777', false, await user('ketoan', 'Lê Văn Nam', 'cashier'));
await staff('Bà Hoàng Thị Tư', '0912000888', false, await user('bep', 'Bà Hoàng Thị Tư (bếp)', 'kitchen'));
const xTai = await staff('Chú Phan Văn Tài', '0912000999', false, await user('phuxe', 'Chú Phan Văn Tài (phụ xe)', 'driver'));

// ---------- nhóm bán trú theo cấp và buổi
const cls = async (code, name, band, sessions, room, teacherId, assistantId, capacity, tuition, sessionPrice, mealPrice, snackPrice) =>
  (await post('/classes', { code, name, schoolYearId: year.id, branchId: branch.id, roomId: rooms[room], band, sessions, teacherId, assistantId, capacity, tuition, sessionPrice, mealPrice, snackPrice, active: true, note: '' })).id;
const gTH1 = await cls('TH-12', 'Tiểu học lớp 1–2', 'primary', ['lunch', 'afternoon'], 'Phòng Ong Vàng', tLan, aBinh, 20, 2_400_000, 130_000, 35_000, 15_000);
const gTH2 = await cls('TH-345', 'Tiểu học lớp 3–5', 'primary', ['lunch', 'afternoon'], 'Phòng Sơn Ca', tHa, null, 25, 2_200_000, 120_000, 35_000, 15_000);
const gCS = await cls('THCS', 'THCS kèm học chiều', 'secondary', ['afternoon'], 'Phòng Họa Mi', tMai, null, 20, 1_600_000, 100_000, 0, 20_000);

// ---------- trẻ, phụ huynh, người đón (tên giả)
const yearsAgo = (n, m = 0) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - n * 12 - m);
  return d.toISOString().slice(0, 10);
};
const KD = 'TH Kim Đồng';
const TQT = 'TH Trần Quốc Toản';
const NSL = 'THCS Ngô Sĩ Liên';
const ALL = [1, 2, 3, 4, 5];
// tên, tên gọi, giới, sinh, trường, lớp, khối, nhóm, gói, thứ, dị ứng, ghi chú dị ứng
const kids = [
  ['Nguyễn Minh An', 'Bin', 'm', yearsAgo(6, 3), KD, '1A', 1, gTH1, 'month', ALL, ['sữa bò'], 'Dị ứng đạm sữa bò'],
  ['Trần Bảo Ngọc', 'Na', 'f', yearsAgo(7, 6), KD, '2B', 2, gTH1, 'month', ALL, [], ''],
  ['Lê Gia Huy', 'Tôm', 'm', yearsAgo(6, 1), TQT, '1C', 1, gTH1, 'month', [1, 3, 5], [], ''],
  ['Phạm Khánh Linh', 'Mít', 'f', yearsAgo(7, 4), KD, '2A', 2, gTH1, 'session', [2, 4], ['trứng'], ''],
  ['Hoàng Đức Minh', 'Sóc', 'm', yearsAgo(8, 7), KD, '3A', 3, gTH2, 'month', ALL, [], ''],
  ['Vũ Thảo Vy', 'Bông', 'f', yearsAgo(9, 2), TQT, '4D', 4, gTH2, 'month', ALL, [], ''],
  ['Đặng Quốc Bảo', 'Bơ', 'm', yearsAgo(10, 9), KD, '5B', 5, gTH2, 'month', ALL, ['đậu phộng'], 'Phản ứng nặng, có thuốc ở phòng y tế'],
  ['Bùi Ngọc Hân', 'Kem', 'f', yearsAgo(8, 5), TQT, '3C', 3, gTH2, 'session', [1, 3], [], ''],
  ['Đỗ Tuấn Kiệt', 'Gấu', 'm', yearsAgo(9, 2), KD, '4A', 4, gTH2, 'month', ALL, ['tôm', 'cua'], ''],
  ['Ngô Phương Anh', 'Cún', 'f', yearsAgo(12, 8), NSL, '6A2', 6, gCS, 'month', ALL, [], ''],
  ['Dương Hải Đăng', 'Bi', 'm', yearsAgo(13, 1), NSL, '7A1', 7, gCS, 'month', ALL, [], ''],
  ['Lý Thu Trang', 'Nấm', 'f', yearsAgo(14, 3), NSL, '8A3', 8, gCS, 'month', [2, 4, 6].filter((d) => d <= 5), [], ''],
  ['Trịnh Gia Bảo', 'Su', 'm', yearsAgo(11, 6), NSL, '6A1', 6, gCS, 'session', [1, 2, 3, 4, 5], ['sữa bò'], ''],
  ['Tạ Bảo Châu', 'Mèo', 'f', yearsAgo(7, 0), TQT, '2C', 2, null, 'month', ALL, [], ''],
];
const monthStart = today.slice(0, 8) + '01';
const prevMonth = (() => {
  const d = new Date(`${monthStart}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
})();
const C = [];
const MOMS = ['Thu Hà', 'Ngọc Lan', 'Minh Thư', 'Thanh Hương', 'Bích Ngọc', 'Thu Trang', 'Mai Anh', 'Hồng Nhung', 'Phương Thảo', 'Kim Oanh', 'Diệu Linh', 'Thanh Tâm', 'Hải Yến', 'Quỳnh Như'];
const DADS = ['Văn Hùng', 'Minh Tuấn', 'Quốc Huy', 'Đức Anh', 'Văn Nam', 'Hoàng Long', 'Thành Trung', 'Mạnh Cường', 'Văn Dũng', 'Quang Vinh', 'Hữu Phước', 'Trọng Nghĩa', 'Tiến Đạt', 'Công Sơn'];
let n = 0;
for (const [name, nickname, gender, birthDay, schoolName, schoolClass, grade, classId, plan, planDays, allergies, allergyNote] of kids) {
  n++;
  const last = name.split(' ')[0];
  const c = await post('/children', { name, nickname, gender, birthDay, branchId: branch.id, schoolName, schoolClass, grade, plan, planDays, address: `${n} ngõ ${10 + n} Nguyễn Trãi, Hà Nội`, allergies, allergyNote, healthNote: '', note: '', photo: null });
  const phone = (k) => `09${String(10 + n).padStart(2, '0')}00000${k}`;
  const g = await post(`/children/${c.id}/guardians`, { name: `Trần ${MOMS[n - 1]}`, relation: 'Mẹ', phone: phone(1), isPrimary: true, canPickup: true, idNote: '', validUntil: '', note: '', photo: null, active: true });
  await post(`/children/${c.id}/guardians`, { name: `${last} ${DADS[n - 1]}`, relation: 'Bố', phone: phone(2), isPrimary: false, canPickup: true, idNote: '', validUntil: '', note: '', photo: null, active: true });
  if (n === 4) await post(`/children/${c.id}/guardians`, { name: 'Nguyễn Văn Ông', relation: 'Ông nội', phone: phone(3), isPrimary: false, canPickup: true, idNote: 'CCCD đuôi 4821', validUntil: addDays(today, 30), note: '', photo: null, active: true });
  if (n === 5) await post(`/children/${c.id}/guardians`, { name: 'Trần Văn Chú', relation: 'Chú', phone: phone(4), isPrimary: false, canPickup: false, idNote: '', validUntil: '', note: 'Gia đình yêu cầu không giao trẻ', photo: null, active: true });
  if (classId) await post(`/children/${c.id}/place`, { classId, fromDay: `${prevMonth}-01` });
  C.push({ id: c.id, classId, guardianId: g.id, planDays, sessions: classId === gCS ? ['afternoon'] : classId ? ['lunch', 'afternoon'] : [] });
}

// ---------- tuyến xe: đón ở trường Kim Đồng buổi trưa, đưa về trường, đưa về nhà buổi chiều
const route = async (name, direction, session, departAt, stops, capacity = 16) =>
  post('/routes', { branchId: branch.id, name, direction, session, departAt, capacity, stops, vehicle: '29B-123.45', driverName: 'Bác Nguyễn Văn Ba', driverPhone: '0988000111', assistantId: xTai, active: true });
const rKD = await route('Đón TH Kim Đồng trưa', 'to_center', 'lunch', '11:15', [{ name: 'TH Kim Đồng cổng chính', time: '11:20' }]);
const rKDv = await route('Đưa về TH Kim Đồng', 'to_school', 'lunch', '13:20', [{ name: 'TH Kim Đồng cổng chính', time: '13:30' }]);
const rHome = await route('Đưa về nhà khu Nguyễn Trãi', 'to_home', 'afternoon', '17:20', [
  { name: 'Chung cư 25 Nguyễn Trãi', time: '17:30' },
  { name: 'Ngõ 41 Thái Hà', time: '17:40' },
]);
for (const i of [0, 1, 3, 4, 6, 8]) {
  await post(`/routes/${rKD.id}/riders`, { childId: C[i].id, stopId: rKD.stops[0].id });
  await post(`/routes/${rKDv.id}/riders`, { childId: C[i].id, stopId: rKDv.stops[0].id });
}
for (const [k, i] of [0, 4, 9, 10].entries()) await post(`/routes/${rHome.id}/riders`, { childId: C[i].id, stopId: rHome.stops[k % 2].id });

// ---------- phụ phí đăng ký, miễn giảm
for (const i of [0, 1, 4, 6, 8]) await post(`/fees/children/${C[i].id}/services`, { serviceId: sBus, fromPeriod: prevMonth, toPeriod: '' });
for (const i of [5, 9, 10]) await post(`/fees/children/${C[i].id}/services`, { serviceId: sEng, fromPeriod: prevMonth, toPeriod: '' });
await post('/fees/discounts', { childId: C[5].id, kind: 'percent', value: 10, reason: 'Con thứ hai cùng gửi tại trung tâm', fromPeriod: prevMonth, toPeriod: '' });

// ---------- thực đơn tuần này: bữa trưa, bữa xế (có ghi chất gây dị ứng)
const monday = (() => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
})();
const dishes = [
  [['Cơm, canh tôm bí đỏ, thịt kho trứng', ['tôm', 'trứng']], ['Sữa chua, chuối', ['sữa bò']]],
  [['Cơm, cá basa sốt cà, canh rau ngót', ['cá']], ['Bánh flan', ['trứng', 'sữa bò']]],
  [['Cơm, thịt gà rim, canh cua mồng tơi', ['cua']], ['Chè đậu xanh', []]],
  [['Cơm, đậu phụ sốt thịt, canh bí xanh', ['đậu nành']], ['Sữa tươi, bánh quy', ['sữa bò']]],
  [['Cơm, thịt bò xào, canh khoai tây', []], ['Bánh đậu phộng', ['đậu phộng']]],
];
const items = [];
dishes.forEach((day, i) => ['lunch', 'snack'].forEach((slot, j) => items.push({ day: addDays(monday, i), slot, dish: day[j][0], allergens: day[j][1] })));
await put('/menu', { from: monday, items });

// ---------- phí bán trú: tháng trước và tháng này, một số phiếu thu
await post('/fees/monthly', { period: prevMonth, classId: null });

// ---------- các ngày đã qua trong tháng: nhận trẻ theo lịch, thỉnh thoảng nghỉ không báo
for (let d = monthStart, k = 0; d < today; d = addDays(d, 1)) {
  const wd = isoWd(d);
  if (wd > 5) continue;
  for (const c of C) {
    if (!c.classId || !c.planDays.includes(wd)) continue;
    for (const session of c.sessions) {
      k++;
      if (k % 13 === 0) await post('/attendance/absent', { childId: c.id, session, day: d, note: '' });
      else await post('/attendance/in', { childId: c.id, session, day: d, source: 'school', broughtBy: '', note: '' });
    }
  }
}
await post('/fees/monthly', { period: today.slice(0, 7), classId: null });
for (const i of [0, 1, 3, 4, 7, 8, 9, 11]) {
  const f = await get(`/fees/children/${C[i].id}`);
  const amount = i % 4 === 0 ? Math.round(f.totals.balance / 2000) * 1000 : f.totals.balance;
  if (amount > 0) await post('/fees/receipts', { clientKey: key(), childId: C[i].id, amount, method: i % 3 === 0 ? 'cash' : 'transfer', note: '' });
}

// ---------- hôm nay: báo nghỉ, chuyến đón trưa, nhận trẻ, sổ liên lạc
const weekday = isoWd(today);
if (weekday <= 5) {
  await post(`/children/${C[2].id}/leaves`, { fromDay: today, toDay: addDays(today, 1), reason: 'Bé bị sốt', source: 'Mẹ gọi điện' });
  // Chuyến đón trưa: phụ xe xác nhận lên xe, một bé vắng ở cổng trường; đến trung tâm xuống xe
  const trip = await post('/trips', { routeId: rKD.id });
  for (const r of trip.riders) {
    if (r.childId === C[8].id) await post(`/trips/${trip.id}/miss`, { childId: r.childId, note: 'Không thấy ở cổng trường, đã gọi mẹ' });
    else await post(`/trips/${trip.id}/board`, { childId: r.childId });
  }
  for (const r of trip.riders) if (r.childId !== C[8].id) await post(`/trips/${trip.id}/alight`, { childId: r.childId });
  await post(`/trips/${trip.id}/finish`);
  for (const [i, c] of C.entries()) {
    if (!c.classId || i === 2 || !c.planDays.includes(weekday) || !c.sessions.includes('lunch')) continue;
    if ([0, 1, 3, 4, 6, 8].includes(i)) continue; // đi xe
    await post('/attendance/in', { childId: c.id, session: 'lunch', source: i % 2 ? 'parent' : 'school', broughtBy: i % 2 ? 'Mẹ' : 'Cô Bình', note: '' });
  }
  await post('/attendance/out', { childId: C[1].id, session: 'lunch', mode: 'school', note: '' });
  await put('/notes', { childId: C[0].id, day: today, meal: 'most', nap: 'good', homework: 'done', hygiene: '', activity: 'Luyện viết chữ, đọc truyện', comment: 'Con làm xong bài Toán và Tiếng Việt, chữ viết tiến bộ.' });
  await post('/incidents', { childId: C[4].id, day: today, time: '12:15', kind: 'Ngã nhẹ', description: 'Bé vấp ngã khi chạy ở sân, trầy đầu gối', action: 'Rửa vết thương, dán băng', parentInformed: true });
}

saveAccounts();
console.log(`Đã tạo dữ liệu mẫu: 3 nhóm, ${C.length} trẻ, 3 tuyến xe, người đón, thực đơn, điểm danh, phí bán trú.`);
console.log(`Tài khoản và mật khẩu ghi ở: ${outFile}`);
