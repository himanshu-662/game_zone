import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readDb, releaseExpiredHolds, useInMemoryDbForTests } from '@/lib/db/store';
import * as sessionModule from '@/lib/auth/session';
import {
  BookingConflictError,
  cancelAndRequestRefundInDb,
  confirmBookingPaymentInDb,
  holdSlotInDb,
  verifyQrAndStartSessionInDb,
} from '@/lib/services/booking';
import { PricingValidationError } from '@/lib/services/pricing';
import { POST as webhookPost } from '@/app/api/payments/webhook/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as acceptInvitePost } from '@/app/api/auth/accept-invite/route';
import { GET as backupGet } from '@/app/api/super-admin/system/route';
import { PATCH as invitePatch, POST as invitePost } from '@/app/api/super-admin/admins/route';

describe('Section 23 Mandatory Scenarios', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('prevents booking outside branch operating hours', () => {
    const db = readDb();
    const afterHours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    afterHours.setHours(2, 0, 0, 0); // 02:00 AM (outside 09:00 - 23:00)

    expect(() =>
      holdSlotInDb(db, {
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-ps5-1',
        customerId: 'user-customer-1',
        customerName: 'Kabir Sharma',
        customerPhone: '+91 9833333333',
        isWalkIn: false,
        startTimeIso: afterHours.toISOString(),
        durationHours: 1,
      })
    ).toThrow(PricingValidationError);
  });

  it('blocks hold payment confirmation after expiry and handles duplicate webhook + post-expiry recovery', async () => {
    const db = readDb();
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    start.setHours(11, 0, 0, 0);

    const { booking: held } = holdSlotInDb(db, {
      zoneId: 'zone-cyber-arena',
      stationId: 'st-cyber-pc-1',
      customerId: 'user-customer-1',
      customerName: 'Kabir Sharma',
      customerPhone: '+91 9833333333',
      isWalkIn: false,
      startTimeIso: start.toISOString(),
      durationHours: 1,
    });

    // Expire hold
    const future = new Date(Date.now() + 10 * 60 * 1000);
    releaseExpiredHolds(db, future);

    expect(() =>
      confirmBookingPaymentInDb(db, held.id, 'upi', held.finalAmountInr, 'pay_late', future)
    ).toThrow(BookingConflictError);

    // Webhook arrives after hold expired -> triggers recovery refund, does NOT create overlapping booking
    const whReq = new Request('http://localhost/api/payments/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: 'evt-late-1',
        bookingId: held.id,
        paymentMethod: 'upi',
        amountInr: held.finalAmountInr,
        gatewayRef: 'upi_late_ref',
        status: 'captured',
      }),
    });
    const whRes = await webhookPost(whReq);
    expect(whRes.status).toBe(200);
    const whData = await whRes.json();
    expect(whData.recovered).toBe(true);
    expect(whData.recoveryRefund.amountInr).toBe(held.finalAmountInr);

    // Duplicate webhook with same eventId is deduplicated
    const dupRes = await webhookPost(
      new Request('http://localhost/api/payments/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt-late-1',
          bookingId: held.id,
          paymentMethod: 'upi',
          amountInr: held.finalAmountInr,
          gatewayRef: 'upi_late_ref',
          status: 'captured',
        }),
      })
    );
    const dupData = await dupRes.json();
    expect(dupData.deduplicated).toBe(true);
  });

  it('rejects QR pass scanned at wrong branch and prevents duplicate check-in', () => {
    const db = readDb();
    // Seeded QR belongs to zone-cyber-arena
    expect(() =>
      verifyQrAndStartSessionInDb(db, 'GZ-SEED-BK1-QR', 'zone-pixel-den')
    ).toThrow(BookingConflictError);

    // Valid check-in starts session
    const started = verifyQrAndStartSessionInDb(db, 'GZ-SEED-BK1-QR', 'zone-cyber-arena');
    expect(started.bookingStatus).toBe('in_progress');

    // Second scan is rejected
    expect(() =>
      verifyQrAndStartSessionInDb(db, 'GZ-SEED-BK1-QR', 'zone-cyber-arena')
    ).toThrow(BookingConflictError);
  });

  it('blocks bookings when global emergency maintenance mode is enabled', () => {
    const db = readDb();
    db.platformSettings.emergencyMaintenanceMode = true;
    db.platformSettings.maintenanceMessage = 'Emergency power maintenance';

    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    start.setHours(15, 0, 0, 0);

    expect(() =>
      holdSlotInDb(db, {
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-ps5-1',
        customerId: 'user-customer-1',
        customerName: 'Kabir Sharma',
        customerPhone: '+91 9833333333',
        isWalkIn: false,
        startTimeIso: start.toISOString(),
        durationHours: 1,
      })
    ).toThrow(BookingConflictError);
  });

  it('blocks revoked admin invitations, requires 2FA on admin login, and restricts backup export to Super Admin', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-super-admin',
      email: 'superadmin@gamezone.local',
      fullName: 'Aarav Mehta',
      role: 'super_admin',
    });

    const invRes = await invitePost(
      new Request('http://localhost/api/super-admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'revoked@cyberarena.in',
          fullName: 'Revoked Admin',
          zoneId: 'zone-cyber-arena',
          permissions: ['verify_qr'],
        }),
      })
    );
    const { invitation } = await invRes.json();

    await invitePatch(
      new Request('http://localhost/api/super-admin/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId: invitation.id, revokeInvitation: true }),
      })
    );

    const accRes = await acceptInvitePost(
      new Request('http://localhost/api/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: invitation.token,
          password: 'Password123!',
          phone: '+91 9876543210',
        }),
      })
    );
    expect(accRes.status).toBe(410);

    // Admin login from new device triggers 2FA verification challenge (202)
    const loginRes = await loginPost(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@cyberarena.in',
          password: 'GameZone@123',
          deviceId: 'brand-new-device',
        }),
      })
    );
    expect(loginRes.status).toBe(202);
    const loginData = await loginRes.json();
    expect(loginData.requiresVerification).toBe(true);

    // Non-super-admin cannot export DB backup
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor',
      role: 'admin',
    });
    const backupRes = await backupGet(
      new Request('http://localhost/api/super-admin/system?export=backup')
    );
    expect(backupRes.status).toBe(403);
  });

  it('applies configurable cancellation refund policy based on cutoff hours', () => {
    const db = readDb();
    // Seed booking starts tomorrow (> 2h cutoff) -> 80% of ₹250 = ₹200
    const { refundRequest } = cancelAndRequestRefundInDb(
      db,
      'bk-seed-1',
      'Testing policy',
      'user-customer-1'
    );
    expect(refundRequest?.amountInr).toBe(200);
  });
});
