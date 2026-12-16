// SPDX-License-Identifier: GPL-3.0-or-later
// Test nghiệp vụ bán trú theo mã quy tắc trong docs/02-dac-ta.md. Giờ giả lập theo múi giờ của trung tâm
// (Asia/Ho_Chi_Minh, cài ở Thông tin trung tâm) nên không phụ thuộc múi giờ của máy chạy test.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client, makeApp, setupOwner, type TestApp } from './helpers.ts';

/** Giờ địa phương Việt Nam (UTC+7) → ms UTC. */
const at = (day: string, hm: string) => Date.parse(`${day}T${hm}:00+07:00`);
type Any = Record<string, any>;

describe('HOLO Daycare — nghiệp vụ', () => {
  let clock = at('2026-12-01', '07:00');
  let t: TestApp;
  let owner: Client;
  let teacher: Client;
  let office: Client;
  let cashier: Client;
  let kitchen: Client;
  let driver: Client;
  let driver2: Client;
  const id: Record<string, string> = {};
  const PASS = 'matkhau123';

  /** Đồng hồ nhảy xa thì phiên hết hạn: đăng nhập lại mọi tài khoản. */
  const go = async (day: string, hm: string) => {
    clock = at(day, hm);
    await owner.login('owner', 'owner12345');
    for (const [c, u] of [
      [teacher, 'gvlan'],
      [office, 'vanphong'],
      [cashier, 'ketoan'],
      [kitchen, 'bep'],
      [driver, 'phuxe'],
      [driver2, 'phuxe2'],
    ] as const)
      await c.login(u, PASS);
  };
  const child = async (name: string, extra: Record<string, unknown> = {}) => {
    const c = await owner.ok('POST', '/children', { name, gender: 'f', birthDay: '2018-03-01', schoolName: 'TH Kim Đồng', ...extra });
    const g = await owner.ok('POST', `/children/${c.id}/guardians`, { name: `Mẹ ${name}`, relation: 'Mẹ', phone: '0912 345 678', isPrimary: true, canPickup: true });
    id[`${name}.mom`] = g.id;
    return c.id as string;
  };
  const roll = (c: Client, classId: string, session: string, day?: string) => c.ok('GET', `/attendance?classId=${classId}&session=${session}${day ? `&day=${day}` : ''}`);
  const item = (r: Any, childId: string) => r.items.find((i: Any) => i.childId === childId);

  beforeAll(async () => {
    t = await makeApp(() => clock);
    owner = await setupOwner(t.app);
    await owner.ok('PUT', '/shop', { name: 'Bán trú Hoa Sen', timezone: 'Asia/Ho_Chi_Minh', bankBin: '970436', bankAccountNo: '0011223344', bankAccountName: 'BAN TRU HOA SEN' });
    id.branch = (await owner.ok('GET', '/branches'))[0].id;
    id.year = (await owner.ok('POST', '/school-years', { name: '2026-2027', fromDay: '2026-08-15', toDay: '2027-05-31' })).id;
    for (const [u, role] of [
      ['gvlan', 'teacher'],
      ['gvmai', 'teacher'],
      ['vanphong', 'office'],
      ['ketoan', 'cashier'],
      ['bep', 'kitchen'],
      ['phuxe', 'driver'],
      ['phuxe2', 'driver'],
    ] as const)
      id[u] = (await owner.ok('POST', '/users', { username: u, fullName: u, role, password: PASS })).id;
    id.tLan = (await owner.ok('POST', '/staff', { name: 'Cô Lan', userId: id.gvlan })).id;
    id.tMai = (await owner.ok('POST', '/staff', { name: 'Cô Mai', userId: id.gvmai })).id;
    id.sTai = (await owner.ok('POST', '/staff', { name: 'Chú Tài', userId: id.phuxe, isTeacher: false })).id;
    id.sHung = (await owner.ok('POST', '/staff', { name: 'Anh Hùng', userId: id.phuxe2, isTeacher: false })).id;
    const cls = (code: string, band: string, sessions: string[], teacherId: string, capacity: number, extra: Any) =>
      owner.ok('POST', '/classes', { code, name: code, schoolYearId: id.year, branchId: id.branch, band, sessions, teacherId, capacity, ...extra });
    id.A = (await cls('TH-A', 'primary', ['lunch', 'afternoon'], id.tLan, 3, { tuition: 2_300_000, sessionPrice: 120_000, mealPrice: 35_000, snackPrice: 15_000 })).id;
    id.B = (await cls('THCS-1', 'secondary', ['afternoon'], id.tMai, 10, { tuition: 1_500_000, sessionPrice: 90_000, mealPrice: 0, snackPrice: 20_000 })).id;
    id.an = await child('Nguyễn Bảo An', { grade: 3, schoolClass: '3A', allergies: ['Tôm'], allergyNote: 'Nổi mẩn khi ăn tôm' });
    id.binh = await child('Trần Gia Bình', { grade: 2, schoolClass: '2C', plan: 'session', planDays: [2, 4] });
    id.chi = await child('Lê Minh Chi', { grade: 7, schoolClass: '7B', schoolName: 'THCS Ngô Sĩ Liên' });
    id.dung = await child('Phạm Dũng', { grade: 8, schoolClass: '8A', planDays: [1, 3, 5] });
    for (const [c, u] of [
      [(teacher = new Client(t.app)), 'gvlan'],
      [(office = new Client(t.app)), 'vanphong'],
      [(cashier = new Client(t.app)), 'ketoan'],
      [(kitchen = new Client(t.app)), 'bep'],
      [(driver = new Client(t.app)), 'phuxe'],
      [(driver2 = new Client(t.app)), 'phuxe2'],
    ] as const)
      await c.login(u, PASS);
  });
  afterAll(async () => {
    await t.app.close();
  });

  it('BR-01 xếp nhóm chặn khi đủ sĩ số; BR-03 lệch cấp chỉ cảnh báo; BR-35 buổi cả ngày không đi chung', async () => {
    expect((await owner.ok('POST', `/children/${id.an}/place`, { classId: id.A, fromDay: '2026-12-01' })).warning).toBeNull();
    await owner.ok('POST', `/children/${id.binh}/place`, { classId: id.A, fromDay: '2026-12-01' });
    // Dũng học lớp 8 vào nhóm Tiểu học: cảnh báo, vẫn xếp
    const d = await owner.ok('POST', `/children/${id.dung}/place`, { classId: id.A, fromDay: '2026-12-01' });
    expect(d.warning).toContain('lệch cấp');
    const full = await owner.req('POST', `/children/${id.chi}/place`, { classId: id.A, fromDay: '2026-12-01' });
    expect(full.json().code).toBe('CLASS_FULL');
    expect((await owner.ok('POST', `/children/${id.chi}/place`, { classId: id.B, fromDay: '2026-12-01' })).warning).toBeNull();
    const cur = await owner.ok('GET', `/classes/${id.A}`);
    expect(cur.sessions).toEqual(['lunch', 'afternoon']);
    expect((await owner.req('PUT', `/classes/${id.A}`, { ...cur, capacity: 2 })).json().code).toBe('CAPACITY_BELOW');
    expect((await owner.req('PUT', `/classes/${id.A}`, { ...cur, sessions: ['full', 'lunch'] })).statusCode).toBe(422);
  });

  it('BR-04 mã trẻ tự cấp, tìm không dấu theo tên, trường, SĐT phụ huynh', async () => {
    const list = await owner.ok('GET', '/children?q=bao an');
    expect(list.map((c: Any) => c.name)).toEqual(['Nguyễn Bảo An']);
    expect(list[0].code).toMatch(/^TR\d{5}$/);
    expect(list[0]).toMatchObject({ schoolClass: '3A', plan: 'month', sessions: ['lunch', 'afternoon'] });
    expect((await owner.ok('GET', '/children?q=ngo si lien')).map((c: Any) => c.id)).toEqual([id.chi]);
    expect((await owner.ok('GET', '/children?q=0912345678')).length).toBe(4);
  });

  it('BR-05 chỉ người có quyền mới thêm người đón; thay đổi ghi nhật ký', async () => {
    const payload = { name: 'Người lạ', relation: 'Chú', phone: '0900000000', canPickup: true };
    expect((await teacher.req('POST', `/children/${id.an}/guardians`, payload)).statusCode).toBe(403);
    id['an.dad'] = (await office.ok('POST', `/children/${id.an}/guardians`, { name: 'Bố An', relation: 'Bố', phone: '0900111222', canPickup: true })).id;
    id['an.aunt'] = (await office.ok('POST', `/children/${id.an}/guardians`, { name: 'Dì Hoa', relation: 'Dì', canPickup: true, validUntil: '2026-11-30' })).id;
    id['an.grandpa'] = (await office.ok('POST', `/children/${id.an}/guardians`, { name: 'Ông nội', relation: 'Ông', canPickup: false })).id;
    expect((await owner.ok('GET', '/audit?from=2026-11-30&to=2026-12-02&action=guardian.create')).length).toBeGreaterThanOrEqual(3);
  });

  it('BR-06 / BR-30 / BR-46 giáo viên chỉ trẻ nhóm mình; kế toán, bếp, phụ xe không xem hồ sơ; mở hồ sơ ghi nhật ký', async () => {
    const mine = await teacher.ok('GET', '/children');
    expect(mine.map((c: Any) => c.id).sort()).toEqual([id.an, id.binh, id.dung].sort());
    expect(mine[0].balance).toBeNull();
    expect((await teacher.req('GET', `/children/${id.chi}`)).statusCode).toBe(403);
    expect((await teacher.req('GET', `/classes/${id.B}`)).statusCode).toBe(403);
    expect((await teacher.ok('GET', `/children/${id.an}`)).totals).toBeNull();
    for (const c of [cashier, kitchen, driver]) expect((await c.req('GET', `/children/${id.an}`)).statusCode).toBe(403);
    expect((await driver.req('GET', '/children')).statusCode).toBe(403);
    expect((await driver.req('GET', `/attendance?classId=${id.A}`)).statusCode).toBe(403);
    const log = await owner.ok('GET', '/audit?from=2026-11-30&to=2026-12-02&action=child.view');
    expect(log.some((a: Any) => a.entityId === id.an && a.user === 'gvlan')).toBe(true);
  });

  it('BR-31 tài khoản gắn cơ sở khác không thấy trẻ, tuyến của cơ sở này', async () => {
    const b2 = await owner.ok('POST', '/branches', { name: 'Cơ sở 2' });
    await owner.ok('POST', '/users', { username: 'vp2', fullName: 'vp2', role: 'office', password: PASS, branchId: b2.id });
    const vp2 = new Client(t.app);
    await vp2.login('vp2', PASS);
    expect((await vp2.ok('GET', '/children')).filter((c: Any) => [id.an, id.binh].includes(c.id))).toEqual([]);
    expect((await vp2.req('GET', `/children/${id.an}`)).statusCode).toBe(403);
  });

  it('BR-36 / BR-07 / BR-08 điểm danh theo buổi theo lịch; buổi không thuộc nhóm bị chặn', async () => {
    const r = await roll(teacher, id.A, 'lunch');
    expect(r.session).toBe('lunch');
    expect(r.sessions).toEqual(['lunch', 'afternoon']);
    // 01/12 là thứ Ba: Bình (T3, T5) có lịch; Dũng (T2, T4, T6) không có lịch
    expect(item(r, id.binh)).toMatchObject({ scheduled: true, state: 'pending', schoolClass: '2C' });
    expect(item(r, id.dung)).toMatchObject({ scheduled: false });
    expect(r.counts.total).toBe(2);
    expect((await teacher.req('POST', '/attendance/in', { childId: id.an, session: 'lunch', day: '2026-12-02' })).statusCode).toBe(422);
    expect((await teacher.req('POST', '/attendance/in', { childId: id.chi, session: 'afternoon' })).statusCode).toBe(403);
    expect((await teacher.req('POST', '/attendance/in', { childId: id.an, session: 'full' })).json().code).toBe('SESSION_NOT_IN_CLASS');
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'lunch', source: 'school', broughtBy: 'Cô Lan' });
    await teacher.ok('POST', '/attendance/in', { childId: id.binh, session: 'lunch' });
    expect((await teacher.req('POST', '/attendance/in', { childId: id.an, session: 'lunch' })).json().code).toBe('ALREADY_IN');
    expect((await teacher.req('POST', '/attendance/absent', { childId: id.an, session: 'lunch' })).json().code).toBe('ALREADY_IN');
    expect(item(await roll(teacher, id.A, 'lunch'), id.an)).toMatchObject({ state: 'present', inSource: 'school', broughtBy: 'Cô Lan' });
    // Buổi chiều riêng: An chưa đến
    expect(item(await roll(teacher, id.A, 'afternoon'), id.an).state).toBe('pending');
  });

  it('BR-37 buổi trưa đưa về trường; BR-09 chỉ giao cho người được ủy quyền, còn hạn', async () => {
    await go('2026-12-01', '13:20');
    await teacher.ok('POST', '/attendance/out', { childId: id.an, session: 'lunch', mode: 'school' });
    await teacher.ok('POST', '/attendance/out', { childId: id.binh, session: 'lunch', mode: 'school' });
    expect(item(await roll(teacher, id.A, 'lunch'), id.an)).toMatchObject({ state: 'out', outMode: 'school' });
    await go('2026-12-01', '16:40');
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon' });
    expect((await teacher.req('POST', '/attendance/out', { childId: id.an, session: 'afternoon', mode: 'school' })).statusCode).toBe(422);
    await go('2026-12-01', '17:30');
    const opts = await teacher.ok('GET', `/attendance/pickup/${id.an}`);
    expect(opts.find((o: Any) => o.id === id['an.grandpa']).blocked).toContain('Không được ủy quyền');
    expect(opts.find((o: Any) => o.id === id['an.aunt']).blocked).toContain('hết hạn');
    for (const g of [id['an.grandpa'], id['an.aunt'], id['Trần Gia Bình.mom']]) {
      const r = await teacher.req('POST', '/attendance/out', { childId: id.an, session: 'afternoon', guardianId: g });
      expect(r.json().code).toBe('PICKUP_NOT_AUTHORIZED');
    }
    expect(await teacher.ok('POST', '/attendance/out', { childId: id.an, session: 'afternoon', guardianId: id['an.dad'] })).toEqual({ lateMinutes: 0, lateFee: 0 });
    expect(item(await roll(teacher, id.A, 'afternoon'), id.an)).toMatchObject({ state: 'out', outMode: 'guardian', pickupName: 'Bố An', pickupRelation: 'Bố' });
    expect((await owner.ok('GET', '/audit?from=2026-11-30&to=2026-12-02&action=pickup.denied')).length).toBe(3);
  });

  it('BR-10 đón muộn tính phí theo khối phút vào kỳ tháng sau; BR-11 hủy lượt hủy luôn phí', async () => {
    await go('2026-12-02', '16:40');
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon' });
    await go('2026-12-02', '18:30'); // muộn 30 phút sau 18:00
    expect(await teacher.ok('POST', '/attendance/out', { childId: id.an, session: 'afternoon', guardianId: id['Nguyễn Bảo An.mom'] })).toEqual({ lateMinutes: 30, lateFee: 40_000 });
    expect((await owner.ok('GET', `/children/${id.an}`)).charges.find((c: Any) => c.kind === 'late')).toMatchObject({ net: 40_000, period: '2027-01', status: 'open' });
    expect((await teacher.req('POST', '/attendance/undo', { childId: id.an, session: 'afternoon', day: '2026-12-02', reason: 'Nhầm' })).statusCode).toBe(403);
    await owner.ok('POST', '/attendance/undo', { childId: id.an, session: 'afternoon', day: '2026-12-02', reason: 'Bấm nhầm giờ về' });
    expect((await owner.ok('GET', `/children/${id.an}`)).charges.find((c: Any) => c.kind === 'late').status).toBe('void');
    await owner.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon', day: '2026-12-02' });
  });

  it('BR-12 / BR-13 báo nghỉ kịp giờ chốt là nghỉ có báo; báo muộn là nghỉ không báo', async () => {
    await go('2026-12-02', '20:00');
    const l = await teacher.ok('POST', `/children/${id.an}/leaves`, { fromDay: '2026-12-03', toDay: '2026-12-04', reason: 'Bé sốt', source: 'Mẹ gọi điện' });
    expect(l.onTime).toBe(true);
    expect((await teacher.req('POST', `/children/${id.an}/leaves`, { fromDay: '2026-12-04', toDay: '2026-12-04', reason: 'x' })).json().code).toBe('LEAVE_OVERLAP');
    await go('2026-12-03', '08:00');
    expect(item(await roll(teacher, id.A, 'lunch'), id.an)).toMatchObject({ state: 'notice', leaveReason: 'Bé sốt' });
    // Báo muộn (sau 09:30) cho ngày 07/12
    await go('2026-12-07', '10:00');
    expect((await teacher.ok('POST', `/children/${id.an}/leaves`, { fromDay: '2026-12-07', toDay: '2026-12-07', reason: 'Ngủ dậy muộn' })).onTime).toBe(false);
    expect(item(await roll(teacher, id.A, 'lunch'), id.an).state).toBe('absent');
  });

  it('BR-14 suất trưa / xế theo lịch và điểm danh; BR-15 thực đơn tuần; BR-16 cảnh báo dị ứng', async () => {
    await go('2026-12-08', '07:00');
    expect((await teacher.req('PUT', '/menu', { from: '2026-12-07', items: [] })).statusCode).toBe(403);
    const menu = await kitchen.ok('PUT', '/menu', {
      from: '2026-12-07',
      items: [
        { day: '2026-12-08', slot: 'lunch', dish: 'Cơm, canh tôm bí đỏ', allergens: [] },
        { day: '2026-12-08', slot: 'snack', dish: 'Sữa chua', allergens: ['sữa'] },
        { day: '2026-12-09', slot: 'lunch', dish: 'Bún bò', allergens: [] },
      ],
    });
    expect(menu).toHaveLength(3);
    expect((await kitchen.req('PUT', '/menu', { from: '2026-12-07', items: [{ day: '2026-12-20', slot: 'lunch', dish: 'X' }] })).statusCode).toBe(422);
    // 08/12 thứ Ba: An, Bình có lịch (trưa + chiều); Dũng không; Chi (nhóm THCS chỉ buổi chiều)
    const m = await kitchen.ok('GET', '/meals?day=2026-12-08');
    expect(m.classes.find((c: Any) => c.classId === id.A)).toMatchObject({ enrolled: 2, lunch: 2, snack: 2 });
    expect(m.classes.find((c: Any) => c.classId === id.B)).toMatchObject({ enrolled: 1, lunch: 0, snack: 1 });
    expect(m).toMatchObject({ totalLunch: 2, totalSnack: 3 });
    expect(m.warnings[0]).toMatchObject({ childName: 'Nguyễn Bảo An', className: 'TH-A' });
    expect(m.warnings[0].dishes).toEqual([{ slot: 'lunch', dish: 'Cơm, canh tôm bí đỏ', allergen: 'Tôm' }]);
    await teacher.ok('POST', `/children/${id.an}/leaves`, { fromDay: '2026-12-08', toDay: '2026-12-08', reason: 'Đi khám' });
    const m2 = await kitchen.ok('GET', '/meals?day=2026-12-08');
    expect(m2.classes.find((c: Any) => c.classId === id.A)).toMatchObject({ notice: 1, lunch: 1, snack: 1 });
    expect(m2.warnings.find((w: Any) => w.childId === id.an)).toBeUndefined();
  });

  it('BR-41 gán trẻ vào tuyến: điểm đón thuộc tuyến, sức chứa, không trùng chiều + buổi', async () => {
    const stop = (name: string, time: string) => ({ name, time });
    const route = (name: string, direction: string, session: string, departAt: string, capacity: number, stops: Any[], assistantId = id.sTai) =>
      office.ok('POST', '/routes', { branchId: id.branch, name, direction, session, departAt, capacity, stops, assistantId, vehicle: '51B-123.45', driverName: 'Bác Ba' });
    expect((await teacher.req('POST', '/routes', { branchId: id.branch, name: 'x', direction: 'to_center', session: 'lunch', departAt: '11:00', capacity: 5, stops: [stop('a', '11:00')] })).statusCode).toBe(403);
    expect((await office.req('POST', '/routes', { branchId: id.branch, name: 'x', direction: 'to_school', session: 'afternoon', departAt: '13:00', capacity: 5, stops: [stop('a', '13:00')] })).statusCode).toBe(422);
    const r1 = await route('Kim Đồng trưa', 'to_center', 'lunch', '11:00', 3, [stop('TH Kim Đồng cổng chính', '11:05')]);
    const r2 = await route('Về trường Kim Đồng', 'to_school', 'lunch', '13:15', 3, [stop('TH Kim Đồng cổng chính', '13:25')]);
    const r3 = await route('Về nhà Chung cư A', 'to_home', 'afternoon', '17:30', 1, [stop('Chung cư A', '17:45')]);
    const r4 = await route('Kim Đồng trưa 2', 'to_center', 'lunch', '11:10', 5, [stop('TH Kim Đồng cổng sau', '11:15')], id.sHung);
    Object.assign(id, { r1: r1.id, r2: r2.id, r3: r3.id, r4: r4.id });
    for (const c of [id.an, id.binh, id.dung]) await office.ok('POST', `/routes/${r1.id}/riders`, { childId: c, stopId: r1.stops[0].id });
    await office.ok('POST', `/routes/${r2.id}/riders`, { childId: id.an, stopId: r2.stops[0].id });
    expect((await office.req('POST', `/routes/${r2.id}/riders`, { childId: id.binh, stopId: r1.stops[0].id })).statusCode).toBe(422);
    expect((await office.req('POST', `/routes/${r4.id}/riders`, { childId: id.an, stopId: r4.stops[0].id })).json().code).toBe('RIDER_DUPLICATE');
    await office.ok('POST', `/routes/${r3.id}/riders`, { childId: id.an, stopId: r3.stops[0].id });
    expect((await office.req('POST', `/routes/${r3.id}/riders`, { childId: id.dung, stopId: r3.stops[0].id })).json().code).toBe('ROUTE_FULL');
    expect((await office.ok('GET', `/children/${id.an}`)).rides.map((r: Any) => r.routeName).sort()).toEqual(['Kim Đồng trưa', 'Về nhà Chung cư A', 'Về trường Kim Đồng']);
  });

  it('BR-42 / BR-43 / BR-45 / BR-46 chuyến đón: danh sách theo lịch, xuống xe = điểm danh đến, không kết thúc khi còn trẻ trên xe', async () => {
    await go('2026-12-09', '10:55');
    // Phụ xe chỉ thấy tuyến mình
    expect((await driver.ok('GET', '/trips')).map((x: Any) => x.route.id).sort()).toEqual([id.r1, id.r2, id.r3].sort());
    expect((await driver2.ok('GET', '/trips')).map((x: Any) => x.route.id)).toEqual([id.r4]);
    expect((await driver2.req('POST', '/trips', { routeId: id.r1 })).statusCode).toBe(403);
    expect((await driver.req('POST', '/trips', { routeId: id.r1, day: '2026-12-10' })).statusCode).toBe(422);
    // 09/12 thứ Tư: Bình (T3, T5) không có lịch
    const trip = await driver.ok('POST', '/trips', { routeId: id.r1 });
    id.trip1 = trip.id;
    expect(trip.riders.map((r: Any) => r.childId).sort()).toEqual([id.an, id.dung].sort());
    expect(trip.riders[0]).not.toHaveProperty('healthNote');
    expect((await driver2.req('GET', `/trips/${trip.id}`)).statusCode).toBe(403);
    expect((await driver.req('POST', `/trips/${trip.id}/alight`, { childId: id.an })).json().code).toBe('RIDER_STATE');
    await driver.ok('POST', `/trips/${trip.id}/board`, { childId: id.an });
    expect((await driver.req('POST', `/trips/${trip.id}/miss`, { childId: id.dung, note: '' })).statusCode).toBe(422);
    await driver.ok('POST', `/trips/${trip.id}/miss`, { childId: id.dung, note: 'Không thấy ở cổng trường, đã gọi mẹ' });
    expect((await driver.req('POST', `/trips/${trip.id}/finish`)).json().code).toBe('CHILD_ON_BUS');
    // Vắng ở điểm đón, chưa điểm danh, chưa báo nghỉ → cảnh báo trên Tổng quan
    expect((await office.ok('GET', '/overview')).transport.missed.map((m: Any) => m.childId)).toEqual([id.dung]);
    await go('2026-12-09', '11:25');
    await driver.ok('POST', `/trips/${trip.id}/alight`, { childId: id.an });
    const done = await driver.ok('POST', `/trips/${trip.id}/finish`);
    expect(done).toMatchObject({ status: 'done', counts: { alighted: 1, missed: 1 } });
    expect((await driver.req('POST', `/trips/${trip.id}/board`, { childId: id.dung })).json().code).toBe('TRIP_DONE');
    expect(item(await roll(teacher, id.A, 'lunch'), id.an)).toMatchObject({ state: 'present', inSource: 'bus', broughtBy: 'Xe Kim Đồng trưa' });
    // BR-11: lượt gắn chuyến xe không hủy ở màn điểm danh
    expect((await owner.req('POST', '/attendance/undo', { childId: id.an, session: 'lunch', day: '2026-12-09', reason: 'x' })).json().code).toBe('ON_TRIP');
    // Mẹ đưa Dũng tới muộn → hết cảnh báo
    await teacher.ok('POST', '/attendance/in', { childId: id.dung, session: 'lunch', source: 'parent', broughtBy: 'Mẹ' });
    expect((await office.ok('GET', '/overview')).transport.missed).toEqual([]);
  });

  it('BR-43 chuyến về trường: lên xe là rời trung tâm', async () => {
    await go('2026-12-09', '13:15');
    const trip = await driver.ok('POST', '/trips', { routeId: id.r2 });
    expect(trip.riders.map((r: Any) => r.childId)).toEqual([id.an]);
    await driver.ok('POST', `/trips/${trip.id}/board`, { childId: id.an });
    expect(item(await roll(teacher, id.A, 'lunch'), id.an)).toMatchObject({ state: 'out', outMode: 'school', pickupName: 'Xe Về trường Kim Đồng' });
    await driver.ok('POST', `/trips/${trip.id}/alight`, { childId: id.an });
    expect((await driver.ok('POST', `/trips/${trip.id}/finish`)).riders[0]).toMatchObject({ state: 'alighted', receiverName: 'Trường' });
  });

  it('BR-44 chuyến về nhà: giao đúng người được ủy quyền; không có người thì đưa về trung tâm', async () => {
    await go('2026-12-09', '16:40');
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon' });
    await go('2026-12-09', '17:30');
    const trip = await driver.ok('POST', '/trips', { routeId: id.r3 });
    await driver.ok('POST', `/trips/${trip.id}/board`, { childId: id.an });
    expect(item(await roll(teacher, id.A, 'afternoon'), id.an)).toMatchObject({ state: 'out', outMode: 'bus' });
    const opts = await driver.ok('GET', `/trips/${trip.id}/pickup/${id.an}`);
    expect(opts.find((o: Any) => o.id === id['an.grandpa']).blocked).toBeTruthy();
    expect((await driver.req('POST', `/trips/${trip.id}/alight`, { childId: id.an, guardianId: id['an.grandpa'] })).json().code).toBe('PICKUP_NOT_AUTHORIZED');
    await driver.ok('POST', `/trips/${trip.id}/return`, { childId: id.an, note: 'Nhà không có ai' });
    expect(item(await roll(teacher, id.A, 'afternoon'), id.an).state).toBe('present');
    await driver.ok('POST', `/trips/${trip.id}/finish`);
    await go('2026-12-09', '17:55');
    expect((await teacher.ok('POST', '/attendance/out', { childId: id.an, session: 'afternoon', guardianId: id['an.dad'] })).lateFee).toBe(0);
    // Hôm sau giao đúng mẹ ở điểm trả
    await go('2026-12-10', '16:40');
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon' });
    await go('2026-12-10', '17:30');
    const t2 = await driver.ok('POST', '/trips', { routeId: id.r3 });
    await driver.ok('POST', `/trips/${t2.id}/board`, { childId: id.an });
    const done = await driver.ok('POST', `/trips/${t2.id}/alight`, { childId: id.an, guardianId: id['Nguyễn Bảo An.mom'] });
    expect(done.riders[0]).toMatchObject({ state: 'alighted', receiverName: 'Mẹ Nguyễn Bảo An (Mẹ)' });
    expect(item(await roll(teacher, id.A, 'afternoon'), id.an)).toMatchObject({ outMode: 'bus', pickupName: 'Mẹ Nguyễn Bảo An' });
  });

  it('BR-38 / BR-39 / BR-40 buổi phát sinh; gói tháng dùng buổi bù cũ nhất còn hạn', async () => {
    await go('2026-12-09', '16:45');
    // Bình (theo buổi) đến thứ Tư: buổi phát sinh, không có buổi bù
    await teacher.ok('POST', '/attendance/in', { childId: id.binh, session: 'afternoon', source: 'parent' });
    expect(item(await roll(teacher, id.A, 'afternoon'), id.binh)).toMatchObject({ scheduled: false, makeupOf: null });
    await go('2026-12-12', '14:00');
    // An nghỉ có báo 03, 04, 08/12 (07/12 báo muộn không tính) → 6 buổi bù
    const before = (await owner.ok('GET', `/children/${id.an}`)).makeups;
    expect(before.map((m: Any) => `${m.day}|${m.session}`)).toEqual([
      '2026-12-03|lunch',
      '2026-12-03|afternoon',
      '2026-12-04|lunch',
      '2026-12-04|afternoon',
      '2026-12-08|lunch',
      '2026-12-08|afternoon',
    ]);
    expect(before[0].expires).toBe('2027-01-02');
    // Thứ Bảy không theo lịch → dùng buổi bù chiều 03/12
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon', day: '2026-12-12' });
    expect(item(await roll(teacher, id.A, 'afternoon', '2026-12-12'), id.an)).toMatchObject({ scheduled: false, makeupOf: '2026-12-03|afternoon' });
    expect((await owner.ok('GET', `/children/${id.an}`)).makeups).toHaveLength(5);
    // Hủy lượt → buổi bù được trả lại
    await owner.ok('POST', '/attendance/undo', { childId: id.an, session: 'afternoon', day: '2026-12-12', reason: 'Nhầm ngày' });
    expect((await owner.ok('GET', `/children/${id.an}`)).makeups).toHaveLength(6);
    await teacher.ok('POST', '/attendance/in', { childId: id.an, session: 'afternoon', day: '2026-12-12' });
    // Hết hạn: sau 30 ngày không còn buổi bù của 03/12
    expect(
      (await owner.ok('GET', `/children/${id.an}`)).makeups.every((m: Any) => m.day !== '2026-12-03' || m.session !== 'afternoon'),
    ).toBe(true);
  });

  it('BR-17 lập phí tháng: gói tháng theo ngày theo lịch, tiền ăn trưa + xế thu trước, phụ phí; không lập trùng', async () => {
    const bus = await owner.ok('POST', '/services', { name: 'Xe đưa đón', kind: 'bus', amount: 500_000 });
    await owner.ok('POST', '/services', { name: 'Đồ dùng học tập', kind: 'supply', amount: 100_000, applyAll: true });
    await cashier.ok('POST', `/fees/children/${id.an}/services`, { serviceId: bus.id, fromPeriod: '2026-12' });
    const g = await cashier.ok('POST', '/fees/monthly', { period: '2026-12' });
    expect(g.children).toBe(4);
    const an = (await cashier.ok('GET', `/fees/children/${id.an}`)).charges;
    // Tháng 12/2026 có 23 ngày mở cửa (T2–T6)
    expect(an.find((c: Any) => c.kind === 'tuition')).toMatchObject({ qty: 23, net: 2_300_000 });
    expect(an.find((c: Any) => c.kind === 'meal')).toMatchObject({ qty: 23, unitPrice: 50_000, net: 1_150_000 });
    expect(an.filter((c: Any) => c.kind === 'service').map((c: Any) => c.net).sort()).toEqual([100_000, 500_000]);
    // Dũng đăng ký T2, T4, T6: 13 / 23 ngày
    const dung = (await cashier.ok('GET', `/fees/children/${id.dung}`)).charges;
    expect(dung.find((c: Any) => c.kind === 'tuition')).toMatchObject({ qty: 13, net: 1_300_000 });
    expect(dung.find((c: Any) => c.kind === 'meal')).toMatchObject({ qty: 13, net: 650_000 });
    // Chi nhóm THCS chỉ buổi chiều: tiền ăn xế 20.000
    expect((await cashier.ok('GET', `/fees/children/${id.chi}`)).charges.find((c: Any) => c.kind === 'meal')).toMatchObject({ unitPrice: 20_000, net: 460_000 });
    // Bình theo buổi: không thu trước
    expect((await cashier.ok('GET', `/fees/children/${id.binh}`)).charges.filter((c: Any) => ['tuition', 'meal'].includes(c.kind))).toEqual([]);
    expect((await cashier.ok('POST', '/fees/monthly', { period: '2026-12' })).created).toBe(0);
  });

  it('BR-20 / BR-21 miễn giảm theo kỳ; vượt mức cần quản lý', async () => {
    expect((await office.req('POST', '/fees/discounts', { childId: id.an, kind: 'percent', value: 20, reason: 'Con thứ hai', fromPeriod: '2027-01' })).statusCode).toBe(403);
    await office.ok('POST', '/fees/discounts', { childId: id.an, kind: 'percent', value: 10, reason: 'Con nhân viên', fromPeriod: '2027-01' });
    expect((await office.req('POST', '/fees/discounts', { childId: id.an, kind: 'percent', value: 5, reason: '' })).statusCode).toBe(422);
  });

  it('BR-18 / BR-19 / BR-47 tháng sau: hoàn tiền ăn ngày nghỉ có báo, phí theo buổi, buổi phát sinh không có buổi bù', async () => {
    const pol = await owner.ok('GET', '/policy');
    await owner.ok('PUT', '/policy', { ...pol, leaveDeductMinDays: 2, leaveDeductPercent: 50 });
    await go('2027-01-04', '07:00');
    await cashier.ok('POST', '/fees/monthly', { period: '2027-01' });
    const ch = (await cashier.ok('GET', `/fees/children/${id.an}`)).charges.filter((c: Any) => c.period === '2027-01');
    // Nghỉ có báo 03, 04, 08/12 (07/12 báo muộn không hoàn)
    expect(ch.find((c: Any) => c.kind === 'meal_refund')).toMatchObject({ qty: 3, net: -150_000 });
    expect(ch.find((c: Any) => c.kind === 'tuition_refund')).toMatchObject({ qty: 3, net: -150_000 });
    // Buổi thứ Bảy đã dùng buổi bù → không tính phí buổi
    expect(ch.find((c: Any) => c.kind === 'session')).toBeUndefined();
    // Miễn giảm 10% phí gói tháng 1 (21 ngày mở cửa, đủ lịch)
    expect(ch.find((c: Any) => c.kind === 'tuition')).toMatchObject({ amount: 2_300_000, discount: 230_000, net: 2_070_000 });
    // Bình theo buổi: tháng 12 có mặt 01/12 trưa + 09/12 chiều = 2 buổi × 120.000
    const binh = (await cashier.ok('GET', `/fees/children/${id.binh}`)).charges.find((c: Any) => c.kind === 'session');
    expect(binh).toMatchObject({ period: '2027-01', qty: 2, unitPrice: 120_000, net: 240_000 });
    expect((await cashier.ok('POST', '/fees/monthly', { period: '2027-01' })).created).toBe(0);
    await owner.ok('PUT', '/policy', pol);
  });

  it('BR-25 phiếu báo phí: nợ cũ + khoản kỳ này, VietQR đúng số phải nộp', async () => {
    const n = await cashier.ok('GET', `/fees/notice/${id.an}?period=2027-01`);
    expect(n.previousBalance).toBe(2_300_000 + 1_150_000 + 100_000 + 500_000);
    expect(n.periodTotal).toBe(n.lines.reduce((a: number, l: Any) => a + l.net, 0));
    expect(n.totalDue).toBe(n.previousBalance + n.periodTotal);
    expect(n.qrPayload).toContain('0011223344');
    expect(n.transferContent).toMatch(/^TR\d{5} BT 202701$/);
  });

  it('BR-26 / BR-27 thu từng phần, gửi trùng không thu hai lần', async () => {
    const before = (await cashier.ok('GET', `/fees/children/${id.an}`)).totals.balance;
    const p1 = await cashier.ok('POST', '/fees/receipts', { clientKey: 'k-an-00000001', childId: id.an, amount: 2_000_000, method: 'cash' });
    const p2 = await cashier.ok('POST', '/fees/receipts', { clientKey: 'k-an-00000001', childId: id.an, amount: 2_000_000, method: 'cash' });
    expect(p2.id).toBe(p1.id);
    expect((await cashier.ok('GET', `/fees/children/${id.an}`)).totals.balance).toBe(before - 2_000_000);
  });

  it('BR-28 phiếu đã kiểm két không hủy được; BR-29 hoàn tiền chỉ khi dư', async () => {
    const p = await cashier.ok('POST', '/fees/receipts', { clientKey: 'k-binh-0000001', childId: id.binh, amount: 100_000 });
    expect((await cashier.req('POST', `/fees/payments/${p.id}/void`, { reason: 'x' })).statusCode).toBe(403);
    await cashier.ok('POST', '/cash/count', { day: '2027-01-04', counted: 2_100_000 });
    expect((await owner.req('POST', `/fees/payments/${p.id}/void`, { reason: 'Thu nhầm' })).json().code).toBe('DAY_CLOSED');
    expect((await owner.req('POST', '/fees/refunds', { clientKey: 'k-ref-0000001', childId: id.binh, amount: 1000, reason: 'x' })).json().code).toBe('NO_CREDIT');
  });

  it('BR-24 bảo lưu: không điểm danh, không lên danh sách xe, không tính phí ngày bảo lưu', async () => {
    await go('2027-01-05', '07:00');
    await office.ok('POST', `/children/${id.dung}/reserve`, { from: '2027-02-01', until: '2027-02-14', reason: 'Về quê' });
    await go('2027-02-03', '10:50'); // thứ Tư
    expect((await roll(teacher, id.A, 'lunch')).items.map((i: Any) => i.childId)).not.toContain(id.dung);
    expect((await teacher.req('POST', '/attendance/in', { childId: id.dung, session: 'lunch' })).json().code).toBe('RESERVED');
    expect((await driver.ok('POST', '/trips', { routeId: id.r1 })).riders.map((r: Any) => r.childId)).toEqual([id.an]);
    await cashier.ok('POST', '/fees/monthly', { period: '2027-02' });
    // Tháng 2/2027: 20 ngày mở cửa; Dũng T2/T4/T6 = 12 ngày, bảo lưu 01–14/2 bớt 6 → 6 ngày
    const t2 = (await cashier.ok('GET', `/fees/children/${id.dung}`)).charges.find((c: Any) => c.kind === 'tuition' && c.period === '2027-02');
    expect(t2).toMatchObject({ qty: 6, net: 690_000 });
    await office.ok('POST', `/children/${id.dung}/resume`, { day: '2027-02-08' });
    expect((await owner.ok('GET', `/children/${id.dung}`)).child.status).toBe('active');
  });

  it('BR-23 chuyển nhóm: kiểm sĩ số nhóm mới, từ ngày chuyển thuộc nhóm mới', async () => {
    await go('2027-02-15', '07:00');
    const r = await office.ok('POST', `/children/${id.dung}/transfer`, { toClassId: id.B, day: '2027-02-15', reason: 'Đúng cấp THCS' });
    expect(r.warning).toBeNull();
    const d = await owner.ok('GET', `/children/${id.dung}`);
    expect(d.members[0]).toMatchObject({ classId: id.B, fromDay: '2027-02-15', toDay: null });
    expect(d.members[1]).toMatchObject({ classId: id.A, toDay: '2027-02-14' });
    expect((await teacher.req('GET', `/children/${id.dung}`)).statusCode).toBe(403);
    // Nhóm THCS không có buổi trưa
    expect((await owner.req('POST', '/attendance/in', { childId: id.dung, session: 'lunch' })).json().code).toBe('SESSION_NOT_IN_CLASS');
  });

  it('BR-22 thôi gửi: ghi có phí gói ngày còn lại × tỷ lệ hoàn, tiền ăn ngày còn lại; gỡ khỏi tuyến xe', async () => {
    await go('2027-02-15', '09:00');
    expect((await office.req('POST', `/children/${id.an}/withdraw`, { day: '2027-02-15', reason: 'Chuyển nhà' })).statusCode).toBe(403);
    const pol = await owner.ok('GET', '/policy');
    await owner.ok('PUT', '/policy', { ...pol, refundPercent: 50 });
    // An tháng 2: 20 ngày, thôi từ 15/02 → còn 10 ngày (15–26/02)
    const r = await owner.ok('POST', `/children/${id.an}/withdraw`, { day: '2027-02-15', reason: 'Chuyển nhà' });
    // phí gói sau miễn giảm 2.070.000 × 10/20 × 50% = 517.500; tiền ăn 10 × 50.000 = 500.000
    expect(r.credit).toBe(1_017_500);
    const d = await owner.ok('GET', `/children/${id.an}`);
    expect(d.child.status).toBe('withdrawn');
    expect(d.rides).toEqual([]);
    expect((await owner.req('POST', `/children/${id.an}/withdraw`, { day: '2027-02-16', reason: 'x' })).json().code).toBe('ALREADY_ENDED');
    await owner.ok('PUT', '/policy', pol);
  });

  it('BR-32 sổ liên lạc có học bài, sự cố ghi người ghi; giáo viên chỉ nhóm mình', async () => {
    await go('2027-02-16', '16:00');
    await teacher.ok('PUT', '/notes', { childId: id.binh, day: '2027-02-16', meal: 'all', nap: 'good', homework: 'partial', comment: 'Còn bài Toán' });
    await teacher.ok('PUT', '/notes', { childId: id.binh, day: '2027-02-16', meal: 'all', nap: 'good', homework: 'done', comment: 'Đã xong bài' });
    expect((await teacher.req('PUT', '/notes', { childId: id.chi, day: '2027-02-16' })).statusCode).toBe(403);
    expect((await teacher.req('PUT', '/notes', { childId: id.binh, day: '2027-02-17' })).statusCode).toBe(422);
    await teacher.ok('POST', '/incidents', { childId: id.binh, day: '2027-02-16', time: '16:15', kind: 'Té ngã', description: 'Trầy đầu gối', action: 'Sát trùng', parentInformed: true });
    const d = await owner.ok('GET', `/children/${id.binh}`);
    expect(d.notes).toHaveLength(1);
    expect(d.notes[0]).toMatchObject({ homework: 'done', comment: 'Đã xong bài', by: 'gvlan' });
    expect(d.incidents[0]).toMatchObject({ kind: 'Té ngã', parentInformed: true });
  });

  it('BR-33 báo cáo: chuyên cần theo buổi, suất trưa / xế, chuyến xe, công nợ; xuất Excel', async () => {
    const r = await owner.ok('GET', '/reports?from=2026-12-01&to=2026-12-31');
    expect(r.attendance.notice).toBe(6);
    expect(r.meals.served).toBe(r.meals.lunch + r.meals.snack);
    expect(r.meals.lunch).toBeGreaterThanOrEqual(3);
    expect(r.transport).toMatchObject({ trips: 4, missed: 1, returned: 1 });
    expect(r.extras).toMatchObject({ extra: 2, makeup: 1 });
    expect(r.debtTotal).toBeGreaterThan(0);
    expect((await teacher.req('GET', '/reports?from=2026-12-01&to=2026-12-31')).statusCode).toBe(403);
    const x = await owner.req('GET', '/reports/export?from=2026-12-01&to=2026-12-31');
    expect(x.statusCode).toBe(200);
    expect(x.headers['content-type']).toContain('spreadsheetml');
  });
});
