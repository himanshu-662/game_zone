import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as sessionModule from '@/lib/auth/session';
import { verifyPassword } from '@/lib/auth/crypto';
import { readDb, useInMemoryDbForTests } from '@/lib/db/store';
import {
  DELETE as securityDelete,
  GET as securityGet,
  POST as changePasswordPost,
} from '@/app/api/auth/change-password/route';
import { PATCH as profilePatch } from '@/app/api/account/profile/route';
import {
  PATCH as branchHoursPatch,
  POST as createBranchPost,
} from '@/app/api/super-admin/branches/route';

describe('RBAC Profiles, Security & Super Admin Branch Controls', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('validates current password and updates passwordHash with audit log', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-customer-1',
      email: 'player@gamezone.in',
      fullName: 'Kabir Sharma',
      role: 'customer',
    });

    const badRes = await changePasswordPost(
      new Request('http://localhost/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword@99' }),
      })
    );
    expect(badRes.status).toBe(401);

    const okRes = await changePasswordPost(
      new Request('http://localhost/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'GameZone@123', newPassword: 'NewPassword@99' }),
      })
    );
    expect(okRes.status).toBe(200);

    const db = readDb();
    const updated = db.profiles.find((p) => p.id === 'user-customer-1')!;
    expect(verifyPassword('NewPassword@99', updated.passwordHash)).toBe(true);
    expect(db.auditLogs.some((l) => l.action === 'PASSWORD_CHANGED' && l.targetId === 'user-customer-1')).toBe(true);
  });

  it('lists and revokes trusted devices for authenticated user', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor (Branch Admin)',
      role: 'admin',
    });

    const getRes = await securityGet();
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.knownDevices).toContain('dev-seed-cyber');
    expect(getJson.role).toBe('admin');

    const delRes = await securityDelete(
      new Request('http://localhost/api/auth/change-password', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'dev-seed-cyber' }),
      })
    );
    expect(delRes.status).toBe(200);
    const delJson = await delRes.json();
    expect(delJson.knownDevices).not.toContain('dev-seed-cyber');
    expect(readDb().auditLogs.some((l) => l.action === 'TRUSTED_DEVICE_REVOKED')).toBe(true);
  });

  it('updates customer profile details and blocks unauthenticated callers', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue(null);
    const unauth = await profilePatch(
      new Request('http://localhost/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'Anon', phone: '+91 9000000000' }),
      })
    );
    expect(unauth.status).toBe(401);

    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-customer-1',
      email: 'player@gamezone.in',
      fullName: 'Kabir Sharma',
      role: 'customer',
    });

    const ok = await profilePatch(
      new Request('http://localhost/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'Kabir S. Pro', phone: '+91 9876543210' }),
      })
    );
    expect(ok.status).toBe(200);
    const json = await ok.json();
    expect(json.user.fullName).toBe('Kabir S. Pro');
    expect(json.user.phone).toBe('+91 9876543210');
  });

  it('allows super_admin to create branches and update operating hours, while blocking branch admins', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor (Branch Admin)',
      role: 'admin',
    });

    const forbiddenCreate = await createBranchPost(
      new Request('http://localhost/api/super-admin/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Blocked Lounge',
          slug: 'blocked-lounge',
          city: 'Pune',
          address: 'MG Road',
          planCode: 'standard',
        }),
      })
    );
    expect(forbiddenCreate.status).toBe(403);

    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-super-admin',
      email: 'superadmin@gamezone.local',
      fullName: 'Aarav Mehta (Super Admin)',
      role: 'super_admin',
    });

    const createdRes = await createBranchPost(
      new Request('http://localhost/api/super-admin/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Apex Arena Pune',
          slug: 'apex-arena-pune',
          city: 'Pune',
          address: 'FC Road, Pune',
          openTime: '10:00',
          closeTime: '23:00',
          planCode: 'premium',
        }),
      })
    );
    expect(createdRes.status).toBe(201);
    const createdJson = await createdRes.json();
    expect(createdJson.zone.status).toBe('approved');
    expect(createdJson.zone.partnershipEnabled).toBe(true);

    const hoursRes = await branchHoursPatch(
      new Request('http://localhost/api/super-admin/branches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoneId: createdJson.zone.id,
          openTime: '08:30',
          closeTime: '23:45',
        }),
      })
    );
    expect(hoursRes.status).toBe(200);
    const hoursJson = await hoursRes.json();
    expect(hoursJson.zone.openTime).toBe('08:30');
    expect(hoursJson.zone.closeTime).toBe('23:45');
  });
});
