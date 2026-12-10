import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readDb, useInMemoryDbForTests } from '@/lib/db/store';
import * as sessionModule from '@/lib/auth/session';
import { GET as getZoneStorefront } from '@/app/api/zones/[slug]/route';
import { POST as createCustomerBooking } from '@/app/api/bookings/route';
import { POST as registerTournament } from '@/app/api/tournaments/register/route';
import { POST as ownerPartnershipAction } from '@/app/api/owner/partnership/route';
import { POST as createMembership } from '@/app/api/memberships/route';

describe('Milestone 4 & 5: Storefront, Online Booking, Tournaments & Premium Partnerships', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('serves approved zone storefront and hides unapproved zones', async () => {
    const res = await getZoneStorefront(new Request('http://localhost/api/zones/cyber-arena'), {
      params: Promise.resolve({ slug: 'cyber-arena' }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.zone.name).toBe('Cyber Arena Esports Lounge');
    expect(data.stations.length).toBeGreaterThanOrEqual(3);
    expect(data.partnershipConfig?.discountPct).toBe(50);

    const missing = await getZoneStorefront(new Request('http://localhost/api/zones/nonexistent'), {
      params: Promise.resolve({ slug: 'nonexistent' }),
    });
    expect(missing.status).toBe(404);
  });

  it('creates online booking with server-calculated membership discount and ignores client discount tampering', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-customer-1',
      email: 'player@gameslot.in',
      fullName: 'Kabir Sharma',
      role: 'customer',
    });

    const futureStart = new Date(Date.now() + 96 * 60 * 60 * 1000);
    futureStart.setHours(14, 0, 0, 0);

    const req = new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-vr-1', // ₹350/hr
        customerName: 'Kabir Sharma',
        customerPhone: '+91 9833333333',
        startTime: futureStart.toISOString(),
        durationHours: 2,
        advancePaidInr: 150,
        membershipId: 'mem-seed-1', // 50% off -> ₹700 base, ₹350 discount, ₹350 final
        discountAmountInr: 99999, // Tampered client field (must be ignored)
      }),
    });

    const res = await createCustomerBooking(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.booking.baseAmountInr).toBe(700);
    expect(data.booking.discountAmountInr).toBe(350);
    expect(data.booking.finalAmountInr).toBe(350);
    expect(data.booking.advancePaidInr).toBe(150);
    expect(data.booking.paymentStatus).toBe('partial');
  });

  it('registers player for tournament and prevents duplicate registration', async () => {
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-customer-2',
      email: 'ananya@gameslot.in',
      fullName: 'Ananya Verma',
      role: 'customer',
    });

    const req = new Request('http://localhost/api/tournaments/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: 'tour-cyber-1',
        playerName: 'Ananya Verma',
        playerPhone: '+91 9844444444',
      }),
    });
    const res1 = await registerTournament(req);
    expect(res1.status).toBe(201);

    const res2 = await registerTournament(
      new Request('http://localhost/api/tournaments/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId: 'tour-cyber-1',
          playerName: 'Ananya Verma',
          playerPhone: '+91 9844444444',
        }),
      })
    );
    expect(res2.status).toBe(409);
  });

  it('gates partnership & promo features to Premium zones and supports flexible membership purchase', async () => {
    // Standard zone owner cannot create promos
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-owner-pixel',
      email: 'admin@pixelden.in',
      fullName: 'Vikram Nair',
      role: 'admin',
    });
    const stdRes = await ownerPartnershipAction(
      new Request('http://localhost/api/owner/partnership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_promo',
          zoneId: 'zone-pixel-den',
          code: 'FREE50',
          title: 'Test Promo',
          discountPct: 50,
          maxDiscountInr: 100,
          eligibleStationTypes: ['ps5'],
        }),
      })
    );
    expect(stdRes.status).toBe(403);

    // Customer purchases membership on Premium partnership zone
    vi.spyOn(sessionModule, 'getSession').mockResolvedValue({
      userId: 'user-customer-2',
      email: 'ananya@gameslot.in',
      fullName: 'Ananya Verma',
      role: 'customer',
    });
    const memRes = await createMembership(
      new Request('http://localhost/api/memberships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoneId: 'zone-cyber-arena',
          payerModel: 'player',
        }),
      })
    );
    expect(memRes.status).toBe(201);
    const { membership } = await memRes.json();
    expect(membership.feeInr).toBe(199);
    expect(membership.discountPct).toBe(50);
    expect(membership.status).toBe('active');
    expect(readDb().transactions.some((t) => t.membershipId === membership.id)).toBe(true);
  });
});
