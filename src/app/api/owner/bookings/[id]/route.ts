import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';

const updateBookingSchema = z.object({
  bookingStatus: z.enum(['confirmed', 'completed', 'cancelled', 'no_show']).optional(),
  settleBalance: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateBookingSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) return null;
      requireZoneAccess(db, user, booking.zoneId);

      if (parsed.bookingStatus) {
        booking.bookingStatus = parsed.bookingStatus;
      }
      if (parsed.settleBalance && booking.paymentStatus !== 'paid') {
        const remaining = Math.max(0, booking.finalAmountInr - booking.advancePaidInr);
        booking.advancePaidInr = booking.finalAmountInr;
        booking.paymentStatus = 'paid';
        if (remaining > 0) {
          db.transactions.push({
            id: `txn-${randomUUID().slice(0, 8)}`,
            zoneId: booking.zoneId,
            bookingId: booking.id,
            membershipId: null,
            customerId: booking.customerId,
            type: 'booking_settlement',
            amountInr: remaining,
            gateway: 'cash_or_upi',
            gatewayRef: `settle_${randomUUID().slice(0, 8)}`,
            status: 'succeeded',
            createdAt: new Date().toISOString(),
          });
        }
      }
      return booking;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }
    return NextResponse.json({ booking: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
