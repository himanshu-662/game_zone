import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';
import type { Tournament } from '@/lib/types';

const createTournamentSchema = z.object({
  zoneId: z.string().min(1),
  title: z.string().min(3).max(120),
  gameTitle: z.string().min(2).max(100),
  description: z.string().max(600).optional().default(''),
  announcement: z.string().max(600).optional().default(''),
  startTime: z.string().datetime(),
  entryFeeInr: z.number().min(0).max(50000),
  prizePoolInr: z.number().min(0).max(1000000),
  maxParticipants: z.number().int().min(2).max(512).default(16),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = createTournamentSchema.parse(body);

    const tournament = await mutateDbAsync((db) => {
      requireZoneAccess(db, user, parsed.zoneId);
      const created: Tournament = {
        id: `tour-${randomUUID().slice(0, 8)}`,
        zoneId: parsed.zoneId,
        title: parsed.title,
        gameTitle: parsed.gameTitle,
        description: parsed.description ?? '',
        announcement: parsed.announcement ?? '',
        startTime: parsed.startTime,
        entryFeeInr: parsed.entryFeeInr,
        prizePoolInr: parsed.prizePoolInr,
        maxParticipants: parsed.maxParticipants,
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      };
      db.tournaments.push(created);
      return created;
    });

    return NextResponse.json({ tournament }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
