import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { mutateDbAsync, releaseExpiredHolds } from '@/lib/db/store';
import { confirmBookingPaymentInDb, hasOverlappingBooking } from '@/lib/services/booking';

const webhookSchema = z.object({
  eventId: z.string().min(1),
  bookingId: z.string().min(1),
  paymentMethod: z.enum(['upi', 'phonepe', 'gpay', 'card', 'cash']).default('upi'),
  amountInr: z.number().min(0),
  gatewayRef: z.string().min(1),
  status: z.enum(['captured', 'failed']),
});

function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    // In local/test mode without gateway secret, require explicit test header or allow in non-prod
    return process.env.NODE_ENV !== 'production';
  }
  if (!signatureHeader) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get('x-razorpay-signature');
    if (!verifyWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const parsed = webhookSchema.parse(JSON.parse(rawBody));

    const result = await mutateDbAsync((db) => {
      db.processedWebhookIds ??= [];
      // Idempotency guard: ignore duplicate webhook deliveries
      if (db.processedWebhookIds.includes(parsed.eventId)) {
        return { deduplicated: true };
      }
      db.processedWebhookIds.push(parsed.eventId);

      releaseExpiredHolds(db);
      const booking = db.bookings.find((b) => b.id === parsed.bookingId);
      if (!booking) {
        return { error: 'Booking not found', status: 404 as const };
      }

      if (parsed.status === 'failed') {
        booking.paymentStatus = 'pending';
        return { booking, recovered: false };
      }

      // If hold expired before webhook arrived: follow recovery workflow (never create overlapping booking!)
      if (booking.bookingStatus === 'expired') {
        const startMs = new Date(booking.startTime).getTime();
        const endMs = new Date(booking.endTime).getTime();
        const overlap = hasOverlappingBooking(db.bookings, booking.stationId, startMs, endMs, booking.id);

        if (overlap || booking.bookingStatus === 'expired') {
          db.transactions.push({
            id: `txn-${randomUUID().slice(0, 8)}`,
            zoneId: booking.zoneId,
            bookingId: booking.id,
            membershipId: null,
            customerId: booking.customerId,
            type: 'booking_advance',
            amountInr: parsed.amountInr,
            gateway: parsed.paymentMethod,
            gatewayRef: parsed.gatewayRef,
            status: 'succeeded',
            createdAt: new Date().toISOString(),
          });

          const refund = {
            id: `ref-${randomUUID().slice(0, 8)}`,
            bookingId: booking.id,
            zoneId: booking.zoneId,
            customerId: booking.customerId,
            amountInr: parsed.amountInr,
            reason: 'Automatic recovery: payment captured after 5-minute hold expired.',
            status: 'pending' as const,
            requestedBy: booking.customerId,
            reviewedBy: null,
            reviewedAt: null,
            createdAt: new Date().toISOString(),
          };
          db.refundRequests.push(refund);

          db.notifications.push({
            id: `notif-${randomUUID().slice(0, 8)}`,
            zoneId: booking.zoneId,
            userId: booking.customerId,
            title: 'Hold Expired — Auto-Refund Initiated',
            message: `Your payment of ₹${parsed.amountInr} arrived after the hold expired. Refund ${refund.id} is queued.`,
            channel: 'in_app',
            isRead: false,
            createdAt: new Date().toISOString(),
          });

          return { recoveryRefund: refund, recovered: true };
        }
      }

      const confirmed = confirmBookingPaymentInDb(
        db,
        booking.id,
        parsed.paymentMethod,
        parsed.amountInr,
        parsed.gatewayRef
      );
      return { ...confirmed, recovered: false };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
