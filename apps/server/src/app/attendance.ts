// SPDX-License-Identifier: GPL-3.0-or-later
// Điểm danh theo buổi, giao trẻ, báo nghỉ, buổi bù (docs/02-dac-ta.md mục 6–7: BR-07..13, BR-36..40).
import type { z } from 'zod';
import {
  ageMonths,
  hmToMin,
  lateFee,
  leaveOnTime,
  minuteOf,
  dayOf,
  nextPeriod,
  isPlanDay,
  pickMakeup,
  type AbsentInput,
  type MakeupCreditDto,
  type OutMode,
  type Session,
  type CheckInInput,
  type CheckOutInput,
  type DayState,
  type LeaveDto,
  type LeaveInput,
  type PickupOptionDto,
  type RollDto,
  type RollItemDto,
  type UndoInput,
  type VoidInput,
} from '@daycare/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, conflict, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { getShop, shopDay } from './shop.ts';
import { getPolicy } from './policy.ts';
import { loadClass } from './classes.ts';
import { loadChild } from './children.ts';
import { addCharge } from './fees.ts';

const tz = (ctx: AppContext) => getShop(ctx).timezone || undefined;

// ---------- báo nghỉ (BR-12, BR-13)
export function leaveDto(ctx: AppContext, r: Row): LeaveDto {
  const cutoff = hmToMin(getPolicy(ctx).mealCutoff);
  return {
    id: r.id,
    childId: r.child_id,
    fromDay: r.from_day,
    toDay: r.to_day,
    reason: r.reason,
    source: r.source,
    reportedAt: r.reported_at,
    reportedDay: r.reported_day,
    reportedMin: r.reported_min,
    onTime: leaveOnTime(r.reported_day, r.reported_min, r.from_day, cutoff),
    status: r.status,
    createdBy: r.user_name ?? null,
  };
}

export function addLeave(ctx: AppContext, actor: Actor, childId: string, i: z.infer<typeof LeaveInput>): LeaveDto {
  requirePerm(actor, 'attendance.mark');
  const id = uuidv7();
  const now = ctx.now();
  ctx.db.tx(() => {
    const ch = loadChild(ctx, actor, childId);
    if (!['active', 'reserved'].includes(ch.status)) throw conflict('NOT_ACTIVE', 'Trẻ không còn gửi ở trung tâm');
    if (ctx.db.get("SELECT 1 FROM leaves WHERE child_id = ? AND status = 'open' AND from_day <= ? AND to_day >= ?", childId, i.toDay, i.fromDay)) throw conflict('LEAVE_OVERLAP', 'Đã có báo nghỉ trùng ngày');
    ctx.db.run(
      'INSERT INTO leaves(id, child_id, from_day, to_day, reason, source, reported_at, reported_day, reported_min, status, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      id,
      childId,
      i.fromDay,
      i.toDay,
      i.reason,
      i.source,
      now,
      dayOf(now, tz(ctx)),
      minuteOf(now, tz(ctx)),
      'open',
      actor.userId,
    );
    ctx.audit(actor, 'leave.add', 'child', childId, i);
  });
  ctx.notify('attendance', 'meals');
  return leaveDto(ctx, ctx.db.get<Row>('SELECT * FROM leaves WHERE id = ?', id)!);
}

export function voidLeave(ctx: AppContext, actor: Actor, id: string, i: z.infer<typeof VoidInput>): void {
  requirePerm(actor, 'attendance.mark');
  ctx.db.tx(() => {
    const l = ctx.db.get<Row>("SELECT * FROM leaves WHERE id = ? AND status = 'open'", id);
    if (!l) throw notFound('Báo nghỉ');
    loadChild(ctx, actor, l.child_id);
    ctx.db.run("UPDATE leaves SET status = 'void', voided_by = ?, voided_at = ?, void_reason = ? WHERE id = ?", actor.userId, ctx.now(), i.reason, id);
    ctx.audit(actor, 'leave.void', 'child', l.child_id, { leave: l, reason: i.reason });
  });
  ctx.notify('attendance', 'meals');
}

