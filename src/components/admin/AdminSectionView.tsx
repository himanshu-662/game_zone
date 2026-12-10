'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  Gamepad2,
  LayoutDashboard,
  Lock,
  MessageSquareWarning,
  QrCode,
  RotateCcw,
  Settings,
  ShieldAlert,
  Timer,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { ALL_ADMIN_PERMISSIONS, type AdminPermission, type Booking, type Complaint, type GamingZone, type RefundRequest, type Station } from '@/lib/types';

export type AdminSection =
  | 'overview'
  | 'bookings'
  | 'calendar'
  | 'stations'
  | 'sessions'
  | 'check-in'
  | 'walk-ins'
  | 'customers'
  | 'payments'
  | 'refunds'
  | 'complaints'
  | 'analytics'
  | 'staff'
  | 'notifications'
  | 'settings'
  | 'audit-logs';

const ADMIN_NAV: SidebarNavItem[] = [
  { href: '/admin/overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/admin/stations', label: 'Stations', icon: <Gamepad2 className="h-4 w-4" /> },
  { href: '/admin/check-in', label: 'QR Check-In', icon: <QrCode className="h-4 w-4" /> },
  { href: '/admin/sessions', label: 'Live Sessions', icon: <Timer className="h-4 w-4" /> },
  { href: '/admin/bookings', label: 'Bookings', icon: <Calendar className="h-4 w-4" /> },
  { href: '/admin/calendar', label: 'Calendar', icon: <Calendar className="h-4 w-4" /> },
  { href: '/admin/walk-ins', label: 'Walk-ins', icon: <UserPlus className="h-4 w-4" /> },
  { href: '/admin/customers', label: 'Customers', icon: <Users className="h-4 w-4" /> },
  { href: '/admin/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
  { href: '/admin/refunds', label: 'Refunds', icon: <RotateCcw className="h-4 w-4" /> },
  { href: '/admin/complaints', label: 'Complaints', icon: <MessageSquareWarning className="h-4 w-4" /> },
  { href: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { href: '/admin/staff', label: 'Staff & Perms', icon: <Users className="h-4 w-4" /> },
  { href: '/admin/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { href: '/admin/settings', label: 'Branch Settings', icon: <Settings className="h-4 w-4" /> },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: <FileText className="h-4 w-4" /> },
];

interface OpsStation extends Station {
  liveState: 'available' | 'reserved' | 'occupied' | 'maintenance';
}

interface OpsData {
  zone: GamingZone | null;
  permissions: AdminPermission[];
  stations?: OpsStation[];
  bookings?: Booking[];
  complaints?: Complaint[];
  refundRequests?: RefundRequest[];
  metrics?: {
    totalBookings: number;
    activeSessions: number;
    revenueInr: number;
    openComplaints: number;
  } | null;
}

export function AdminSectionView({ section }: { section: AdminSection }) {
  const [data, setData] = useState<OpsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [walkIn, setWalkIn] = useState({
    stationId: '',
    customerName: '',
    customerPhone: '',
    durationHours: 1,
    playerCount: 1,
    advancePaidInr: 0,
  });

  async function loadOps() {
    const res = await fetch('/api/admin/ops');
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    if (res.ok) {
      setForbidden(false);
      const json: OpsData = await res.json();
      setData(json);
      if (json.stations?.length && !walkIn.stationId) {
        setWalkIn((prev) => ({ ...prev, stationId: json.stations![0].id }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadOps(); }, 0);
    const interval = setInterval(() => { void loadOps(); }, 8000);
    return () => { clearTimeout(t); clearInterval(interval); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasPerm = (p: AdminPermission) => Boolean(data?.permissions?.includes(p));

  async function runOpsAction(payload: Record<string, unknown>, msg: string) {
    setToast('');
    const res = await fetch('/api/admin/ops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setToast(res.ok ? msg : json.error || 'Action failed.');
    await loadOps();
  }

  async function createWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: data.zone.id,
        stationId: walkIn.stationId,
        customerName: walkIn.customerName,
        customerPhone: walkIn.customerPhone,
        playerCount: Number(walkIn.playerCount),
        startTime: new Date().toISOString(),
        durationHours: Number(walkIn.durationHours),
        advancePaidInr: Number(walkIn.advancePaidInr),
      }),
    });
    const json = await res.json();
    setToast(res.ok ? 'Walk-in reservation confirmed.' : json.error || 'Failed.');
    if (res.ok) setWalkIn({ ...walkIn, customerName: '', customerPhone: '' });
    await loadOps();
  }

  if (loading) {
    return (
      <DashboardLayout title="Admin Desk" roleLabel="Branch Admin" navItems={ADMIN_NAV}>
        <div className="text-sm text-[#8e8e98]">Loading branch telemetry...</div>
      </DashboardLayout>
    );
  }

  if (forbidden) {
    return (
      <DashboardLayout title="Admin Desk" roleLabel="Branch Admin" navItems={ADMIN_NAV}>
        <div className="rounded-3xl border border-rose-500/20 bg-rose-500/[0.04] p-8 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" /> 403 Access Denied
          </div>
          <h2 className="mt-4 text-xl font-semibold text-[#f5f5f7]">Branch Admin authorization required</h2>
          <p className="mt-2 text-sm text-[#8e8e98]">
            Your current session does not have Branch Admin or Super Admin privileges for this desk. Sign in with an invited Admin account or return to your customer profile.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (!data?.zone) {
    return (
      <DashboardLayout title="Admin Desk" roleLabel="Branch Admin" navItems={ADMIN_NAV}>
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 text-sm text-rose-300">
          No branch assigned to this Admin account. Ask your Super Admin to assign a Gaming Zone.
        </div>
      </DashboardLayout>
    );
  }

  const { zone } = data;
  const bookings = data.bookings ?? [];
  const stations = data.stations ?? [];
  const filteredBookings = search
    ? bookings.filter(
        (b) =>
          b.customerName.toLowerCase().includes(search.toLowerCase()) ||
          (b.qrToken ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : bookings;

  return (
    <DashboardLayout
      title={zone.name}
      subtitle={`Operating Hours: ${zone.openTime} – ${zone.closeTime} · Permissions: ${data.permissions.join(', ')}`}
      roleLabel="Branch Admin"
      navItems={ADMIN_NAV}
      actions={
        toast ? (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-300">
            {toast}
          </span>
        ) : undefined
      }
    >
      {/* OVERVIEW / ANALYTICS */}
      {(section === 'overview' || section === 'analytics') && (
        <div className="space-y-6">
          {data.metrics ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="text-[11px] uppercase tracking-wider text-[#8e8e98]">Total Bookings</div>
                <div className="mt-1 text-3xl font-semibold tabular-nums">{data.metrics.totalBookings}</div>
              </div>
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="text-[11px] uppercase tracking-wider text-[#8e8e98]">Active Sessions</div>
                <div className="mt-1 text-3xl font-semibold text-emerald-400 tabular-nums">{data.metrics.activeSessions}</div>
              </div>
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="text-[11px] uppercase tracking-wider text-[#8e8e98]">Operational Revenue</div>
                <div className="mt-1 text-3xl font-semibold text-[#a5b4fc] tabular-nums">₹{data.metrics.revenueInr}</div>
              </div>
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="text-[11px] uppercase tracking-wider text-[#8e8e98]">Open Complaints</div>
                <div className="mt-1 text-3xl font-semibold text-amber-300 tabular-nums">{data.metrics.openComplaints}</div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-xs text-[#8e8e98]">
              <Lock className="h-4 w-4 text-[#5e6ad2]" />
              Operational reports require <code className="text-[#f5f5f7]">view_reports</code> permission.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-4 text-xs">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="text-[#8e8e98]">Available Stations</div>
              <div className="mt-1 text-xl font-semibold text-emerald-400 tabular-nums">
                {stations.filter((s) => s.liveState === 'available').length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="text-[#8e8e98]">Reserved Stations</div>
              <div className="mt-1 text-xl font-semibold text-amber-300 tabular-nums">
                {stations.filter((s) => s.liveState === 'reserved').length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="text-[#8e8e98]">Occupied Stations</div>
              <div className="mt-1 text-xl font-semibold text-rose-300 tabular-nums">
                {stations.filter((s) => s.liveState === 'occupied').length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="text-[#8e8e98]">Walk-In Bookings</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {bookings.filter((b) => b.isWalkIn).length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STATIONS */}
      {(section === 'stations' || section === 'overview') && (
        <div className="mt-6 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
          <h2 className="text-base font-semibold">Live Station Board</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {stations.map((st) => (
              <div
                key={st.id}
                className={`rounded-2xl border p-4 space-y-2.5 ${
                  st.liveState === 'maintenance'
                    ? 'bg-hazard-stripes border-amber-500/30'
                    : 'border-white/[0.08] bg-[#050507]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{st.name}</span>
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#a5b4fc]">
                    {st.liveState}
                  </span>
                </div>
                <div className="text-xs text-[#8e8e98] tabular-nums">{st.type.toUpperCase()} &middot; ₹{st.hourlyRateInr}/hr</div>
                {hasPerm('manage_stations') && (
                  <button
                    onClick={() =>
                      runOpsAction(
                        {
                          action: 'set_station_status',
                          zoneId: zone.id,
                          stationId: st.id,
                          status: st.status === 'maintenance' ? 'available' : 'maintenance',
                        },
                        `Station ${st.status === 'maintenance' ? 'restored' : 'marked maintenance'}.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-[11px] text-[#8e8e98] hover:text-white"
                  >
                    <Wrench className="h-3 w-3" />
                    {st.status === 'maintenance' ? 'Restore' : 'Maintenance'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QR CHECK-IN */}
      {(section === 'check-in' || section === 'overview') && (
        <div className="mt-6 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 max-w-xl">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <QrCode className="h-4 w-4 text-[#5e6ad2]" />
            QR Check-In &amp; Manual Verification
          </h2>
          {hasPerm('verify_qr') ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runOpsAction(
                  { action: 'verify_qr', zoneId: zone.id, qrToken: qrInput },
                  'QR verified. Session started.'
                );
                setQrInput('');
              }}
              className="flex flex-wrap gap-3"
            >
              <input
                required
                placeholder="Enter QR Token (e.g. GZ-SEED-BK1-QR)"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value.toUpperCase())}
                className="flex-1 rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 font-mono text-sm text-[#f5f5f7]"
              />
              <button type="submit" className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">
                Verify &amp; Start
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#8e8e98]">Missing <code className="text-[#f5f5f7]">verify_qr</code> permission.</p>
          )}
        </div>
      )}

      {/* WALK-INS */}
      {section === 'walk-ins' && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 max-w-lg">
          <h2 className="text-base font-semibold mb-4">Walk-in Reservation</h2>
          {hasPerm('manage_bookings') ? (
            <form onSubmit={createWalkIn} className="space-y-3">
              <select value={walkIn.stationId} onChange={(e) => setWalkIn({ ...walkIn, stationId: e.target.value })} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm">
                {stations.map((s) => <option key={s.id} value={s.id}>{s.name} (₹{s.hourlyRateInr}/hr)</option>)}
              </select>
              <input required placeholder="Customer Name" value={walkIn.customerName} onChange={(e) => setWalkIn({ ...walkIn, customerName: e.target.value })} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm" />
              <input required placeholder="Phone" value={walkIn.customerPhone} onChange={(e) => setWalkIn({ ...walkIn, customerPhone: e.target.value })} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.5" min="0.5" value={walkIn.durationHours} onChange={(e) => setWalkIn({ ...walkIn, durationHours: Number(e.target.value) })} className="rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs" />
                <input type="number" min="1" value={walkIn.playerCount} onChange={(e) => setWalkIn({ ...walkIn, playerCount: Number(e.target.value) })} className="rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs" />
                <input type="number" min="0" value={walkIn.advancePaidInr} onChange={(e) => setWalkIn({ ...walkIn, advancePaidInr: Number(e.target.value) })} className="rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="w-full rounded-full bg-[#f5f5f7] py-2.5 text-xs font-semibold text-[#050507]">Book Walk-in</button>
            </form>
          ) : (
            <p className="text-xs text-[#8e8e98]">Missing <code className="text-[#f5f5f7]">manage_bookings</code> permission.</p>
          )}
        </div>
      )}

      {/* BOOKINGS / SESSIONS / CALENDAR / CUSTOMERS / PAYMENTS */}
      {(section === 'bookings' || section === 'sessions' || section === 'calendar' || section === 'customers' || section === 'payments') && (
        <div className="mt-6 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold capitalize">{section} Directory</h2>
            <input
              placeholder="Search name or QR token..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-full border border-white/10 bg-[#050507] px-4 py-1.5 text-xs text-[#f5f5f7]"
            />
          </div>
          <div className="space-y-2.5">
            {filteredBookings
              .filter((b) => (section === 'sessions' ? b.bookingStatus === 'in_progress' || b.bookingStatus === 'confirmed' : true))
              .map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs">
                  <div>
                    <div className="font-semibold text-[#f5f5f7]">
                      {b.customerName} ({b.customerPhone}) &middot; <span className="font-mono text-[#a5b4fc]">{b.qrToken || b.id}</span>
                    </div>
                    <div className="mt-1 text-[#8e8e98] tabular-nums">
                      {new Date(b.startTime).toLocaleString()} &middot; {b.durationHours}h &middot; ₹{b.finalAmountInr} ({b.paymentMethod.toUpperCase()}) &middot;{' '}
                      <span className="uppercase text-amber-300">{b.bookingStatus}</span>
                    </div>
                  </div>
                  {hasPerm('manage_sessions') && (b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress') && (
                    <div className="flex gap-2">
                      <button onClick={() => runOpsAction({ action: 'extend_session', zoneId: zone.id, bookingId: b.id, extraHours: 1 }, 'Extended by 1h.')} className="rounded-full border border-white/15 px-3 py-1">+1h</button>
                      <button onClick={() => runOpsAction({ action: 'complete_session', zoneId: zone.id, bookingId: b.id }, 'Session completed.')} className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 font-semibold text-[#050507]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* COMPLAINTS */}
      {section === 'complaints' && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <h2 className="text-base font-semibold">Complaints</h2>
          {!hasPerm('handle_complaints') ? (
            <p className="text-xs text-[#8e8e98]">Missing <code className="text-[#f5f5f7]">handle_complaints</code> permission.</p>
          ) : (
            (data.complaints ?? []).map((c) => (
              <div key={c.id} className="rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs space-y-2">
                <div className="flex justify-between font-semibold"><span>{c.subject}</span><span className="uppercase text-amber-300">{c.status}</span></div>
                <p className="text-[#8e8e98]">{c.description}</p>
                {c.status !== 'resolved' && (
                  <button onClick={() => runOpsAction({ action: 'resolve_complaint', zoneId: zone.id, complaintId: c.id, status: 'resolved', resolutionNotes: 'Resolved by admin.' }, 'Complaint resolved.')} className="rounded-full bg-[#f5f5f7] px-3.5 py-1 font-semibold text-[#050507]">
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* REFUNDS */}
      {section === 'refunds' && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <h2 className="text-base font-semibold">Authorized Refunds</h2>
          {!hasPerm('issue_refunds') ? (
            <p className="text-xs text-[#8e8e98]">Missing <code className="text-[#f5f5f7]">issue_refunds</code> permission.</p>
          ) : (
            (data.refundRequests ?? []).map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs">
                <div><div className="font-semibold">₹{r.amountInr} — {r.reason}</div><div className="text-[#8e8e98] uppercase">{r.status}</div></div>
                {r.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => runOpsAction({ action: 'process_refund', zoneId: zone.id, refundId: r.id, decision: 'approved' }, 'Refund approved.')} className="rounded-full bg-emerald-500 px-3 py-1 font-semibold text-[#050507]">Approve</button>
                    <button onClick={() => runOpsAction({ action: 'process_refund', zoneId: zone.id, refundId: r.id, decision: 'rejected' }, 'Refund rejected.')} className="rounded-full border border-rose-500/30 px-3 py-1 text-rose-300">Reject</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* STAFF / NOTIFICATIONS / SETTINGS / AUDIT-LOGS */}
      {(section === 'staff' || section === 'notifications' || section === 'settings' || section === 'audit-logs') && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#f5f5f7] capitalize">{section.replace('-', ' ')}</h2>
                <p className="mt-1 text-xs text-[#8e8e98]">
                  Assigned Branch: <strong className="text-[#f5f5f7]">{zone.name}</strong> ({zone.slug}) &middot; {zone.city}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full border border-white/10 bg-[#050507] px-3 py-1 text-[#8e8e98]">
                  Hours: <strong className="text-[#f5f5f7]">{zone.openTime} – {zone.closeTime}</strong>
                </span>
                <span className="rounded-full border border-[#5e6ad2]/30 bg-[#5e6ad2]/10 px-3 py-1 uppercase text-[#a5b4fc]">
                  {zone.planCode}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8e8e98] mb-3">
                RBAC Permission Matrix
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ALL_ADMIN_PERMISSIONS.map((perm) => {
                  const granted = hasPerm(perm);
                  return (
                    <div
                      key={perm}
                      className={`flex items-center justify-between rounded-2xl border p-3.5 text-xs ${
                        granted
                          ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
                          : 'border-white/[0.08] bg-[#050507]'
                      }`}
                    >
                      <span className="font-mono text-[#f5f5f7]">{perm}</span>
                      {granted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Granted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] text-[#8e8e98]">
                          <Lock className="h-3 w-3" /> Locked
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
