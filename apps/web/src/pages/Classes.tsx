// SPDX-License-Identifier: GPL-3.0-or-later
// Danh sách lớp theo năm học và khối tuổi.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BAND_LABELS, SESSION_SHORT, type ClassDto } from '@daycare/shared';
import { api } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { fmtVnd } from '../lib/format.ts';
import { useApp } from '../lib/store.ts';
import { Badge, Button, Card, Empty, Loading, PageHeader, Select } from '../components/ui.tsx';
import { ClassForm, useCatalog } from '../components/kids.tsx';

const BAND_COLORS: Record<string, string> = { primary: 'teal', secondary: 'blue', mixed: 'violet', summer: 'amber' };

export default function Classes() {
  const can = useApp((s) => s.can);
  const nav = useNavigate();
  const cat = useCatalog();
  const [yearId, setYearId] = useState('');
  const [all, setAll] = useState(false);
  const [form, setForm] = useState(false);
  const list = useQuery({ queryKey: ['classes', yearId, all], queryFn: () => api.get<ClassDto[]>(`/classes?all=${all ? 1 : 0}${yearId ? `&yearId=${yearId}` : ''}`) });
  if (!list.data) return <Loading />;
  return (
    <div>
      <PageHeader title={t('Nhóm bán trú')} actions={can('class.manage') && <Button data-tour="classes-add" onClick={() => setForm(true)}>{t('+ Thêm nhóm')}</Button>} />
      <div data-tour="classes-filter" className="mb-3 flex flex-wrap gap-2">
        <Select className="w-48" value={yearId} onChange={(e) => setYearId(e.target.value)}>
          <option value="">{t('Mọi năm học / kỳ')}</option>
          {cat.years.map((y) => (
            <option key={y.id} value={y.id}>
              {y.name}
            </option>
          ))}
        </Select>
        <Select className="w-48" value={all ? '1' : '0'} onChange={(e) => setAll(e.target.value === '1')}>
          <option value="0">{t('Nhóm đang hoạt động')}</option>
          <option value="1">{t('Cả nhóm đã đóng')}</option>
        </Select>
      </div>
      {list.data.length === 0 ? (
        <Empty title={t('Chưa có nhóm nào')}>{t('Thêm năm học / kỳ hè trong Danh mục, rồi thêm nhóm bán trú theo cấp và buổi.')}</Empty>
      ) : (
        <Card tour="classes-list">
          <div className="divide-y divide-slate-100">
            {list.data.map((c) => (
              <button key={c.id} type="button" onClick={() => nav(`/classes/${c.id}`)} className="flex w-full flex-wrap items-center gap-3 py-2 text-left hover:bg-slate-50">
                <div className="min-w-56 flex-1">
                  <div className="font-medium">
                    {c.code} · {c.name} <Badge color={BAND_COLORS[c.band]}>{t(BAND_LABELS[c.band])}</Badge> <span className="text-xs text-slate-500">{c.sessions.map((s) => t(SESSION_SHORT[s])).join(' · ')}</span> {!c.active && <Badge>{t('Đã đóng')}</Badge>}
                  </div>
                  <div className="text-xs text-slate-500">
                    {c.schoolYearName} · {c.branchName} · {c.roomName ?? t('Chưa xếp phòng')} · {c.teacherName ?? t('Chưa có giáo viên')}
                    {c.assistantName ? ` + ${c.assistantName}` : ''}
                  </div>
                </div>
                <div className="w-28 text-sm tabular">{t('Sĩ số {a}/{b}', { a: c.enrolled, b: c.capacity })}</div>
                <div className="w-40 text-right text-sm tabular">
                  {fmtVnd(c.tuition)}
                  <div className="text-xs text-slate-500">{t('Ăn {a}/ngày', { a: fmtVnd(c.mealPrice) })}</div>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
      {form && <ClassForm c={null} onClose={() => setForm(false)} />}
    </div>
  );
}