/** Báo nghỉ đang hiệu lực của trẻ phủ ngày `day` (bản báo sớm nhất). */
export function leaveOn(ctx: AppContext, childId: string, day: string): Row | undefined {
  return ctx.db.get<Row>("SELECT * FROM leaves WHERE child_id = ? AND status = 'open' AND from_day <= ? AND to_day >= ? ORDER BY reported_at LIMIT 1", childId, day, day);
}
/** BR-13: ngày `day` có báo nghỉ kịp giờ chốt không. */
export function leaveOnTimeFor(ctx: AppContext, l: Row, day: string): boolean {
  return leaveOnTime(l.reported_day, l.reported_min, day, hmToMin(getPolicy(ctx).mealCutoff));
}

/**
 * Ngày được hoàn tiền ăn / giảm trừ của trẻ trong danh sách ngày: `pause` = ngày bảo lưu,
 * `notice` = nghỉ có báo kịp giờ chốt mà không đi học (BR-13, BR-18, BR-19).
 */
export function refundableDays(ctx: AppContext, childId: string, days: string[]): { pause: string[]; notice: string[] } {
  const pause: string[] = [];
  const notice: string[] = [];
  if (!days.length) return { pause, notice };
  const pauses = ctx.db.all<Row>('SELECT from_day, until_day FROM child_pauses WHERE child_id = ?', childId);
  const present = new Set(
    ctx.db.all<Row>("SELECT day FROM attendance WHERE child_id = ? AND status = 'present' AND day >= ? AND day <= ?", childId, days[0], days[days.length - 1]).map((r) => r.day as string),
  );
  for (const d of days) {
    if (present.has(d)) continue;
    if (pauses.some((p) => p.from_day <= d && p.until_day >= d)) pause.push(d);
    else {
      const l = leaveOn(ctx, childId, d);
      if (l && leaveOnTimeFor(ctx, l, d)) notice.push(d);
    }
  }
  return { pause, notice };
}

// ---------- lịch bán trú (BR-36)
/** Trẻ thuộc nhóm vào ngày `day` (đang xếp nhóm, không bảo lưu ngày đó). */
export function childrenOfClassOn(ctx: AppContext, classId: string, day: string): Row[] {
  return ctx.db.all<Row>(
    `SELECT ch.* FROM class_members m JOIN children ch ON ch.id = m.child_id
     WHERE m.class_id = ? AND m.from_day <= ? AND (m.to_day IS NULL OR m.to_day >= ?)
       AND NOT EXISTS (SELECT 1 FROM child_pauses p WHERE p.child_id = ch.id AND p.from_day <= ? AND p.until_day >= ?)
     ORDER BY ch.name COLLATE NOCASE`,
    classId,
    day,
    day,
    day,
    day,
  );
}
/** BR-36: trẻ có lịch vào ngày `day` không (thứ đăng ký ∩ ngày mở cửa). */
export function scheduledOn(ctx: AppContext, child: Row, day: string): boolean {
  return isPlanDay(day, JSON.parse(child.plan_days_json), getPolicy(ctx));
}
/** Nhóm (dòng classes) của trẻ ngày `day`, hoặc undefined. */
export function classOn(ctx: AppContext, childId: string, day: string): Row | undefined {
  return ctx.db.get<Row>(
    `SELECT c.* FROM class_members m JOIN classes c ON c.id = m.class_id
     WHERE m.child_id = ? AND m.from_day <= ? AND (m.to_day IS NULL OR m.to_day >= ?)
       AND NOT EXISTS (SELECT 1 FROM child_pauses p WHERE p.child_id = m.child_id AND p.from_day <= ? AND p.until_day >= ?)`,
    childId,
    day,
    day,
    day,
    day,
  );
}
export const sessionsOf = (cls: Row): Session[] => JSON.parse(cls.sessions_json);

/** Trạng thái một buổi của trẻ; `scheduled` = buổi theo lịch. */
export function dayState(ctx: AppContext, childId: string, day: string, att: Row | undefined, today: string, scheduled = true): { state: DayState; leave: Row | undefined } {
  const leave = leaveOn(ctx, childId, day);
  if (att?.status === 'present') return { state: att.check_out_at ? 'out' : 'present', leave };
  if (leave) return { state: leaveOnTimeFor(ctx, leave, day) ? 'notice' : 'absent', leave };
  if (att?.status === 'absent') return { state: 'absent', leave };
  if (!scheduled) return { state: 'pending', leave };
  return { state: day < today ? 'absent' : 'pending', leave };
}

