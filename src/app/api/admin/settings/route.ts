import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';

const updateSettingsSchema = z.object({
  billingEnabled: z.boolean().optional(),
  partnershipFeeInr: z.number().min(0).max(50000).optional(),
  partnershipDiscountPct: z.number().min(0).max(100).optional(),
  partnershipPayerModel: z.enum(['owner', 'player', 'configurable']).optional(),
  defaultMembershipDays: z.number().int().min(1).max(365).optional(),
  defaultMembershipUsageLimit: z.number().int().min(1).max(500).optional(),
  plans: z
    .array(
      z.object({
        code: z.enum(['standard', 'premium']),
        priceInr: z.number().min(0).max(100000),
        billingInterval: z.enum(['monthly', 'quarterly', 'yearly', 'custom']),
        customIntervalDays: z.number().int().min(1).max(365).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    requireRole(session, ['super_admin']);

    const body = await request.json();
    const parsed = updateSettingsSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      if (typeof parsed.billingEnabled === 'boolean') {
        db.platformSettings.billingEnabled = parsed.billingEnabled;
      }
      if (typeof parsed.partnershipFeeInr === 'number') {
        db.platformSettings.partnershipFeeInr = parsed.partnershipFeeInr;
      }
      if (typeof parsed.partnershipDiscountPct === 'number') {
        db.platformSettings.partnershipDiscountPct = parsed.partnershipDiscountPct;
      }
      if (parsed.partnershipPayerModel) {
        db.platformSettings.partnershipPayerModel = parsed.partnershipPayerModel;
      }
      if (typeof parsed.defaultMembershipDays === 'number') {
        db.platformSettings.defaultMembershipDays = parsed.defaultMembershipDays;
      }
      if (typeof parsed.defaultMembershipUsageLimit === 'number') {
        db.platformSettings.defaultMembershipUsageLimit = parsed.defaultMembershipUsageLimit;
      }
      db.platformSettings.updatedAt = new Date().toISOString();

      if (parsed.plans) {
        for (const p of parsed.plans) {
          const plan = db.subscriptionPlans.find((sp) => sp.code === p.code);
          if (plan) {
            plan.priceInr = p.priceInr;
            plan.billingInterval = p.billingInterval;
            if (p.customIntervalDays !== undefined) {
              plan.customIntervalDays = p.customIntervalDays;
            }
            if (p.isActive !== undefined) {
              plan.isActive = p.isActive;
            }
          }
        }
      }

      return {
        platformSettings: db.platformSettings,
        subscriptionPlans: db.subscriptionPlans,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
