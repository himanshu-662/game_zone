'use client';

import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AlertTriangle, Calendar, Clock, Crown, Gamepad2, MapPin, QrCode, Smartphone, Tag, Trophy, Users } from 'lucide-react';
import { QrPassModal } from '@/components/QrPassModal';
import type { Booking, GameItem, GamingZone, PaymentMethod, PromoOffer, Station, Tournament } from '@/lib/types';

interface StorefrontData {
  zone: GamingZone;
  stations: Station[];
  games: GameItem[];
  tournaments: Tournament[];
  bookedSlots: Array<{ stationId: string; startTime: string; endTime: string; status: string }>;
  promos: PromoOffer[];
  policy: {
    holdTtlMinutes: number;
    maxAdvanceDays: number;
    cancellationCutoffHours: number;
    refundPctBeforeCutoff: number;
    maxPlayersPerStation: number;
    multiplayerSurchargePct: number;
    emergencyMaintenanceMode: boolean;
    maintenanceMessage: string;
  };
  partnershipConfig: {
    feeInr: number;
    discountPct: number;
    payerModel: string;
    defaultMembershipDays: number;
    defaultMembershipUsageLimit: number;
  } | null;
}

export default function ZoneStorefrontPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">Loading branch...</div>}>
      <ZoneStorefrontInner />
    </Suspense>
  );
}