// ---------- buổi bù (BR-39, BR-40)
/** Các buổi nghỉ có báo kịp giờ chốt của trẻ gói tháng trong [from, to] (theo lịch, đang ở nhóm). */
function noticeSessions(ctx: AppContext, child: Row, from: string, to: string): { day: string; session: Session }[] {
  if (child.plan !== 'month' || from > to) return [];
  const out: { day: string; session: Session }[] = [];
  const leaves = ctx.db.all<Row>("SELECT * FROM leaves WHERE child_id = ? AND status = 'open' AND from_day <= ? AND to_day >= ?", child.id, to, from);
  for (const l of leaves)
    for (let d = l.from_day > from ? l.from_day : from, n = 0; d <= l.to_day && d <= to && n < 400; d = addDay(d), n++) {
      if (!scheduledOn(ctx, child, d) || !leaveOnTimeFor(ctx, l, d)) continue;
      const cls = classOn(ctx, child.id, d);
      if (!cls) continue;
      for (const s of sessionsOf(cls))
        if (!ctx.db.get("SELECT 1 FROM attendance WHERE child_id = ? AND day = ? AND session = ? AND status = 'present'", child.id, d, s)) out.push({ day: d, session: s });
    }
  return out;
}
const addDay = (d: string) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};
const minusDays = (d: string, n: number) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() - n);
  return x.toISOString().slice(0, 10);
};
function usedMakeups(ctx: AppContext, childId: string): Set<string> {
  return new Set(ctx.db.all<Row>('SELECT makeup_of FROM attendance WHERE child_id = ? AND makeup_of IS NOT NULL', childId).map((r) => r.makeup_of as string));
}
/** BR-39: buổi bù còn hạn và chưa dùng tính đến ngày `day`. */
export function makeupCredits(ctx: AppContext, childId: string, day: string): MakeupCreditDto[] {
  const v = getPolicy(ctx).makeupValidDays;
  const ch = ctx.db.get<Row>('SELECT * FROM children WHERE id = ?', childId);
  if (!ch || v <= 0) return [];
  const used = usedMakeups(ctx, childId);
  return noticeSessions(ctx, ch, minusDays(day, v), minusDays(day, 1))
    .filter((c) => !used.has(`${c.day}|${c.session}`))
    .map((c) => {
      const x = new Date(`${c.day}T00:00:00Z`);
      x.setUTCDate(x.getUTCDate() + v);
      return { ...c, expires: x.toISOString().slice(0, 10) };
    });
}
/** BR-40: buổi phát sinh của trẻ gói tháng dùng buổi bù cũ nhất còn hạn. */
function makeupFor(ctx: AppContext, child: Row, day: string, session: Session): string | null {
  const v = getPolicy(ctx).makeupValidDays;
  if (child.plan !== 'month' || v <= 0) return null;
  return pickMakeup(noticeSessions(ctx, child, minusDays(day, v), minusDays(day, 1)), usedMakeups(ctx, child.id), day, session, v);
}

