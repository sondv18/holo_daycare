// SPDX-License-Identifier: GPL-3.0-or-later
// Tuyến xe đưa đón, điểm đón, trẻ đi tuyến, chuyến trong ngày, xác nhận lên / xuống xe (docs/02-dac-ta.md mục 9:
// BR-41..46). Ngày theo múi giờ trung tâm; mốc lên / xuống lưu ms UTC.
import type { z } from 'zod';
import {
  roleCan,
  riderCan,
  TRIP_RIDER_STATES,
  type AlightInput,
  type Direction,
  type MissInput,
  type RiderDto,
  type RiderInput,
  type RouteDto,
  type RouteInput,
  type Session,
  type TripDto,
  type TripRiderAction,
  type TripRiderDto,
  type TripRiderState,
} from '@daycare/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, conflict, forbidden, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { shopDay } from './shop.ts';
import { assertBranch } from './scope.ts';
import { assertPickup, guardianOptions, busCheckIn, busCheckOut, busHandOver, busReturn, classOn, leaveOn, scheduledOn, sessionsOf } from './attendance.ts';

// ---------- tuyến
const ROUTE_SQL = `SELECT r.*, b.name AS branch_name, s.name AS assistant_name,
  (SELECT COUNT(*) FROM bus_riders x WHERE x.route_id = r.id AND x.removed_at IS NULL) AS riders
  FROM bus_routes r JOIN branches b ON b.id = r.branch_id LEFT JOIN staff s ON s.id = r.assistant_id`;

function stopsOf(ctx: AppContext, routeId: string) {
  return ctx.db
    .all<Row>('SELECT * FROM bus_stops WHERE route_id = ? AND deleted_at IS NULL ORDER BY sort, time', routeId)
    .map((s) => ({ id: s.id as string, name: s.name as string, time: s.time as string, sort: s.sort as number }));
}
function routeDto(ctx: AppContext, r: Row): RouteDto {
  return {
    id: r.id,
    branchId: r.branch_id,
    branchName: r.branch_name,
    name: r.name,
    direction: r.direction,
    session: r.session,
    departAt: r.depart_at,
    vehicle: r.vehicle,
    driverName: r.driver_name,
    driverPhone: r.driver_phone,
    assistantId: r.assistant_id,
    assistantName: r.assistant_name ?? null,
    capacity: r.capacity,
    active: !!r.active,
    stops: stopsOf(ctx, r.id),
    riders: r.riders,
  };
}

/** BR-46: phụ xe chỉ thấy tuyến mình phụ trách; người có `trip.all` thấy mọi tuyến của cơ sở. */
function canSeeRoute(ctx: AppContext, actor: Actor, r: Row): boolean {
  if (actor.branchId && r.branch_id !== actor.branchId) return false;
  if (roleCan(actor.role, 'trip.all') || roleCan(actor.role, 'route.manage')) return true;
  return !!actor.staffId && r.assistant_id === actor.staffId;
}
function loadRoute(ctx: AppContext, actor: Actor, id: string): Row {
  const r = ctx.db.get<Row>('SELECT * FROM bus_routes WHERE id = ?', id);
  if (!r) throw notFound('Tuyến xe');
  if (!canSeeRoute(ctx, actor, r)) throw forbidden('Tuyến xe không do bạn phụ trách');
  return r;
}

export function listRoutes(ctx: AppContext, actor: Actor, all = false): RouteDto[] {
  if (!roleCan(actor.role, 'route.manage')) requirePerm(actor, 'trip.run');
  return ctx.db
    .all<Row>(`${ROUTE_SQL} WHERE (? = 1 OR r.active = 1) ORDER BY r.depart_at, r.name COLLATE NOCASE`, all ? 1 : 0)
    .filter((r) => canSeeRoute(ctx, actor, r))
    .map((r) => routeDto(ctx, r));
}

