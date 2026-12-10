import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '@/lib/auth/crypto';
import { readDb, useInMemoryDbForTests } from '@/lib/db/store';
import { BookingConflictError, createBookingInDb } from '@/lib/services/booking';
import { calculateServerBookingPrice, PricingValidationError } from '@/lib/services/pricing';
import { AuthorizationError, requireZoneAccess } from '@/lib/services/tenant';

describe('Milestone 1: Auth, Tenant Isolation, Pricing & Booking Core', () => {
  beforeEach(() => {
    useInMemoryDbForTests();
  });

  it('hashes and verifies passwords safely', () => {
    const hash = hashPassword('SecretPass123!');
    expect(verifyPassword('SecretPass123!', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies JWT session tokens', async () => {
    const token = await signSessionToken({
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor',
      role: 'admin',
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.role).toBe('admin');
    expect(decoded?.userId).toBe('user-owner-cyber');
  });

  it('enforces strict multi-tenant zone isolation', () => {
    const db = readDb();
    const cyberOwner = {
      userId: 'user-owner-cyber',
      email: 'admin@cyberarena.in',
      fullName: 'Rohan Kapoor',
      role: 'admin' as const,
    };

    // Allowed for own zone
    const ownZone = requireZoneAccess(db, cyberOwner, 'zone-cyber-arena');
    expect(ownZone.slug).toBe('cyber-arena');

    // Blocked for another owner's zone
    expect(() => requireZoneAccess(db, cyberOwner, 'zone-pixel-den')).toThrow(AuthorizationError);

    // Blocked for customer
    expect(() =>
      requireZoneAccess(
        db,
        { userId: 'user-customer-1', email: 'player@gameslot.in', fullName: 'Kabir', role: 'customer' },
        'zone-cyber-arena'
      )
    ).toThrow(AuthorizationError);
  });

  it('calculates server-side membership discount only when eligible and blocks abuse', () => {
    const db = readDb();
    const zone = db.gamingZones.find((z) => z.id === 'zone-cyber-arena')!;
    const station = db.stations.find((s) => s.id === 'st-cyber-ps5-1')!; // ₹200/hr
    const membership = db.memberships.find((m) => m.id === 'mem-seed-1')!; // 50% off

    const result = calculateServerBookingPrice({
      zone,
      station,
      durationHours: 2,
      membership,
      promo: null,
      customerId: 'user-customer-1',
    });

    expect(result.baseAmountInr).toBe(400);
    expect(result.discountAmountInr).toBe(200);
    expect(result.finalAmountInr).toBe(200);

    // Reject expired membership
    const expiredMembership = { ...membership, expiryDate: new Date(Date.now() - 10000).toISOString() };
    expect(() =>
      calculateServerBookingPrice({
        zone,
        station,
        durationHours: 2,
        membership: expiredMembership,
        promo: null,
        customerId: 'user-customer-1',
      })
    ).toThrow(PricingValidationError);

    // Reject over-limit membership
    const exhaustedMembership = { ...membership, usedCount: membership.usageLimit };
    expect(() =>
      calculateServerBookingPrice({
        zone,
        station,
        durationHours: 2,
        membership: exhaustedMembership,
        promo: null,
        customerId: 'user-customer-1',
      })
    ).toThrow(PricingValidationError);

    // Reject membership on Standard zone
    const standardZone = db.gamingZones.find((z) => z.id === 'zone-pixel-den')!;
    const standardStation = db.stations.find((s) => s.id === 'st-pixel-ps5-1')!;
    expect(() =>
      calculateServerBookingPrice({
        zone: standardZone,
        station: standardStation,
        durationHours: 1,
        membership,
        promo: null,
        customerId: 'user-customer-1',
      })
    ).toThrow(PricingValidationError);
  });

  it('prevents double-booking overlapping time slots on the same station', () => {
    const db = readDb();
    const start = new Date(Date.now() + 72 * 60 * 60 * 1000);
    start.setHours(14, 0, 0, 0);

    const first = createBookingInDb(db, {
      zoneId: 'zone-cyber-arena',
      stationId: 'st-cyber-pc-1',
      customerId: 'user-customer-2',
      customerName: 'Ananya Verma',
      customerPhone: '+91 9844444444',
      isWalkIn: false,
      startTimeIso: start.toISOString(),
      durationHours: 2,
      advancePaidInr: 100,
    });
    expect(first.booking.finalAmountInr).toBe(360);

    // Overlapping 1 hour later
    const overlapStart = new Date(start.getTime() + 60 * 60 * 1000);
    expect(() =>
      createBookingInDb(db, {
        zoneId: 'zone-cyber-arena',
        stationId: 'st-cyber-pc-1',
        customerId: 'user-customer-1',
        customerName: 'Kabir Sharma',
        customerPhone: '+91 9833333333',
        isWalkIn: false,
        startTimeIso: overlapStart.toISOString(),
        durationHours: 1,
      })
    ).toThrow(BookingConflictError);
  });
});
