import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { createSessionCookie } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { recordAuditLog } from '@/lib/services/tenant';

const verifySchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().length(6),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { challengeId, code } = verifySchema.parse(body);

    const result = await mutateDbAsync((db) => {
      const challenge = db.loginChallenges.find((c) => c.id === challengeId);
      if (!challenge || challenge.verified) {
        return { error: 'Invalid or already used verification challenge.', status: 400 as const };
      }
      if (new Date(challenge.expiresAt).getTime() <= Date.now()) {
        return { error: 'Verification code expired.', status: 410 as const };
      }
      if (challenge.code !== code.trim()) {
        return { error: 'Incorrect verification code.', status: 401 as const };
      }

      const user = db.profiles.find((p) => p.id === challenge.userId);
      if (!user || user.isSuspended) {
        return { error: 'Account unavailable.', status: 403 as const };
      }

      challenge.verified = true;
      if (!user.knownDevices.includes(challenge.deviceId)) {
        user.knownDevices.push(challenge.deviceId);
      }

      recordAuditLog(
        db,
        { userId: user.id, role: user.role },
        'AUTH_VERIFIED',
        'profile',
        user.id,
        `2FA / device verified (${challenge.deviceId})`
      );

      return { user };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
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
