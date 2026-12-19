// SPDX-License-Identifier: GPL-3.0-or-later
// Đưa đón: chuyến trong ngày (lập chuyến, xác nhận lên / xuống xe, vắng ở điểm đón, giao đúng người, không kết thúc khi
// còn trẻ trên xe) và quản lý tuyến xe (điểm đón, trẻ đi tuyến). docs/02-dac-ta.md mục 9: BR-41..46.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DIRECTION_LABELS,
  DIRECTION_SHORT,
  DIRECTIONS,
  SESSION_LABELS,
  SESSIONS,
  TRIP_RIDER_LABELS,
  type ChildDto,
  type Direction,
  type PickupOptionDto,
  type RiderDto,
  type RouteDto,
  type Session,
  type StaffDto,
  type TripDto,
  type TripRiderDto,
  type TripRiderState,
} from '@daycare/shared';
import { api } from '../lib/api.ts';
import { t, tMsg } from '../lib/i18n.ts';
import { fmtTime, todayIso } from '../lib/format.ts';
import { useApp } from '../lib/store.ts';
import { Badge, Button, Card, Empty, Field, Input, Loading, Modal, PageHeader, Select, Switch, Tabs } from '../components/ui.tsx';
import { Avatar, ReasonDialog, useAct, useCatalog } from '../components/kids.tsx';

const RIDER_COLORS: Record<TripRiderState, string> = { waiting: 'slate', boarded: 'amber', alighted: 'emerald', missed: 'red', returned: 'violet' };
const DIR_COLORS: Record<Direction, string> = { to_center: 'teal', to_school: 'blue', to_home: 'violet' };

export default function Transport() {
  const can = useApp((s) => s.can);
  const [tab, setTab] = useState<'today' | 'routes'>('today');
  return (
    <div>
      <PageHeader
        title={t('Đưa đón')}
        subtitle={t('Chuyến xe đón trẻ ở trường, đưa về trường, đưa về nhà')}
        actions={
          can('route.manage') ? (
            <Tabs
              tour="transport-tabs"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'today', label: t('Chuyến hôm nay') },
                { id: 'routes', label: t('Tuyến xe') },
              ]}
            />
          ) : undefined
        }
      />
      {tab === 'today' ? <Today /> : <Routes />}
    </div>
  );
}

