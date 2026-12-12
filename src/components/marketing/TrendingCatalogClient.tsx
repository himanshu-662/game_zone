'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Flame, Megaphone, Search, Trophy, Zap } from 'lucide-react';
import type { MarketingAnnouncement, TrendingGameItem } from '@/components/HeroExperience';

export function TrendingCatalogClient({
  games,
  announcements,
}: {
  games: TrendingGameItem[];
  announcements: MarketingAnnouncement[];
}) {
  const [platform, setPlatform] = useState<'all' | 'ps5' | 'pc' | 'vr'>('all');
  const [query, setQuery] = useState('');

  const filteredGames = games.filter((g) => {
    const matchesPlatform = platform === 'all' || g.platform === platform;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.genre.toLowerCase().includes(q) ||
      g.primaryZoneName.toLowerCase().includes(q);
    return matchesPlatform && matchesQuery;
  });

  return (
    <div className="space-y-16">
      {/* Live Drops & Announcements */}
      {announcements.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            <Megaphone className="h-4 w-4 text-[#5e6ad2]" />
            <span>Live Drops, Tournaments &amp; Venue Offers</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#09090f]"
              >
                {item.imageUrl && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#050507]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090f] via-transparent to-transparent" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#5e6ad2]/40 bg-[#050507]/85 px-3 py-1 text-[11px] font-medium text-[#a5b4fc] backdrop-blur-md">
                      {item.kind === 'tournament' ? <Trophy className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                      {item.badge}
                    </span>
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#8e8e98]">
                      {item.subtitle}
                    </div>
                    <h2 className="text-xl font-semibold text-[#f5f5f7]">{item.title}</h2>
                    <p className="text-sm leading-relaxed text-[#8e8e98]">{item.detail}</p>
                  </div>
                  <Link
                    href={item.href}
                    className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507] transition hover:bg-white"
                  >
                    {item.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trending Games Catalog */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
            {(
              [
                ['all', 'All Titles'],
                ['ps5', 'PS5'],
                ['pc', 'RTX PC'],
                ['vr', 'VR Arenas'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPlatform(key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                  platform === key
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
              placeholder="Search title or genre..."
              className="w-full rounded-full border border-white/10 bg-[#09090f] py-2 pl-9 pr-4 text-xs text-[#f5f5f7] placeholder:text-[#8e8e98]"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredGames.map((game) => (
            <div
              key={game.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-[#09090f] transition hover:border-white/25"
            >
              <div className="relative aspect-[21/10] w-full overflow-hidden bg-[#050507]">
                {game.coverUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={game.coverUrl}
                    alt={game.title}
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090f]/75 via-transparent to-transparent" />
                <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/15 bg-[#050507]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#a5b4fc] backdrop-blur-sm">
                    {game.platform === 'pc' ? 'RTX PC' : game.platform.toUpperCase()}
                  </span>
                  {game.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-[#050507]/80 px-2.5 py-0.5 text-[10px] font-medium text-amber-300 backdrop-blur-sm">
                      <Flame className="h-3 w-3" /> Hot
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-lg font-semibold text-[#f5f5f7]">{game.title}</h3>
                  <p className="mt-1 text-xs text-[#8e8e98]">{game.genre}</p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs">
                  <span className="text-[#8e8e98]">
                    {game.zoneSlugs.length} {game.zoneSlugs.length === 1 ? 'venue' : 'venues'} live
                  </span>
                  <Link
                    href={`/z/${game.primaryZoneSlug}/booking`}
                    className="inline-flex items-center gap-1 font-medium text-[#f5f5f7] hover:text-[#a5b4fc]"
                  >
                    Book Rig <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
