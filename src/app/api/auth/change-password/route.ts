import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { hashPassword, verifyPassword } from '@/lib/auth/crypto';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { recordAuditLog, requireRole } from '@/lib/services/tenant';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8),
});

export async function GET() {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const db = await readDbAsync();
    const profile = db.profiles.find((p) => p.id === user.userId);
    return NextResponse.json({
      knownDevices: profile?.knownDevices ?? [],
      role: profile?.role ?? user.role,
      permissions: profile?.permissions ?? [],
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const body = await request.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      const profile = db.profiles.find((p) => p.id === user.userId);
      if (!profile || !verifyPassword(currentPassword, profile.passwordHash)) {
        return { error: 'Current password is incorrect.', status: 401 as const };
      }
      profile.passwordHash = hashPassword(newPassword);
      recordAuditLog(
        db,
        user,
        'PASSWORD_CHANGED',
        'profile',
        profile.id,
        `Password updated for ${profile.email}`
      );
      return { ok: true };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

const revokeDeviceSchema = z.object({
  deviceId: z.string().min(1),
});

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const body = await request.json();
    const { deviceId } = revokeDeviceSchema.parse(body);

    const knownDevices = await mutateDbAsync((db) => {
      const profile = db.profiles.find((p) => p.id === user.userId);
      if (!profile) return [];
      profile.knownDevices = profile.knownDevices.filter((d) => d !== deviceId);
      recordAuditLog(
        db,
        user,
        'TRUSTED_DEVICE_REVOKED',
        'profile',
        profile.id,
        `Revoked device ${deviceId}`
      );
      return profile.knownDevices;
    });

    return NextResponse.json({ knownDevices });
  } catch (error) {
    return handleApiError(error);
  }
}
