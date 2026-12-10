'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell, Calendar, Clock, Crown, MessageSquareWarning, QrCode, Receipt, RotateCcw } from 'lucide-react';
import { QrPassModal } from '@/components/QrPassModal';

interface CustomerBooking {
  id: string;
  zoneId: string;
  zoneName: string;
  zoneSlug: string;
  stationName: string;
  playerCount: number;
  startTime: string;
  endTime: string;
  durationHours: number;
  baseAmountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  advancePaidInr: number;
  paymentMethod: string;
  paymentStatus: string;
  bookingStatus: string;
  qrToken: string | null;
  sessionEndsAt: string | null;
}

interface AccountData {
  bookings: CustomerBooking[];
  memberships: Array<{
    id: string;
    zoneName: string;
    zoneSlug: string;
    discountPct: number;
    usedCount: number;
    usageLimit: number;
    expiryDate: string;
    status: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    amountInr: number;
    gateway: string;
    status: string;
    createdAt: string;
  }>;
  refundRequests: Array<{
    id: string;
    bookingId: string;
    amountInr: number;
    reason: string;
    status: string;
    createdAt: string;
  }>;
  complaints: Array<{
    id: string;
    subject: string;
    description: string;
    status: string;
    resolutionNotes: string;
    createdAt: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    createdAt: string;
  }>;
  zones: Array<{ id: string; name: string }>;
}

function LiveCountdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemaining(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
      <Clock className="h-3 w-3 animate-pulse" />
      {remaining}
    </span>
  );
}

