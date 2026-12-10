'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { GamingZone, Station } from '@/lib/types';

export default function ZoneStationsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">Loading stations...</div>}>
      <ZoneStationsInner />
    </Suspense>
  );
}

function ZoneStationsInner() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type') || 'all';

  const [zone, setZone] = useState<GamingZone | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [filter, setFilter] = useState(initialType);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/zones/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setZone(d.zone);
          setStations(d.stations ?? []);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#8e8e98]">Loading stations...</div>;
  if (!zone) return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-rose-300">Branch not found.</div>;

  const filtered = filter === 'all' ? stations : stations.filter((s) => s.type === filter);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href={`/z/${slug}`} className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {zone.name}
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#f5f5f7]">Gaming Stations</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'ps5', 'pc', 'vr', 'other'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium uppercase transition ${
                filter === t
                  ? 'bg-[#f5f5f7] text-[#050507]'
                  : 'border border-white/10 text-[#8e8e98] hover:text-[#f5f5f7]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((st) => (
          <div key={st.id} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full border border-white/10 px-2.5 py-0.5 uppercase text-[#8e8e98]">
                  {st.type} &middot; Max {st.maxPlayers}P
                </span>
                <span className="font-semibold text-[#f5f5f7] tabular-nums">₹{st.hourlyRateInr}/hr</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-[#f5f5f7]">{st.name}</h2>
              <p className="mt-1 text-xs text-[#8e8e98]">{st.specs}</p>
            </div>
            <Link
              href={`/z/${slug}/booking?stationId=${st.id}`}
              className={`mt-6 block w-full rounded-full py-2.5 text-center text-xs font-semibold transition ${
                st.status === 'available'
                  ? 'bg-[#f5f5f7] text-[#050507] hover:bg-white'
                  : 'border border-white/10 text-[#8e8e98] pointer-events-none opacity-50'
              }`}
            >
              {st.status === 'available' ? 'Book Station' : st.status.toUpperCase()}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
