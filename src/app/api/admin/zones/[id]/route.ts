import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';

const updateZoneAdminSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
  planCode: z.enum(['standard', 'premium']).optional(),
  partnershipEnabled: z.boolean().optional(),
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
    const parsed = updateZoneAdminSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const zone = db.gamingZones.find((z) => z.id === id);
      if (!zone) return null;

      if (parsed.status) zone.status = parsed.status;
      if (parsed.planCode) {
        zone.planCode = parsed.planCode;
        if (parsed.planCode === 'standard') {
          zone.partnershipEnabled = false;
        }
      }
      if (typeof parsed.partnershipEnabled === 'boolean') {
        if (parsed.partnershipEnabled && zone.planCode !== 'premium') {
          throw new Error('Partnership requires Premium plan.');
        }
        zone.partnershipEnabled = parsed.partnershipEnabled;
      }

      db.notifications.push({
        id: `notif-${Date.now()}`,
        zoneId: zone.id,
        userId: zone.ownerId,
        title: 'Gaming Zone Status Updated',
        message: `Your gaming zone "${zone.name}" is now ${zone.status.toUpperCase()} (${zone.planCode} plan).`,
        channel: 'in_app',
        isRead: false,
        createdAt: new Date().toISOString(),
      });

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
