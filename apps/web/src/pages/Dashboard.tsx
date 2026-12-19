// SPDX-License-Identifier: GPL-3.0-or-later
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Baby, Bus, ClipboardCheck, ReceiptText, Soup } from 'lucide-react';
import { ROLE_LABELS, type ShopDto } from '@daycare/shared';
import { api } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { useApp } from '../lib/store.ts';
import { fmtVnd } from '../lib/format.ts';
import { Card, PageHeader } from '../components/ui.tsx';
import { ReportSection } from './Reports.tsx';
import { OnboardingChecklist } from '../onboarding/index.ts';

export default function Dashboard() {
  const me = useApp((s) => s.me)!;
  const can = useApp((s) => s.can);
  // Người xem được báo cáo: Tổng quan gồm luôn báo cáo (lối tắt thu gọn); người khác thấy hướng dẫn dùng
  const report = can('report.view');
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const links = [
    can('attendance.mark') && { to: '/attendance', icon: <ClipboardCheck size={22} />, title: t('Điểm danh'), text: t('Nhận trẻ theo buổi, báo nghỉ, giao trẻ cho người được ủy quyền') },
    can('trip.run') && { to: '/transport', icon: <Bus size={22} />, title: t('Đưa đón'), text: t('Chuyến xe hôm nay, lên / xuống xe, giao đúng người') },
    can('child.view') && { to: '/children', icon: <Baby size={22} />, title: t('Trẻ'), text: t('Hồ sơ, trường đang học, gói, người đón, tuyến xe') },
    can('meal.view') && { to: '/meals', icon: <Soup size={22} />, title: t('Suất ăn'), text: t('Suất trưa / xế, thực đơn tuần, cảnh báo dị ứng') },
    can('fee.view') && { to: '/fees', icon: <ReceiptText size={22} />, title: t('Phí bán trú'), text: t('Phí tháng, công nợ, phiếu thu, phiếu báo phí') },
  ].filter(Boolean) as { to: string; icon: React.ReactNode; title: string; text: string }[];
  return (
    <div className="space-y-4">
      <PageHeader title={shop.data?.name ?? 'HOLO Daycare'} subtitle={`${me.fullName} · ${t(ROLE_LABELS[me.role])}`} />
      <OnboardingChecklist />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {links.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className={
              report
                ? 'flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-300 hover:shadow-sm'
                : 'rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300 hover:shadow-sm'
            }
          >
            <div className="text-brand-600">{l.icon}</div>
            <div className={report ? 'font-semibold' : 'mt-2 font-semibold'}>{l.title}</div>
            {!report && <div className="text-sm text-slate-500">{l.text}</div>}
          </Link>
        ))}
      </div>
      <Overview />
      {report ? (
        <ReportSection />
      ) : (
        <Card title={t('Cách dùng HOLO Daycare')}>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">
            <li>{t('Trưa / chiều: chạy chuyến đón ở màn Đưa đón (xuống xe là nhận vào buổi) hoặc bấm Nhận trẻ ở Điểm danh; trẻ nghỉ thì bấm Báo nghỉ.')}</li>
            <li>{t('Trong buổi: kèm học bài, ghi sổ liên lạc (ăn, nghỉ trưa, học bài), sự cố nếu có.')}</li>
            <li>{t('Cuối buổi: bấm Giao trẻ, chỉ chọn người có ảnh trong danh sách ủy quyền và đối chiếu mặt trước khi giao; buổi trưa đưa trẻ về trường.')}</li>
          </ol>
        </Card>
      )}
    </div>
  );
}

interface OverviewDto {
  day: string;
  meals: { totalMeals: number; totalLunch: number; totalSnack: number; warnings: { childId: string; childName: string; className: string; dishes: unknown[] }[]; classes: { present: number; enrolled: number; notice: number }[] } | null;
  debt: { total: number; children: number } | null;
  incidents: number | null;
  late: { name: string; minutes: number; by: string }[] | null;
  transport: { trips: number; open: number; onBus: number; missed: { childId: string; name: string; routeName: string; stopName: string; note: string }[] } | null;
}

/** Hôm nay: sĩ số có mặt, suất ăn, cảnh báo dị ứng, đón muộn, sự cố, công nợ. */
function Overview() {
  const q = useQuery({ queryKey: ['overview'], queryFn: () => api.get<OverviewDto>('/overview') });
  const d = q.data;
  if (!d) return null;
  const present = d.meals?.classes.reduce((a, c) => a + c.present, 0) ?? null;
  const enrolled = d.meals?.classes.reduce((a, c) => a + c.enrolled, 0) ?? null;
  const notice = d.meals?.classes.reduce((a, c) => a + c.notice, 0) ?? null;
  const hit = d.meals?.warnings.filter((w) => w.dishes.length > 0) ?? [];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {present !== null && (
        <Card>
          <div className="text-xs text-slate-500">{t('Có mặt hôm nay')}</div>
          <div className="text-2xl font-bold tabular">
            {present}/{enrolled}
          </div>
          <div className="text-xs text-slate-500">{t('{n} trẻ nghỉ có báo', { n: notice ?? 0 })}</div>
        </Card>
      )}
      {d.meals && (
        <Card>
          <div className="text-xs text-slate-500">{t('Suất ăn hôm nay')}</div>
          <div className="text-2xl font-bold tabular">
            {t('{l} trưa · {s} xế', { l: d.meals.totalLunch, s: d.meals.totalSnack })}
          </div>
          <div className={hit.length ? 'text-xs font-semibold text-red-700' : 'text-xs text-slate-500'}>{t('{n} trẻ trùng món dị ứng', { n: hit.length })}</div>
        </Card>
      )}
      {d.late && (
        <Card>
          <div className="text-xs text-slate-500">{t('Đón muộn hôm nay')}</div>
          <div className="text-2xl font-bold tabular">{d.late.length}</div>
          <div className="truncate text-xs text-slate-500">{d.late.map((l) => `${l.name} (${l.minutes}')`).join(', ')}</div>
        </Card>
      )}
      {d.debt && (
        <Card>
          <div className="text-xs text-slate-500">{t('Công nợ phí bán trú')}</div>
          <div className="text-2xl font-bold tabular">{fmtVnd(d.debt.total)}</div>
          <div className="text-xs text-slate-500">{t('{n} trẻ còn nợ', { n: d.debt.children })}</div>
        </Card>
      )}
      {d.transport && (
        <Card className={d.transport.missed.length ? 'ring-2 ring-red-300' : ''}>
          <Link to="/transport" className="block">
            <div className="text-xs text-slate-500">{t('Chuyến xe hôm nay')}</div>
            <div className="text-2xl font-bold tabular">{d.transport.trips}</div>
            <div className="text-xs text-slate-500">{t('{o} chuyến đang chạy · {b} trẻ trên xe', { o: d.transport.open, b: d.transport.onBus })}</div>
            {d.transport.missed.map((m) => (
              <div key={m.childId} className="text-xs font-semibold text-red-700">
                {t('Chưa đón được {n} ({r}, {s}): {x}', { n: m.name, r: m.routeName, s: m.stopName, x: m.note })}
              </div>
            ))}
          </Link>
        </Card>
      )}
      {d.incidents !== null && d.incidents > 0 && (
        <Card>
          <div className="text-xs text-slate-500">{t('Sự cố hôm nay')}</div>
          <div className="text-2xl font-bold text-red-700 tabular">{d.incidents}</div>
        </Card>
      )}
    </div>
  );
}
