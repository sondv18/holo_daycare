// SPDX-License-Identifier: GPL-3.0-or-later
// Điểm danh theo nhóm, theo buổi (trưa / chiều / cả ngày): nhận trẻ, báo nghỉ, giao trẻ cho người được ủy quyền hoặc
// đưa về trường, buổi phát sinh / buổi bù, sổ liên lạc + học bài.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  DAY_STATE_LABELS,
  HOMEWORK_LABELS,
  HOMEWORK_LEVELS,
  IN_SOURCE_LABELS,
  OUT_MODE_LABELS,
  SESSION_LABELS,
  type Session,
  MEAL_LEVELS,
  MEAL_LEVEL_LABELS,
  NAP_LEVELS,
  NAP_LEVEL_LABELS,
  type ClassDto,
  type DailyNoteDto,
  type DayState,
  type PickupOptionDto,
  type RollItemDto,
  type RollDto,
} from '@daycare/shared';
import { api } from '../lib/api.ts';
import { t, tMsg } from '../lib/i18n.ts';
import { fmtTime, fmtVnd, todayIso } from '../lib/format.ts';
import { useApp } from '../lib/store.ts';
import { Badge, Button, Card, Empty, Field, Input, Loading, Modal, PageHeader, Select, Textarea } from '../components/ui.tsx';
import { Avatar, ReasonDialog, STATE_COLORS, ageText, useAct } from '../components/kids.tsx';

const STATES: DayState[] = ['pending', 'present', 'out', 'notice', 'absent'];

