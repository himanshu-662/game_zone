import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';
import type { GameItem } from '@/lib/types';

const createGameSchema = z.object({
  zoneId: z.string().min(1),
  title: z.string().min(1).max(120),
  platform: z.enum(['ps5', 'pc', 'vr', 'multi']),
  genre: z.string().min(1).max(60),
  coverUrl: z.string().max(500).optional().default(''),
  isFeatured: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = createGameSchema.parse(body);

    const game = await mutateDbAsync((db) => {
      requireZoneAccess(db, user, parsed.zoneId);
      const created: GameItem = {
        id: `game-${randomUUID().slice(0, 8)}`,
        zoneId: parsed.zoneId,
        title: parsed.title,
        platform: parsed.platform,
        genre: parsed.genre,
        coverUrl: parsed.coverUrl ?? '',
        isFeatured: parsed.isFeatured ?? false,
        createdAt: new Date().toISOString(),
      };
      db.games.push(created);
      return created;
    });

    return NextResponse.json({ game }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
