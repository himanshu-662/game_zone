import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const { id } = await context.params;

    const deleted = await mutateDbAsync((db) => {
      const idx = db.games.findIndex((g) => g.id === id);
      if (idx === -1) return false;
      requireZoneAccess(db, user, db.games[idx].zoneId);
      db.games.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      return NextResponse.json({ error: 'Game not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
