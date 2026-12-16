// SPDX-License-Identifier: GPL-3.0-or-later
// Thực đơn tuần, suất trưa / xế theo điểm danh buổi, cảnh báo dị ứng (docs/02-dac-ta.md mục 6: BR-14..16), tổng quan trong ngày.
import type { z } from 'zod';
import { addDays, allergyHits, roleCan, SESSION_MEALS, type AllergyWarningDto, type MealDayDto, type MenuItemDto, type MenuWeekInput } from '@daycare/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { shopDay } from './shop.ts';
import { assertBranch, classScope } from './scope.ts';
import { childrenOfClassOn, dayState, scheduledOn, sessionsOf } from './attendance.ts';
import { missedAlerts, tripsOfDay } from './transport.ts';
import { totalsOf } from './fees.ts';

const itemDto = (r: Row): MenuItemDto => ({ id: r.id, day: r.day, slot: r.slot, dish: r.dish, allergens: JSON.parse(r.allergens_json) });

/** Thực đơn của cơ sở (null = dùng chung) trong khoảng ngày. */
function menuBetween(ctx: AppContext, from: string, to: string, branchId: string | null): MenuItemDto[] {
  return ctx.db
    .all<Row>(
      `SELECT * FROM menu_items WHERE day >= ? AND day <= ? AND (branch_id IS ? OR branch_id IS NULL)
       ORDER BY day, CASE slot WHEN 'lunch' THEN 1 ELSE 2 END, sort`,
      from,
      to,
      branchId,
    )
    .map(itemDto);
}

export function getMenu(ctx: AppContext, actor: Actor, from: string, branchId: string | null): MenuItemDto[] {
  requirePerm(actor, 'meal.view');
  return menuBetween(ctx, from, addDays(from, 6), actor.branchId ?? branchId);
}

/** BR-15: lưu thực đơn cả tuần (thay toàn bộ món của tuần đó), ghi nhật ký. */
export function saveMenuWeek(ctx: AppContext, actor: Actor, i: z.infer<typeof MenuWeekInput>): MenuItemDto[] {
  requirePerm(actor, 'meal.manage');
  const branchId = actor.branchId ?? i.branchId;
  assertBranch(actor, branchId);
  const to = addDays(i.from, 6);
  if (i.items.some((x) => x.day < i.from || x.day > to)) throw badRequest('Món nằm ngoài tuần đang sửa');
  ctx.db.tx(() => {
    const before = menuBetween(ctx, i.from, to, branchId).length;
    ctx.db.run('DELETE FROM menu_items WHERE day >= ? AND day <= ? AND branch_id IS ?', i.from, to, branchId);
    i.items.forEach((x, n) =>
      ctx.db.run(
        'INSERT INTO menu_items(id, branch_id, day, slot, dish, allergens_json, sort, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
        uuidv7(),
        branchId,
        x.day,
        x.slot,
        x.dish,
        JSON.stringify(x.allergens),
        n,
        actor.userId,
        ctx.now(),
      ),
    );
    ctx.audit(actor, 'menu.save', 'menu', i.from, { branchId, before, after: i.items.length });
  });
  ctx.notify('meals');
  return menuBetween(ctx, i.from, to, branchId);
}

/** Lớp đang hoạt động trong phạm vi người xem. */
function scopedClasses(ctx: AppContext, actor: Actor): Row[] {
  const scope = classScope(ctx, actor);
  return ctx.db
    .all<Row>('SELECT * FROM classes WHERE active = 1 AND (? IS NULL OR branch_id = ?) ORDER BY code COLLATE NOCASE', actor.branchId, actor.branchId)
    .filter((c) => !scope || scope.includes(c.id));
}

/**
 * BR-14: suất trưa / xế của nhóm trong ngày = trẻ đã đến buổi có bữa đó + trẻ có buổi đó theo lịch, chưa đến,
 * chưa báo nghỉ; không tính nghỉ có báo, nghỉ đã đánh. BR-16: trẻ ăn hôm nay mà món chứa chất dị ứng → cảnh báo.
 */
