import { randomUUID } from 'crypto';
import type { SessionPayload } from '@/lib/auth/crypto';
import type {
  AdminPermission,
  DatabaseSchema,
  GamingZone,
  UserRole,
} from '@/lib/types';

export class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.status = status;
  }
}

export function requireRole(
  session: SessionPayload | null,
  allowedRoles: UserRole[]
): SessionPayload {
  if (!session) {
    throw new AuthorizationError('Authentication required.', 401);
  }
  if (!allowedRoles.includes(session.role)) {
    throw new AuthorizationError('You do not have permission to perform this action.', 403);
  }
  return session;
}

/**
 * Verifies that an Admin has the specific granular permission assigned by Super Admin,
 * and that their account is not suspended. Super Admin bypasses permission checks.
 */
export function requirePermission(
  db: DatabaseSchema,
  session: SessionPayload | null,
  permission: AdminPermission
): SessionPayload {
  if (!session) {
    throw new AuthorizationError('Authentication required.', 401);
  }
  const profile = db.profiles.find((p) => p.id === session.userId);
  if (!profile || profile.isSuspended) {
    throw new AuthorizationError('Account is suspended or unavailable.', 403);
  }
  if (session.role === 'super_admin') {
    return session;
  }
  if (session.role !== 'admin') {
    throw new AuthorizationError('Administrative access required.', 403);
  }
  if (!profile.permissions.includes(permission)) {
    throw new AuthorizationError(
      `Missing required permission: ${permission}. Contact Super Admin.`,
      403
    );
  }
  return session;
}

/**
 * Enforces strict multi-tenant isolation:
 * An Admin can only access or mutate resources belonging to their assigned gaming zone.
 * Super Admin can access any zone.
 */
export function requireZoneAccess(
  db: DatabaseSchema,
  session: SessionPayload | null,
  zoneId: string
): GamingZone {
  if (!session) {
    throw new AuthorizationError('Authentication required.', 401);
  }
  const zone = db.gamingZones.find((z) => z.id === zoneId);
  if (!zone) {
    throw new AuthorizationError('Gaming zone not found.', 404);
  }
  if (session.role === 'super_admin') {
    return zone;
  }
  const profile = db.profiles.find((p) => p.id === session.userId);
  if (
    session.role === 'admin' &&
    !profile?.isSuspended &&
    (zone.ownerId === session.userId || profile?.assignedZoneId === zone.id)
  ) {
    return zone;
  }
  throw new AuthorizationError('Forbidden: cross-tenant access denied.', 403);
}

export function assertPremiumZone(zone: GamingZone, featureName: string): void {
  if (zone.planCode !== 'premium') {
    throw new AuthorizationError(
      `${featureName} requires a Premium subscription package.`,
      403
    );
  }
}

export function recordAuditLog(
  db: DatabaseSchema,
  actor: { userId: string; role: string } | null,
  action: string,
  targetType: string,
  targetId: string,
  details: string
): void {
  db.auditLogs.unshift({
    id: `audit-${randomUUID().slice(0, 8)}`,
    actorId: actor?.userId ?? null,
    actorRole: actor?.role ?? 'system',
    action,
    targetType,
    targetId,
    details,
    createdAt: new Date().toISOString(),
  });
}
