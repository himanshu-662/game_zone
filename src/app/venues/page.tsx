import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import type { ShowcaseZone } from '@/components/HeroExperience';
import { Footer } from '@/components/marketing/Footer';
import { VenuesDirectoryClient } from '@/components/marketing/VenuesDirectoryClient';
import { hydrateDbFromSupabase } from '@/lib/db/store';

export const instant = false;

export default async function VenuesPage() {
  await connection();
  const db = await hydrateDbFromSupabase();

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

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-10">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Active Venues Directory
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Explore {approvedZones.length} live gaming arenas.
          </h1>
          <p className="max-w-2xl text-sm text-[#8e8e98]">
            Filter by hardware category, city, or 50% partnership membership eligibility and book directly into any live branch.
          </p>
        </div>

        <VenuesDirectoryClient zones={approvedZones} />
      </div>
      <Footer />
    </div>
  );
}
