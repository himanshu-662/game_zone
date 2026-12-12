'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock, MapPin, Search } from 'lucide-react';
import type { ShowcaseZone } from '@/components/HeroExperience';

export function VenuesDirectoryClient({ zones }: { zones: ShowcaseZone[] }) {
  const [filter, setFilter] = useState<'all' | 'ps5' | 'pc' | 'vr' | 'membership'>('all');
  const [query, setQuery] = useState('');

  const filtered = zones.filter((z) => {
    const matchesCat =
      filter === 'all' ||
      (filter === 'membership' ? z.partnershipEnabled : z.categories.includes(filter));
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      z.name.toLowerCase().includes(q) ||
      z.city.toLowerCase().includes(q) ||
      z.slug.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {(
            [
              ['all', 'All Venues'],
              ['ps5', 'PS5'],
              ['pc', 'RTX PC'],
              ['vr', 'VR Arenas'],
              ['membership', '50% Pass'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                filter === key
                  ? 'bg-[#f5f5f7] text-[#050507]'
                  : 'border border-white/10 bg-white/[0.02] text-[#8e8e98] hover:text-[#f5f5f7]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e98]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by city or venue..."
            className="w-full rounded-full border border-white/10 bg-[#09090f] py-2 pl-9 pr-4 text-xs text-[#f5f5f7] placeholder:text-[#8e8e98]"
          />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((z) => (
          <div
            key={z.id}
            className="flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#09090f] p-6 space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#8e8e98]">
                  <MapPin className="h-3.5 w-3.5 text-[#5e6ad2]" />
                  {z.city}
                </span>
                <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#a5b4fc]">
                  {z.planCode}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[#f5f5f7]">{z.name}</h2>
                <p className="mt-1 text-xs text-[#8e8e98] line-clamp-2">{z.tagline || z.address}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {z.categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full border border-white/[0.08] bg-[#050507] px-2.5 py-0.5 text-[10px] uppercase text-[#c7c7d1]"
                  >
                    {cat}
                  </span>
                ))}
                {z.partnershipEnabled && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] text-emerald-300">
                    50% Pass
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-4 border-t border-white/[0.08] pt-4 text-xs">
              <div className="flex items-center justify-between text-[#8e8e98]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> {z.openTime} – {z.closeTime}
                </span>
                <span className="font-semibold text-[#f5f5f7]">
                  From ₹{z.startingPriceInr}/hr
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={`/z/${z.slug}`}
                  className="inline-flex items-center justify-center rounded-full border border-white/15 py-2 font-medium text-[#f5f5f7] hover:bg-white/[0.04]"
                >
                  Storefront
                </Link>
                <Link
                  href={`/z/${z.slug}/booking`}
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-[#f5f5f7] py-2 font-semibold text-[#050507] hover:bg-white"
                >
                  Book Slot <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
