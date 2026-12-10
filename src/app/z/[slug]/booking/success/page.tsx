'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CheckCircle2, QrCode } from 'lucide-react';
import { QrPassModal } from '@/components/QrPassModal';
import type { Booking } from '@/lib/types';

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-6 py-16 text-sm text-[#8e8e98]">Loading confirmation...</div>}>
      <BookingSuccessInner />
    </Suspense>
  );
}

function BookingSuccessInner() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get('bookingId') || '';
  const [booking, setBooking] = useState<Booking | null>(null);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (typeof window !== 'undefined' && bookingId) {
        const raw = window.sessionStorage.getItem(`gz_confirmed_${bookingId}`);
        if (raw) setBooking(JSON.parse(raw));
      }
    }, 0);
    return () => clearTimeout(t);
  }, [bookingId]);

  return (
    <div className="mx-auto max-w-xl px-6 py-16 text-center space-y-6">
      {showQr && booking?.qrToken && (
        <QrPassModal
          qrToken={booking.qrToken}
          stationName={booking.stationId}
          startTime={booking.startTime}
          durationHours={booking.durationHours}
          playerCount={booking.playerCount}
          status={booking.bookingStatus}
          onClose={() => setShowQr(false)}
        />
      )}

      <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-5">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h1 className="text-2xl font-semibold text-[#f5f5f7]">Booking Confirmed</h1>
        <p className="text-xs text-[#8e8e98]">
          Reference: <span className="font-mono text-[#f5f5f7]">{booking?.id || bookingId}</span>
        </p>
        {booking?.qrToken && (
          <div className="rounded-2xl border border-white/10 bg-[#050507] py-3 font-mono text-sm font-semibold text-[#a5b4fc]">
            QR Pass: {booking.qrToken}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {booking?.qrToken && (
            <button
              onClick={() => setShowQr(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]"
            >
              <QrCode className="h-4 w-4" /> Open QR Pass
            </button>
          )}
          <Link href="/account/bookings" className="rounded-full border border-white/15 px-6 py-2.5 text-xs font-semibold text-[#f5f5f7]">
            Go to My Bookings
          </Link>
          <Link href={`/z/${slug}`} className="rounded-full border border-white/10 px-6 py-2.5 text-xs text-[#8e8e98]">
            Back to Branch
          </Link>
        </div>
      </div>
    </div>
  );
}