export function saveRoute(ctx: AppContext, actor: Actor, id: string | null, i: z.infer<typeof RouteInput>): RouteDto {
  requirePerm(actor, 'route.manage');
  assertBranch(actor, i.branchId);
  if (!ctx.db.get('SELECT 1 FROM branches WHERE id = ?', i.branchId)) throw notFound('Cơ sở');
  if (i.assistantId && !ctx.db.get('SELECT 1 FROM staff WHERE id = ?', i.assistantId)) throw notFound('Phụ xe');
  const now = ctx.now();
  const rid = id ?? uuidv7();
  ctx.db.tx(() => {
    if (id) {
      const cur = loadRoute(ctx, actor, id);
      const n = ctx.db.get<Row>('SELECT COUNT(*) AS n FROM bus_riders WHERE route_id = ? AND removed_at IS NULL', id)!.n as number;
      if (i.capacity < n) throw conflict('CAPACITY_BELOW', `Tuyến đang có ${n} trẻ`);
      if ((cur.direction !== i.direction || cur.session !== i.session) && n) throw conflict('ROUTE_HAS_RIDERS', 'Tuyến đã có trẻ, không đổi chiều / buổi');
      ctx.db.run(
        'UPDATE bus_routes SET branch_id=?, name=?, direction=?, session=?, depart_at=?, vehicle=?, driver_name=?, driver_phone=?, assistant_id=?, capacity=?, active=?, updated_at=? WHERE id=?',
        i.branchId,
        i.name,
        i.direction,
        i.session,
        i.departAt,
        i.vehicle,
        i.driverName,
        i.driverPhone,
        i.assistantId,
        i.capacity,
        i.active ? 1 : 0,
        now,
        id,
      );
      // Điểm đón bị bỏ: chặn nếu còn trẻ ở điểm đó
      const keep = new Set(i.stops.map((s) => s.id).filter(Boolean));
      for (const s of ctx.db.all<Row>('SELECT id, name FROM bus_stops WHERE route_id = ? AND deleted_at IS NULL', id)) {
        if (keep.has(s.id)) continue;
        if (ctx.db.get('SELECT 1 FROM bus_riders WHERE stop_id = ? AND removed_at IS NULL', s.id)) throw conflict('STOP_HAS_RIDERS', `Điểm ${s.name} còn trẻ, chuyển trẻ sang điểm khác trước`);
        ctx.db.run('UPDATE bus_stops SET deleted_at = ? WHERE id = ?', now, s.id);
      }
      ctx.audit(actor, 'route.update', 'bus_route', id, { before: cur, after: i });
    } else {
      ctx.db.run(
        `INSERT INTO bus_routes(id, branch_id, name, direction, session, depart_at, vehicle, driver_name, driver_phone, assistant_id, capacity, active, created_by, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        rid,
        i.branchId,
        i.name,
        i.direction,
        i.session,
        i.departAt,
        i.vehicle,
        i.driverName,
        i.driverPhone,
        i.assistantId,
        i.capacity,
        i.active ? 1 : 0,
        actor.userId,
        now,
        now,
      );
      ctx.audit(actor, 'route.create', 'bus_route', rid, i);
    }
    i.stops.forEach((s, n) => {
      if (s.id && ctx.db.get('SELECT 1 FROM bus_stops WHERE id = ? AND route_id = ?', s.id, rid)) ctx.db.run('UPDATE bus_stops SET name = ?, time = ?, sort = ?, deleted_at = NULL WHERE id = ?', s.name, s.time, n, s.id);
      else ctx.db.run('INSERT INTO bus_stops(id, route_id, name, time, sort) VALUES (?,?,?,?,?)', uuidv7(), rid, s.name, s.time, n);
    });
  });
  ctx.notify('transport');
  return routeDto(ctx, ctx.db.get<Row>(`${ROUTE_SQL} WHERE r.id = ?`, rid)!);
}

// ---------- trẻ đi tuyến (BR-41)
const RIDER_SQL = `SELECT x.*, ch.code, ch.name AS child_name, ch.school_name, ch.school_class, s.name AS stop_name, s.time AS stop_time
  FROM bus_riders x JOIN children ch ON ch.id = x.child_id JOIN bus_stops s ON s.id = x.stop_id`;
const riderDto = (r: Row): RiderDto => ({
  id: r.id,
  childId: r.child_id,
  childCode: r.code,
  childName: r.child_name,
  schoolName: r.school_name,
  schoolClass: r.school_class,
  stopId: r.stop_id,
  stopName: r.stop_name,
  stopTime: r.stop_time,
});

export function listRiders(ctx: AppContext, actor: Actor, routeId: string): RiderDto[] {
  requirePerm(actor, 'route.manage');
  loadRoute(ctx, actor, routeId);
  return ctx.db.all<Row>(`${RIDER_SQL} WHERE x.route_id = ? AND x.removed_at IS NULL ORDER BY s.sort, ch.name COLLATE NOCASE`, routeId).map(riderDto);
}

export function addRider(ctx: AppContext, actor: Actor, routeId: string, i: z.infer<typeof RiderInput>): RiderDto[] {
  requirePerm(actor, 'route.manage');
  ctx.db.tx(() => {
    const r = loadRoute(ctx, actor, routeId);
    if (!ctx.db.get('SELECT 1 FROM bus_stops WHERE id = ? AND route_id = ? AND deleted_at IS NULL', i.stopId, routeId)) throw badRequest('Điểm đón không thuộc tuyến này');
    const ch = ctx.db.get<Row>('SELECT * FROM children WHERE id = ?', i.childId);
    if (!ch) throw notFound('Trẻ');
    assertBranch(actor, ch.branch_id);
    if (ch.branch_id && ch.branch_id !== r.branch_id) throw badRequest('Trẻ thuộc cơ sở khác với tuyến');
    if (!['active', 'reserved', 'pending'].includes(ch.status)) throw conflict('NOT_ACTIVE', 'Trẻ không còn gửi ở trung tâm');
    const n = ctx.db.get<Row>('SELECT COUNT(*) AS n FROM bus_riders WHERE route_id = ? AND removed_at IS NULL', routeId)!.n as number;
    if (n >= r.capacity) throw conflict('ROUTE_FULL', `Tuyến ${r.name} đã đủ ${r.capacity} chỗ`);
    const dup = ctx.db.get<Row>(
      `SELECT r.name FROM bus_riders x JOIN bus_routes r ON r.id = x.route_id WHERE x.child_id = ? AND x.removed_at IS NULL AND r.direction = ? AND r.session = ?`,
      i.childId,
      r.direction,
      r.session,
    );
    if (dup) throw conflict('RIDER_DUPLICATE', `Trẻ đã đi tuyến ${dup.name} cùng chiều, cùng buổi`);
    ctx.db.run('INSERT INTO bus_riders(id, route_id, stop_id, child_id, created_by, created_at) VALUES (?,?,?,?,?,?)', uuidv7(), routeId, i.stopId, i.childId, actor.userId, ctx.now());
    ctx.audit(actor, 'route.rider_add', 'bus_route', routeId, i);
  });
  ctx.notify('transport');
  return listRiders(ctx, actor, routeId);
}

export function removeRider(ctx: AppContext, actor: Actor, id: string): void {
  requirePerm(actor, 'route.manage');
  ctx.db.tx(() => {
    const x = ctx.db.get<Row>('SELECT * FROM bus_riders WHERE id = ? AND removed_at IS NULL', id);
    if (!x) throw notFound('Trẻ trên tuyến');
    loadRoute(ctx, actor, x.route_id);
    ctx.db.run('UPDATE bus_riders SET removed_at = ? WHERE id = ?', ctx.now(), id);
    ctx.audit(actor, 'route.rider_remove', 'bus_route', x.route_id, { childId: x.child_id });
  });
  ctx.notify('transport');
}

/** Tuyến trẻ đang đi (hồ sơ trẻ). */
export function ridesOf(ctx: AppContext, childId: string) {
  return ctx.db
    .all<Row>(
      `SELECT x.id, r.id AS route_id, r.name, r.direction, r.session, s.name AS stop_name, s.time AS stop_time FROM bus_riders x
       JOIN bus_routes r ON r.id = x.route_id JOIN bus_stops s ON s.id = x.stop_id WHERE x.child_id = ? AND x.removed_at IS NULL ORDER BY r.depart_at`,
      childId,
    )
    .map((r) => ({ id: r.id as string, routeId: r.route_id as string, routeName: r.name as string, direction: r.direction as Direction, session: r.session as Session, stopName: r.stop_name as string, stopTime: r.stop_time as string }));
}

// ---------- chuyến trong ngày (BR-42..45)
function tripDto(ctx: AppContext, t: Row): TripDto {
  const riders: TripRiderDto[] = ctx.db
    .all<Row>(
      `SELECT tr.*, ch.code, ch.name, ch.school_name, ch.school_class, ch.allergies_json FROM trip_riders tr JOIN children ch ON ch.id = tr.child_id
       WHERE tr.trip_id = ? ORDER BY tr.sort, tr.stop_time, ch.name COLLATE NOCASE`,
      t.id,
    )
    .map((r) => ({
      childId: r.child_id,
      childCode: r.code,
      childName: r.name,
      schoolName: r.school_name,
      schoolClass: r.school_class,
      allergies: JSON.parse(r.allergies_json),
      stopName: r.stop_name,
      stopTime: r.stop_time,
      sort: r.sort,
      state: r.state,
      boardedAt: r.boarded_at,
      alightedAt: r.alighted_at,
      receiverName: r.receiver_name,
      note: r.note,
    }));
  const counts = Object.fromEntries(TRIP_RIDER_STATES.map((s) => [s, 0])) as Record<TripRiderState, number>;
  for (const r of riders) counts[r.state]++;
  return {
    id: t.id,
    routeId: t.route_id,
    routeName: t.route_name,
    direction: t.direction,
    session: t.session,
    day: t.day,
    departAt: t.depart_at,
    vehicle: t.vehicle,
    driverName: t.driver_name,
    assistantName: t.assistant_name ?? null,
    status: t.status,
    startedAt: t.started_at,
    finishedAt: t.finished_at,
    riders,
    counts,
  };
}
const TRIP_SQL = `SELECT t.*, r.name AS route_name, r.direction, r.session, r.depart_at, r.vehicle, r.driver_name, r.branch_id, r.assistant_id, s.name AS assistant_name
  FROM trips t JOIN bus_routes r ON r.id = t.route_id LEFT JOIN staff s ON s.id = r.assistant_id`;

function loadTrip(ctx: AppContext, actor: Actor, id: string): Row {
  requirePerm(actor, 'trip.run');
  const t = ctx.db.get<Row>(`${TRIP_SQL} WHERE t.id = ?`, id);
  if (!t) throw notFound('Chuyến xe');
  if (!canSeeRoute(ctx, actor, t)) throw forbidden('Chuyến xe không do bạn phụ trách');
  return t;
}
export function getTrip(ctx: AppContext, actor: Actor, id: string): TripDto {
  return tripDto(ctx, loadTrip(ctx, actor, id));
}

/** Các tuyến chạy trong ngày (theo phạm vi người xem) kèm chuyến nếu đã lập. */
export function tripsOfDay(ctx: AppContext, actor: Actor, day: string): { route: RouteDto; trip: TripDto | null; expected: number }[] {
  requirePerm(actor, 'trip.run');
  return listRoutes(ctx, actor).map((route) => {
    const t = ctx.db.get<Row>(`${TRIP_SQL} WHERE t.route_id = ? AND t.day = ?`, route.id, day);
    return { route, trip: t ? tripDto(ctx, t) : null, expected: t ? 0 : expectedRiders(ctx, route.id, day).length };
  });
}

/** BR-42: trẻ của tuyến có buổi đó theo lịch hôm nay, không báo nghỉ, không bảo lưu. */
function expectedRiders(ctx: AppContext, routeId: string, day: string): Row[] {
  const r = ctx.db.get<Row>('SELECT * FROM bus_routes WHERE id = ?', routeId)!;
  return ctx.db
    .all<Row>(
      `SELECT x.child_id, s.name AS stop_name, s.time AS stop_time, s.sort, ch.* FROM bus_riders x JOIN bus_stops s ON s.id = x.stop_id JOIN children ch ON ch.id = x.child_id
       WHERE x.route_id = ? AND x.removed_at IS NULL AND ch.status = 'active' ORDER BY s.sort`,
      routeId,
    )
    .filter((ch) => {
      const cls = classOn(ctx, ch.child_id, day);
      return !!cls && sessionsOf(cls).includes(r.session) && scheduledOn(ctx, ch, day) && !leaveOn(ctx, ch.child_id, day);
    });
}

export function startTrip(ctx: AppContext, actor: Actor, routeId: string, day0?: string): TripDto {
  requirePerm(actor, 'trip.run');
  const day = day0 ?? shopDay(ctx);
  if (day > shopDay(ctx)) throw badRequest('Không lập chuyến cho ngày chưa tới');
  let tid = '';
  ctx.db.tx(() => {
    const r = loadRoute(ctx, actor, routeId);
    if (!r.active) throw conflict('ROUTE_INACTIVE', 'Tuyến đã ngừng chạy');
    const cur = ctx.db.get<Row>('SELECT * FROM trips WHERE route_id = ? AND day = ?', routeId, day);
    if (cur?.status === 'done') throw conflict('TRIP_DONE', 'Chuyến đã kết thúc');
    tid = cur?.id ?? uuidv7();
    if (!cur) ctx.db.run("INSERT INTO trips(id, route_id, day, status, started_by, started_at) VALUES (?,?,?,'open',?,?)", tid, routeId, day, actor.userId, ctx.now());
    let added = 0;
    for (const x of expectedRiders(ctx, routeId, day)) {
      if (ctx.db.get('SELECT 1 FROM trip_riders WHERE trip_id = ? AND child_id = ?', tid, x.child_id)) continue;
      ctx.db.run('INSERT INTO trip_riders(id, trip_id, child_id, stop_name, stop_time, sort) VALUES (?,?,?,?,?,?)', uuidv7(), tid, x.child_id, x.stop_name, x.stop_time, x.sort);
      added++;
    }
    ctx.audit(actor, cur ? 'trip.refresh' : 'trip.start', 'trip', tid, { routeId, day, added });
  });
  ctx.notify('transport');
  return getTrip(ctx, actor, tid);
}

function riderRow(ctx: AppContext, tripId: string, childId: string): Row {
  const r = ctx.db.get<Row>('SELECT * FROM trip_riders WHERE trip_id = ? AND child_id = ?', tripId, childId);
  if (!r) throw notFound('Trẻ trên chuyến');
  return r;
}
function openTrip(ctx: AppContext, actor: Actor, id: string): Row {
  const t = loadTrip(ctx, actor, id);
  if (t.status !== 'open') throw conflict('TRIP_DONE', 'Chuyến đã kết thúc');
  if (t.day !== shopDay(ctx)) throw conflict('TRIP_NOT_TODAY', 'Chỉ xác nhận chuyến của hôm nay');
  return t;
}
const label = (t: Row) => `${t.route_name}`;

/** BR-43: lên xe. Chuyến về trường / về nhà: trẻ rời trung tâm ngay khi lên xe. */
export function board(ctx: AppContext, actor: Actor, tripId: string, i: z.infer<typeof TripRiderAction>): TripDto {
  ctx.db.tx(() => {
    const t = openTrip(ctx, actor, tripId);
    const r = riderRow(ctx, tripId, i.childId);
    if (!riderCan(r.state, 'board')) throw conflict('RIDER_STATE', 'Trẻ không ở trạng thái chờ lên xe');
    if (t.direction !== 'to_center') busCheckOut(ctx, actor, i.childId, t.day, t.session, t.direction === 'to_school' ? 'school' : 'bus', label(t));
    ctx.db.run("UPDATE trip_riders SET state = 'boarded', boarded_at = ?, boarded_by = ?, note = ? WHERE id = ?", ctx.now(), actor.userId, i.note || r.note, r.id);
    ctx.audit(actor, 'trip.board', 'trip', tripId, { childId: i.childId });
  });
  ctx.notify('transport', 'attendance');
  return getTrip(ctx, actor, tripId);
}

/** BR-43, BR-44: xuống xe. Đón về: điểm danh đến; về nhà: phải giao đúng người được ủy quyền. */
export function alight(ctx: AppContext, actor: Actor, tripId: string, i: z.infer<typeof AlightInput>): TripDto {
  const t0 = openTrip(ctx, actor, tripId);
  if (t0.direction === 'to_home') assertPickup(ctx, actor, i.childId, i.guardianId, t0.day); // nhật ký từ chối ngoài transaction
  ctx.db.tx(() => {
    const t = openTrip(ctx, actor, tripId);
    const r = riderRow(ctx, tripId, i.childId);
    if (!riderCan(r.state, 'alight')) throw conflict('RIDER_STATE', 'Trẻ chưa lên xe');
    let receiver: string | null = null;
    let gid: string | null = null;
    if (t.direction === 'to_center') {
      busCheckIn(ctx, actor, i.childId, t.day, t.session, label(t));
      receiver = 'Trung tâm';
    } else if (t.direction === 'to_school') receiver = 'Trường';
    else {
      const g = assertPickup(ctx, actor, i.childId, i.guardianId, t.day);
      busHandOver(ctx, i.childId, t.day, t.session, g);
      receiver = `${g.name} (${g.relation})`;
      gid = g.id;
    }
    ctx.db.run("UPDATE trip_riders SET state = 'alighted', alighted_at = ?, alighted_by = ?, guardian_id = ?, receiver_name = ?, note = ? WHERE id = ?", ctx.now(), actor.userId, gid, receiver, i.note || r.note, r.id);
    ctx.audit(actor, 'trip.alight', 'trip', tripId, { childId: i.childId, receiver });
  });
  ctx.notify('transport', 'attendance', 'meals');
  return getTrip(ctx, actor, tripId);
}

/** BR-45: trẻ không có ở điểm đón — bắt buộc lý do; cảnh báo trên Tổng quan. */
export function miss(ctx: AppContext, actor: Actor, tripId: string, i: z.infer<typeof MissInput>): TripDto {
  ctx.db.tx(() => {
    openTrip(ctx, actor, tripId);
    const r = riderRow(ctx, tripId, i.childId);
    if (!riderCan(r.state, 'miss')) throw conflict('RIDER_STATE', 'Trẻ không ở trạng thái chờ lên xe');
    ctx.db.run("UPDATE trip_riders SET state = 'missed', note = ? WHERE id = ?", i.note, r.id);
    ctx.audit(actor, 'trip.miss', 'trip', tripId, { childId: i.childId, note: i.note });
  });
  ctx.notify('transport');
  return getTrip(ctx, actor, tripId);
}

/** BR-44: không giao được trẻ ở điểm trả → đưa về trung tâm (trẻ có mặt trở lại). */
export function returnRider(ctx: AppContext, actor: Actor, tripId: string, i: z.infer<typeof MissInput>): TripDto {
  ctx.db.tx(() => {
    const t = openTrip(ctx, actor, tripId);
    if (t.direction !== 'to_home') throw badRequest('Chỉ chuyến về nhà mới đưa trẻ trở lại trung tâm');
    const r = riderRow(ctx, tripId, i.childId);
    if (!riderCan(r.state, 'return')) throw conflict('RIDER_STATE', 'Trẻ chưa lên xe');
    busReturn(ctx, i.childId, t.day, t.session);
    ctx.db.run("UPDATE trip_riders SET state = 'returned', alighted_at = ?, alighted_by = ?, receiver_name = ?, note = ? WHERE id = ?", ctx.now(), actor.userId, 'Trung tâm', i.note, r.id);
    ctx.audit(actor, 'trip.return', 'trip', tripId, { childId: i.childId, note: i.note });
  });
  ctx.notify('transport', 'attendance');
  return getTrip(ctx, actor, tripId);
}

/** BR-45: không kết thúc chuyến khi còn trẻ trên xe hoặc chưa xác nhận. */
export function finishTrip(ctx: AppContext, actor: Actor, tripId: string): TripDto {
  ctx.db.tx(() => {
    openTrip(ctx, actor, tripId);
    const onBus = ctx.db.get<Row>("SELECT COUNT(*) AS n FROM trip_riders WHERE trip_id = ? AND state = 'boarded'", tripId)!.n as number;
    if (onBus) throw conflict('CHILD_ON_BUS', `Còn ${onBus} trẻ trên xe, xác nhận xuống xe trước khi kết thúc chuyến`);
    const waiting = ctx.db.get<Row>("SELECT COUNT(*) AS n FROM trip_riders WHERE trip_id = ? AND state = 'waiting'", tripId)!.n as number;
    if (waiting) throw conflict('RIDER_WAITING', `Còn ${waiting} trẻ chưa xác nhận lên xe hoặc vắng`);
    ctx.db.run("UPDATE trips SET status = 'done', finished_by = ?, finished_at = ? WHERE id = ?", actor.userId, ctx.now(), tripId);
    ctx.audit(actor, 'trip.finish', 'trip', tripId, null);
  });
  ctx.notify('transport');
  return getTrip(ctx, actor, tripId);
}

/** BR-45: trẻ vắng ở điểm đón (chuyến đón về) chưa được điểm danh, chưa báo nghỉ. */
export function missedAlerts(ctx: AppContext, actor: Actor, day: string): { childId: string; name: string; routeName: string; stopName: string; note: string }[] {
  return ctx.db
    .all<Row>(
      `SELECT tr.child_id, ch.name, r.name AS route_name, r.session, r.branch_id, r.assistant_id, tr.stop_name, tr.note FROM trip_riders tr JOIN trips t ON t.id = tr.trip_id
       JOIN bus_routes r ON r.id = t.route_id JOIN children ch ON ch.id = tr.child_id
       WHERE t.day = ? AND r.direction = 'to_center' AND tr.state = 'missed'`,
      day,
    )
    .filter((r) => canSeeRoute(ctx, actor, r))
    .filter((r) => !ctx.db.get("SELECT 1 FROM attendance WHERE child_id = ? AND day = ? AND session = ? AND status = 'present'", r.child_id, day, r.session) && !leaveOn(ctx, r.child_id, day))
    .map((r) => ({ childId: r.child_id, name: r.name, routeName: r.route_name, stopName: r.stop_name, note: r.note }));
}

/** BR-44 + BR-46: người nhận hợp lệ ở điểm trả (ảnh để đối chiếu) cho phụ xe. */
export function tripPickupOptions(ctx: AppContext, actor: Actor, tripId: string, childId: string) {
  const t = loadTrip(ctx, actor, tripId);
  riderRow(ctx, tripId, childId);
  return guardianOptions(ctx, childId, t.day);
}
