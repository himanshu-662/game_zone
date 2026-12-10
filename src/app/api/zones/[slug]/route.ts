import { NextResponse } from 'next/server';
import { readDbAsync } from '@/lib/db/store';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readDbAsync();
  const zone = db.gamingZones.find((z) => z.slug === slug && z.status === 'approved');

  if (!zone) {
    return NextResponse.json({ error: 'Gaming zone not found.' }, { status: 404 });
  }

  const stations = db.stations.filter((s) => s.zoneId === zone.id);
  const games = db.games.filter((g) => g.zoneId === zone.id);
  const tournaments = db.tournaments.filter((t) => t.zoneId === zone.id);
  const nowMs = Date.now();

  const activeBookings = db.bookings
    .filter((b) => {
      if (b.zoneId !== zone.id) return false;
      if (b.bookingStatus === 'held') {
        return b.holdExpiresAt && new Date(b.holdExpiresAt).getTime() > nowMs;
      }
      return (
        b.bookingStatus === 'confirmed' ||
        b.bookingStatus === 'in_progress' ||
        b.bookingStatus === 'completed'
      );
    })
    .map((b) => ({
      stationId: b.stationId,
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.bookingStatus,
    }));

  const promos =
    zone.planCode === 'premium'
      ? db.promos.filter((p) => p.zoneId === zone.id && p.isActive)
      : [];

  return NextResponse.json({
    zone,
    stations,
    games,
    tournaments,
    bookedSlots: activeBookings,
    promos,
    policy: {
      holdTtlMinutes: db.platformSettings.holdTtlMinutes,
      maxAdvanceDays: db.platformSettings.maxAdvanceDays,
      cancellationCutoffHours: db.platformSettings.cancellationCutoffHours,
      refundPctBeforeCutoff: db.platformSettings.refundPctBeforeCutoff,
      maxPlayersPerStation: db.platformSettings.maxPlayersPerStation,
      multiplayerSurchargePct: db.platformSettings.multiplayerSurchargePct,
      emergencyMaintenanceMode: db.platformSettings.emergencyMaintenanceMode,
      maintenanceMessage: db.platformSettings.maintenanceMessage,
    },
    partnershipConfig: zone.partnershipEnabled
      ? {
          feeInr: db.platformSettings.partnershipFeeInr,
          discountPct: db.platformSettings.partnershipDiscountPct,
          payerModel: db.platformSettings.partnershipPayerModel,
          defaultMembershipDays: db.platformSettings.defaultMembershipDays,
          defaultMembershipUsageLimit: db.platformSettings.defaultMembershipUsageLimit,
        }
      : null,
  });
}
