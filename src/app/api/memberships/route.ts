import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { AuthorizationError, requireRole } from '@/lib/services/tenant';
import type { Membership } from '@/lib/types';

const createMembershipSchema = z.object({
  zoneId: z.string().min(1),
  memberId: z.string().optional(), // Optional when customer buys for themselves
  payerModel: z.enum(['owner', 'player']).optional(),
  eligibleStationTypes: z
    .array(z.enum(['ps5', 'pc', 'vr', 'other']))
    .optional()
    .default(['ps5', 'pc', 'vr', 'other']),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const body = await request.json();
    const parsed = createMembershipSchema.parse(body);

    const membership = await mutateDbAsync((db) => {
      const zone = db.gamingZones.find((z) => z.id === parsed.zoneId);
      if (!zone) {
        throw new AuthorizationError('Gaming zone not found.', 404);
      }
      if (zone.planCode !== 'premium' || !zone.partnershipEnabled) {
        throw new AuthorizationError(
          'Partnership memberships are only available for approved Premium partnership zones.',
          403
        );
      }

      const targetMemberId =
        user.role === 'customer' ? user.userId : parsed.memberId ?? user.userId;

      // Resolve payer model from platformSettings unless configurable
      const settings = db.platformSettings;
      const effectivePayerModel =
        settings.partnershipPayerModel === 'configurable'
          ? parsed.payerModel ?? (user.role === 'admin' ? 'owner' : 'player')
          : settings.partnershipPayerModel;

      const now = new Date();
      const expiryDate = new Date(
        now.getTime() + settings.defaultMembershipDays * 24 * 60 * 60 * 1000
      );

      const created: Membership = {
        id: `mem-${randomUUID().slice(0, 8)}`,
        zoneId: zone.id,
        memberId: targetMemberId,
        payerModel: effectivePayerModel,
        feeInr: settings.partnershipFeeInr,
        discountPct: settings.partnershipDiscountPct,
        eligibleStationTypes: parsed.eligibleStationTypes,
        usageLimit: settings.defaultMembershipUsageLimit,
        usedCount: 0,
        startDate: now.toISOString(),
        expiryDate: expiryDate.toISOString(),
        status: 'active',
        paymentStatus: 'paid',
        createdAt: now.toISOString(),
      };
      db.memberships.push(created);

      db.transactions.push({
        id: `txn-${randomUUID().slice(0, 8)}`,
        zoneId: zone.id,
        bookingId: null,
        membershipId: created.id,
        customerId: targetMemberId,
        type: 'membership_fee',
        amountInr: settings.partnershipFeeInr,
        gateway: 'razorpay_test',
        gatewayRef: `mem_${randomUUID().slice(0, 8)}`,
        status: 'succeeded',
        createdAt: now.toISOString(),
      });

      return created;
    });

    return NextResponse.json({ membership }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
