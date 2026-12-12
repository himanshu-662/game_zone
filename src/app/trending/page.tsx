import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import type { MarketingAnnouncement, TrendingGameItem } from '@/components/HeroExperience';
import { Footer } from '@/components/marketing/Footer';
import { TrendingCatalogClient } from '@/components/marketing/TrendingCatalogClient';
import { hydrateDbFromSupabase } from '@/lib/db/store';

export const instant = false;

const DEFAULT_GAME_COVERS: Record<string, string> = {
  'ea sports fc 25': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2669320/header.jpg',
  valorant: '/Hero_section/valoravt.png',
  'beat saber': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/620980/header.jpg',
  'tekken 8': '/Hero_section/Tekken8.png',
  'counter-strike 2': '/Hero_section/Counter-Strike_2.png',
  'half-life: alyx': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/546560/header.jpg',
  'f1 24': '/Hero_section/F1_24.png',
  'apex legends': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1172470/header.jpg',
  'black myth: wukong': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2358720/header.jpg',
};

export default async function TrendingPage() {
  await connection();
  const db = await hydrateDbFromSupabase();
  const approvedZones = db.gamingZones.filter((z) => z.status === 'approved');
  const zoneById = new Map(approvedZones.map((z) => [z.id, z]));

  const gameMap = new Map<string, TrendingGameItem>();
  for (const g of db.games) {
    const zone = zoneById.get(g.zoneId);
    if (!zone) continue;
    const key = `${g.title.toLowerCase()}::${g.platform}`;
    const resolvedCover =
      g.coverUrl && g.coverUrl.startsWith('http')
        ? g.coverUrl
        : DEFAULT_GAME_COVERS[g.title.toLowerCase()] || '/Hero_section/valoravt.png';
    const existing = gameMap.get(key);
    if (existing) {
      if (!existing.zoneSlugs.includes(zone.slug)) existing.zoneSlugs.push(zone.slug);
      existing.isFeatured = existing.isFeatured || g.isFeatured;
    } else {
      gameMap.set(key, {
        id: g.id,
        title: g.title,
        platform: g.platform,
        genre: g.genre,
        coverUrl: resolvedCover,
        isFeatured: g.isFeatured,
        primaryZoneSlug: zone.slug,
        primaryZoneName: zone.name,
        zoneSlugs: [zone.slug],
      });
    }
  }

  const trendingGames = Array.from(gameMap.values()).sort(
    (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.zoneSlugs.length - a.zoneSlugs.length
  );

  const tournamentAnnouncements: MarketingAnnouncement[] = db.tournaments
    .filter((t) => t.status === 'upcoming' || t.status === 'ongoing')
    .map((t) => {
      const zone = zoneById.get(t.zoneId);
      if (!zone) return null;
      return {
        id: t.id,
        kind: 'tournament' as const,
        badge: t.prizePoolInr > 0 ? `₹${t.prizePoolInr.toLocaleString('en-IN')} Prize Pool` : 'Tournament',
        title: t.title,
        subtitle: `${t.gameTitle} · ${zone.name} (${zone.city})`,
        detail: t.announcement || t.description,
        imageUrl: DEFAULT_GAME_COVERS[t.gameTitle.toLowerCase()] || '/Hero_section/valoravt.png',
        ctaLabel: 'View & Register',
        href: `/z/${zone.slug}`,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const offerAnnouncements: MarketingAnnouncement[] = db.promos
    .filter((o) => o.isActive)
    .map((o) => {
      const zone = zoneById.get(o.zoneId);
      if (!zone) return null;
      const featuredZoneGame = db.games.find((g) => g.zoneId === zone.id);
      const offerImage =
        (featuredZoneGame && DEFAULT_GAME_COVERS[featuredZoneGame.title.toLowerCase()]) ||
        '/Hero_section/GTA.png';
      return {
        id: o.id,
        kind: 'promo' as const,
        badge: `${o.discountPct}% Off`,
        title: o.title,
        subtitle: `${zone.name} · Code ${o.code}`,
        detail: `Up to ₹${o.maxDiscountInr} off on advance online bookings at ${zone.name}.`,
        imageUrl: offerImage,
        ctaLabel: 'Claim at Venue',
        href: `/z/${zone.slug}/booking`,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-12">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Trending &amp; Live Drops
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Most-played titles &amp; active arena drops.
          </h1>
          <p className="max-w-2xl text-sm text-[#8e8e98]">
            Browse live tournaments, promotional booking codes, and the trending PS5, RTX PC, and VR titles available across GameZone venues.
          </p>
        </div>

        <TrendingCatalogClient
          games={trendingGames}
          announcements={[...tournamentAnnouncements, ...offerAnnouncements]}
        />
      </div>
      <Footer />
    </div>
  );
}