function ZoneStorefrontInner() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);

  const [bookingForm, setBookingForm] = useState({
    customerName: '',
    customerPhone: '',
    startTime: '',
    durationHours: 1,
    playerCount: 1,
    paymentMethod: 'upi' as PaymentMethod,
    membershipId: '',
    promoCode: '',
  });

  const [heldBooking, setHeldBooking] = useState<Booking | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);
  const [confirmedPass, setConfirmedPass] = useState<Booking | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function fetchStorefront(initial = false) {
    try {
      const r = await fetch(`/api/zones/${slug}`);
      if (!r.ok) {
        if (initial) setLoading(false);
        return;
      }
      const json: StorefrontData = await r.json();
      setData(json);
      if (initial) {
        setBookingForm((prev) => ({
          ...prev,
          startTime: prev.startTime || new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16),
        }));
        if (json.stations?.length) {
          setSelectedStation(json.stations[0]);
        }
        setLoading(false);
      }
    } catch {
      if (initial) setLoading(false);
    }
  }

  useEffect(() => {
    const initial = setTimeout(() => {
      void fetchStorefront(true);
    }, 0);
    const interval = setInterval(() => {
      void fetchStorefront(false);
    }, 10000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (!heldBooking?.holdExpiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(heldBooking.holdExpiresAt!).getTime() - Date.now()) / 1000));
      setHoldSecondsLeft(diff);
      if (diff === 0) {
        setHeldBooking(null);
        setFeedback({ type: 'err', text: 'Temporary slot hold expired. Please select a slot again.' });
        void fetchStorefront(false);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heldBooking]);

  async function handleHoldSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !selectedStation) return;
    setFeedback(null);

    const res = await fetch('/api/bookings/hold', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: data.zone.id,
        stationId: selectedStation.id,
        customerName: bookingForm.customerName,
        customerPhone: bookingForm.customerPhone,
        playerCount: Number(bookingForm.playerCount),
        startTime: new Date(bookingForm.startTime).toISOString(),
        durationHours: Number(bookingForm.durationHours),
        paymentMethod: bookingForm.paymentMethod,
        membershipId: bookingForm.membershipId.trim() || null,
        promoCode: bookingForm.promoCode.trim() || null,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setHeldBooking(json.booking);
      void fetchStorefront(false);
    } else {
      setFeedback({ type: 'err', text: json.error || 'Could not hold slot.' });
    }
  }

  async function handleVerifyPayment() {
    if (!heldBooking) return;
    setFeedback(null);

    const res = await fetch('/api/bookings/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: heldBooking.id,
        paymentMethod: bookingForm.paymentMethod,
        paidAmountInr: heldBooking.finalAmountInr,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setHeldBooking(null);
      setConfirmedPass(json.booking);
      setFeedback({
        type: 'ok',
        text: `Payment verified via ${bookingForm.paymentMethod.toUpperCase()}. QR Pass ${json.booking.qrToken} ready.`,
      });
      void fetchStorefront(false);
    } else {
      setFeedback({ type: 'err', text: json.error || 'Payment verification failed.' });
    }
  }

  async function activateMembership() {
    if (!data) return;
    setFeedback(null);
    const res = await fetch('/api/memberships', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zoneId: data.zone.id, payerModel: 'player' }),
    });
    const json = await res.json();
    if (res.ok) {
      setBookingForm((prev) => ({ ...prev, membershipId: json.membership.id }));
      setFeedback({
        type: 'ok',
        text: `Membership activated (${json.membership.id}). ${json.membership.discountPct}% discount applied.`,
      });
    } else {
      setFeedback({
        type: 'err',
        text: json.error || 'Please sign in as a customer to activate membership.',
      });
    }
  }

  async function registerForTournament(tournamentId: string) {
    const name = prompt('Enter Player Name:');
    const phone = prompt('Enter Phone Number:');
    if (!name || !phone) return;
    const res = await fetch('/api/tournaments/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tournamentId, playerName: name, playerPhone: phone }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? { type: 'ok', text: 'Tournament registration confirmed.' }
        : { type: 'err', text: json.error || 'Registration failed.' }
    );
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">Loading branch...</div>;
  }

  if (!data) {
    return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-rose-300">Branch not found or not approved.</div>;
  }

  const { zone, stations, games, tournaments, bookedSlots, promos, policy, partnershipConfig } = data;
  const stationBookedSlots = selectedStation
    ? bookedSlots.filter((s) => s.stationId === selectedStation.id)
    : [];

  return (
    <div className="pb-24">
      {confirmedPass && confirmedPass.qrToken && (
        <QrPassModal
          qrToken={confirmedPass.qrToken}
          stationName={stations.find((s) => s.id === confirmedPass.stationId)?.name ?? 'Station'}
          zoneName={zone.name}
          startTime={confirmedPass.startTime}
          durationHours={confirmedPass.durationHours}
          playerCount={confirmedPass.playerCount}
          status={confirmedPass.bookingStatus}
          onClose={() => setConfirmedPass(null)}
        />
      )}

      {policy.emergencyMaintenanceMode && (
        <div className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-3 text-center text-xs font-medium text-rose-300 flex items-center justify-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          {policy.maintenanceMessage || 'Emergency maintenance active — bookings are temporarily paused.'}
        </div>
      )}

      {/* Editorial Branch Header */}
      <section className="border-b border-white/[0.06] py-14">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: zone.primaryColor }} />
                {zone.city} &middot; {zone.planCode}
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#f5f5f7] sm:text-4xl">
                {zone.name}
              </h1>
              <p className="mt-2 text-sm text-[#8e8e98]">{zone.tagline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-[#8e8e98]">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#5e6ad2]" />
                  {zone.address}, {zone.city}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#5e6ad2]" />
                  {zone.openTime} – {zone.closeTime}
                </span>
              </div>
            </div>

            {partnershipConfig && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 max-w-xs">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
                  <Crown className="h-3.5 w-3.5" />
                  Membership Pass
                </div>
                <p className="mt-2 text-xs text-[#8e8e98] leading-relaxed">
                  Save <strong className="text-[#f5f5f7]">{partnershipConfig.discountPct}%</strong> on
                  slots for ₹{partnershipConfig.feeInr}.
                </p>
                <button
                  onClick={activateMembership}
                  className="mt-4 w-full rounded-full bg-[#f5f5f7] py-2 text-xs font-semibold text-[#050507] hover:bg-white transition"
                >
                  Activate Pass
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-10 space-y-16">
        {feedback && (
          <div
            className={`rounded-2xl border p-4 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Stations + 2-Step Checkout */}
        <section className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-5">
            <h2 className="text-lg font-semibold tracking-tight text-[#f5f5f7]">Select station</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {stations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={st.status !== 'available'}
                  onClick={() => {
                    setSelectedStation(st);
                    setHeldBooking(null);
                  }}
                  className={`rounded-3xl border p-5 text-left transition ${
                    st.status !== 'available'
                      ? 'bg-hazard-stripes border-amber-500/30 opacity-60 cursor-not-allowed'
                      : selectedStation?.id === st.id
                      ? 'border-[#5e6ad2] bg-[#5e6ad2]/10'
                      : 'border-white/[0.08] bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#8e8e98]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          st.status === 'available' ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      {st.type} &middot; {st.maxPlayers}P
                    </span>
                    <span className="text-sm font-semibold text-[#f5f5f7] tabular-nums">
                      {st.status === 'available' ? `₹${st.hourlyRateInr}/hr` : st.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-3 font-semibold text-[#f5f5f7]">{st.name}</div>
                  <div className="mt-1 text-xs text-[#8e8e98]">{st.specs}</div>
                </button>
              ))}
            </div>

            {selectedStation && (
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#8e8e98]">
                  Reserved windows — {selectedStation.name}
                </h3>
                {stationBookedSlots.length === 0 ? (
                  <p className="mt-2.5 text-xs text-emerald-400">All upcoming slots are open.</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {stationBookedSlots.map((slot, idx) => (
                      <span
                        key={idx}
                        className="rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-[11px] text-amber-300 tabular-nums"
                      >
                        {new Date(slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                        {new Date(slot.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({slot.status})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 h-fit">
            {!heldBooking ? (
              <form onSubmit={handleHoldSlot} className="space-y-4">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
                  <Calendar className="h-4 w-4 text-[#5e6ad2]" />
                  1. Hold slot &amp; calculate price
                </h2>
                <input
                  required
                  placeholder="Full Name"
                  value={bookingForm.customerName}
                  onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
                <input
                  required
                  placeholder="Phone Number"
                  value={bookingForm.customerPhone}
                  onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] text-[#8e8e98]">Start Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={bookingForm.startTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-[#f5f5f7]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#8e8e98]">Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="12"
                      value={bookingForm.durationHours}
                      onChange={(e) => setBookingForm({ ...bookingForm, durationHours: Number(e.target.value) })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-[#f5f5f7]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-[11px] text-[#8e8e98]">
                      <Users className="h-3 w-3" /> Players
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={selectedStation?.maxPlayers ?? 4}
                      value={bookingForm.playerCount}
                      onChange={(e) => setBookingForm({ ...bookingForm, playerCount: Number(e.target.value) })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-sm text-[#f5f5f7]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-[11px] text-[#8e8e98]">
                      <Smartphone className="h-3 w-3" /> Payment
                    </label>
                    <select
                      value={bookingForm.paymentMethod}
                      onChange={(e) => setBookingForm({ ...bookingForm, paymentMethod: e.target.value as PaymentMethod })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 text-sm text-[#f5f5f7]"
                    >
                      <option value="upi">UPI</option>
                      <option value="phonepe">PhonePe</option>
                      <option value="gpay">Google Pay</option>
                      <option value="card">Card</option>
                    </select>
                  </div>
                </div>
                {zone.planCode === 'premium' && (
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      placeholder="Membership ID"
                      value={bookingForm.membershipId}
                      onChange={(e) => setBookingForm({ ...bookingForm, membershipId: e.target.value })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 font-mono text-xs text-[#f5f5f7]"
                    />
                    <input
                      placeholder="Promo Code"
                      value={bookingForm.promoCode}
                      onChange={(e) => setBookingForm({ ...bookingForm, promoCode: e.target.value.toUpperCase() })}
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-3 py-2 font-mono text-xs text-[#f5f5f7]"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={policy.emergencyMaintenanceMode}
                  className="w-full rounded-full bg-[#f5f5f7] py-3 text-sm font-semibold text-[#050507] hover:bg-white disabled:opacity-40 transition"
                >
                  Hold slot ({policy.holdTtlMinutes}m) &amp; pay
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#f5f5f7]">2. Verify payment</h2>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                    Hold {Math.floor(holdSecondsLeft / 60)}:{String(holdSecondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs space-y-2 tabular-nums">
                  <div className="flex justify-between text-[#8e8e98]">
                    <span>Base ({heldBooking.durationHours}h, {heldBooking.playerCount}P)</span>
                    <span>₹{heldBooking.baseAmountInr}</span>
                  </div>
                  {heldBooking.discountAmountInr > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount Applied</span>
                      <span>-₹{heldBooking.discountAmountInr}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/[0.08] pt-2 text-base font-semibold text-[#f5f5f7]">
                    <span>Total Payable</span>
                    <span>₹{heldBooking.finalAmountInr}</span>
                  </div>
                </div>
                <button
                  onClick={handleVerifyPayment}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3 text-sm font-semibold text-[#050507] hover:bg-emerald-400 transition"
                >
                  <QrCode className="h-4 w-4" />
                  Pay ₹{heldBooking.finalAmountInr} via {bookingForm.paymentMethod.toUpperCase()}
                </button>
              </div>
            )}
          </div>
        </section>

        {promos.length > 0 && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
              <Tag className="h-4 w-4 text-[#5e6ad2]" /> Promotional offers
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {promos.map((p) => (
                <div key={p.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-xs">
                  <div className="font-mono font-semibold text-[#a5b4fc] text-sm">{p.code}</div>
                  <div className="mt-1 text-[#f5f5f7]">{p.title}</div>
                  <div className="mt-0.5 text-[#8e8e98]">{p.discountPct}% off (up to ₹{p.maxDiscountInr})</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
            <Gamepad2 className="h-4 w-4 text-[#5e6ad2]" /> Game catalog
          </h2>
          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4">
            {games.map((g) => (
              <div key={g.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="text-sm font-medium text-[#f5f5f7]">{g.title}</div>
                <div className="mt-1 text-[11px] uppercase tracking-wider text-[#8e8e98]">
                  {g.platform} &middot; {g.genre}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#f5f5f7]">
            <Trophy className="h-4 w-4 text-[#5e6ad2]" /> Upcoming tournaments
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {tournaments.map((t) => (
              <div key={t.id} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#f5f5f7]">{t.title}</h3>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs font-medium text-amber-300 tabular-nums">
                    Prize ₹{t.prizePoolInr}
                  </span>
                </div>
                <p className="text-xs text-[#8e8e98]">{t.announcement || t.description}</p>
                <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs text-[#8e8e98]">
                  <span>Entry ₹{t.entryFeeInr} &middot; {new Date(t.startTime).toLocaleDateString()}</span>
                  <button
                    onClick={() => registerForTournament(t.id)}
                    className="rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-white transition"
                  >
                    Register
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