// ---------- danh sách điểm danh của nhóm theo buổi
export function roll(ctx: AppContext, actor: Actor, classId: string, day: string, session?: Session): RollDto {
  requirePerm(actor, 'attendance.mark');
  const c = loadClass(ctx, actor, classId);
  const sessions = sessionsOf(c);
  const ses: Session = session && sessions.includes(session) ? session : sessions[0]!;
  const today = shopDay(ctx);
  const names = new Map(ctx.db.all<Row>('SELECT id, full_name FROM users').map((u) => [u.id as string, u.full_name as string]));
  const items: RollItemDto[] = childrenOfClassOn(ctx, classId, day).map((ch) => {
    const att = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', ch.id, day, ses);
    const scheduled = scheduledOn(ctx, ch, day);
    const { state, leave } = dayState(ctx, ch.id, day, att, today, scheduled);
    const fee = att ? ((ctx.db.get<Row>("SELECT net FROM fee_charges WHERE kind = 'late' AND ref_id = ? AND status = 'open'", att.id)?.net as number) ?? 0) : 0;
    const bus = ctx.db.get<Row>(
      `SELECT r.name, tr.state FROM trip_riders tr JOIN trips t ON t.id = tr.trip_id JOIN bus_routes r ON r.id = t.route_id
       WHERE tr.child_id = ? AND t.day = ? AND r.session = ? AND tr.state IN ('waiting','boarded') ORDER BY t.started_at DESC LIMIT 1`,
      ch.id,
      day,
      ses,
    );
    return {
      childId: ch.id,
      code: ch.code,
      name: ch.name,
      nickname: ch.nickname,
      gender: ch.gender,
      ageMonths: ageMonths(ch.birth_day, day),
      allergies: JSON.parse(ch.allergies_json),
      scheduled: att ? !!att.scheduled : scheduled,
      schoolClass: ch.school_class,
      state,
      checkInAt: att?.check_in_at ?? null,
      checkInBy: att?.check_in_by ? (names.get(att.check_in_by) ?? null) : null,
      inSource: att?.in_source ?? null,
      broughtBy: att?.brought_by ?? '',
      checkOutAt: att?.check_out_at ?? null,
      checkOutBy: att?.check_out_by ? (names.get(att.check_out_by) ?? null) : null,
      outMode: att?.out_mode ?? null,
      pickupName: att?.pickup_name ?? null,
      pickupRelation: att?.pickup_relation ?? null,
      lateMinutes: att?.late_minutes ?? 0,
      lateFee: fee,
      makeupOf: att?.makeup_of ?? null,
      busNote: bus ? `${bus.name}${bus.state === 'boarded' ? ' · đang trên xe' : ''}` : null,
      leaveReason: leave?.reason ?? null,
      note: att ? [att.in_note, att.out_note].filter(Boolean).join(' · ') : '',
      hasDailyNote: !!ctx.db.get('SELECT 1 FROM daily_notes WHERE child_id = ? AND day = ?', ch.id, day),
    };
  });
  const counts = { total: 0, present: 0, out: 0, notice: 0, absent: 0, pending: 0 };
  for (const it of items) {
    if (!it.scheduled && !it.checkInAt) continue;
    counts.total++;
    counts[it.state]++;
  }
  return { day, session: ses, sessions, classId, className: c.name, pickupEnd: getPolicy(ctx).pickupEnd, items, counts };
}

// ---------- đến, nghỉ, về
/** BR-07: trẻ thuộc nhóm người điểm danh phụ trách, buổi thuộc nhóm, không bảo lưu, không ngày chưa tới. */
function assertMarkable(ctx: AppContext, actor: Actor, childId: string, day: string, session: Session, perm: 'attendance.mark' | 'trip.run' = 'attendance.mark'): Row {
  requirePerm(actor, perm);
  if (day > shopDay(ctx)) throw badRequest('Không điểm danh ngày chưa tới');
  const ch = perm === 'trip.run' ? ctx.db.get<Row>('SELECT * FROM children WHERE id = ?', childId) : loadChild(ctx, actor, childId);
  if (!ch) throw notFound('Trẻ');
  const m = ctx.db.get<Row>('SELECT * FROM class_members WHERE child_id = ? AND from_day <= ? AND (to_day IS NULL OR to_day >= ?)', childId, day, day);
  if (!m) throw conflict('NOT_IN_CLASS', 'Trẻ không thuộc nhóm nào vào ngày này');
  if (ctx.db.get('SELECT 1 FROM child_pauses WHERE child_id = ? AND from_day <= ? AND until_day >= ?', childId, day, day)) throw conflict('RESERVED', 'Trẻ đang bảo lưu');
  const cls = ctx.db.get<Row>('SELECT * FROM classes WHERE id = ?', m.class_id)!;
  if (!sessionsOf(cls).includes(session)) throw conflict('SESSION_NOT_IN_CLASS', 'Nhóm của trẻ không có buổi này');
  return { ...ch, class_id: m.class_id };
}

