import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { recordAuditLog, requireRole } from '@/lib/services/tenant';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const { searchParams } = new URL(request.url);
    const db = await readDbAsync();

    if (searchParams.get('export') === 'backup') {
      const safeBackup = {
        ...db,
        profiles: db.profiles.map((p) => ({
          id: p.id,
          email: p.email,
          fullName: p.fullName,
          phone: p.phone,
          role: p.role,
          permissions: p.permissions,
          assignedZoneId: p.assignedZoneId,
          isSuspended: p.isSuspended,
          createdAt: p.createdAt,
        })),
      };
      return new NextResponse(JSON.stringify(safeBackup, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="gamezone-backup-${new Date()
            .toISOString()
            .slice(0, 10)}.json"`,
        },
      });
    }

    return NextResponse.json({
      auditLogs: db.auditLogs.slice(0, 100),
      platformSettings: db.platformSettings,
      zones: db.gamingZones,
      actor: superAdmin.email,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const systemUpdateSchema = z.object({
  holdTtlMinutes: z.number().int().min(1).max(30).optional(),
  maxAdvanceDays: z.number().int().min(1).max(90).optional(),
  cancellationCutoffHours: z.number().min(0).max(72).optional(),
  refundPctBeforeCutoff: z.number().min(0).max(100).optional(),
  maxPlayersPerStation: z.number().int().min(1).max(10).optional(),
  multiplayerSurchargePct: z.number().min(0).max(100).optional(),
  emergencyMaintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().max(300).optional(),
  branchHours: z
    .object({
      zoneId: z.string().min(1),
      openTime: z.string().regex(/^\d{2}:\d{2}$/),
      closeTime: z.string().regex(/^\d{2}:\d{2}$/),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const parsed = systemUpdateSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const s = db.platformSettings;
      if (parsed.holdTtlMinutes !== undefined) s.holdTtlMinutes = parsed.holdTtlMinutes;
      if (parsed.maxAdvanceDays !== undefined) s.maxAdvanceDays = parsed.maxAdvanceDays;
      if (parsed.cancellationCutoffHours !== undefined)
        s.cancellationCutoffHours = parsed.cancellationCutoffHours;
      if (parsed.refundPctBeforeCutoff !== undefined)
        s.refundPctBeforeCutoff = parsed.refundPctBeforeCutoff;
      if (parsed.maxPlayersPerStation !== undefined)
        s.maxPlayersPerStation = parsed.maxPlayersPerStation;
      if (parsed.multiplayerSurchargePct !== undefined)
        s.multiplayerSurchargePct = parsed.multiplayerSurchargePct;
      if (parsed.emergencyMaintenanceMode !== undefined)
        s.emergencyMaintenanceMode = parsed.emergencyMaintenanceMode;
      if (parsed.maintenanceMessage !== undefined)
        s.maintenanceMessage = parsed.maintenanceMessage;
      s.updatedAt = new Date().toISOString();

      if (parsed.branchHours) {
        const zone = db.gamingZones.find((z) => z.id === parsed.branchHours!.zoneId);
        if (zone) {
          zone.openTime = parsed.branchHours.openTime;
          zone.closeTime = parsed.branchHours.closeTime;
        }
      }

      recordAuditLog(
        db,
        superAdmin,
        'SYSTEM_POLICY_OR_MAINTENANCE_UPDATED',
        'platform',
        'global',
        `Maintenance=${s.emergencyMaintenanceMode}, HoldTTL=${s.holdTtlMinutes}m`
      );
      return { platformSettings: s, zones: db.gamingZones };
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
