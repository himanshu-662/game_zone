'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar } from 'lucide-react';
import type { GamingZone, PaymentMethod, Station } from '@/lib/types';

export default function GuidedBookingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-6 py-16 text-sm text-[#8e8e98]">Loading booking wizard...</div>}>
      <GuidedBookingInner />
    </Suspense>
  );
}

function GuidedBookingInner() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get('stationId');

  const [zone, setZone] = useState<GamingZone | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [stationId, setStationId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [startTime, setStartTime] = useState('');
  const [durationHours, setDurationHours] = useState(1);
  const [playerCount, setPlayerCount] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [membershipId, setMembershipId] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/zones/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setZone(d.zone);
          setStations(d.stations ?? []);
          const def = d.stations?.find((s: Station) => s.id === preselectedId) ?? d.stations?.[0];
          if (def) setStationId(def.id);
          setStartTime(new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16));
        }
      })
      .finally(() => setLoading(false));
  }, [slug, preselectedId]);

  async function submitHold(e: React.FormEvent) {
    e.preventDefault();
    if (!zone) return;
    setError('');
    const res = await fetch('/api/bookings/hold', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: zone.id,
        stationId,
        customerName,
        customerPhone,
        playerCount: Number(playerCount),
        startTime: new Date(startTime).toISOString(),
        durationHours: Number(durationHours),
        paymentMethod,
        membershipId: membershipId.trim() || null,
        promoCode: promoCode.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not hold slot.');
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(`gz_hold_${data.booking.id}`, JSON.stringify(data.booking));
    }
    router.push(`/z/${slug}/checkout?bookingId=${data.booking.id}&method=${paymentMethod}`);
  }

  if (loading) return <div className="mx-auto max-w-3xl px-6 py-16 text-sm text-[#8e8e98]">Loading...</div>;
  if (!zone) return <div className="mx-auto max-w-3xl px-6 py-16 text-sm text-rose-300">Branch not found.</div>;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 space-y-6">
      <Link href={`/z/${slug}`} className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {zone.name}
      </Link>

      <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#f5f5f7]">
          <Calendar className="h-5 w-5 text-[#5e6ad2]" />
          Guided Slot Booking
        </h1>
        <p className="mt-1 text-xs text-[#8e8e98]">Operating hours: {zone.openTime} – {zone.closeTime}</p>

        {error && <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}

        <form onSubmit={submitHold} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-[#8e8e98]">Station</label>
            <select
              value={stationId}
              onChange={(e) => setStationId(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
            >
              {stations.filter((s) => s.status === 'available').map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.type.toUpperCase()} — ₹{s.hourlyRateInr}/hr)</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input required placeholder="Full Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
            <input required placeholder="Phone Number" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[#8e8e98]">Date &amp; Time</label>
              <input type="datetime-local" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-[#f5f5f7]" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#8e8e98]">Duration (hrs)</label>
              <input type="number" step="0.5" min="0.5" max="12" value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-sm text-[#f5f5f7]" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#8e8e98]">Players</label>
              <input type="number" min="1" max="4" value={playerCount} onChange={(e) => setPlayerCount(Number(e.target.value))} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-sm text-[#f5f5f7]" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]">
              <option value="upi">UPI</option>
              <option value="phonepe">PhonePe</option>
              <option value="gpay">Google Pay</option>
              <option value="card">Card</option>
            </select>
            <input placeholder="Membership ID (optional)" value={membershipId} onChange={(e) => setMembershipId(e.target.value)} className="rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-xs text-[#f5f5f7] font-mono" />
            <input placeholder="Promo Code (optional)" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} className="rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-xs text-[#f5f5f7] font-mono" />
          </div>
          <button type="submit" className="w-full rounded-full bg-[#f5f5f7] py-3 text-sm font-semibold text-[#050507] hover:bg-white transition">
            Hold Slot (5 min) &amp; Continue to Checkout
          </button>
        </form>
      </div>
    </div>
  );
}
