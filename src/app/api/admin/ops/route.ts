import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync, readDbAsync } from '@/lib/db/store';
import { extendBookingInDb, verifyQrAndStartSessionInDb } from '@/lib/services/booking';
import {
  AuthorizationError,
  recordAuditLog,
  requirePermission,
  requireRole,
  requireZoneAccess,
} from '@/lib/services/tenant';

export async function GET() {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const db = await readDbAsync();

    const profile = db.profiles.find((p) => p.id === user.userId);
    const zone =
      user.role === 'super_admin'
        ? db.gamingZones[0]
        : db.gamingZones.find(
            (z) => z.id === profile?.assignedZoneId || z.ownerId === user.userId
          );

    if (!zone) {
      return NextResponse.json({ zone: null, permissions: profile?.permissions ?? [] });
    }

    const nowMs = Date.now();
    const stations = db.stations
      .filter((s) => s.zoneId === zone.id)
      .map((st) => {
        const activeSession = db.bookings.find(
          (b) => b.stationId === st.id && b.bookingStatus === 'in_progress'
        );
        const upcomingReserved = db.bookings.find(
          (b) =>
            b.stationId === st.id &&
            (b.bookingStatus === 'confirmed' || b.bookingStatus === 'held') &&
            new Date(b.startTime).getTime() <= nowMs + 60 * 60 * 1000 &&
            new Date(b.endTime).getTime() > nowMs
        );
        const liveState =
          st.status === 'maintenance'
            ? 'maintenance'
            : activeSession
            ? 'occupied'
            : upcomingReserved
            ? 'reserved'
            : 'available';
        return { ...st, liveState, activeBookingId: activeSession?.id ?? null };
      });

    const bookings = db.bookings
      .filter((b) => b.zoneId === zone.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const complaints = db.complaints
      .filter((c) => c.zoneId === zone.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const refundRequests = db.refundRequests
      .filter((r) => r.zoneId === zone.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const canViewReports =
      user.role === 'super_admin' || profile?.permissions.includes('view_reports');

    return NextResponse.json({
      zone,
      permissions: profile?.permissions ?? [],
      stations,
      bookings,
      complaints,
      refundRequests,
      metrics: canViewReports
        ? {
            totalBookings: bookings.length,
            activeSessions: bookings.filter((b) => b.bookingStatus === 'in_progress').length,
            revenueInr: bookings
              .filter((b) => b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'expired')
              .reduce((sum, b) => sum + b.finalAmountInr, 0),
            openComplaints: complaints.filter((c) => c.status === 'open').length,
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const opsActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('verify_qr'),
    zoneId: z.string().min(1),
    qrToken: z.string().min(3),
  }),
  z.object({
    action: z.literal('extend_session'),
    zoneId: z.string().min(1),
    bookingId: z.string().min(1),
    extraHours: z.number().min(0.5).max(6),
  }),
  z.object({
    action: z.literal('complete_session'),
    zoneId: z.string().min(1),
    bookingId: z.string().min(1),
  }),
  z.object({
    action: z.literal('set_station_status'),
    zoneId: z.string().min(1),
    stationId: z.string().min(1),
    status: z.enum(['available', 'maintenance', 'inactive']),
  }),
  z.object({
    action: z.literal('resolve_complaint'),
    zoneId: z.string().min(1),
    complaintId: z.string().min(1),
    status: z.enum(['in_review', 'resolved', 'closed']),
    resolutionNotes: z.string().max(500).default(''),
  }),
  z.object({
    action: z.literal('process_refund'),
    zoneId: z.string().min(1),
    refundId: z.string().min(1),
    decision: z.enum(['approved', 'rejected']),
  }),
]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = opsActionSchema.parse(body);

    const result = await mutateDbAsync((db) => {
      requireZoneAccess(db, user, parsed.zoneId);

      if (parsed.action === 'verify_qr') {
        requirePermission(db, user, 'verify_qr');
        const booking = verifyQrAndStartSessionInDb(db, parsed.qrToken, parsed.zoneId);
        recordAuditLog(
          db,
          user,
          'QR_VERIFIED_SESSION_STARTED',
          'booking',
          booking.id,
          `Started session via QR ${parsed.qrToken}`
        );
        return { booking };
      }

      if (parsed.action === 'extend_session') {
        requirePermission(db, user, 'manage_sessions');
        const booking = extendBookingInDb(db, parsed.bookingId, parsed.extraHours);
        recordAuditLog(
          db,
          user,
          'SESSION_EXTENDED',
          'booking',
          booking.id,
          `Extended by ${parsed.extraHours}h`
        );
        return { booking };
      }

      if (parsed.action === 'complete_session') {
        requirePermission(db, user, 'manage_sessions');
        const booking = db.bookings.find(
          (b) => b.id === parsed.bookingId && b.zoneId === parsed.zoneId
        );
        if (!booking) throw new AuthorizationError('Booking not found.', 404);
        booking.bookingStatus = 'completed';
        booking.sessionEndsAt = new Date().toISOString();
        if (booking.paymentStatus !== 'paid') {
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
              gateway: 'cash',
              gatewayRef: `settle_${randomUUID().slice(0, 8)}`,
              status: 'succeeded',
              createdAt: new Date().toISOString(),
            });
          }
        }
        recordAuditLog(db, user, 'SESSION_COMPLETED', 'booking', booking.id, 'Session completed');
        return { booking };
      }

      if (parsed.action === 'set_station_status') {
        requirePermission(db, user, 'manage_stations');
        const station = db.stations.find(
          (s) => s.id === parsed.stationId && s.zoneId === parsed.zoneId
        );
        if (!station) throw new AuthorizationError('Station not found.', 404);
        station.status = parsed.status;
        recordAuditLog(
          db,
          user,
          'STATION_STATUS_UPDATED',
          'station',
          station.id,
          `Status set to ${parsed.status}`
        );
        return { station };
      }

      if (parsed.action === 'resolve_complaint') {
        requirePermission(db, user, 'handle_complaints');
        const cmp = db.complaints.find(
          (c) => c.id === parsed.complaintId && c.zoneId === parsed.zoneId
        );
        if (!cmp) throw new AuthorizationError('Complaint not found.', 404);
        cmp.status = parsed.status;
        cmp.resolutionNotes = parsed.resolutionNotes;
        cmp.assignedAdminId = user.userId;
        cmp.updatedAt = new Date().toISOString();
        recordAuditLog(
          db,
          user,
          'COMPLAINT_UPDATED',
          'complaint',
          cmp.id,
          `Marked ${parsed.status}`
        );
        return { complaint: cmp };
      }

      // process_refund
      requirePermission(db, user, 'issue_refunds');
      const ref = db.refundRequests.find(
        (r) => r.id === parsed.refundId && r.zoneId === parsed.zoneId
      );
      if (!ref) throw new AuthorizationError('Refund request not found.', 404);
      ref.status = parsed.decision === 'approved' ? 'processed' : 'rejected';
      ref.reviewedBy = user.userId;
      ref.reviewedAt = new Date().toISOString();

      if (parsed.decision === 'approved' && ref.amountInr > 0) {
        const bk = db.bookings.find((b) => b.id === ref.bookingId);
        if (bk) bk.paymentStatus = 'refunded';
        db.transactions.push({
          id: `txn-${randomUUID().slice(0, 8)}`,
          zoneId: ref.zoneId,
          bookingId: ref.bookingId,
          membershipId: null,
          customerId: ref.customerId,
          type: 'refund',
          amountInr: ref.amountInr,
          gateway: 'upi_refund',
          gatewayRef: `ref_${randomUUID().slice(0, 8)}`,
          status: 'refunded',
          createdAt: new Date().toISOString(),
        });
      }
      recordAuditLog(
        db,
        user,
        'REFUND_PROCESSED',
        'refund_request',
        ref.id,
        `${parsed.decision} ₹${ref.amountInr}`
      );
      return { refundRequest: ref };
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
