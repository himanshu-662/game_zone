'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, QrCode } from 'lucide-react';
import { AccountShell } from '@/components/customer/AccountShell';
import { QrPassModal } from '@/components/QrPassModal';

interface BookingDetail {
  id: string;
  zoneName: string;
  stationName: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  playerCount: number;
  baseAmountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  paymentMethod: string;
  paymentStatus: string;
  bookingStatus: string;
  qrToken: string | null;
}

export default function AccountBookingDetailPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-6 py-16 text-sm text-[#8e8e98]">Loading booking...</div>}>
      <AccountBookingDetailInner />
    </Suspense>
  );
}

function AccountBookingDetailInner() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/account')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const found = d?.bookings?.find((b: BookingDetail) => b.id === id) ?? null;
        setBooking(found);
      });
  }, [id]);

  async function runAction(action: 'extend' | 'cancel') {
    const body = action === 'extend' ? { action: 'extend', extraHours: 1 } : { action: 'cancel', reason: 'Cancelled from details page' };
    const res = await fetch(`/api/bookings/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    setMsg(res.ok ? `Action ${action} completed.` : d.error || 'Failed.');
    if (res.ok && d.booking) setBooking((prev) => (prev ? { ...prev, ...d.booking } : prev));
  }

  return (
    <AccountShell title="Booking Details" subtitle={`Reference: ${id}`}>
      {showQr && booking?.qrToken && (
        <QrPassModal
          qrToken={booking.qrToken}
          stationName={booking.stationName}
          zoneName={booking.zoneName}
          startTime={booking.startTime}
          durationHours={booking.durationHours}
          playerCount={booking.playerCount}
          status={booking.bookingStatus}
          onClose={() => setShowQr(false)}
        />
      )}

      <Link href="/account/bookings" className="mb-6 inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Bookings
      </Link>

      {!booking ? (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 text-sm text-[#8e8e98]">Booking not found.</div>
      ) : (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-6">
          {msg && <div className="rounded-2xl border border-[#5e6ad2]/40 bg-[#5e6ad2]/10 p-3 text-xs text-[#a5b4fc]">{msg}</div>}
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div><span className="text-[#8e8e98]">Branch:</span> {booking.zoneName}</div>
            <div><span className="text-[#8e8e98]">Station:</span> {booking.stationName}</div>
            <div><span className="text-[#8e8e98]">Start:</span> {new Date(booking.startTime).toLocaleString()}</div>
            <div><span className="text-[#8e8e98]">Duration:</span> {booking.durationHours}h ({booking.playerCount}P)</div>
            <div><span className="text-[#8e8e98]">Final Amount:</span> ₹{booking.finalAmountInr} ({booking.paymentMethod.toUpperCase()})</div>
            <div><span className="text-[#8e8e98]">Status:</span> <span className="uppercase font-semibold">{booking.bookingStatus}</span></div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {booking.qrToken && (
              <button onClick={() => setShowQr(true)} className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507]">
                <QrCode className="h-3.5 w-3.5" /> View QR Pass
              </button>
            )}
            <button onClick={() => runAction('extend')} className="rounded-full border border-white/15 px-5 py-2 text-xs font-medium text-[#f5f5f7]">
              +1h Extend
            </button>
            <button onClick={() => runAction('cancel')} className="rounded-full border border-rose-500/30 px-5 py-2 text-xs font-medium text-rose-300">
              Cancel &amp; Refund
            </button>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
