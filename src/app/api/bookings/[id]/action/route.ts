import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import {
  cancelAndRequestRefundInDb,
  extendBookingInDb,
  rescheduleBookingInDb,
} from '@/lib/services/booking';
import { AuthorizationError, requireRole } from '@/lib/services/tenant';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('extend'),
    extraHours: z.number().min(0.5).max(6),
  }),
  z.object({
    action: z.literal('reschedule'),
    newStartTime: z.string().datetime(),
  }),
  z.object({
    action: z.literal('cancel'),
    reason: z.string().max(300).optional().default('Customer cancelled booking'),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = actionSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      const existing = db.bookings.find((b) => b.id === id);
      if (!existing) {
        throw new AuthorizationError('Booking not found.', 404);
      }
      if (user.role === 'customer' && existing.customerId !== user.userId) {
        throw new AuthorizationError('You can only modify your own bookings.', 403);
      }

      if (parsed.action === 'extend') {
        return { booking: extendBookingInDb(db, id, parsed.extraHours) };
      }
      if (parsed.action === 'reschedule') {
        return { booking: rescheduleBookingInDb(db, id, parsed.newStartTime) };
      }
      return cancelAndRequestRefundInDb(db, id, parsed.reason, user.userId);
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
