'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Crown, ExternalLink, Gamepad2, IndianRupee, Plus, Store, Trash2, Trophy } from 'lucide-react';
import type {
  Booking,
  GameItem,
  GamingZone,
  Membership,
  PartnershipApplication,
  PromoOffer,
  Station,
  Tournament,
} from '@/lib/types';

interface OwnerPayload {
  zone: GamingZone | null;
  stations?: Station[];
  games?: GameItem[];
  bookings?: Booking[];
  tournaments?: Tournament[];
  partnershipApplications?: PartnershipApplication[];
  memberships?: Membership[];
  promos?: PromoOffer[];
  metrics?: {
    dailyRevenueInr: number;
    totalRevenueInr: number;
    totalAdvanceInr: number;
    totalBookings: number;
    walkInBookings: number;
    activeMemberships: number;
  };
}

export default function OwnerPortalPage() {
  const [data, setData] = useState<OwnerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'bookings' | 'stations' | 'games' | 'tournaments' | 'partnership' | 'branding'>('bookings');
  const [toast, setToast] = useState('');

  // Onboarding form
  const [newZone, setNewZone] = useState({
    name: '',
    slug: '',
    planCode: 'standard' as 'standard' | 'premium',
    tagline: '',
    address: '',
    city: '',
    primaryColor: '#6366f1',
    accentColor: '#22d3ee',
  });

  // Station form
  const [stationForm, setStationForm] = useState({
    name: '',
    type: 'ps5' as 'ps5' | 'pc' | 'vr' | 'other',
    specs: '',
    hourlyRateInr: 200,
  });

  // Game form
  const [gameForm, setGameForm] = useState({
    title: '',
    platform: 'ps5' as 'ps5' | 'pc' | 'vr' | 'multi',
    genre: 'Action',
  });

  // Walk-in booking form
  const [walkInForm, setWalkInForm] = useState({
    stationId: '',
    customerName: '',
    customerPhone: '',
    startTime: '',
    durationHours: 1,
    advancePaidInr: 0,
  });

  // Tournament form
  const [tourForm, setTourForm] = useState({
    title: '',
    gameTitle: '',
    announcement: '',
    startTime: '',
    entryFeeInr: 150,
    prizePoolInr: 5000,
    maxParticipants: 16,
  });

  // Promo form (Premium)
  const [promoForm, setPromoForm] = useState({
    code: '',
    title: '',
    discountPct: 20,
    maxDiscountInr: 150,
  });

  async function loadOwnerData() {
    const res = await fetch('/api/owner/zone');
    if (res.ok) {
      const json: OwnerPayload = await res.json();
      setData(json);
      if (json.stations?.length && !walkInForm.stationId) {
        setWalkInForm((prev) => ({ ...prev, stationId: json.stations![0].id }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch('/api/owner/zone')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: OwnerPayload | null) => {
        if (!active) return;
        const defaultWalkInStart = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);
        const defaultTourStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
        setWalkInForm((prev) => ({
          ...prev,
          startTime: prev.startTime || defaultWalkInStart,
          stationId: prev.stationId || json?.stations?.[0]?.id || '',
        }));
        setTourForm((prev) => ({
          ...prev,
          startTime: prev.startTime || defaultTourStart,
        }));
        if (json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function registerZone(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/owner/zone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newZone),
    });
    const json = await res.json();
    if (res.ok) {
      setToast('Gaming zone submitted for Super Admin approval.');
      await loadOwnerData();
    } else {
      setToast(json.error || 'Failed to register zone.');
    }
  }

  async function addStation(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/stations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...stationForm, zoneId: data.zone.id, hourlyRateInr: Number(stationForm.hourlyRateInr) }),
    });
    if (res.ok) {
      setStationForm({ name: '', type: 'ps5', specs: '', hourlyRateInr: 200 });
      setToast('Station added.');
      await loadOwnerData();
    }
  }

  async function deleteStation(id: string) {
    const res = await fetch(`/api/owner/stations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setToast('Station removed.');
      await loadOwnerData();
    }
  }

  async function addGame(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...gameForm, zoneId: data.zone.id }),
    });
    if (res.ok) {
      setGameForm({ title: '', platform: 'ps5', genre: 'Action' });
      setToast('Game added to catalog.');
      await loadOwnerData();
    }
  }

  async function deleteGame(id: string) {
    const res = await fetch(`/api/owner/games/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setToast('Game removed.');
      await loadOwnerData();
    }
  }

  async function createWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: data.zone.id,
        stationId: walkInForm.stationId,
        customerName: walkInForm.customerName,
        customerPhone: walkInForm.customerPhone,
        startTime: new Date(walkInForm.startTime).toISOString(),
        durationHours: Number(walkInForm.durationHours),
        advancePaidInr: Number(walkInForm.advancePaidInr),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setWalkInForm({ ...walkInForm, customerName: '', customerPhone: '' });
      setToast('Walk-in reservation confirmed.');
      await loadOwnerData();
    } else {
      setToast(json.error || 'Could not create walk-in booking.');
    }
  }

  async function settleBooking(id: string) {
    const res = await fetch(`/api/owner/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingStatus: 'completed', settleBalance: true }),
    });
    if (res.ok) {
      setToast('Booking completed & balance settled.');
      await loadOwnerData();
    }
  }

  async function createTournament(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/tournaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...tourForm,
        zoneId: data.zone.id,
        startTime: new Date(tourForm.startTime).toISOString(),
        entryFeeInr: Number(tourForm.entryFeeInr),
        prizePoolInr: Number(tourForm.prizePoolInr),
        maxParticipants: Number(tourForm.maxParticipants),
      }),
    });
    if (res.ok) {
      setTourForm({ ...tourForm, title: '', gameTitle: '', announcement: '' });
      setToast('Tournament published.');
      await loadOwnerData();
    }
  }

  async function applyPartnership() {
    if (!data?.zone) return;
    const res = await fetch('/api/owner/partnership', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'apply_partnership',
        zoneId: data.zone.id,
        proposedPayerModel: 'player',
        notes: 'Requesting partnership activation for our gaming zone.',
      }),
    });
    const json = await res.json();
    setToast(res.ok ? 'Partnership application submitted!' : json.error || 'Failed.');
    await loadOwnerData();
  }

  async function createPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.zone) return;
    const res = await fetch('/api/owner/partnership', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_promo',
        zoneId: data.zone.id,
        code: promoForm.code,
        title: promoForm.title,
        discountPct: Number(promoForm.discountPct),
        maxDiscountInr: Number(promoForm.maxDiscountInr),
        eligibleStationTypes: ['ps5', 'pc', 'vr', 'other'],
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setPromoForm({ code: '', title: '', discountPct: 20, maxDiscountInr: 150 });
      setToast('Promotional offer created.');
      await loadOwnerData();
    } else {
      setToast(json.error || 'Failed to create promo.');
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-12 text-slate-400">Loading Owner Portal...</div>;
  }

  if (!data?.zone) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8">
          <h1 className="text-2xl font-bold text-white">Register Your Gaming Zone</h1>
          <p className="mt-1 text-sm text-slate-400">
            Set up your customized gaming-zone website. Super Admin will review and approve it.
          </p>
          {toast && <div className="mt-4 rounded-xl bg-indigo-500/15 p-3 text-xs text-indigo-300">{toast}</div>}
          <form onSubmit={registerZone} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Business Name</label>
                <input
                  required
                  value={newZone.name}
                  onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
                  placeholder="Respawn Lounge"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">URL Slug</label>
                <input
                  required
                  value={newZone.slug}
                  onChange={(e) => setNewZone({ ...newZone, slug: e.target.value.toLowerCase() })}
                  placeholder="respawn-lounge"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Package</label>
              <select
                value={newZone.planCode}
                onChange={(e) => setNewZone({ ...newZone, planCode: e.target.value as 'standard' | 'premium' })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="standard">Standard (₹499)</option>
                <option value="premium">Premium (₹699)</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Address</label>
                <input
                  required
                  value={newZone.address}
                  onChange={(e) => setNewZone({ ...newZone, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">City</label>
                <input
                  required
                  value={newZone.city}
                  onChange={(e) => setNewZone({ ...newZone, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white">
              Submit Zone Registration
            </button>
          </form>
        </div>
      </div>
    );
  }

  const { zone, metrics } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Store className="h-6 w-6 text-indigo-400" />
            <h1 className="text-2xl font-bold text-white">{zone.name}</h1>
            <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-300">
              {zone.planCode}
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-300">
              {zone.status}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {zone.address}, {zone.city}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {toast && (
            <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              {toast}
            </span>
          )}
          <Link
            href={`/z/${zone.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            View Live Storefront
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Revenue Dashboard */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Daily Revenue</div>
          <div className="mt-1 flex items-center text-2xl font-bold text-emerald-400">
            <IndianRupee className="h-5 w-5" />
            {metrics?.dailyRevenueInr ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Total Revenue</div>
          <div className="mt-1 flex items-center text-2xl font-bold text-white">
            <IndianRupee className="h-5 w-5" />
            {metrics?.totalRevenueInr ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Advance Collected</div>
          <div className="mt-1 text-2xl font-bold text-cyan-400">₹{metrics?.totalAdvanceInr ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Total / Walk-in Bookings</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {metrics?.totalBookings ?? 0} / {metrics?.walkInBookings ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Active Memberships</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">{metrics?.activeMemberships ?? 0}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {(
          [
            ['bookings', 'Bookings & Walk-ins'],
            ['stations', 'Stations & Pricing'],
            ['games', 'Game Catalog'],
            ['tournaments', 'Tournaments'],
            ['partnership', 'Partnership & Promos'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === key
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Bookings & Walk-ins */}
      {tab === 'bookings' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={createWalkIn} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white">New Walk-in Reservation</h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Station</label>
              <select
                required
                value={walkInForm.stationId}
                onChange={(e) => setWalkInForm({ ...walkInForm, stationId: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                {data.stations?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (₹{s.hourlyRateInr}/hr)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Player Name</label>
              <input
                required
                value={walkInForm.customerName}
                onChange={(e) => setWalkInForm({ ...walkInForm, customerName: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Phone</label>
              <input
                required
                value={walkInForm.customerPhone}
                onChange={(e) => setWalkInForm({ ...walkInForm, customerPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Start Time</label>
                <input
                  type="datetime-local"
                  required
                  value={walkInForm.startTime}
                  onChange={(e) => setWalkInForm({ ...walkInForm, startTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Hours</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  value={walkInForm.durationHours}
                  onChange={(e) => setWalkInForm({ ...walkInForm, durationHours: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Advance Paid (₹)</label>
              <input
                type="number"
                min="0"
                value={walkInForm.advancePaidInr}
                onChange={(e) => setWalkInForm({ ...walkInForm, advancePaidInr: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">
              Create Walk-in Booking
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <h2 className="text-base font-bold text-white">Booking History</h2>
            {data.bookings?.map((b) => {
              const st = data.stations?.find((s) => s.id === b.stationId);
              return (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
                  <div>
                    <div className="font-semibold text-white text-sm">
                      {b.customerName} — {st?.name ?? 'Station'}{' '}
                      {b.isWalkIn && <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">WALK-IN</span>}
                    </div>
                    <div className="text-slate-400 mt-1">
                      {new Date(b.startTime).toLocaleString()} • {b.durationHours}h • {b.customerPhone}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-bold text-white text-sm">₹{b.finalAmountInr}</div>
                      <div className="text-slate-400">
                        Paid: ₹{b.advancePaidInr} ({b.paymentStatus})
                      </div>
                    </div>
                    {b.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => settleBooking(b.id)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                      >
                        Settle & Complete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stations */}
      {tab === 'stations' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={addStation} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white">Add Gaming Station</h2>
            <input
              required
              placeholder="Station Name (e.g. PS5 Pod 02)"
              value={stationForm.name}
              onChange={(e) => setStationForm({ ...stationForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={stationForm.type}
              onChange={(e) => setStationForm({ ...stationForm, type: e.target.value as 'ps5' | 'pc' | 'vr' | 'other' })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="ps5">PlayStation (PS5)</option>
              <option value="pc">Gaming PC</option>
              <option value="vr">VR Station</option>
              <option value="other">Other Facility</option>
            </select>
            <input
              placeholder="Specs (e.g. RTX 4080, 240Hz)"
              value={stationForm.specs}
              onChange={(e) => setStationForm({ ...stationForm, specs: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Hourly Price (₹)"
              value={stationForm.hourlyRateInr}
              onChange={(e) => setStationForm({ ...stationForm, hourlyRateInr: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Add Station
            </button>
          </form>

          <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
            {data.stations?.map((s) => (
              <div key={s.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex justify-between items-start">
                <div>
                  <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-300">
                    {s.type}
                  </span>
                  <h3 className="mt-2 font-bold text-white">{s.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{s.specs}</p>
                  <div className="mt-3 text-sm font-bold text-emerald-400">₹{s.hourlyRateInr} / hour</div>
                </div>
                <button onClick={() => deleteStation(s.id)} className="text-slate-500 hover:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Games */}
      {tab === 'games' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={addGame} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white">Add Game to Catalog</h2>
            <input
              required
              placeholder="Game Title"
              value={gameForm.title}
              onChange={(e) => setGameForm({ ...gameForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={gameForm.platform}
              onChange={(e) => setGameForm({ ...gameForm, platform: e.target.value as 'ps5' | 'pc' | 'vr' | 'multi' })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="ps5">PS5</option>
              <option value="pc">PC</option>
              <option value="vr">VR</option>
              <option value="multi">Multi-Platform</option>
            </select>
            <input
              required
              placeholder="Genre"
              value={gameForm.genre}
              onChange={(e) => setGameForm({ ...gameForm, genre: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">
              Add Game
            </button>
          </form>

          <div className="lg:col-span-2 grid gap-3 sm:grid-cols-2">
            {data.games?.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center gap-3">
                  <Gamepad2 className="h-5 w-5 text-cyan-400" />
                  <div>
                    <div className="font-semibold text-white text-sm">{g.title}</div>
                    <div className="text-xs text-slate-400 uppercase">
                      {g.platform} • {g.genre}
                    </div>
                  </div>
                </div>
                <button onClick={() => deleteGame(g.id)} className="text-slate-500 hover:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tournaments */}
      {tab === 'tournaments' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={createTournament} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3 h-fit">
            <h2 className="text-base font-bold text-white">Create Tournament</h2>
            <input
              required
              placeholder="Tournament Title"
              value={tourForm.title}
              onChange={(e) => setTourForm({ ...tourForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Game (e.g. Valorant)"
              value={tourForm.gameTitle}
              onChange={(e) => setTourForm({ ...tourForm, gameTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <textarea
              placeholder="Tournament Announcement / Rules"
              value={tourForm.announcement}
              onChange={(e) => setTourForm({ ...tourForm, announcement: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="datetime-local"
              value={tourForm.startTime}
              onChange={(e) => setTourForm({ ...tourForm, startTime: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Entry Fee ₹"
                value={tourForm.entryFeeInr}
                onChange={(e) => setTourForm({ ...tourForm, entryFeeInr: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Prize Pool ₹"
                value={tourForm.prizePoolInr}
                onChange={(e) => setTourForm({ ...tourForm, prizePoolInr: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">
              Publish Tournament
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {data.tournaments?.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-bold text-white">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    {t.title}
                  </h3>
                  <span className="text-xs text-emerald-400 font-semibold">
                    Prize: ₹{t.prizePoolInr} • Entry: ₹{t.entryFeeInr}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{t.announcement}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Partnership & Promos (Premium only) */}
      {tab === 'partnership' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
          {zone.planCode !== 'premium' ? (
            <div className="text-sm text-amber-300">
              Partnership management, customer memberships, promotional offers, and custom discount
              rules are exclusive to the <strong>Premium</strong> package. Contact Super Admin to upgrade.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                    <Crown className="h-5 w-5 text-amber-400" />
                    Partnership & Membership Performance
                  </h2>
                  <p className="text-xs text-slate-400">
                    Status: {zone.partnershipEnabled ? 'Active Partnership' : 'Not Active'} •{' '}
                    Active Members: {data.memberships?.length ?? 0}
                  </p>
                </div>
                {!zone.partnershipEnabled && (
                  <button
                    onClick={applyPartnership}
                    className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                  >
                    Apply for Partnership
                  </button>
                )}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <form onSubmit={createPromo} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <h3 className="text-sm font-bold text-white">Create Promotional Offer</h3>
                  <input
                    required
                    placeholder="Promo Code (e.g. WEEKEND30)"
                    value={promoForm.code}
                    onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white font-mono"
                  />
                  <input
                    required
                    placeholder="Offer Title"
                    value={promoForm.title}
                    onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={promoForm.discountPct}
                      onChange={(e) => setPromoForm({ ...promoForm, discountPct: Number(e.target.value) })}
                      placeholder="Discount %"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="number"
                      min="0"
                      value={promoForm.maxDiscountInr}
                      onChange={(e) => setPromoForm({ ...promoForm, maxDiscountInr: Number(e.target.value) })}
                      placeholder="Max ₹"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white">
                    Create Promo
                  </button>
                </form>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Active Promotional Offers</h3>
                  {data.promos?.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <div className="font-mono font-bold text-indigo-300">{p.code}</div>
                      <div className="text-white">{p.title}</div>
                      <div className="text-slate-400">
                        {p.discountPct}% off (max ₹{p.maxDiscountInr}) • Used {p.usedCount}/{p.usageLimit}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
