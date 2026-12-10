import { NextResponse } from 'next/server';
import { readDbAsync } from '@/lib/db/store';

export async function GET() {
  const db = await readDbAsync();
  const approvedZones = db.gamingZones
    .filter((z) => z.status === 'approved')
    .map((z) => ({
      ...z,
      stationCount: db.stations.filter((s) => s.zoneId === z.id && s.status === 'available').length,
      gameCount: db.games.filter((g) => g.zoneId === z.id).length,
      upcomingTournaments: db.tournaments.filter(
        (t) => t.zoneId === z.id && t.status === 'upcoming'
      ).length,
    }));

  return NextResponse.json({
    zones: approvedZones,
    plans: db.subscriptionPlans,
    platformSettings: {
      billingEnabled: db.platformSettings.billingEnabled,
      partnershipFeeInr: db.platformSettings.partnershipFeeInr,
      partnershipDiscountPct: db.platformSettings.partnershipDiscountPct,
      partnershipPayerModel: db.platformSettings.partnershipPayerModel,
    },
  });
}
