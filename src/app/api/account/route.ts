import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { readDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';

export async function GET() {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);

    const db = await readDbAsync();
    const bookings = db.bookings
      .filter((b) => b.customerId === user.userId)
      .map((b) => {
        const zone = db.gamingZones.find((z) => z.id === b.zoneId);
        const station = db.stations.find((s) => s.id === b.stationId);
        return {
          ...b,
          zoneName: zone?.name ?? 'Unknown Zone',
          zoneSlug: zone?.slug ?? '',
          stationName: station?.name ?? 'Station',
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const memberships = db.memberships
      .filter((m) => m.memberId === user.userId)
      .map((m) => {
        const zone = db.gamingZones.find((z) => z.id === m.zoneId);
        return {
          ...m,
          zoneName: zone?.name ?? 'Unknown Zone',
          zoneSlug: zone?.slug ?? '',
        };
      });

    const tournamentRegistrations = db.tournamentRegistrations
      .filter((r) => r.customerId === user.userId)
      .map((r) => {
        const tournament = db.tournaments.find((t) => t.id === r.tournamentId);
        const zone = db.gamingZones.find((z) => z.id === r.zoneId);
        return {
          ...r,
          tournamentTitle: tournament?.title ?? 'Tournament',
          zoneName: zone?.name ?? 'Zone',
        };
      });

    const transactions = db.transactions
      .filter((t) => t.customerId === user.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const refundRequests = db.refundRequests
      .filter((r) => r.customerId === user.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const complaints = db.complaints
      .filter((c) => c.customerId === user.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const notifications = db.notifications
      .filter((n) => n.userId === user.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return NextResponse.json({
      bookings,
      memberships,
      tournamentRegistrations,
      transactions,
      refundRequests,
      complaints,
      notifications,
      zones: db.gamingZones.filter((z) => z.status === 'approved').map((z) => ({ id: z.id, name: z.name })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