export default function Attendance() {
  const can = useApp((s) => s.can);
  const [sp, setSp] = useSearchParams();
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get<ClassDto[]>('/classes') });
  const active = (classes.data ?? []).filter((c) => c.active);
  const classId = sp.get('classId') ?? '';
  const day = sp.get('day') ?? todayIso();
  const today = day === todayIso();
  const session = (sp.get('session') ?? '') as Session | '';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    n.set(k, v);
    setSp(n, { replace: true });
  };
  useEffect(() => {
    if (!classId && active.length > 0) set('classId', active[0]!.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, active.length]);
  const roll = useQuery({ queryKey: ['roll', classId, day, session], queryFn: () => api.get<RollDto>(`/attendance?classId=${classId}&day=${day}${session ? `&session=${session}` : ''}`), enabled: !!classId });
  // Hướng dẫn: bước đầu màn chỉ hiện khi danh sách đã tải (hoặc biết chắc chưa có nhóm), để bộ đếm "Bước x/y" và
  // các bước có điều kiện (đếm trạng thái, danh sách trẻ) tính đúng ngay cả khi bấm ❓ lúc đang tải.
  const tourReady = !!classes.data && (active.length === 0 || !!roll.data);
  const [filter, setFilter] = useState<DayState | ''>('');
  const [out, setOut] = useState<RollItemDto | null>(null);
  const [note, setNote] = useState<RollItemDto | null>(null);
  const [undo, setUndo] = useState<RollItemDto | null>(null);
  const [leave, setLeave] = useState<RollItemDto | null>(null);
  const [checkIn, setCheckIn] = useState<RollItemDto | null>(null);
  const [showExtra, setShowExtra] = useState(false);
  const { busy, run } = useAct();
  const r = roll.data;
  const ses = r?.session ?? 'afternoon';
  const inList = (i: RollItemDto) => i.scheduled || !!i.checkInAt;
  const extras = (r?.items ?? []).filter((i) => !inList(i));
  return (
    <div>
      <PageHeader
        title={t('Điểm danh')}
        subtitle={r ? t('{c} · {s} · giờ đón muộn nhất {h}', { c: r.className, s: t(SESSION_LABELS[r.session]), h: r.pickupEnd }) : undefined}
        actions={
          <>
            <Select data-tour={tourReady ? 'attendance-class' : undefined} className="w-64" value={classId} onChange={(e) => set('classId', e.target.value)}>
              {active.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </Select>
            {r && r.sessions.length > 1 && (
              <Select className="w-40" value={ses} onChange={(e) => set('session', e.target.value)}>
                {r.sessions.map((s) => (
                  <option key={s} value={s}>
                    {t(SESSION_LABELS[s])}
                  </option>
                ))}
              </Select>
            )}
            <Input type="date" className="w-40" value={day} max={todayIso()} onChange={(e) => set('day', e.target.value || todayIso())} />
          </>
        }
      />
      {classes.data && active.length === 0 && (
        <Empty title={t('Chưa có nhóm')}>{can('class.manage') ? <Link to="/classes">{t('Tạo nhóm ở màn Nhóm bán trú.')}</Link> : t('Bạn chưa được phân công nhóm nào.')}</Empty>
      )}
      {classId && !r && <Loading />}
      {r && (
        <>
          <div data-tour="attendance-states" className="mb-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setFilter('')}>
              <Badge color={filter === '' ? 'blue' : 'slate'}>
                {t('Tất cả')} {r.counts.total}
              </Badge>
            </button>
            {STATES.map((s) => (
              <button key={s} type="button" onClick={() => setFilter(filter === s ? '' : s)}>
                <Badge color={filter === s || filter === '' ? STATE_COLORS[s] : 'slate'}>
                  {t(DAY_STATE_LABELS[s])} {r.counts[s]}
                </Badge>
              </button>
            ))}
          </div>
          {!today && <p className="mb-3 text-sm text-amber-700">{t('Đang xem ngày đã qua: chỉ xem, không đón trả.')}</p>}
          <div data-tour="attendance-list" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {r.items
              .filter((i) => (inList(i) || showExtra) && (!filter || i.state === filter))
              .map((i) => (
                <Card key={i.childId} className={i.allergies.length ? 'ring-1 ring-red-200' : ''}>
                  <div className="flex items-start gap-3">
                    <Avatar src={null} name={i.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/children/${i.childId}`} className="font-semibold hover:underline">
                        {i.name}
                      </Link>
                      {i.nickname && <span className="ml-1 text-sm text-slate-500">({i.nickname})</span>}
                      <div className="text-xs text-slate-500">
                        {i.code} · {ageText(i.ageMonths)} {i.schoolClass && `· ${t('lớp {c}', { c: i.schoolClass })}`}
                      </div>
                      {!i.scheduled && <div className="text-xs font-semibold text-amber-700">{i.makeupOf ? t('Buổi bù cho ngày {d}', { d: i.makeupOf.split('|')[0]! }) : t('Buổi phát sinh ngoài lịch')}</div>}
                      {i.busNote && <div className="text-xs text-sky-700">{t('Xe: {n}', { n: i.busNote })}</div>}
                      {i.allergies.length > 0 && <div className="text-xs font-semibold text-red-700">{t('Dị ứng: {a}', { a: i.allergies.join(', ') })}</div>}
                    </div>
                    <Badge color={STATE_COLORS[i.state]}>{t(DAY_STATE_LABELS[i.state])}</Badge>
                  </div>
                  <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                    {i.checkInAt && (
                      <div>
                        {t('Đến {t}', { t: fmtTime(i.checkInAt) })} {i.inSource && `· ${t(IN_SOURCE_LABELS[i.inSource])}`} {i.broughtBy && `· ${i.broughtBy}`} {i.checkInBy && `· ${t('nhận: {n}', { n: i.checkInBy })}`}
                      </div>
                    )}
                    {i.checkOutAt && (
                      <div>
                        {t('Về {t}', { t: fmtTime(i.checkOutAt) })} {i.outMode && `· ${t(OUT_MODE_LABELS[i.outMode])}`} · {i.pickupName} {i.pickupRelation && `(${i.pickupRelation})`}{' '}
                        {i.checkOutBy && `· ${t('giao: {n}', { n: i.checkOutBy })}`}
                      </div>
                    )}
                    {i.lateMinutes > 0 && (
                      <div className="font-semibold text-red-700">
                        {t('Đón muộn {m} phút', { m: i.lateMinutes })} {i.lateFee > 0 && `· ${fmtVnd(i.lateFee)}`}
                      </div>
                    )}
                    {i.leaveReason && <div>{t('Lý do nghỉ: {r}', { r: i.leaveReason })}</div>}
                    {i.note && <div>{i.note}</div>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {today && (i.state === 'pending' || i.state === 'notice' || i.state === 'absent') && (
                      <Button size="sm" onClick={() => setCheckIn(i)}>
                        {t('Nhận trẻ')}
                      </Button>
                    )}
                    {today && i.state === 'present' && (
                      <Button size="sm" onClick={() => setOut(i)}>
                        {t('Giao trẻ')}
                      </Button>
                    )}
                    {i.state === 'pending' && i.scheduled && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setLeave(i)}>
                          {t('Báo nghỉ')}
                        </Button>
                        <Button size="sm" variant="ghost" loading={busy} onClick={() => void run(() => api.post('/attendance/absent', { childId: i.childId, session: ses, day }), t('Đã ghi nghỉ không báo'))}>
                          {t('Nghỉ không báo')}
                        </Button>
                      </>
                    )}
                    {can('child.care') && (i.state === 'present' || i.state === 'out') && (
                      <Button size="sm" variant={i.hasDailyNote ? 'ghost' : 'outline'} onClick={() => setNote(i)}>
                        {i.hasDailyNote ? t('Sửa nhận xét') : t('Nhận xét')}
                      </Button>
                    )}
                    {can('attendance.undo') && (i.state === 'present' || i.state === 'out' || i.state === 'absent') && (
                      <Button size="sm" variant="ghost" onClick={() => setUndo(i)}>
                        {t('Hủy điểm danh')}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
          </div>
          {extras.length > 0 && (
            <div className="mt-4">
              <Button size="sm" variant="ghost" onClick={() => setShowExtra(!showExtra)}>
                {showExtra ? t('Ẩn trẻ ngoài lịch hôm nay') : t('Hiện {n} trẻ ngoài lịch hôm nay (buổi phát sinh / học bù)', { n: extras.length })}
              </Button>
            </div>
          )}
          {r.items.length === 0 && <Empty title={t('Nhóm chưa có trẻ')}>{t('Xếp trẻ vào nhóm ở màn Nhóm bán trú.')}</Empty>}
        </>
      )}
      {out && <PickupDialog item={out} session={ses} onClose={() => setOut(null)} />}
      {checkIn && <CheckInDialog item={checkIn} session={ses} day={day} onClose={() => setCheckIn(null)} />}
      {note && <NoteDialog item={note} day={day} onClose={() => setNote(null)} />}
      {undo && (
        <ReasonDialog
          danger
          busy={busy}
          title={t('Hủy điểm danh của {n}', { n: undo.name })}
          onClose={() => setUndo(null)}
          onSubmit={(reason) => void run(() => api.post('/attendance/undo', { childId: undo.childId, session: ses, day, reason }), t('Đã hủy điểm danh')).then((x) => x !== undefined && setUndo(null))}
        >
          <p className="text-sm text-slate-600">{t('Phí đón muộn của buổi này (nếu có) sẽ bị hủy theo; buổi bù đã dùng được trả lại.')}</p>
        </ReasonDialog>
      )}
      {leave && (
        <ReasonDialog
          busy={busy}
          title={t('Báo nghỉ cho {n}', { n: leave.name })}
          onClose={() => setLeave(null)}
          onSubmit={(reason) =>
            void run(() => api.post(`/children/${leave.childId}/leaves`, { fromDay: day, toDay: day, reason, source: t('Báo tại trung tâm') }), t('Đã ghi báo nghỉ')).then(
              (x) => x !== undefined && setLeave(null),
            )
          }
        >
          <p className="text-sm text-slate-600">{t('Báo trước giờ chốt suất ăn thì ngày nghỉ được hoàn tiền ăn và được học bù (gói tháng).')}</p>
        </ReasonDialog>
      )}
    </div>
  );
}

/** Giao trẻ: chỉ chọn được người trong danh sách ủy quyền còn hiệu lực, có ảnh để đối chiếu. */
function CheckInDialog({ item, session, day, onClose }: { item: RollItemDto; session: Session; day: string; onClose: () => void }) {
  const { busy, run } = useAct();
  const [source, setSource] = useState<'school' | 'parent'>('school');
  const [by, setBy] = useState('');
  return (
    <Modal
      open
      onClose={onClose}
      title={t('Nhận {n} vào buổi', { n: item.name })}
      footer={
        <Button loading={busy} onClick={() => void run(() => api.post('/attendance/in', { childId: item.childId, session, day, source, broughtBy: by }), t('Đã nhận {n}', { n: item.name })).then((x) => x !== undefined && onClose())}>
          {t('Xác nhận')}
        </Button>
      }
    >
      <div className="space-y-3">
        <Field label={t('Trẻ đến từ')}>
          <Select value={source} onChange={(e) => setSource(e.target.value as 'school' | 'parent')}>
            <option value="school">{t(IN_SOURCE_LABELS.school)}</option>
            <option value="parent">{t(IN_SOURCE_LABELS.parent)}</option>
          </Select>
        </Field>
        <Field label={source === 'school' ? t('Cô đón') : t('Người đưa')}>
          <Input value={by} onChange={(e) => setBy(e.target.value)} />
        </Field>
        {!item.scheduled && <p className="text-sm text-amber-700">{t('Trẻ không có lịch buổi này: ghi là buổi phát sinh (gói tháng dùng buổi bù nếu còn).')}</p>}
        <p className="text-xs text-slate-500">{t('Trẻ đi xe đón: xác nhận ở màn Đưa đón, khi xuống xe trẻ tự được nhận vào buổi.')}</p>
      </div>
    </Modal>
  );
}

function PickupDialog({ item, session, onClose }: { item: RollItemDto; session: Session; onClose: () => void }) {
  const { busy, run } = useAct();
  const opts = useQuery({ queryKey: ['pickup', item.childId], queryFn: () => api.get<PickupOptionDto[]>(`/attendance/pickup/${item.childId}`) });
  const [sel, setSel] = useState('');
  const [note, setNote] = useState('');
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={t('Giao {n} cho người đón', { n: item.name })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Đóng')}
          </Button>
          {session === 'lunch' && (
            <Button
              variant="outline"
              loading={busy}
              onClick={() => void run(() => api.post('/attendance/out', { childId: item.childId, session, mode: 'school', note }), t('Đã đưa trẻ về trường')).then((x) => x !== undefined && onClose())}
            >
              {t('Đưa về trường')}
            </Button>
          )}
          <Button
            disabled={!sel}
            loading={busy}
            onClick={() => void run(() => api.post('/attendance/out', { childId: item.childId, session, mode: 'guardian', guardianId: sel, note }), t('Đã giao trẻ')).then((x) => x !== undefined && onClose())}
          >
            {t('Xác nhận giao trẻ')}
          </Button>
        </>
      }
    >
      {!opts.data ? (
        <Loading />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">{t('Đối chiếu khuôn mặt với ảnh và giấy tờ trước khi giao. Người không có trong danh sách: không giao trẻ, báo quản lý và gọi phụ huynh.')}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.data.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={!!o.blocked}
                onClick={() => setSel(o.id)}
                className={`flex items-center gap-3 rounded-lg border p-2 text-left ${o.blocked ? 'cursor-not-allowed border-slate-200 opacity-50' : sel === o.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-brand-400'}`}
              >
                <Avatar src={o.photo} name={o.name} size={72} />
                <div className="min-w-0 text-sm">
                  <div className="font-semibold">{o.name}</div>
                  <div className="text-slate-600">
                    {o.relation} · {o.phone}
                  </div>
                  {o.idNote && <div className="text-xs text-slate-500">{o.idNote}</div>}
                  {o.blocked && <div className="text-xs font-semibold text-red-700">{tMsg(o.blocked)}</div>}
                </div>
              </button>
            ))}
          </div>
          {opts.data.length === 0 && <p className="text-sm font-semibold text-red-700">{t('Trẻ chưa có người được ủy quyền đón. Không giao trẻ; liên hệ văn phòng.')}</p>}
          <Field label={t('Ghi chú')}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      )}
    </Modal>
  );
}

function NoteDialog({ item, day, onClose }: { item: RollItemDto; day: string; onClose: () => void }) {
  const { busy, run } = useAct();
  const q = useQuery({ queryKey: ['note', item.childId, day], queryFn: () => api.get<{ note: DailyNoteDto | null }>(`/notes?childId=${item.childId}&day=${day}`) });
  const [f, setF] = useState<{ meal: string; nap: string; homework: string; hygiene: string; activity: string; comment: string } | null>(null);
  useEffect(() => {
    if (q.data && !f) {
      const n = q.data.note;
      setF({ meal: n?.meal ?? '', nap: n?.nap ?? '', homework: n?.homework ?? '', hygiene: n?.hygiene ?? '', activity: n?.activity ?? '', comment: n?.comment ?? '' });
    }
  }, [q.data, f]);
  return (
    <Modal
      open
      onClose={onClose}
      title={t('Sổ liên lạc: {n}', { n: item.name })}
      footer={
        <Button loading={busy} disabled={!f} onClick={() => void run(() => api.put('/notes', { childId: item.childId, day, ...f }), t('Đã lưu nhận xét')).then((x) => x !== undefined && onClose())}>
          {t('Lưu')}
        </Button>
      }
    >
      {!f ? (
        <Loading />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('Ăn uống')}>
              <Select value={f.meal} onChange={(e) => setF({ ...f, meal: e.target.value })}>
                <option value="">—</option>
                {MEAL_LEVELS.map((m) => (
                  <option key={m} value={m}>
                    {t(MEAL_LEVEL_LABELS[m])}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('Nghỉ trưa')}>
              <Select value={f.nap} onChange={(e) => setF({ ...f, nap: e.target.value })}>
                <option value="">—</option>
                {NAP_LEVELS.map((m) => (
                  <option key={m} value={m}>
                    {t(NAP_LEVEL_LABELS[m])}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label={t('Học bài')}>
            <Select value={f.homework} onChange={(e) => setF({ ...f, homework: e.target.value })}>
              <option value="">—</option>
              {HOMEWORK_LEVELS.map((m) => (
                <option key={m} value={m}>
                  {t(HOMEWORK_LABELS[m])}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('Vệ sinh')}>
            <Input value={f.hygiene} onChange={(e) => setF({ ...f, hygiene: e.target.value })} />
          </Field>
          <Field label={t('Hoạt động trong ngày')}>
            <Textarea rows={2} value={f.activity} onChange={(e) => setF({ ...f, activity: e.target.value })} />
          </Field>
          <Field label={t('Nhận xét của cô')}>
            <Textarea rows={3} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} />
          </Field>
        </div>
      )}
    </Modal>
  );
}
