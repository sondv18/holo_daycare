// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ kiện cho checklist người mới, đọc từ API có sẵn của HOLO Daycare (chỉ GET, không sửa server).
// Mỗi dữ kiện đọc riêng: lỗi/thiếu quyền => undefined (coi như chưa biết, việc đó chưa đánh dấu).
import { apiGet } from './adapter.ts';
import type { Facts, Viewer } from './types.ts';

async function safe<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

/** Mọi ngày có thể có dữ liệu (điểm danh, phiếu thu). */
const ALL = 'from=2000-01-01&to=2099-12-31';

export async function loadFacts(v: Viewer): Promise<Facts> {
  const has = (p: string) => v.permissions.includes(p);
  const [shop, years, classes, children, report, payments] = await Promise.all([
    safe(() => apiGet<{ phone?: string | null; address?: string | null }>('/shop')),
    safe(() => apiGet<unknown[]>('/school-years')),
    has('class.view') ? safe(() => apiGet<unknown[]>('/classes')) : undefined,
    has('child.view') ? safe(() => apiGet<{ classId: string | null }[]>('/children')) : undefined,
    has('report.view') ? safe(() => apiGet<{ attendance: { present: number } }>(`/reports?${ALL}`)) : undefined,
    has('fee.view') ? safe(() => apiGet<{ kind?: string; status: string }[]>(`/fees/payments?${ALL}`)) : undefined,
  ]);
  return {
    centerInfo: shop ? !!(shop.phone?.trim() || shop.address?.trim()) : undefined,
    hasYear: Array.isArray(years) ? years.length > 0 : undefined,
    hasClass: Array.isArray(classes) ? classes.length > 0 : undefined,
    hasPlacedChild: Array.isArray(children) ? children.some((c) => !!c.classId) : undefined,
    hasAttendance: report?.attendance ? report.attendance.present > 0 : undefined,
    hasPayment: Array.isArray(payments) ? payments.some((p) => p.status === 'done' && p.kind !== 'refund') : undefined,
  };
}
