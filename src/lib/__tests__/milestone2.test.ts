import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readDb, useInMemoryDbForTests } from '@/lib/db/store';
import * as sessionModule from '@/lib/auth/session';
import { GET as getAdminOverview } from '@/app/api/admin/overview/route';
import { PATCH as patchAdminSettings } from '@/app/api/admin/settings/route';
import { PATCH as patchAdminZone } from '@/app/api/admin/zones/[id]/route';

describe('Milestone 2: Auth RBAC & Super Admin Governance', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('blocks non-super-admin users from Super Admin APIs', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor',
      role: 'admin',
    });

    const res = await getAdminOverview();
    expect(res.status).toBe(403);
  });

  it('allows Super Admin to view overview, update zone status, and configure packages', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-super-admin',
      email: 'admin@gameslot.in',
      fullName: 'Aarav Mehta',
      role: 'super_admin',
    });

    // 1. Overview
    const overviewRes = await getAdminOverview();
    expect(overviewRes.status).toBe(200);
    const overviewData = await overviewRes.json();
    expect(overviewData.zones.length).toBeGreaterThanOrEqual(2);
    expect(overviewData.platformSettings.billingEnabled).toBe(false);

    // 2. Suspend & Re-approve zone
    const suspendReq = new Request('http://localhost/api/admin/zones/zone-pixel-den', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'suspended' }),
    });
    const suspendRes = await patchAdminZone(suspendReq, {
      params: Promise.resolve({ id: 'zone-pixel-den' }),
    });
    expect(suspendRes.status).toBe(200);
    expect(readDb().gamingZones.find((z) => z.id === 'zone-pixel-den')?.status).toBe('suspended');

    // 3. Configure subscription plans & partnership defaults
    const settingsReq = new Request('http://localhost/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        billingEnabled: false,
        partnershipFeeInr: 249,
        partnershipDiscountPct: 40,
        partnershipPayerModel: 'owner',
        plans: [
          { code: 'standard', priceInr: 549, billingInterval: 'quarterly' },
          { code: 'premium', priceInr: 799, billingInterval: 'yearly' },
        ],
      }),
    });
    const settingsRes = await patchAdminSettings(settingsReq);
    expect(settingsRes.status).toBe(200);

    const db = readDb();
    expect(db.platformSettings.partnershipFeeInr).toBe(249);
    expect(db.platformSettings.partnershipDiscountPct).toBe(40);
    expect(db.platformSettings.partnershipPayerModel).toBe('owner');
    expect(db.subscriptionPlans.find((p) => p.code === 'standard')?.priceInr).toBe(549);
    expect(db.subscriptionPlans.find((p) => p.code === 'premium')?.billingInterval).toBe('yearly');
  });
});
