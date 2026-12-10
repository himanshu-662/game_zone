'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import type { Booking, PaymentMethod } from '@/lib/types';

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-6 py-16 text-sm text-[#8e8e98]">Loading checkout...</div>}>
      <CheckoutInner />
    </Suspense>
  );
}

function CheckoutInner() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get('bookingId') || '';
  const initialMethod = (searchParams.get('method') as PaymentMethod) || 'upi';

  const [booking, setBooking] = useState<Booking | null>(null);
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      if (typeof window !== 'undefined' && bookingId) {
        const raw = window.sessionStorage.getItem(`gz_hold_${bookingId}`);
        if (raw) {
          const parsed: Booking = JSON.parse(raw);
          setBooking(parsed);
        }
      }
    }, 0);
    return () => clearTimeout(t);
  }, [bookingId]);

  useEffect(() => {
    if (!booking?.holdExpiresAt) return;
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(booking.holdExpiresAt!).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    }, 1000);
    return () => clearInterval(timer);
  }, [booking]);

  async function handleConfirm() {
    if (!booking) return;
    setError('');
    const res = await fetch('/api/bookings/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: booking.id,
        paymentMethod: method,
        paidAmountInr: booking.finalAmountInr,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Payment verification failed.');
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(`gz_confirmed_${data.booking.id}`, JSON.stringify(data.booking));
    }
    router.push(`/z/${slug}/booking/success?bookingId=${data.booking.id}`);
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-sm text-[#8e8e98]">
        No active slot hold found. Start a booking from <code className="text-[#f5f5f7]">/z/{slug}/booking</code>.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-[#f5f5f7]">Verify Payment</h1>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-semibold text-amber-300 tabular-nums">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </span>
        </div>

        {error && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}

        <div className="rounded-2xl border border-white/[0.08] bg-[#050507] p-5 text-xs space-y-2 tabular-nums">
          <div className="flex justify-between text-[#8e8e98]"><span>Base Amount</span><span>₹{booking.baseAmountInr}</span></div>
          <div className="flex justify-between text-emerald-400"><span>Discount</span><span>-₹{booking.discountAmountInr}</span></div>
          <div className="flex justify-between border-t border-white/[0.08] pt-2 text-base font-semibold text-[#f5f5f7]">
            <span>Final Payable</span>
            <span>₹{booking.finalAmountInr}</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {(['upi', 'phonepe', 'gpay', 'card'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`rounded-full py-2 text-xs font-semibold uppercase transition ${
                method === m
                  ? 'bg-[#f5f5f7] text-[#050507]'
                  : 'border border-white/10 text-[#8e8e98]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <button
          onClick={handleConfirm}
          disabled={secondsLeft === 0}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3 text-sm font-semibold text-[#050507] hover:bg-emerald-400 disabled:opacity-40 transition"
        >
          <QrCode className="h-4 w-4" />
          Verify &amp; Issue QR Pass (₹{booking.finalAmountInr})
        </button>
      </div>
    </div>
  );
}