/** Ghi đến buổi (dùng chung cho điểm danh tay và xe đón — BR-38, BR-40, BR-43). */
function doCheckIn(ctx: AppContext, actor: Actor, ch: Row, day: string, session: Session, source: string, broughtBy: string, note: string): void {
  const cur = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', ch.id, day, session);
  if (cur?.status === 'present') throw conflict('ALREADY_IN', 'Trẻ đã điểm danh đến buổi này');
  const now = ctx.now();
  const scheduled = scheduledOn(ctx, ch, day);
  const makeup = scheduled ? null : makeupFor(ctx, ch, day, session);
  if (cur)
    ctx.db.run(
      "UPDATE attendance SET status='present', class_id=?, scheduled=?, makeup_of=?, check_in_at=?, check_in_by=?, in_source=?, brought_by=?, in_note=?, updated_at=? WHERE id=?",
      ch.class_id,
      scheduled ? 1 : 0,
      makeup,
      now,
      actor.userId,
      source,
      broughtBy,
      note,
      now,
      cur.id,
    );
  else
    ctx.db.run(
      "INSERT INTO attendance(id, child_id, class_id, day, session, status, scheduled, makeup_of, check_in_at, check_in_by, in_source, brought_by, in_note, created_at, updated_at) VALUES (?,?,?,?,?,'present',?,?,?,?,?,?,?,?,?)",
      uuidv7(),
      ch.id,
      ch.class_id,
      day,
      session,
      scheduled ? 1 : 0,
      makeup,
      now,
      actor.userId,
      source,
      broughtBy,
      note,
      now,
      now,
    );
  ctx.audit(actor, 'attendance.in', 'child', ch.id, { day, session, source, broughtBy, scheduled, makeup, before: cur?.status ?? null });
}

export function checkIn(ctx: AppContext, actor: Actor, i: z.infer<typeof CheckInInput>): void {
  const day = i.day ?? shopDay(ctx);
  ctx.db.tx(() => doCheckIn(ctx, actor, assertMarkable(ctx, actor, i.childId, day, i.session), day, i.session, i.source, i.broughtBy, i.note));
  ctx.notify('attendance', 'meals');
}
/** BR-43: xuống xe ở trung tâm (chuyến đón về) = đến buổi, nguồn xe. */
export function busCheckIn(ctx: AppContext, actor: Actor, childId: string, day: string, session: Session, routeName: string): void {
  const ch = assertMarkable(ctx, actor, childId, day, session, 'trip.run');
  const cur = ctx.db.get<Row>("SELECT 1 FROM attendance WHERE child_id = ? AND day = ? AND session = ? AND status = 'present'", childId, day, session);
  if (cur) return;
  doCheckIn(ctx, actor, ch, day, session, 'bus', `Xe ${routeName}`, '');
}

/** BR-08: đánh nghỉ buổi khi trẻ đã đến thì chặn. */
export function markAbsent(ctx: AppContext, actor: Actor, i: z.infer<typeof AbsentInput>): void {
  const day = i.day ?? shopDay(ctx);
  ctx.db.tx(() => {
    const ch = assertMarkable(ctx, actor, i.childId, day, i.session);
    const cur = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', i.childId, day, i.session);
    if (cur?.status === 'present') throw conflict('ALREADY_IN', 'Trẻ đã đến, không đánh nghỉ được');
    const now = ctx.now();
    if (cur) ctx.db.run('UPDATE attendance SET in_note = ?, updated_at = ? WHERE id = ?', i.note, now, cur.id);
    else
      ctx.db.run(
        "INSERT INTO attendance(id, child_id, class_id, day, session, status, scheduled, in_note, created_at, updated_at) VALUES (?,?,?,?,?,'absent',?,?,?,?)",
        uuidv7(),
        i.childId,
        ch.class_id,
        day,
        i.session,
        scheduledOn(ctx, ch, day) ? 1 : 0,
        i.note,
        now,
        now,
      );
    ctx.audit(actor, 'attendance.absent', 'child', i.childId, { day, session: i.session, note: i.note });
  });
  ctx.notify('attendance', 'meals');
}

/** BR-09: người đón được ủy quyền, còn hạn, đang dùng. */
export function pickupBlock(g: Row, childId: string, day: string): string | null {
  if (g.child_id !== childId) return 'Không phải người giám hộ của trẻ này';
  if (!g.active) return 'Người này đã bị ngừng ủy quyền';
  if (!g.can_pickup) return 'Không được ủy quyền đón trẻ';
  if (g.valid_until && g.valid_until < day) return `Ủy quyền đã hết hạn ngày ${g.valid_until}`;
  return null;
}

