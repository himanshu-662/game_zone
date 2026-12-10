import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readDb, releaseExpiredHolds, useInMemoryDbForTests } from '@/lib/db/store';
import * as sessionModule from '@/lib/auth/session';
import {
  BookingConflictError,
  cancelAndRequestRefundInDb,
  confirmBookingPaymentInDb,
  createBookingInDb,
  extendBookingInDb,
  holdSlotInDb,
  verifyQrAndStartSessionInDb,
} from '@/lib/services/booking';
import { POST as adminOpsPost } from '@/app/api/admin/ops/route';
import { POST as inviteAdminPost } from '@/app/api/super-admin/admins/route';
import { POST as acceptInvitePost } from '@/app/api/auth/accept-invite/route';
import { PATCH as reviewRefundPatch } from '@/app/api/super-admin/refunds/route';

describe('GameZone Upgrade: Holds, QR Passes, Sessions, Permissions & Refunds', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('holds a slot, blocks overlapping holds, and releases expired holds automatically', () => {
    const db = readDb();
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    start.setHours(12, 0, 0, 0);

    const { booking: held } = holdSlotInDb(db, {
      zoneId: 'zone-cyber-arena',
      stationId: 'st-cyber-pc-1',
      customerId: 'user-customer-1',
      customerName: 'Kabir Sharma',
      customerPhone: '+91 9833333333',
      playerCount: 1,
      isWalkIn: false,
      startTimeIso: start.toISOString(),
      durationHours: 1,
      paymentMethod: 'upi',
    });

    expect(held.bookingStatus).toBe('held');
    expect(held.qrToken).toBeNull();

    // Another customer cannot book while hold is active
    expect(() =>
      holdSlotInDb(db, {
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-pc-1',
        customerId: 'user-customer-2',
        customerName: 'Ananya',
        customerPhone: '+91 9844444444',
        isWalkIn: false,
        startTimeIso: start.toISOString(),
        durationHours: 1,
      })
    ).toThrow(BookingConflictError);

    // Expire hold 10 minutes later -> slot becomes available again
    const future = new Date(Date.now() + 10 * 60 * 1000);
    releaseExpiredHolds(db, future);
    expect(held.bookingStatus).toBe('expired');

    const { booking: newHold } = holdSlotInDb(
      db,
      {
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-pc-1',
        customerId: 'user-customer-2',
        customerName: 'Ananya',
        customerPhone: '+91 9844444444',
        isWalkIn: false,
        startTimeIso: start.toISOString(),
        durationHours: 1,
      },
      future
    );
    expect(newHold.bookingStatus).toBe('held');
  });

  it('confirms UPI payment, generates QR pass, verifies QR to start session, and checks extension availability', () => {
    const db = readDb();
    const start = new Date(Date.now() + 48 * 60 * 60 * 1000);
    start.setHours(14, 0, 0, 0);

    const { booking: held } = holdSlotInDb(db, {
      zoneId: 'zone-cyber-arena',
      stationId: 'st-cyber-ps5-1',
      customerId: 'user-customer-1',
      customerName: 'Kabir Sharma',
      customerPhone: '+91 9833333333',
      playerCount: 2,
      isWalkIn: false,
      startTimeIso: start.toISOString(),
      durationHours: 1,
      paymentMethod: 'phonepe',
    });

    const { booking: confirmed } = confirmBookingPaymentInDb(
      db,
      held.id,
      'phonepe',
      held.finalAmountInr
    );
    expect(confirmed.bookingStatus).toBe('confirmed');
    expect(confirmed.qrToken).toMatch(/^GZ-/);

    const started = verifyQrAndStartSessionInDb(db, confirmed.qrToken!, 'zone-cyber-arena');
    expect(started.bookingStatus).toBe('in_progress');
    expect(started.sessionEndsAt).not.toBeNull();

    // Reserve the slot right after (15:00 - 16:00) -> extension must be blocked!
    const nextSlot = new Date(start.getTime() + 60 * 60 * 1000);
    createBookingInDb(db, {
      zoneId: 'zone-cyber-arena',
      stationId: 'st-cyber-ps5-1',
      customerId: 'user-customer-2',
      customerName: 'Ananya',
      customerPhone: '+91 9844444444',
      isWalkIn: false,
      startTimeIso: nextSlot.toISOString(),
      durationHours: 1,
    });

    expect(() => extendBookingInDb(db, started.id, 1)).toThrow(BookingConflictError);
  });

  it('enforces granular Admin permissions assigned by Super Admin', async () => {
    // Pixel Den admin does NOT have 'issue_refunds' permission
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-pixel',
      email: 'admin@pixelden.in',
      fullName: 'Vikram Nair',
      role: 'admin',
    });

    const res = await adminOpsPost(
      new Request('http://localhost/api/admin/ops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'process_refund',
          zoneId: 'zone-pixel-den',
          refundId: 'ref-fake',
          decision: 'approved',
        }),
      })
    );
    expect(res.status).toBe(403);
  });

  it('supports Super Admin inviting Admin, Admin accepting invite, and Super Admin approving refund', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-super-admin',
      email: 'superadmin@gamezone.local',
      fullName: 'Aarav Mehta',
      role: 'super_admin',
    });

    // 1. Invite Admin
    const invRes = await inviteAdminPost(
      new Request('http://localhost/api/super-admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'newadmin@cyberarena.in',
          fullName: 'Priya Singh',
          zoneId: 'zone-cyber-arena',
          permissions: ['verify_qr', 'manage_sessions'],
        }),
      })
    );
    expect(invRes.status).toBe(201);
    const { invitation } = await invRes.json();

    // 2. Accept Invite
    vi.spyOn(sessionModule, 'createSessionCookie').mockResolvedValue('mock-token');
    const accRes = await acceptInvitePost(
      new Request('http://localhost/api/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: invitation.token,
          password: 'StrongPassword123!',
          phone: '+91 9876543210',
        }),
      })
    );
    expect(accRes.status).toBe(201);
    const { user } = await accRes.json();
    expect(user.role).toBe('admin');
    expect(user.permissions).toEqual(['verify_qr', 'manage_sessions']);

    // 3. Customer cancels & requests refund -> Super Admin approves
    const db = readDb();
    const { refundRequest } = cancelAndRequestRefundInDb(
      db,
      'bk-seed-1',
      'Cannot attend',
      'user-customer-1'
    );
    expect(refundRequest).not.toBeNull();

    const refRes = await reviewRefundPatch(
      new Request('http://localhost/api/super-admin/refunds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refundId: refundRequest!.id, status: 'approved' }),
      })
    );
    expect(refRes.status).toBe(200);
    const refData = await refRes.json();
    expect(refData.refundRequest.status).toBe('processed');
    expect(readDb().auditLogs.some((l) => l.action === 'SUPER_ADMIN_REFUND_REVIEWED')).toBe(true);
  });
});
