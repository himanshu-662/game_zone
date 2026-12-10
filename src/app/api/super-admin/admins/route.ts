import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { recordAuditLog, requireRole } from '@/lib/services/tenant';
import { ALL_ADMIN_PERMISSIONS, type AdminInvitation } from '@/lib/types';

export async function GET() {
  try {
    const session = await getSession();
    requireRole(session, ['super_admin']);
    const db = await readDbAsync();

    return NextResponse.json({
      admins: db.profiles
        .filter((p) => p.role === 'admin')
        .map((p) => ({
          id: p.id,
          email: p.email,
          fullName: p.fullName,
          phone: p.phone,
          permissions: p.permissions,
          assignedZoneId: p.assignedZoneId,
          isSuspended: p.isSuspended,
          createdAt: p.createdAt,
        })),
      customers: db.profiles
        .filter((p) => p.role === 'customer')
        .map((p) => ({
          id: p.id,
          email: p.email,
          fullName: p.fullName,
          phone: p.phone,
          isSuspended: p.isSuspended,
          createdAt: p.createdAt,
        })),
      invitations: db.adminInvitations,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const inviteAdminSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(100),
  zoneId: z.string().min(1),
  permissions: z.array(z.enum(ALL_ADMIN_PERMISSIONS as [string, ...string[]])).min(1),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const parsed = inviteAdminSchema.parse(body);

    const invitation = await mutateDbAsync((db) => {
      const token = `INV-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
      const created: AdminInvitation = {
        id: `inv-${randomUUID().slice(0, 8)}`,
        email: parsed.email.trim().toLowerCase(),
        fullName: parsed.fullName.trim(),
        zoneId: parsed.zoneId,
        permissions: parsed.permissions as AdminInvitation['permissions'],
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        acceptedAt: null,
        createdBy: superAdmin.userId,
        createdAt: new Date().toISOString(),
      };
      db.adminInvitations.unshift(created);
      recordAuditLog(
        db,
        superAdmin,
        'ADMIN_INVITED',
        'admin_invitation',
        created.id,
        `Invited ${created.email} for zone ${created.zoneId}`
      );
      return created;
    });

    return NextResponse.json({ invitation }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

const updateProfileSchema = z.object({
  userId: z.string().optional(),
  invitationId: z.string().optional(),
  revokeInvitation: z.boolean().optional(),
  permissions: z.array(z.enum(ALL_ADMIN_PERMISSIONS as [string, ...string[]])).optional(),
  isSuspended: z.boolean().optional(),
  assignedZoneId: z.string().nullable().optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      if (parsed.invitationId && parsed.revokeInvitation) {
        const inv = db.adminInvitations.find((i) => i.id === parsed.invitationId);
        if (!inv) return null;
        inv.revokedAt = new Date().toISOString();
        recordAuditLog(
          db,
          superAdmin,
          'ADMIN_INVITE_REVOKED',
          'admin_invitation',
          inv.id,
          `Revoked invitation for ${inv.email}`
        );
        return { invitation: inv };
      }

      const profile = db.profiles.find((p) => p.id === parsed.userId);
      if (!profile || profile.role === 'super_admin') return null;

      if (parsed.permissions) {
        profile.permissions = parsed.permissions as typeof profile.permissions;
      }
      if (typeof parsed.isSuspended === 'boolean') {
        profile.isSuspended = parsed.isSuspended;
      }
      if (parsed.assignedZoneId !== undefined) {
        profile.assignedZoneId = parsed.assignedZoneId;
      }

      recordAuditLog(
        db,
        superAdmin,
        'USER_PERMISSIONS_OR_STATUS_UPDATED',
        'profile',
        profile.id,
        `Suspended=${profile.isSuspended}, Permissions=${profile.permissions.join(',')}`
      );
      return profile;
    });

    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