export function guardianOptions(ctx: AppContext, childId: string, day: string): PickupOptionDto[] {
  return ctx.db
    .all<Row>('SELECT * FROM guardians WHERE child_id = ? ORDER BY can_pickup DESC, is_primary DESC, created_at', childId)
    .filter((g) => g.active || g.can_pickup)
    .map((g) => ({ id: g.id, name: g.name, relation: g.relation, phone: g.phone, idNote: g.id_note, photo: g.photo ?? null, blocked: pickupBlock(g, childId, day) }));
}
export function pickupOptions(ctx: AppContext, actor: Actor, childId: string): PickupOptionDto[] {
  requirePerm(actor, 'attendance.mark');
  loadChild(ctx, actor, childId);
  return guardianOptions(ctx, childId, shopDay(ctx));
}

/** BR-09 (cả khi xuống xe về nhà): kiểm người đón, ghi nhật ký lần bị từ chối rồi ném lỗi. */
export function assertPickup(ctx: AppContext, actor: Actor, childId: string, guardianId: string | null | undefined, day: string): Row {
  const g = guardianId ? ctx.db.get<Row>('SELECT * FROM guardians WHERE id = ?', guardianId) : undefined;
  const block = g ? pickupBlock(g, childId, day) : 'Không tìm thấy người đón';
  if (block) {
    ctx.audit(actor, 'pickup.denied', 'child', childId, { guardianId: guardianId ?? null, name: g?.name ?? null, reason: block });
    throw conflict('PICKUP_NOT_AUTHORIZED', `Không giao trẻ: ${block}`);
  }
  return g!;
}

/** Ghi trẻ rời trung tâm một buổi. */
function doCheckOut(ctx: AppContext, actor: Actor, childId: string, day: string, session: Session, mode: OutMode, who: { id: string | null; name: string; relation: string }, note: string): Row {
  const att = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', childId, day, session);
  if (!att || att.status !== 'present') throw conflict('NOT_IN', 'Trẻ chưa điểm danh đến buổi này');
  if (att.check_out_at) throw conflict('ALREADY_OUT', 'Trẻ đã rời trung tâm');
  const now = ctx.now();
  ctx.db.run(
    'UPDATE attendance SET check_out_at=?, check_out_by=?, out_mode=?, guardian_id=?, pickup_name=?, pickup_relation=?, out_note=?, updated_at=? WHERE id=?',
    now,
    actor.userId,
    mode,
    who.id,
    who.name,
    who.relation,
    note,
    now,
    att.id,
  );
  return att;
}

/** BR-09, BR-10, BR-37: giao trẻ cho người được ủy quyền (phí đón muộn buổi chiều / cả ngày) hoặc đưa về trường (buổi trưa). */
export function checkOut(ctx: AppContext, actor: Actor, i: z.infer<typeof CheckOutInput>): { lateMinutes: number; lateFee: number } {
  const day = shopDay(ctx);
  let out = { lateMinutes: 0, lateFee: 0 };
  if (i.mode === 'school' && i.session !== 'lunch') throw badRequest('Chỉ buổi trưa mới đưa trẻ về trường');
  if (i.mode === 'guardian') {
    loadChild(ctx, actor, i.childId);
    assertPickup(ctx, actor, i.childId, i.guardianId, day); // ngoài transaction để nhật ký từ chối không bị hoàn tác
  }
  ctx.db.tx(() => {
    assertMarkable(ctx, actor, i.childId, day, i.session);
    if (i.mode === 'school') {
      doCheckOut(ctx, actor, i.childId, day, i.session, 'school', { id: null, name: 'Đưa về trường', relation: '' }, i.note);
      ctx.audit(actor, 'attendance.out', 'child', i.childId, { day, session: i.session, mode: 'school' });
      return;
    }
    const g = assertPickup(ctx, actor, i.childId, i.guardianId, day);
    const att = doCheckOut(ctx, actor, i.childId, day, i.session, 'guardian', { id: g.id, name: g.name, relation: g.relation }, i.note);
    const p = getPolicy(ctx);
    const late = i.session === 'lunch' ? 0 : Math.max(0, minuteOf(ctx.now(), tz(ctx)) - hmToMin(p.pickupEnd));
    const fee = lateFee(late, p);
    ctx.db.run('UPDATE attendance SET late_minutes = ? WHERE id = ?', late, att.id);
    if (fee)
      addCharge(ctx, actor, {
        childId: i.childId,
        classId: att.class_id,
        kind: 'late',
        period: nextPeriod(day.slice(0, 7)),
        qty: late,
        unitPrice: p.lateFeePerBlock,
        amount: fee,
        note: `${day} đón muộn ${late} phút`,
        refType: 'attendance',
        refId: att.id,
      });
    out = { lateMinutes: late, lateFee: fee };
    ctx.audit(actor, 'attendance.out', 'child', i.childId, { day, session: i.session, guardianId: g.id, name: g.name, relation: g.relation, late, fee });
  });
  ctx.notify('attendance', 'fees');
  return out;
}

