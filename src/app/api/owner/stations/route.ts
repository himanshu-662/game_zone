import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';
import { createStationSchema, type Station } from '@/lib/types';
import { z } from 'zod';

const ownerStationPayload = createStationSchema.extend({
  zoneId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = ownerStationPayload.parse(body);

    const station = await mutateDbAsync((db) => {
      requireZoneAccess(db, user, parsed.zoneId);
      const created: Station = {
        id: `st-${randomUUID().slice(0, 8)}`,
        zoneId: parsed.zoneId,
        name: parsed.name,
        type: parsed.type,
        specs: parsed.specs ?? '',
        hourlyRateInr: parsed.hourlyRateInr,
        maxPlayers: parsed.maxPlayers ?? 4,
        status: parsed.status ?? 'available',
        createdAt: new Date().toISOString(),
      };
      db.stations.push(created);
      return created;
    });

    return NextResponse.json({ station }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