// ---------------------------------------------------------------- chuyến hôm nay
function Today() {
  const day = todayIso();
  const q = useQuery({ queryKey: ['trips', day], queryFn: () => api.get<{ route: RouteDto; trip: TripDto | null; expected: number }[]>(`/trips?day=${day}`) });
  const [open, setOpen] = useState<string | null>(null);
  const { busy, run } = useAct();
  if (!q.data) return <Loading />;
  if (!q.data.length)
    return (
      <div data-tour="transport-trips">
        <Empty title={t('Chưa có tuyến xe')}>{t('Bạn chưa được phân công tuyến nào, hoặc trung tâm chưa tạo tuyến.')}</Empty>
      </div>
    );
  return (
    <>
      <div data-tour="transport-trips" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {q.data.map(({ route, trip, expected }) => (
          <Card key={route.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold">
                  {route.departAt} · {route.name}
                </div>
                <div className="text-xs text-slate-500">
                  {t(SESSION_LABELS[route.session])} · {route.vehicle || '—'} · {route.driverName || '—'} {route.assistantName && `· ${t('phụ xe {n}', { n: route.assistantName })}`}
                </div>
              </div>
              <Badge color={DIR_COLORS[route.direction]}>{t(DIRECTION_SHORT[route.direction])}</Badge>
            </div>
            {trip ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                {(['waiting', 'boarded', 'alighted', 'missed', 'returned'] as TripRiderState[])
                  .filter((s) => trip.counts[s])
                  .map((s) => (
                    <Badge key={s} color={RIDER_COLORS[s]}>
                      {t(TRIP_RIDER_LABELS[s])} {trip.counts[s]}
                    </Badge>
                  ))}
                {trip.status === 'done' && <Badge color="blue">{t('Đã kết thúc {t}', { t: fmtTime(trip.finishedAt!) })}</Badge>}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">{t('{n} trẻ theo lịch hôm nay', { n: expected })}</p>
            )}
            <div className="mt-3">
              {trip ? (
                <Button size="sm" onClick={() => setOpen(trip.id)}>
                  {trip.status === 'open' ? t('Mở chuyến') : t('Xem chuyến')}
                </Button>
              ) : (
                <Button size="sm" loading={busy} onClick={() => void run(() => api.post<TripDto>('/trips', { routeId: route.id, day }), t('Đã lập chuyến')).then((x) => x && setOpen(x.id))}>
                  {t('Lập chuyến')}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      {open && <TripDialog id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function TripDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useQuery({ queryKey: ['trip', id], queryFn: () => api.get<TripDto>(`/trips/${id}`) });
  const { busy, run } = useAct();
  const [miss, setMiss] = useState<TripRiderDto | null>(null);
  const [ret, setRet] = useState<TripRiderDto | null>(null);
  const [hand, setHand] = useState<TripRiderDto | null>(null);
  const tr = q.data;
  const isOpen = tr?.status === 'open';
  const act = (path: string, body: object, ok: string) => run(() => api.post<TripDto>(`/trips/${id}/${path}`, body), ok);
  return (
    <Modal
      open
      wide="xl"
      onClose={onClose}
      title={tr ? `${tr.departAt} · ${tr.routeName} · ${t(DIRECTION_LABELS[tr.direction])}` : t('Chuyến xe')}
      footer={
        <>
          {isOpen && (
            <Button variant="outline" loading={busy} onClick={() => void run(() => api.post('/trips', { routeId: tr!.routeId, day: tr!.day }), t('Đã cập nhật danh sách'))}>
              {t('Cập nhật danh sách')}
            </Button>
          )}
          {isOpen && (
            <Button loading={busy} onClick={() => void act('finish', {}, t('Đã kết thúc chuyến'))}>
              {t('Kết thúc chuyến')}
            </Button>
          )}
        </>
      }
    >
      {!tr ? (
        <Loading />
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            {tr.direction === 'to_center'
              ? t('Xác nhận từng trẻ lên xe ở trường; xuống xe tại trung tâm là trẻ được nhận vào buổi.')
              : tr.direction === 'to_school'
                ? t('Trẻ lên xe là rời trung tâm; xuống xe là đã giao về trường.')
                : t('Trẻ lên xe là rời trung tâm; xuống xe phải giao đúng người được ủy quyền, không có người hợp lệ thì đưa trẻ về trung tâm.')}
          </p>
          {tr.counts.boarded > 0 && <p className="rounded bg-amber-50 p-2 text-sm font-semibold text-amber-800">{t('Còn {n} trẻ trên xe', { n: tr.counts.boarded })}</p>}
          {tr.riders.length === 0 && <Empty title={t('Không có trẻ trên chuyến này')} />}
          <div className="divide-y divide-slate-100">
            {tr.riders.map((r) => (
              <div key={r.childId} className="flex flex-wrap items-center gap-3 py-2">
                <div className="w-14 text-sm font-semibold text-slate-500">{r.stopTime}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">
                    {r.childName} <span className="text-xs font-normal text-slate-500">{r.childCode}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {r.stopName} {r.schoolClass && `· ${t('lớp {c}', { c: r.schoolClass })}`} {r.schoolName && `· ${r.schoolName}`}
                  </div>
                  {r.allergies.length > 0 && <div className="text-xs font-semibold text-red-700">{t('Dị ứng: {a}', { a: r.allergies.join(', ') })}</div>}
                  {(r.receiverName || r.note) && (
                    <div className="text-xs text-slate-600">
                      {r.boardedAt && t('Lên {t}', { t: fmtTime(r.boardedAt) })} {r.alightedAt && `· ${t('Xuống {t}', { t: fmtTime(r.alightedAt) })}`} {r.receiverName && `· ${r.receiverName}`} {r.note && `· ${r.note}`}
                    </div>
                  )}
                </div>
                <Badge color={RIDER_COLORS[r.state]}>{t(TRIP_RIDER_LABELS[r.state])}</Badge>
                {isOpen && (
                  <div className="flex flex-wrap gap-1.5">
                    {(r.state === 'waiting' || r.state === 'missed') && (
                      <Button size="sm" loading={busy} onClick={() => void act('board', { childId: r.childId }, t('{n} đã lên xe', { n: r.childName }))}>
                        {t('Lên xe')}
                      </Button>
                    )}
                    {r.state === 'waiting' && (
                      <Button size="sm" variant="ghost" onClick={() => setMiss(r)}>
                        {t('Vắng')}
                      </Button>
                    )}
                    {r.state === 'boarded' &&
                      (tr.direction === 'to_home' ? (
                        <>
                          <Button size="sm" onClick={() => setHand(r)}>
                            {t('Giao trẻ')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setRet(r)}>
                            {t('Đưa về trung tâm')}
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" loading={busy} onClick={() => void act('alight', { childId: r.childId }, t('{n} đã xuống xe', { n: r.childName }))}>
                          {t('Xuống xe')}
                        </Button>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {miss && (
        <ReasonDialog
          busy={busy}
          title={t('{n} không có ở điểm đón', { n: miss.childName })}
          onClose={() => setMiss(null)}
          onSubmit={(note) => void act('miss', { childId: miss.childId, note }, t('Đã ghi vắng')).then((x) => x && setMiss(null))}
        >
          <p className="text-sm text-slate-600">{t('Gọi phụ huynh và báo văn phòng. Trẻ chưa được điểm danh sẽ hiện cảnh báo trên Tổng quan.')}</p>
        </ReasonDialog>
      )}
      {ret && (
        <ReasonDialog
          busy={busy}
          title={t('Đưa {n} về trung tâm', { n: ret.childName })}
          onClose={() => setRet(null)}
          onSubmit={(note) => void act('return', { childId: ret.childId, note }, t('Trẻ trở lại trung tâm')).then((x) => x && setRet(null))}
        >
          <p className="text-sm text-slate-600">{t('Không có người được ủy quyền ở điểm trả: không giao trẻ, đưa trẻ về trung tâm và gọi phụ huynh.')}</p>
        </ReasonDialog>
      )}
      {hand && <HandOverDialog tripId={id} rider={hand} onClose={() => setHand(null)} />}
    </Modal>
  );
}

/** BR-44: giao trẻ ở điểm trả cho người được ủy quyền, đối chiếu ảnh. */
function HandOverDialog({ tripId, rider, onClose }: { tripId: string; rider: TripRiderDto; onClose: () => void }) {
  const { busy, run } = useAct();
  const opts = useQuery({ queryKey: ['trip-pickup', tripId, rider.childId], queryFn: () => api.get<PickupOptionDto[]>(`/trips/${tripId}/pickup/${rider.childId}`) });
  const [sel, setSel] = useState('');
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={t('Giao {n} ở {s}', { n: rider.childName, s: rider.stopName })}
      footer={
        <Button disabled={!sel} loading={busy} onClick={() => void run(() => api.post(`/trips/${tripId}/alight`, { childId: rider.childId, guardianId: sel }), t('Đã giao trẻ')).then((x) => x && onClose())}>
          {t('Xác nhận giao trẻ')}
        </Button>
      }
    >
      {!opts.data ? (
        <Loading />
      ) : (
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
          {opts.data.length === 0 && <p className="text-sm font-semibold text-red-700">{t('Trẻ chưa có người được ủy quyền đón. Không giao trẻ; đưa trẻ về trung tâm.')}</p>}
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------- tuyến xe
function Routes() {
  const q = useQuery({ queryKey: ['routes', 'all'], queryFn: () => api.get<RouteDto[]>('/routes?all=1') });
  const [edit, setEdit] = useState<RouteDto | 'new' | null>(null);
  const [riders, setRiders] = useState<RouteDto | null>(null);
  if (!q.data) return <Loading />;
  return (
    <>
      <div className="mb-3">
        <Button onClick={() => setEdit('new')}>{t('+ Thêm tuyến')}</Button>
      </div>
      {q.data.length === 0 && <Empty title={t('Chưa có tuyến xe')}>{t('Mỗi tuyến là một chuyến mẫu: chiều đi, buổi, giờ chạy, các điểm đón.')}</Empty>}
      <div className="grid gap-3 md:grid-cols-2">
        {q.data.map((r) => (
          <Card key={r.id} className={r.active ? '' : 'opacity-60'}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold">
                  {r.departAt} · {r.name}
                </div>
                <div className="text-xs text-slate-500">
                  {t(SESSION_LABELS[r.session])} · {r.vehicle || '—'} · {r.driverName || '—'} {r.driverPhone} {r.assistantName && `· ${t('phụ xe {n}', { n: r.assistantName })}`}
                </div>
              </div>
              <Badge color={DIR_COLORS[r.direction]}>{t(DIRECTION_SHORT[r.direction])}</Badge>
            </div>
            <ol className="mt-2 space-y-0.5 text-sm text-slate-700">
              {r.stops.map((s) => (
                <li key={s.id}>
                  {s.time} · {s.name}
                </li>
              ))}
            </ol>
            <div className="mt-3 flex items-center gap-2">
              <Badge color="blue">{t('{n}/{c} trẻ', { n: r.riders, c: r.capacity })}</Badge>
              <Button size="sm" variant="outline" onClick={() => setRiders(r)}>
                {t('Trẻ đi tuyến')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEdit(r)}>
                {t('Sửa')}
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {edit && <RouteForm r={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
      {riders && <RidersDialog route={riders} onClose={() => setRiders(null)} />}
    </>
  );
}

function RouteForm({ r, onClose }: { r: RouteDto | null; onClose: () => void }) {
  const cat = useCatalog();
  const staff = useQuery({ queryKey: ['staff'], queryFn: () => api.get<StaffDto[]>('/staff') });
  const { busy, run } = useAct();
  const [f, setF] = useState({
    branchId: r?.branchId ?? cat.branches[0]?.id ?? '',
    name: r?.name ?? '',
    direction: r?.direction ?? ('to_center' as Direction),
    session: r?.session ?? ('afternoon' as Session),
    departAt: r?.departAt ?? '16:30',
    vehicle: r?.vehicle ?? '',
    driverName: r?.driverName ?? '',
    driverPhone: r?.driverPhone ?? '',
    assistantId: r?.assistantId ?? '',
    capacity: r?.capacity ?? 16,
    active: r?.active ?? true,
    stops: r?.stops.map((s) => ({ id: s.id as string | null, name: s.name, time: s.time })) ?? [{ id: null as string | null, name: '', time: '16:30' }],
  });
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const save = async () => {
    const body = { ...f, branchId: f.branchId || cat.branches[0]?.id, assistantId: f.assistantId || null };
    const x = await run(() => (r ? api.put(`/routes/${r.id}`, body) : api.post('/routes', body)), t('Đã lưu tuyến'));
    if (x) onClose();
  };
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={r ? t('Sửa tuyến {n}', { n: r.name }) : t('Thêm tuyến')}
      footer={
        <Button loading={busy} onClick={() => void save()}>
          {t('Lưu')}
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t('Tên tuyến')} className="sm:col-span-2">
          <Input value={f.name} onChange={(e) => set({ name: e.target.value })} autoFocus />
        </Field>
        <Field label={t('Cơ sở')}>
          <Select value={f.branchId} onChange={(e) => set({ branchId: e.target.value })}>
            {cat.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Chiều')}>
          <Select value={f.direction} onChange={(e) => set({ direction: e.target.value as Direction, session: e.target.value === 'to_school' ? 'lunch' : f.session })}>
            {DIRECTIONS.map((d) => (
              <option key={d} value={d}>
                {t(DIRECTION_LABELS[d])}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Buổi')}>
          <Select value={f.session} onChange={(e) => set({ session: e.target.value as Session })}>
            {SESSIONS.map((s) => (
              <option key={s} value={s}>
                {t(SESSION_LABELS[s])}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Giờ xe chạy')}>
          <Input type="time" value={f.departAt} onChange={(e) => set({ departAt: e.target.value })} />
        </Field>
        <Field label={t('Biển số xe')}>
          <Input value={f.vehicle} onChange={(e) => set({ vehicle: e.target.value })} />
        </Field>
        <Field label={t('Tài xế')}>
          <Input value={f.driverName} onChange={(e) => set({ driverName: e.target.value })} />
        </Field>
        <Field label={t('SĐT tài xế')}>
          <Input value={f.driverPhone} onChange={(e) => set({ driverPhone: e.target.value })} />
        </Field>
        <Field label={t('Phụ xe')} hint={t('Nhân sự có tài khoản vai trò phụ xe sẽ thấy chuyến này')}>
          <Select value={f.assistantId} onChange={(e) => set({ assistantId: e.target.value })}>
            <option value="">—</option>
            {(staff.data ?? [])
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label={t('Sức chứa')}>
          <Input type="number" value={f.capacity} onChange={(e) => set({ capacity: Number(e.target.value) || 0 })} />
        </Field>
        <Field label={t('Đang chạy')}>
          <Switch checked={f.active} onChange={(v) => set({ active: v })} />
        </Field>
      </div>
      <div className="mt-4">
        <div className="mb-2 text-sm font-semibold">{t('Điểm đón / trả theo thứ tự')}</div>
        <div className="space-y-2">
          {f.stops.map((s, i) => (
            <div key={i} className="flex gap-2">
              <Input type="time" className="w-32" value={s.time} onChange={(e) => set({ stops: f.stops.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) })} />
              <Input placeholder={t('Tên điểm, ví dụ Trường TH Kim Đồng cổng chính')} value={s.name} onChange={(e) => set({ stops: f.stops.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
              <Button variant="ghost" size="sm" onClick={() => set({ stops: f.stops.filter((_, j) => j !== i) })}>
                {t('Bỏ')}
              </Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => set({ stops: [...f.stops, { id: null, name: '', time: f.stops.at(-1)?.time ?? f.departAt }] })}>
            {t('+ Thêm điểm')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function RidersDialog({ route, onClose }: { route: RouteDto; onClose: () => void }) {
  const q = useQuery({ queryKey: ['riders', route.id], queryFn: () => api.get<RiderDto[]>(`/routes/${route.id}/riders`) });
  const kids = useQuery({ queryKey: ['children', 'active'], queryFn: () => api.get<ChildDto[]>('/children?status=active') });
  const { busy, run } = useAct();
  const [childId, setChildId] = useState('');
  const [stopId, setStopId] = useState(route.stops[0]?.id ?? '');
  const taken = new Set((q.data ?? []).map((r) => r.childId));
  return (
    <Modal open wide onClose={onClose} title={t('Trẻ đi tuyến {n}', { n: route.name })}>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Field label={t('Trẻ')} className="min-w-56 flex-1">
          <Select value={childId} onChange={(e) => setChildId(e.target.value)}>
            <option value="">—</option>
            {(kids.data ?? [])
              .filter((k) => !taken.has(k.id))
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} · {k.code} {k.schoolClass && `· ${k.schoolClass}`}
                </option>
              ))}
          </Select>
        </Field>
        <Field label={t('Điểm đón')} className="min-w-56 flex-1">
          <Select value={stopId} onChange={(e) => setStopId(e.target.value)}>
            {route.stops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.time} · {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Button disabled={!childId || !stopId} loading={busy} onClick={() => void run(() => api.post(`/routes/${route.id}/riders`, { childId, stopId }), t('Đã thêm trẻ vào tuyến')).then((x) => x && setChildId(''))}>
          {t('Thêm')}
        </Button>
      </div>
      {!q.data ? (
        <Loading />
      ) : q.data.length === 0 ? (
        <Empty title={t('Tuyến chưa có trẻ')} />
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {q.data.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="py-1.5 pr-2">
                  <div className="font-semibold">{r.childName}</div>
                  <div className="text-xs text-slate-500">
                    {r.childCode} {r.schoolClass && `· ${r.schoolClass}`} {r.schoolName && `· ${r.schoolName}`}
                  </div>
                </td>
                <td className="pr-2">
                  {r.stopTime} · {r.stopName}
                </td>
                <td className="text-right">
                  <Button size="sm" variant="ghost" loading={busy} onClick={() => void run(() => api.del(`/riders/${r.id}`), t('Đã gỡ trẻ khỏi tuyến'))}>
                    {t('Gỡ')}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
