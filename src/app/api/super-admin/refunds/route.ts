import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { recordAuditLog, requireRole } from '@/lib/services/tenant';

export async function GET() {
  try {
    const session = await getSession();
    requireRole(session, ['super_admin']);
    const db = await readDbAsync();
    return NextResponse.json({
      refundRequests: db.refundRequests.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      transactions: db.transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const reviewRefundSchema = z.object({
  refundId: z.string().min(1),
  status: z.enum(['approved', 'rejected']),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const superAdmin = requireRole(session, ['super_admin']);
    const body = await request.json();
    const { refundId, status } = reviewRefundSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const ref = db.refundRequests.find((r) => r.id === refundId);
      if (!ref) return null;

      ref.status = status === 'approved' ? 'processed' : 'rejected';
      ref.reviewedBy = superAdmin.userId;
      ref.reviewedAt = new Date().toISOString();

      if (status === 'approved' && ref.amountInr > 0) {
        const booking = db.bookings.find((b) => b.id === ref.bookingId);
        if (booking) booking.paymentStatus = 'refunded';

        db.transactions.push({
          id: `txn-${randomUUID().slice(0, 8)}`,
          zoneId: ref.zoneId,
          bookingId: ref.bookingId,
          membershipId: null,
          customerId: ref.customerId,
          type: 'refund',
          amountInr: ref.amountInr,
          gateway: 'upi_refund',
          gatewayRef: `sup_ref_${randomUUID().slice(0, 8)}`,
          status: 'refunded',
          createdAt: new Date().toISOString(),
        });

        db.notifications.push({
          id: `notif-${randomUUID().slice(0, 8)}`,
          zoneId: ref.zoneId,
          userId: ref.customerId,
          title: 'Refund Approved',
          message: `Your refund of ₹${ref.amountInr} has been approved and processed.`,
          channel: 'in_app',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }

      recordAuditLog(
        db,
        superAdmin,
        'SUPER_ADMIN_REFUND_REVIEWED',
        'refund_request',
        ref.id,
        `Status=${ref.status}, Amount=₹${ref.amountInr}`
      );
      return ref;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Refund request not found.' }, { status: 404 });
    }
    return NextResponse.json({ refundRequest: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
