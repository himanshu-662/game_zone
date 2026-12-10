import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { recordAuditLog, requireRole } from '@/lib/services/tenant';
import { createZoneSchema, type GamingZone } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const parsed = createZoneSchema.parse(body);

    const created = await mutateDbAsync((db) => {
      if (db.gamingZones.some((z) => z.slug === parsed.slug)) {
        return { error: 'Branch slug already exists.', status: 409 as const };
      }
      const zone: GamingZone = {
        id: `zone-${randomUUID().slice(0, 8)}`,
        slug: parsed.slug,
        ownerId: superAdmin.userId,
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
        status: 'approved',
        partnershipEnabled: parsed.planCode === 'premium',
        createdAt: new Date().toISOString(),
      };
      db.gamingZones.push(zone);
      recordAuditLog(
        db,
        superAdmin,
        'BRANCH_CREATED',
        'gaming_zone',
        zone.id,
        `Created branch ${zone.name} (/z/${zone.slug})`
      );
      return { zone };
    });

    if ('error' in created) {
      return NextResponse.json({ error: created.error }, { status: created.status });
    }
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

const patchHoursSchema = z.object({
  zoneId: z.string().min(1),
  openTime: z.string().regex(/^\d{2}:\d{2}$/),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const { zoneId, openTime, closeTime } = patchHoursSchema.parse(body);

    const zone = await mutateDbAsync((db) => {
      const target = db.gamingZones.find((z) => z.id === zoneId);
      if (!target) return null;
      target.openTime = openTime;
      target.closeTime = closeTime;
      recordAuditLog(
        db,
        superAdmin,
        'BRANCH_HOURS_UPDATED',
        'gaming_zone',
        target.id,
        `Hours updated to ${openTime} - ${closeTime}`
      );
      return target;
    });

    if (!zone) {
      return NextResponse.json({ error: 'Branch not found.' }, { status: 404 });
    }
    return NextResponse.json({ zone });
  } catch (error) {
    return handleApiError(error);
  }
}
