import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';
import { createZoneSchema, type GamingZone } from '@/lib/types';

export async function GET() {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);

    const db = await readDbAsync();
    const zone = db.gamingZones.find((z) => z.ownerId === user.userId);
    if (!zone) {
      return NextResponse.json({
        zone: null,
        plans: db.subscriptionPlans,
        platformSettings: db.platformSettings,
      });
    }

    const stations = db.stations.filter((s) => s.zoneId === zone.id);
    const games = db.games.filter((g) => g.zoneId === zone.id);
    const bookings = db.bookings
      .filter((b) => b.zoneId === zone.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const tournaments = db.tournaments.filter((t) => t.zoneId === zone.id);
    const tournamentRegistrations = db.tournamentRegistrations.filter(
      (r) => r.zoneId === zone.id
    );
    const partnershipApplications = db.partnershipApplications.filter(
      (p) => p.zoneId === zone.id
    );
    const memberships = db.memberships.filter((m) => m.zoneId === zone.id);
    const promos = db.promos.filter((p) => p.zoneId === zone.id);
    const transactions = db.transactions.filter((t) => t.zoneId === zone.id);
    const notifications = db.notifications
      .filter((n) => n.zoneId === zone.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    // Daily & overall revenue calculation
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const activeBookings = bookings.filter((b) => b.bookingStatus !== 'cancelled');
    const dailyRevenueInr = activeBookings
      .filter((b) => b.startTime.startsWith(todayPrefix) || b.createdAt.startsWith(todayPrefix))
      .reduce((sum, b) => sum + b.finalAmountInr, 0);
    const totalRevenueInr = activeBookings.reduce((sum, b) => sum + b.finalAmountInr, 0);
    const totalAdvanceInr = activeBookings.reduce((sum, b) => sum + b.advancePaidInr, 0);

    return NextResponse.json({
      zone,
      stations,
      games,
      bookings,
      tournaments,
      tournamentRegistrations,
      partnershipApplications,
      memberships,
      promos,
      transactions,
      notifications,
      plans: db.subscriptionPlans,
      platformSettings: db.platformSettings,
      metrics: {
        dailyRevenueInr,
        totalRevenueInr,
        totalAdvanceInr,
        totalBookings: bookings.length,
        walkInBookings: bookings.filter((b) => b.isWalkIn).length,
        activeMemberships: memberships.filter((m) => m.status === 'active').length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);

    const body = await request.json();
    const parsed = createZoneSchema.parse(body);

    const created = await mutateDbAsync((db) => {
      if (db.gamingZones.some((z) => z.ownerId === user.userId)) {
        throw new Error('OWNER_HAS_ZONE');
      }
      if (db.gamingZones.some((z) => z.slug === parsed.slug)) {
        throw new Error('SLUG_TAKEN');
      }

      const zone: GamingZone = {
        id: `zone-${randomUUID().slice(0, 8)}`,
        slug: parsed.slug,
        ownerId: user.userId,
        planCode: parsed.planCode,
        name: parsed.name,
        tagline: parsed.tagline ?? '',
        logoUrl: parsed.logoUrl ?? '',
        primaryColor: parsed.primaryColor,
        accentColor: parsed.accentColor,
        address: parsed.address,
        city: parsed.city,
        locationUrl: parsed.locationUrl ?? '',
        openTime: parsed.openTime ?? '09:00',
        closeTime: parsed.closeTime ?? '23:00',
        facilities: parsed.facilities ?? [],
        status: 'pending', // Requires Super Admin approval
        partnershipEnabled: false,
        createdAt: new Date().toISOString(),
      };
      db.gamingZones.push(zone);
      return zone;
    });

    return NextResponse.json({ zone: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'OWNER_HAS_ZONE') {
      return NextResponse.json({ error: 'You already have a registered gaming zone.' }, { status: 409 });
    }
    if (error instanceof Error && error.message === 'SLUG_TAKEN') {
      return NextResponse.json({ error: 'This zone URL slug is already taken.' }, { status: 409 });
    }
    return handleApiError(error);
  }
}

const updateZoneSchema = createZoneSchema.partial().omit({ slug: true, planCode: true });

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = updateZoneSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const zone = db.gamingZones.find((z) => z.ownerId === user.userId);
      if (!zone) return null;
      Object.assign(zone, parsed);
      return zone;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Gaming zone not found.' }, { status: 404 });
    }

    return NextResponse.json({ zone: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
