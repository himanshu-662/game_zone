import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { assertPremiumZone, requireRole, requireZoneAccess } from '@/lib/services/tenant';
import type { PartnershipApplication, PromoOffer } from '@/lib/types';

const partnershipActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('apply_partnership'),
    zoneId: z.string().min(1),
    proposedPayerModel: z.enum(['owner', 'player']).default('player'),
    notes: z.string().max(400).optional().default(''),
  }),
  z.object({
    action: z.literal('create_promo'),
    zoneId: z.string().min(1),
    code: z.string().min(3).max(20).regex(/^[A-Za-z0-9_-]+$/),
    title: z.string().min(2).max(100),
    discountPct: z.number().min(1).max(100),
    maxDiscountInr: z.number().min(0).max(5000),
    eligibleStationTypes: z.array(z.enum(['ps5', 'pc', 'vr', 'other'])).min(1),
    usageLimit: z.number().int().min(1).max(10000).default(100),
    validDays: z.number().int().min(1).max(365).default(30),
  }),
]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = partnershipActionSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      const zone = requireZoneAccess(db, user, parsed.zoneId);
      assertPremiumZone(zone, 'Partnership & Promotional Management');

      if (parsed.action === 'apply_partnership') {
        const existingPending = db.partnershipApplications.find(
          (a) => a.zoneId === zone.id && a.status === 'pending'
        );
        if (existingPending) {
          throw new Error('PENDING_EXISTS');
        }
        const app: PartnershipApplication = {
          id: `papp-${randomUUID().slice(0, 8)}`,
          zoneId: zone.id,
          ownerId: user.userId,
          proposedPayerModel: parsed.proposedPayerModel,
          notes: parsed.notes ?? '',
          status: 'pending',
          reviewedBy: null,
          reviewedAt: null,
          createdAt: new Date().toISOString(),
        };
        db.partnershipApplications.push(app);
        return { application: app };
      }

      // create_promo
      const upperCode = parsed.code.toUpperCase();
      if (db.promos.some((p) => p.zoneId === zone.id && p.code === upperCode)) {
        throw new Error('PROMO_EXISTS');
      }
      const now = new Date();
      const promo: PromoOffer = {
        id: `promo-${randomUUID().slice(0, 8)}`,
        zoneId: zone.id,
        code: upperCode,
        title: parsed.title,
        discountPct: parsed.discountPct,
        maxDiscountInr: parsed.maxDiscountInr,
        eligibleStationTypes: parsed.eligibleStationTypes,
        validFrom: now.toISOString(),
        validUntil: new Date(now.getTime() + parsed.validDays * 24 * 60 * 60 * 1000).toISOString(),
        usageLimit: parsed.usageLimit,
        usedCount: 0,
        isActive: true,
        createdAt: now.toISOString(),
      };
      db.promos.push(promo);
      return { promo };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'PENDING_EXISTS') {
      return NextResponse.json(
        { error: 'A partnership application is already pending review.' },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === 'PROMO_EXISTS') {
      return NextResponse.json(
        { error: 'A promo with this code already exists in your zone.' },
        { status: 409 }
      );
    }
    return handleApiError(error);
  }
}
