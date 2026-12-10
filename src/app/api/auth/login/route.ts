import { randomInt, randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { verifyPassword } from '@/lib/auth/crypto';
import { createSessionCookie } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { recordAuditLog } from '@/lib/services/tenant';
import { loginSchema } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, deviceId } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    const result = await mutateDbAsync((db) => {
      const user = db.profiles.find((p) => p.email.toLowerCase() === normalizedEmail);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return { error: 'Invalid email or password.', status: 401 as const };
      }
      if (user.isSuspended) {
        return { error: 'This account has been suspended by Super Admin.', status: 403 as const };
      }

      const clientDevice = deviceId || 'default-browser';
      const isNewDevice = !user.knownDevices.includes(clientDevice);
      const isAdminRole = user.role === 'admin' || user.role === 'super_admin';

      // Require additional OTP verification for administrative accounts or new-device logins
      if (isAdminRole || (isNewDevice && user.knownDevices.length > 0)) {
        const code = String(randomInt(100000, 999999));
        const challengeId = `chl-${randomUUID().slice(0, 8)}`;
        db.loginChallenges.push({
          id: challengeId,
          userId: user.id,
          deviceId: clientDevice,
          code,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          verified: false,
          createdAt: new Date().toISOString(),
        });

        recordAuditLog(
          db,
          { userId: user.id, role: user.role },
          'AUTH_CHALLENGE_ISSUED',
          'profile',
          user.id,
          `2FA / new-device verification issued for device ${clientDevice}`
        );

        return {
          requiresVerification: true,
          challengeId,
          // In production this is sent via email/SMS; returned in non-production for testing
          verificationHint: process.env.NODE_ENV !== 'production' ? code : undefined,
          role: user.role,
        };
      }

      if (isNewDevice) {
        user.knownDevices.push(clientDevice);
      }

      return { user };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    if ('requiresVerification' in result && result.requiresVerification) {
      return NextResponse.json(result, { status: 202 });
    }

    if (!('user' in result) || !result.user) {
      return NextResponse.json({ error: 'Authentication failed.' }, { status: 401 });
    }

    const { user } = result;
    await createSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        permissions: user.permissions,
        assignedZoneId: user.assignedZoneId,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
