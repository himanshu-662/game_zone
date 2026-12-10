import { connection } from 'next/server';
import {
  HeroExperience,
  type MarketingAnnouncement,
  type ShowcaseZone,
  type TrendingGameItem,
} from '@/components/HeroExperience';
import { readDb } from '@/lib/db/store';

export const instant = false;

export default async function HomePage() {
  await connection();
  const db = readDb();

  const approvedZones: ShowcaseZone[] = db.gamingZones
    .filter((z) => z.status === 'approved')
    .map((z) => {
      const zoneStations = db.stations.filter((s) => s.zoneId === z.id && s.status === 'available');
      const categories = Array.from(new Set(zoneStations.map((s) => s.type)));
      const startingPriceInr = zoneStations.length
        ? Math.min(...zoneStations.map((s) => s.hourlyRateInr))
        : 0;
      return {
        id: z.id,
        slug: z.slug,
        name: z.name,
        tagline: z.tagline,
        city: z.city,
        address: z.address,
        openTime: z.openTime,
        closeTime: z.closeTime,
        planCode: z.planCode,
        primaryColor: z.primaryColor,
        partnershipEnabled: z.partnershipEnabled,
        facilities: z.facilities,
        categories,
        startingPriceInr,
        stationCount: zoneStations.length,
        gameCount: db.games.filter((g) => g.zoneId === z.id).length,
      };
    });

  const totalStations = db.stations.filter((s) => s.status === 'available').length;
  const zoneById = new Map(approvedZones.map((z) => [z.id, z]));
  const DEFAULT_GAME_COVERS: Record<string, string> = {
    'ea sports fc 25': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2669320/header.jpg',
    valorant: '/Hero_section/valoravt.png',
    'beat saber': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/620980/header.jpg',
    'tekken 8': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1778820/header.jpg',
    'counter-strike 2': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/header.jpg',
    'half-life: alyx': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/546560/header.jpg',
    'f1 24': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2488620/header.jpg',
    'apex legends': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1172470/header.jpg',
    'black myth: wukong': 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2358720/header.jpg',
  };

  const gameMap = new Map<string, TrendingGameItem>();
  for (const g of db.games) {
    const zone = zoneById.get(g.zoneId);
    if (!zone) continue;
    const key = `${g.title.toLowerCase()}::${g.platform}`;
    const mappedCover = DEFAULT_GAME_COVERS[g.title.toLowerCase()];
    const resolvedCover =
      g.coverUrl && g.coverUrl.startsWith('http')
        ? g.coverUrl
        : mappedCover || 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/header.jpg';
    const existing = gameMap.get(key);
    if (existing) {
      if (!existing.zoneSlugs.includes(zone.slug)) {
        existing.zoneSlugs.push(zone.slug);
      }
      existing.isFeatured = existing.isFeatured || g.isFeatured;
      if (!existing.coverUrl && resolvedCover) {
        existing.coverUrl = resolvedCover;
      }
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
  const trendingGames = Array.from(gameMap.values())
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.zoneSlugs.length - a.zoneSlugs.length)
    .slice(0, 8);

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
        imageUrl:
          DEFAULT_GAME_COVERS[t.gameTitle.toLowerCase()] ||
          'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/header.jpg',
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
        'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2669320/header.jpg';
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

  const announcements = [...tournamentAnnouncements, ...offerAnnouncements].slice(0, 4);

  return (
    <HeroExperience
      zones={approvedZones}
      plans={db.subscriptionPlans}
      billingEnabled={db.platformSettings.billingEnabled}
      totalStations={totalStations}
      holdTtlMinutes={db.platformSettings.holdTtlMinutes}
      trendingGames={trendingGames}
      announcements={announcements}
    />
  );
}