export function mealDay(ctx: AppContext, actor: Actor, day: string): MealDayDto {
  requirePerm(actor, 'meal.view');
  const today = shopDay(ctx);
  const menu = menuBetween(ctx, day, day, actor.branchId);
  const classes: MealDayDto['classes'] = [];
  const warnings: AllergyWarningDto[] = [];
  for (const c of scopedClasses(ctx, actor)) {
    const sessions = sessionsOf(c);
    const row = { classId: c.id as string, name: c.name as string, enrolled: 0, present: 0, pending: 0, notice: 0, absent: 0, lunch: 0, snack: 0, meals: 0 };
    for (const ch of childrenOfClassOn(ctx, c.id, day)) {
      const scheduled = scheduledOn(ctx, ch, day);
      const states = sessions.map((s) => {
        const att = ctx.db.get<Row>('SELECT * FROM attendance WHERE child_id = ? AND day = ? AND session = ?', ch.id, day, s);
        return { s, att, state: dayState(ctx, ch.id, day, att, today, scheduled).state };
      });
      // Trẻ không theo lịch hôm nay và không đến buổi nào: không tính
      const came = states.filter((x) => x.att?.status === 'present');
      if (!scheduled && !came.length) continue;
      row.enrolled++;
      const eats = states.filter((x) => x.state === 'present' || x.state === 'out' || (scheduled && x.state === 'pending'));
      if (came.length) row.present++;
      else row[states[0]!.state === 'out' ? 'present' : states[0]!.state]++;
      const slots = new Set(eats.flatMap((x) => SESSION_MEALS[x.s]));
      if (slots.has('lunch')) row.lunch++;
      if (slots.has('snack')) row.snack++;
      if (!slots.size) continue;
      const allergies = JSON.parse(ch.allergies_json) as string[];
      if (!allergies.length && !ch.allergy_note) continue;
      const dishes = menu.filter((m) => slots.has(m.slot)).flatMap((m) => allergyHits(allergies, m).map((a) => ({ slot: m.slot, dish: m.dish, allergen: a })));
      warnings.push({ childId: ch.id, childName: ch.name, className: c.name, dishes, allergies, allergyNote: ch.allergy_note });
    }
    row.meals = row.lunch + row.snack;
    classes.push(row);
  }
  warnings.sort((a, b) => b.dishes.length - a.dishes.length || a.className.localeCompare(b.className));
  const totalLunch = classes.reduce((a, c) => a + c.lunch, 0);
  const totalSnack = classes.reduce((a, c) => a + c.snack, 0);
  return { day, menu, classes, totalLunch, totalSnack, totalMeals: totalLunch + totalSnack, warnings };
}

/** Tổng quan trong ngày cho màn đầu (mỗi vai trò thấy phần mình có quyền). */
export function overview(ctx: AppContext, actor: Actor, day: string) {
  const meals = roleCan(actor.role, 'meal.view') ? mealDay(ctx, actor, day) : null;
  let debt: { total: number; children: number } | null = null;
  if (roleCan(actor.role, 'fee.view')) {
    let total = 0;
    let n = 0;
    for (const r of ctx.db.all<Row>("SELECT id FROM children WHERE (? IS NULL OR branch_id = ?) AND status <> 'pending'", actor.branchId, actor.branchId)) {
      const b = totalsOf(ctx, r.id).balance;
      if (b > 0) {
        total += b;
        n++;
      }
    }
    debt = { total, children: n };
  }
  const incidents = roleCan(actor.role, 'child.care')
    ? (ctx.db.get<Row>('SELECT COUNT(*) AS n FROM incidents i JOIN children ch ON ch.id = i.child_id WHERE i.day = ? AND (? IS NULL OR ch.branch_id = ?)', day, actor.branchId, actor.branchId)!.n as number)
    : null;
  const late = roleCan(actor.role, 'attendance.mark')
    ? ctx.db
        .all<Row>(
          `SELECT ch.name, a.late_minutes, a.pickup_name FROM attendance a JOIN children ch ON ch.id = a.child_id WHERE a.day = ? AND a.late_minutes > 0 AND (? IS NULL OR ch.branch_id = ?)
           ORDER BY a.late_minutes DESC LIMIT 20`,
          day,
          actor.branchId,
          actor.branchId,
        )
        .map((r) => ({ name: r.name as string, minutes: r.late_minutes as number, by: (r.pickup_name as string) ?? '' }))
    : null;
  let transport: { trips: number; open: number; onBus: number; missed: ReturnType<typeof missedAlerts> } | null = null;
  if (roleCan(actor.role, 'trip.run')) {
    const ts = tripsOfDay(ctx, actor, day);
    transport = {
      trips: ts.length,
      open: ts.filter((x) => x.trip?.status === 'open').length,
      onBus: ts.reduce((a, x) => a + (x.trip?.counts.boarded ?? 0), 0),
      missed: missedAlerts(ctx, actor, day),
    };
  }
  return { day, meals, debt, incidents, late, transport };
}
