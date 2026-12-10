'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { AccountShell } from '@/components/customer/AccountShell';
import { QrPassModal } from '@/components/QrPassModal';

interface BookingRow {
  id: string;
  zoneName: string;
  stationName: string;
  startTime: string;
  durationHours: number;
  playerCount: number;
  finalAmountInr: number;
  paymentStatus: string;
  bookingStatus: string;
  qrToken: string | null;
}

export default function AccountBookingsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [tab, setTab] = useState<'all' | 'upcoming' | 'active' | 'completed' | 'cancelled'>('all');
  const [activeQr, setActiveQr] = useState<BookingRow | null>(null);

  useEffect(() => {
    fetch('/api/account')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setBookings(d?.bookings ?? []));
  }, []);

  const filtered = bookings.filter((b) => {
    if (tab === 'upcoming') return b.bookingStatus === 'confirmed' || b.bookingStatus === 'held';
    if (tab === 'active') return b.bookingStatus === 'in_progress';
    if (tab === 'completed') return b.bookingStatus === 'completed';
    if (tab === 'cancelled') return b.bookingStatus === 'cancelled' || b.bookingStatus === 'expired';
    return true;
  });

  return (
    <AccountShell title="My Bookings" subtitle="Filter upcoming, active, completed, or cancelled sessions.">
      {activeQr?.qrToken && (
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

      <div className="mb-6 flex flex-wrap gap-2">
        {(['all', 'upcoming', 'active', 'completed', 'cancelled'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${
              tab === t ? 'bg-[#f5f5f7] text-[#050507]' : 'border border-white/10 text-[#8e8e98]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 text-sm text-[#8e8e98]">
            No bookings in this category.
          </div>
        ) : (
          filtered.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-xs">
              <div>
                <div className="text-sm font-semibold text-[#f5f5f7]">{b.stationName} — {b.zoneName}</div>
                <div className="mt-1 text-[#8e8e98] tabular-nums">
                  {new Date(b.startTime).toLocaleString()} &middot; {b.durationHours}h &middot; ₹{b.finalAmountInr} &middot;{' '}
                  <span className="uppercase text-amber-300">{b.bookingStatus}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {b.qrToken && (
                  <button onClick={() => setActiveQr(b)} className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-3.5 py-1.5 font-semibold text-[#050507]">
                    <QrCode className="h-3.5 w-3.5" /> QR
                  </button>
                )}
                <Link href={`/account/bookings/${b.id}`} className="rounded-full border border-white/15 px-3.5 py-1.5 text-[#f5f5f7]">
                  Details
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </AccountShell>
  );
}
