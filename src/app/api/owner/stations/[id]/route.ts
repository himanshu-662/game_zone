import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';
import { createStationSchema } from '@/lib/types';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = createStationSchema.partial().parse(body);

    const updated = await mutateDbAsync((db) => {
      const station = db.stations.find((s) => s.id === id);
      if (!station) return null;
      requireZoneAccess(db, user, station.zoneId);
      Object.assign(station, parsed);
      return station;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Station not found.' }, { status: 404 });
    }
    return NextResponse.json({ station: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const { id } = await context.params;

    const deleted = await mutateDbAsync((db) => {
      const idx = db.stations.findIndex((s) => s.id === id);
      if (idx === -1) return false;
      requireZoneAccess(db, user, db.stations[idx].zoneId);
      db.stations.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      return NextResponse.json({ error: 'Station not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
