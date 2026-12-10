import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { readDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';

export async function GET() {
  try {
    const session = await getSession();
    requireRole(session, ['super_admin']);

    const db = await readDbAsync();
    const zones = db.gamingZones.map((zone) => {
      const owner = db.profiles.find((p) => p.id === zone.ownerId);
      const zoneBookings = db.bookings.filter((b) => b.zoneId === zone.id);
      const revenueInr = zoneBookings
        .filter((b) => b.bookingStatus !== 'cancelled')
        .reduce((sum, b) => sum + b.finalAmountInr, 0);
      return {
        ...zone,
        ownerName: owner?.fullName ?? 'Unknown',
        ownerEmail: owner?.email ?? '',
        stationCount: db.stations.filter((s) => s.zoneId === zone.id).length,
        bookingCount: zoneBookings.length,
        revenueInr,
      };
    });

    const partnershipApplications = db.partnershipApplications.map((app) => {
      const zone = db.gamingZones.find((z) => z.id === app.zoneId);
      const owner = db.profiles.find((p) => p.id === app.ownerId);
      return {
        ...app,
        zoneName: zone?.name ?? 'Unknown Zone',
        zoneSlug: zone?.slug ?? '',
        ownerName: owner?.fullName ?? 'Unknown',
      };
    });

    return NextResponse.json({
      zones,
      subscriptionPlans: db.subscriptionPlans,
      platformSettings: db.platformSettings,
      partnershipApplications,
      summary: {
        totalZones: db.gamingZones.length,
        approvedZones: db.gamingZones.filter((z) => z.status === 'approved').length,
        pendingZones: db.gamingZones.filter((z) => z.status === 'pending').length,
        totalUsers: db.profiles.length,
        totalBookings: db.bookings.length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
