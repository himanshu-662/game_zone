import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { hashPassword } from '@/lib/auth/crypto';
import { createSessionCookie } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { recordAuditLog } from '@/lib/services/tenant';
import { acceptAdminInviteSchema, type Profile } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password, phone } = acceptAdminInviteSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      const invite = db.adminInvitations.find((i) => i.token === token.trim());
      if (!invite || invite.acceptedAt) {
        return { error: 'Invalid or already accepted invitation token.', status: 400 as const };
      }
      if (invite.revokedAt) {
        return { error: 'This invitation has been revoked by Super Admin.', status: 410 as const };
      }
      if (new Date(invite.expiresAt).getTime() <= Date.now()) {
        return { error: 'Invitation has expired.', status: 410 as const };
      }
      if (db.profiles.some((p) => p.email.toLowerCase() === invite.email.toLowerCase())) {
        return { error: 'An account with this email already exists.', status: 409 as const };
      }

      const adminUser: Profile = {
        id: `user-${randomUUID().slice(0, 8)}`,
        email: invite.email.toLowerCase(),
        fullName: invite.fullName,
        phone,
        role: 'admin',
        permissions: invite.permissions,
        assignedZoneId: invite.zoneId,
        isSuspended: false,
        knownDevices: [],
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.profiles.push(adminUser);
      invite.acceptedAt = new Date().toISOString();

      recordAuditLog(
        db,
        { userId: adminUser.id, role: 'admin' },
        'ADMIN_INVITE_ACCEPTED',
        'profile',
        adminUser.id,
        `Accepted invitation for zone ${invite.zoneId}`
      );

      return { user: adminUser };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await createSessionCookie({
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role,
    });

    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
