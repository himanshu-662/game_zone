import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';
import type { Complaint } from '@/lib/types';

const createComplaintSchema = z.object({
  zoneId: z.string().min(1),
  bookingId: z.string().nullable().optional().default(null),
  subject: z.string().min(3).max(120),
  description: z.string().min(5).max(800),
});

export async function GET() {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const db = await readDbAsync();

    const complaints =
      user.role === 'customer'
        ? db.complaints.filter((c) => c.customerId === user.userId)
        : db.complaints;

    return NextResponse.json({ complaints });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const body = await request.json();
    const parsed = createComplaintSchema.parse(body);

    const complaint = await mutateDbAsync((db) => {
      const now = new Date().toISOString();
      const created: Complaint = {
        id: `cmp-${randomUUID().slice(0, 8)}`,
        zoneId: parsed.zoneId,
        bookingId: parsed.bookingId ?? null,
        customerId: user.userId,
        customerName: user.fullName,
        subject: parsed.subject,
        description: parsed.description,
        status: 'open',
        resolutionNotes: '',
        assignedAdminId: null,
        createdAt: now,
        updatedAt: now,
      };
      db.complaints.unshift(created);
      return created;
    });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