/** BR-43: lên xe rời trung tâm (về trường / về nhà). */
export function busCheckOut(ctx: AppContext, actor: Actor, childId: string, day: string, session: Session, mode: 'school' | 'bus', routeName: string): void {
  assertMarkable(ctx, actor, childId, day, session, 'trip.run');
  doCheckOut(ctx, actor, childId, day, session, mode, { id: null, name: `Xe ${routeName}`, relation: '' }, '');
}
/** BR-44: không giao được trẻ ở điểm trả → đưa về trung tâm: trẻ có mặt trở lại. */
export function busReturn(ctx: AppContext, childId: string, day: string, session: Session): void {
  ctx.db.run(
    "UPDATE attendance SET check_out_at = NULL, check_out_by = NULL, out_mode = NULL, pickup_name = NULL, pickup_relation = NULL, updated_at = ? WHERE child_id = ? AND day = ? AND session = ? AND status = 'present'",
    ctx.now(),
    childId,
    day,
    session,
  );
}
/** Ghi người nhận khi xuống xe về nhà lên lượt điểm danh. */
export function busHandOver(ctx: AppContext, childId: string, day: string, session: Session, g: Row): void {
  ctx.db.run("UPDATE attendance SET guardian_id = ?, pickup_name = ?, pickup_relation = ? WHERE child_id = ? AND day = ? AND session = ? AND status = 'present'", g.id, g.name, g.relation, childId, day, session);
}

/** BR-11: hủy lượt điểm danh ghi nhầm (có lý do); phí đón muộn đi kèm cũng hủy; buổi bù được trả lại. */
export function undo(ctx: AppContext, actor: Actor, i: z.infer<typeof UndoInput>): void {
  requirePerm(actor, 'attendance.undo');
  ctx.db.tx(() => {
    loadChild(ctx, actor, i.childId);
    const att = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', i.childId, i.day, i.session);
    if (!att) throw notFound('Lượt điểm danh');
    const onTrip = ctx.db.get(
      `SELECT 1 FROM trip_riders tr JOIN trips t ON t.id = tr.trip_id JOIN bus_routes r ON r.id = t.route_id
       WHERE tr.child_id = ? AND t.day = ? AND r.session = ? AND tr.state IN ('boarded','alighted')`,
      i.childId,
      i.day,
      i.session,
    );
    if (onTrip) throw conflict('ON_TRIP', 'Lượt này gắn với chuyến xe, sửa ở chuyến xe trước');
    ctx.db.run("UPDATE fee_charges SET status='void', voided_by=?, voided_at=?, void_reason=? WHERE kind='late' AND ref_id=? AND status='open'", actor.userId, ctx.now(), i.reason, att.id);
    ctx.db.run('DELETE FROM attendance WHERE id = ?', att.id);
    ctx.audit(actor, 'attendance.undo', 'child', i.childId, { before: att, reason: i.reason });
  });
  ctx.notify('attendance', 'fees', 'meals');
}

/** Lịch sử điểm danh của trẻ (hồ sơ). */
export function attendanceHistory(ctx: AppContext, childId: string) {
  const today = shopDay(ctx);
  return ctx.db.all<Row>('SELECT * FROM attendance WHERE child_id = ? ORDER BY day DESC, session LIMIT 300', childId).map((a) => ({
    day: a.day as string,
    session: a.session as Session,
    state: dayState(ctx, childId, a.day, a, today).state,
    checkInAt: a.check_in_at as number | null,
    checkOutAt: a.check_out_at as number | null,
    pickupName: a.pickup_name as string | null,
    outMode: (a.out_mode as OutMode | null) ?? null,
    lateMinutes: a.late_minutes as number,
    makeupOf: (a.makeup_of as string | null) ?? null,
  }));
}

