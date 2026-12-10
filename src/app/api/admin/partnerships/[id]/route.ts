import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { AuthorizationError, requireRole } from '@/lib/services/tenant';

const reviewSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    requireRole(session, ['super_admin']);

    const { id } = await context.params;
    const body = await request.json();
    const { status } = reviewSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const app = db.partnershipApplications.find((a) => a.id === id);
      if (!app) return null;

      const zone = db.gamingZones.find((z) => z.id === app.zoneId);
      if (!zone) {
        throw new AuthorizationError('Associated gaming zone not found.', 404);
      }
      if (status === 'approved' && zone.planCode !== 'premium') {
        throw new AuthorizationError('Partnership can only be approved for Premium zones.', 403);
      }

      app.status = status;
      app.reviewedBy = session!.userId;
      app.reviewedAt = new Date().toISOString();
      zone.partnershipEnabled = status === 'approved';

      db.notifications.push({
        id: `notif-${Date.now()}`,
        zoneId: zone.id,
        userId: zone.ownerId,
        title: `Partnership Application ${status.toUpperCase()}`,
        message: `Your partnership application for "${zone.name}" has been ${status}.`,
        channel: 'in_app',
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      return app;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Partnership application not found.' }, { status: 404 });
    }

    return NextResponse.json({ application: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
