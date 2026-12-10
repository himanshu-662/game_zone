import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readDb, useInMemoryDbForTests } from '@/lib/db/store';
import * as sessionModule from '@/lib/auth/session';
import { POST as createStation } from '@/app/api/owner/stations/route';
import { POST as createWalkIn } from '@/app/api/owner/bookings/route';
import { PATCH as patchBooking } from '@/app/api/owner/bookings/[id]/route';
import { GET as getOwnerZone } from '@/app/api/owner/zone/route';

describe('Milestone 3: Owner Portal & Cross-Tenant Isolation', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('blocks Owner B from mutating Owner A resources', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-pixel',
      email: 'admin@pixelden.in',
      fullName: 'Vikram Nair',
      role: 'admin',
    });

    const req = new Request('http://localhost/api/owner/stations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: 'zone-cyber-arena', // Belongs to Rohan, not Vikram
        name: 'Rogue Station',
        type: 'ps5',
        hourlyRateInr: 100,
      }),
    });
    const res = await createStation(req);
    expect(res.status).toBe(403);
  });

  it('allows Owner to add station, create walk-in booking, and settle balance', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-pixel',
      email: 'admin@pixelden.in',
      fullName: 'Vikram Nair',
      role: 'admin',
    });

    const stReq = new Request('http://localhost/api/owner/stations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: 'zone-pixel-den',
        name: 'VR Pod Beta',
        type: 'vr',
        specs: 'Quest 3',
        hourlyRateInr: 300,
      }),
    });
    const stRes = await createStation(stReq);
    expect(stRes.status).toBe(201);
    const { station } = await stRes.json();

    const startDate = new Date(Date.now() + 48 * 60 * 60 * 1000);
    startDate.setHours(14, 0, 0, 0);
    const startTime = startDate.toISOString();
    const bkReq = new Request('http://localhost/api/owner/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: 'zone-pixel-den',
        stationId: station.id,
        customerName: 'Walk-in Gamer',
        customerPhone: '+91 9998887776',
        startTime,
        durationHours: 2,
        advancePaidInr: 200,
      }),
    });
    const bkRes = await createWalkIn(bkReq);
    expect(bkRes.status).toBe(201);
    const { booking } = await bkRes.json();
    expect(booking.finalAmountInr).toBe(600);
    expect(booking.paymentStatus).toBe('partial');

    // Settle remaining ₹400
    const settleReq = new Request(`http://localhost/api/owner/bookings/${booking.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingStatus: 'completed', settleBalance: true }),
    });
    const settleRes = await patchBooking(settleReq, {
      params: Promise.resolve({ id: booking.id }),
    });
    expect(settleRes.status).toBe(200);
    const settled = await settleRes.json();
    expect(settled.booking.paymentStatus).toBe('paid');
    expect(settled.booking.advancePaidInr).toBe(600);

    // Check owner dashboard metrics
    const dashRes = await getOwnerZone();
    expect(dashRes.status).toBe(200);
    const dashData = await dashRes.json();
    expect(dashData.metrics.totalRevenueInr).toBeGreaterThanOrEqual(600);
    expect(readDb().transactions.some((t) => t.bookingId === booking.id && t.type === 'booking_settlement')).toBe(true);
  });
});