export default function CustomerAccountPage() {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeQr, setActiveQr] = useState<CustomerBooking | null>(null);
  const [toast, setToast] = useState('');
  const [complaintForm, setComplaintForm] = useState({
    zoneId: '',
    bookingId: '',
    subject: '',
    description: '',
  });

  async function loadAccount() {
    const res = await fetch('/api/account');
    if (res.ok) {
      const json: AccountData = await res.json();
      setData(json);
      if (json.zones?.length && !complaintForm.zoneId) {
        setComplaintForm((prev) => ({ ...prev, zoneId: json.zones[0].id }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    const initial = setTimeout(() => {
      void loadAccount();
    }, 0);
    const interval = setInterval(() => {
      void loadAccount();
    }, 8000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bookingAction(id: string, action: 'extend' | 'cancel' | 'reschedule') {
    setToast('');
    let body: Record<string, unknown> = { action };
    if (action === 'extend') {
      body = { action: 'extend', extraHours: 1 };
    } else if (action === 'cancel') {
      const reason = prompt('Reason for cancellation & refund request:') || 'Schedule changed';
      body = { action: 'cancel', reason };
    } else if (action === 'reschedule') {
      const newIso = prompt('Enter new start time (YYYY-MM-DDTHH:MM):');
      if (!newIso) return;
      body = { action: 'reschedule', newStartTime: new Date(newIso).toISOString() };
    }

    const res = await fetch(`/api/bookings/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    setToast(res.ok ? `Booking ${action} completed.` : json.error || `Could not ${action} booking.`);
    await loadAccount();
  }

  async function submitComplaint(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: complaintForm.zoneId,
        bookingId: complaintForm.bookingId || null,
        subject: complaintForm.subject,
        description: complaintForm.description,
      }),
    });
    if (res.ok) {
      setComplaintForm({ ...complaintForm, subject: '', description: '' });
      setToast('Complaint submitted.');
      await loadAccount();
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">Loading account...</div>;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">
        Please <Link href="/login" className="text-[#f5f5f7] underline">sign in</Link> to view your passes.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-10">
      {activeQr && activeQr.qrToken && (
        <QrPassModal
          qrToken={activeQr.qrToken}
          stationName={activeQr.stationName}
          zoneName={activeQr.zoneName}
          startTime={activeQr.startTime}
          durationHours={activeQr.durationHours}
          playerCount={activeQr.playerCount}
          status={activeQr.bookingStatus}
          onClose={() => setActiveQr(null)}
        />
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-6">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Customer Portal
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#f5f5f7]">
            Passes, Sessions &amp; Support
          </h1>
        </div>
        {toast && (
          <div className="rounded-full border border-[#5e6ad2]/40 bg-[#5e6ad2]/10 px-4 py-1.5 text-xs text-[#a5b4fc]">
            {toast}
          </div>
        )}
      </div>

      {/* Bookings */}
      <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7] mb-5">
          <Calendar className="h-4 w-4 text-[#5e6ad2]" />
          Bookings &amp; Live Sessions
        </h2>
        {data.bookings.length === 0 ? (
          <p className="text-sm text-[#8e8e98]">No bookings yet.</p>
        ) : (
          <div className="space-y-3">
            {data.bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#050507] p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-[#f5f5f7]">{b.stationName}</span>
                    <Link href={`/z/${b.zoneSlug}`} className="text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
                      {b.zoneName}
                    </Link>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#8e8e98]">
                      {b.bookingStatus}
                    </span>
                    {b.bookingStatus === 'in_progress' && b.sessionEndsAt && (
                      <LiveCountdown endsAt={b.sessionEndsAt} />
                    )}
                  </div>
                  <div className="text-xs text-[#8e8e98] tabular-nums">
                    {new Date(b.startTime).toLocaleString()} &middot; {b.durationHours}h &middot; {b.playerCount}P &middot;{' '}
                    {b.paymentMethod.toUpperCase()} ₹{b.finalAmountInr}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {b.qrToken && (b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress') && (
                    <button
                      onClick={() => setActiveQr(b)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-white"
                    >
                      <QrCode className="h-3.5 w-3.5" /> QR Pass
                    </button>
                  )}
                  {(b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress') && (
                    <button
                      onClick={() => bookingAction(b.id, 'extend')}
                      className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#f5f5f7] hover:border-white/35"
                    >
                      +1h Extend
                    </button>
                  )}
                  {b.bookingStatus === 'confirmed' && (
                    <>
                      <button
                        onClick={() => bookingAction(b.id, 'reschedule')}
                        className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#8e8e98] hover:text-[#f5f5f7]"
                      >
                        Reschedule
                      </button>
                      <button
                        onClick={() => bookingAction(b.id, 'cancel')}
                        className="rounded-full border border-rose-500/30 px-3.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
                      >
                        Cancel &amp; Refund
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
            <Receipt className="h-4 w-4 text-[#5e6ad2]" />
            Payments &amp; Refunds
          </h2>
          {data.refundRequests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5 text-xs">
              <div className="flex items-center justify-between font-semibold text-amber-300">
                <span className="flex items-center gap-1.5"><RotateCcw className="h-3.5 w-3.5" /> Refund ₹{r.amountInr}</span>
                <span className="uppercase">{r.status}</span>
              </div>
              <div className="mt-1 text-[#8e8e98]">{r.reason}</div>
            </div>
          ))}
          {data.transactions.map((t) => (
            <div key={t.id} className="flex justify-between rounded-2xl border border-white/[0.08] bg-[#050507] p-3.5 text-xs tabular-nums">
              <div>
                <div className="font-medium text-[#f5f5f7] uppercase">{t.type.replace('_', ' ')}</div>
                <div className="text-[#8e8e98]">{t.gateway.toUpperCase()} &middot; {new Date(t.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-[#f5f5f7]">₹{t.amountInr}</div>
                <div className="text-emerald-400 uppercase">{t.status}</div>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
            <Crown className="h-4 w-4 text-[#5e6ad2]" />
            Memberships &amp; Alerts
          </h2>
          {data.memberships.map((m) => (
            <div key={m.id} className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs">
              <div className="font-semibold text-[#f5f5f7]">{m.zoneName} — {m.discountPct}% OFF</div>
              <div className="text-[#8e8e98]">Used {m.usedCount}/{m.usageLimit} &middot; {m.id}</div>
            </div>
          ))}
          {data.notifications.slice(0, 5).map((n) => (
            <div key={n.id} className="rounded-2xl border border-white/[0.08] bg-[#050507] p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-[#f5f5f7]">
                <Bell className="h-3.5 w-3.5 text-[#5e6ad2]" /> {n.title}
              </div>
              <div className="mt-1 text-[#8e8e98]">{n.message}</div>
            </div>
          ))}
        </section>
      </div>

      <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8 grid gap-8 md:grid-cols-2">
        <form onSubmit={submitComplaint} className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
            <MessageSquareWarning className="h-4 w-4 text-rose-400" />
            Submit Support Ticket
          </h2>
          <select
            value={complaintForm.zoneId}
            onChange={(e) => setComplaintForm({ ...complaintForm, zoneId: e.target.value })}
            className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
          >
            {data.zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
          <input
            required
            placeholder="Subject"
            value={complaintForm.subject}
            onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
            className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
          />
          <textarea
            required
            placeholder="Describe the issue..."
            value={complaintForm.description}
            onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
            className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
          />
          <button type="submit" className="rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507] hover:bg-white transition">
            Submit Ticket
          </button>
        </form>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#f5f5f7]">Ticket Status</h3>
          {data.complaints.length === 0 ? (
            <p className="text-xs text-[#8e8e98]">No support tickets submitted.</p>
          ) : (
            data.complaints.map((c) => (
              <div key={c.id} className="rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs">
                <div className="flex justify-between font-medium text-[#f5f5f7]">
                  <span>{c.subject}</span>
                  <span className="uppercase text-amber-300">{c.status}</span>
                </div>
                <p className="mt-1 text-[#8e8e98]">{c.description}</p>
                {c.resolutionNotes && (
                  <p className="mt-1.5 text-emerald-400">Admin: {c.resolutionNotes}</p>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
