import { randomUUID } from 'crypto';
import type {
  Booking,
  DatabaseSchema,
  NotificationItem,
  PaymentMethod,
  RefundRequest,
  Transaction,
} from '@/lib/types';
import { calculateServerBookingPrice, PricingValidationError } from './pricing';
import { releaseExpiredHolds } from '@/lib/db/store';

export class BookingConflictError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.name = 'BookingConflictError';
    this.status = status;
  }
}

export interface CreateBookingInput {
  zoneId: string;
  stationId: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  playerCount?: number;
  isWalkIn: boolean;
  startTimeIso: string;
  durationHours: number;
  paymentMethod?: PaymentMethod;
  advancePaidInr?: number;
  membershipId?: string | null;
  promoCode?: string | null;
  notes?: string;
}

export function hasOverlappingBooking(
  bookings: Booking[],
  stationId: string,
  startMs: number,
  endMs: number,
  excludeBookingId?: string,
  now = new Date()
): boolean {
  const nowMs = now.getTime();
  return bookings.some((b) => {
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (b.stationId !== stationId) return false;
    if (b.bookingStatus === 'held') {
      if (!b.holdExpiresAt || new Date(b.holdExpiresAt).getTime() <= nowMs) {
        return false;
      }
    } else if (
      b.bookingStatus !== 'confirmed' &&
      b.bookingStatus !== 'in_progress' &&
      b.bookingStatus !== 'completed'
    ) {
      return false;
    }
    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();
    return startMs < bEnd && endMs > bStart;
  });
}

function validateZoneAndTiming(
  db: DatabaseSchema,
  zoneId: string,
  stationId: string,
  startMs: number,
  durationHours: number,
  now: Date
) {
  if (db.platformSettings.emergencyMaintenanceMode) {
    throw new BookingConflictError(
      db.platformSettings.maintenanceMessage ||
        'Platform is currently in emergency maintenance mode. Bookings are paused.',
      503
    );
  }

  const zone = db.gamingZones.find((z) => z.id === zoneId);
  if (!zone) {
    throw new BookingConflictError('Gaming zone not found.', 404);
  }
  if (zone.status !== 'approved') {
    throw new BookingConflictError('Gaming zone is not currently accepting bookings.', 403);
  }

  const station = db.stations.find((s) => s.id === stationId && s.zoneId === zoneId);
  if (!station) {
    throw new BookingConflictError('Station not found in this gaming zone.', 404);
  }
  if (station.status !== 'available') {
    throw new BookingConflictError(`Station "${station.name}" is currently under ${station.status}.`, 409);
  }

  const maxAdvanceMs = db.platformSettings.maxAdvanceDays * 24 * 60 * 60 * 1000;
  if (startMs - now.getTime() > maxAdvanceMs) {
    throw new PricingValidationError(
      `Bookings can only be made up to ${db.platformSettings.maxAdvanceDays} days in advance.`
    );
  }

  const endMs = startMs + durationHours * 60 * 60 * 1000;

  // Enforce operating hours if start and end are on the same local/UTC day window
  if (zone.openTime && zone.closeTime) {
    const startDt = new Date(startMs);
    const endDt = new Date(endMs);
    const [openH, openM] = zone.openTime.split(':').map(Number);
    const [closeH, closeM] = zone.closeTime.split(':').map(Number);
    const startMinutes = startDt.getHours() * 60 + startDt.getMinutes();
    const endMinutes =
      endDt.getDate() !== startDt.getDate()
        ? 24 * 60 + endDt.getHours() * 60 + endDt.getMinutes()
        : endDt.getHours() * 60 + endDt.getMinutes();
    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;
    if (startMinutes < openMinutes || endMinutes > closeMinutes) {
      throw new PricingValidationError(
        `Bookings for ${zone.name} must be within operating hours (${zone.openTime} - ${zone.closeTime}).`
      );
    }
  }

  return { zone, station, endMs };
}

function generateQrToken(): string {
  return `GZ-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
}

/**
 * Step 1 of checkout: Temporarily hold a slot for `holdTtlMinutes` while customer completes payment.
 */
export function holdSlotInDb(
  db: DatabaseSchema,
  input: CreateBookingInput,
  now = new Date()
): { booking: Booking } {
  releaseExpiredHolds(db, now);
  const startMs = new Date(input.startTimeIso).getTime();
  if (Number.isNaN(startMs)) {
    throw new PricingValidationError('Invalid start time.');
  }

  const { zone, station, endMs } = validateZoneAndTiming(
    db,
    input.zoneId,
    input.stationId,
    startMs,
    input.durationHours,
    now
  );

  if (hasOverlappingBooking(db.bookings, station.id, startMs, endMs, undefined, now)) {
    throw new BookingConflictError(
      `Station "${station.name}" is already booked or held during the selected time slot.`,
      409
    );
  }

  const membership = input.membershipId
    ? db.memberships.find((m) => m.id === input.membershipId) ?? null
    : null;
  const promo = input.promoCode
    ? db.promos.find(
        (p) =>
          p.zoneId === zone.id &&
          p.code.toUpperCase() === input.promoCode!.trim().toUpperCase()
      ) ?? null
    : null;

  if (input.promoCode && !promo) {
    throw new PricingValidationError('Invalid promo code for this gaming zone.');
  }

  const pricing = calculateServerBookingPrice({
    zone,
    station,
    durationHours: input.durationHours,
    playerCount: input.playerCount ?? 1,
    multiplayerSurchargePct: db.platformSettings.multiplayerSurchargePct,
    membership,
    promo,
    customerId: input.customerId,
    now,
  });

  const holdExpiresAt = new Date(
    now.getTime() + db.platformSettings.holdTtlMinutes * 60 * 1000
  ).toISOString();

  const booking: Booking = {
    id: `bk-${randomUUID().slice(0, 8)}`,
    zoneId: zone.id,
    stationId: station.id,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    playerCount: input.playerCount ?? 1,
    isWalkIn: false,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    durationHours: input.durationHours,
    baseAmountInr: pricing.baseAmountInr,
    discountAmountInr: pricing.discountAmountInr,
    finalAmountInr: pricing.finalAmountInr,
    advancePaidInr: 0,
    paymentMethod: input.paymentMethod ?? 'upi',
    paymentStatus: 'pending',
    bookingStatus: 'held',
    holdExpiresAt,
    qrToken: null,
    qrVerifiedAt: null,
    sessionStartedAt: null,
    sessionEndsAt: null,
    membershipId: pricing.appliedMembershipId,
    promoId: pricing.appliedPromoId,
    notes: input.notes ?? '',
    createdAt: now.toISOString(),
  };

  db.bookings.push(booking);
  return { booking };
}

/**
 * Step 2 of checkout: Server-side payment verification -> confirm booking & generate QR pass.
 */
export function confirmBookingPaymentInDb(
  db: DatabaseSchema,
  bookingId: string,
  paymentMethod: PaymentMethod,
  paidAmountInr: number,
  gatewayRef?: string,
  now = new Date()
): { booking: Booking; transaction: Transaction; notification: NotificationItem } {
  releaseExpiredHolds(db, now);

  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new BookingConflictError('Booking not found.', 404);
  }
  if (booking.bookingStatus === 'expired') {
    throw new BookingConflictError('Checkout hold expired. Please select a slot again.', 410);
  }
  if (booking.bookingStatus !== 'held') {
    throw new BookingConflictError(`Booking is already ${booking.bookingStatus}.`, 409);
  }
  if (booking.holdExpiresAt && new Date(booking.holdExpiresAt).getTime() <= now.getTime()) {
    booking.bookingStatus = 'expired';
    throw new BookingConflictError('Checkout hold expired. Please select a slot again.', 410);
  }

  const amount = Math.min(Math.max(0, paidAmountInr), booking.finalAmountInr);
  if (booking.finalAmountInr > 0 && amount <= 0) {
    throw new PricingValidationError('Payment verification failed: paid amount must be > 0.');
  }

  booking.paymentMethod = paymentMethod;
  booking.advancePaidInr = amount;
  booking.paymentStatus = amount >= booking.finalAmountInr ? 'paid' : 'partial';
  booking.bookingStatus = 'confirmed';
  booking.holdExpiresAt = null;
  booking.qrToken = generateQrToken();

  if (booking.membershipId) {
    const mem = db.memberships.find((m) => m.id === booking.membershipId);
    if (mem) mem.usedCount += 1;
  }
  if (booking.promoId) {
    const promo = db.promos.find((p) => p.id === booking.promoId);
    if (promo) promo.usedCount += 1;
  }

  const transaction: Transaction = {
    id: `txn-${randomUUID().slice(0, 8)}`,
    zoneId: booking.zoneId,
    bookingId: booking.id,
    membershipId: null,
    customerId: booking.customerId,
    type: 'booking_advance',
    amountInr: amount,
    gateway: paymentMethod,
    gatewayRef: gatewayRef || `${paymentMethod}_${randomUUID().slice(0, 10)}`,
    status: 'succeeded',
    createdAt: now.toISOString(),
  };
  db.transactions.push(transaction);

  const station = db.stations.find((s) => s.id === booking.stationId);
  const notification: NotificationItem = {
    id: `notif-${randomUUID().slice(0, 8)}`,
    zoneId: booking.zoneId,
    userId: booking.customerId,
    title: 'Booking Confirmed & QR Pass Ready',
    message: `${station?.name ?? 'Station'} confirmed via ${paymentMethod.toUpperCase()}. QR Pass: ${booking.qrToken}`,
    channel: 'in_app',
    isRead: false,
    createdAt: now.toISOString(),
  };
  db.notifications.push(notification);

  return { booking, transaction, notification };
}

/**
 * Direct booking creation (used for walk-ins or direct confirmed bookings).
 */
export function createBookingInDb(
  db: DatabaseSchema,
  input: CreateBookingInput,
  now = new Date()
): { booking: Booking; transaction: Transaction | null; notification: NotificationItem } {
  releaseExpiredHolds(db, now);
  const startMs = new Date(input.startTimeIso).getTime();
  if (Number.isNaN(startMs)) {
    throw new PricingValidationError('Invalid start time.');
  }

  const { zone, station, endMs } = validateZoneAndTiming(
    db,
    input.zoneId,
    input.stationId,
    startMs,
    input.durationHours,
    now
  );

  if (hasOverlappingBooking(db.bookings, station.id, startMs, endMs, undefined, now)) {
    throw new BookingConflictError(
      `Station "${station.name}" is already booked during the selected time slot.`,
      409
    );
  }

  const membership = input.membershipId
    ? db.memberships.find((m) => m.id === input.membershipId) ?? null
    : null;
  const promo = input.promoCode
    ? db.promos.find(
        (p) =>
          p.zoneId === zone.id &&
          p.code.toUpperCase() === input.promoCode!.trim().toUpperCase()
      ) ?? null
    : null;

  if (input.promoCode && !promo) {
    throw new PricingValidationError('Invalid promo code for this gaming zone.');
  }

  const pricing = calculateServerBookingPrice({
    zone,
    station,
    durationHours: input.durationHours,
    playerCount: input.playerCount ?? 1,
    multiplayerSurchargePct: db.platformSettings.multiplayerSurchargePct,
    membership,
    promo,
    customerId: input.customerId,
    now,
  });

  const advance = Math.min(
    Math.max(0, Math.round((input.advancePaidInr ?? 0) * 100) / 100),
    pricing.finalAmountInr
  );

  const paymentStatus =
    advance >= pricing.finalAmountInr && pricing.finalAmountInr > 0
      ? 'paid'
      : advance > 0
      ? 'partial'
      : pricing.finalAmountInr === 0
      ? 'paid'
      : 'pending';

  const qrToken = generateQrToken();
  const paymentMethod = input.paymentMethod ?? (input.isWalkIn ? 'cash' : 'upi');

  const booking: Booking = {
    id: `bk-${randomUUID().slice(0, 8)}`,
    zoneId: zone.id,
    stationId: station.id,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    playerCount: input.playerCount ?? 1,
    isWalkIn: input.isWalkIn,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    durationHours: input.durationHours,
    baseAmountInr: pricing.baseAmountInr,
    discountAmountInr: pricing.discountAmountInr,
    finalAmountInr: pricing.finalAmountInr,
    advancePaidInr: advance,
    paymentMethod,
    paymentStatus,
    bookingStatus: 'confirmed',
    holdExpiresAt: null,
    qrToken,
    qrVerifiedAt: null,
    sessionStartedAt: null,
    sessionEndsAt: null,
    membershipId: pricing.appliedMembershipId,
    promoId: pricing.appliedPromoId,
    notes: input.notes ?? '',
    createdAt: now.toISOString(),
  };

  db.bookings.push(booking);

  if (pricing.appliedMembershipId && membership) {
    membership.usedCount += 1;
  }
  if (pricing.appliedPromoId && promo) {
    promo.usedCount += 1;
  }

  let transaction: Transaction | null = null;
  if (advance > 0) {
    transaction = {
      id: `txn-${randomUUID().slice(0, 8)}`,
      zoneId: zone.id,
      bookingId: booking.id,
      membershipId: null,
      customerId: input.customerId,
      type: 'booking_advance',
      amountInr: advance,
      gateway: paymentMethod,
      gatewayRef: `pay_${randomUUID().slice(0, 10)}`,
      status: 'succeeded',
      createdAt: now.toISOString(),
    };
    db.transactions.push(transaction);
  }

  const notification: NotificationItem = {
    id: `notif-${randomUUID().slice(0, 8)}`,
    zoneId: zone.id,
    userId: input.customerId ?? zone.ownerId,
    title: input.isWalkIn ? 'Walk-In Reservation Created' : 'Slot Booking Confirmed',
    message: `${input.customerName} booked ${station.name} for ${input.durationHours}h (Final: ₹${pricing.finalAmountInr}). QR: ${qrToken}`,
    channel: 'in_app',
    isRead: false,
    createdAt: now.toISOString(),
  };
  db.notifications.push(notification);

  return { booking, transaction, notification };
}

/**
 * Admin verifies customer QR pass -> starts live session & countdown.
 */
export function verifyQrAndStartSessionInDb(
  db: DatabaseSchema,
  qrToken: string,
  zoneId?: string,
  now = new Date()
): Booking {
  const booking = db.bookings.find(
    (b) => b.qrToken?.toUpperCase() === qrToken.trim().toUpperCase()
  );
  if (!booking) {
    throw new BookingConflictError('Invalid QR pass code.', 404);
  }
  if (zoneId && booking.zoneId !== zoneId) {
    throw new BookingConflictError('QR pass belongs to a different branch/zone.', 403);
  }
  if (booking.bookingStatus !== 'confirmed') {
    throw new BookingConflictError(
      `Cannot start session: booking is currently ${booking.bookingStatus}.`,
      409
    );
  }

  const sessionEndsAt = new Date(
    now.getTime() + booking.durationHours * 60 * 60 * 1000
  ).toISOString();

  booking.qrVerifiedAt = now.toISOString();
  booking.sessionStartedAt = now.toISOString();
  booking.sessionEndsAt = sessionEndsAt;
  booking.bookingStatus = 'in_progress';

  db.notifications.push({
    id: `notif-${randomUUID().slice(0, 8)}`,
    zoneId: booking.zoneId,
    userId: booking.customerId,
    title: 'Gaming Session Started',
    message: `Your QR pass was verified. Live countdown active for ${booking.durationHours}h.`,
    channel: 'in_app',
    isRead: false,
    createdAt: now.toISOString(),
  });

  return booking;
}

/**
 * Extend booking ONLY when the following time slot is available.
 */
export function extendBookingInDb(
  db: DatabaseSchema,
  bookingId: string,
  extraHours: number,
  now = new Date()
): Booking {
  releaseExpiredHolds(db, now);
  if (extraHours <= 0 || extraHours > 6) {
    throw new PricingValidationError('Extension must be between 0.5 and 6 hours.');
  }
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new BookingConflictError('Booking not found.', 404);
  }
  if (booking.bookingStatus !== 'confirmed' && booking.bookingStatus !== 'in_progress') {
    throw new BookingConflictError('Only confirmed or active sessions can be extended.', 409);
  }

  const currentEndMs = new Date(booking.endTime).getTime();
  const newEndMs = currentEndMs + extraHours * 60 * 60 * 1000;

  if (hasOverlappingBooking(db.bookings, booking.stationId, currentEndMs, newEndMs, booking.id, now)) {
    throw new BookingConflictError(
      'Cannot extend: the following time slot is already reserved.',
      409
    );
  }

  const station = db.stations.find((s) => s.id === booking.stationId);
  const extraCost = station ? Math.round(station.hourlyRateInr * extraHours * 100) / 100 : 0;

  booking.endTime = new Date(newEndMs).toISOString();
  booking.durationHours += extraHours;
  booking.baseAmountInr += extraCost;
  booking.finalAmountInr += extraCost;
  if (booking.sessionEndsAt) {
    booking.sessionEndsAt = new Date(
      new Date(booking.sessionEndsAt).getTime() + extraHours * 60 * 60 * 1000
    ).toISOString();
  }
  if (booking.paymentStatus === 'paid' && extraCost > 0) {
    booking.paymentStatus = 'partial';
  }

  return booking;
}

/**
 * Reschedule booking to a new start time if full duration is available.
 */
export function rescheduleBookingInDb(
  db: DatabaseSchema,
  bookingId: string,
  newStartTimeIso: string,
  now = new Date()
): Booking {
  releaseExpiredHolds(db, now);
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new BookingConflictError('Booking not found.', 404);
  }
  if (booking.bookingStatus !== 'confirmed') {
    throw new BookingConflictError('Only confirmed upcoming bookings can be rescheduled.', 409);
  }

  const newStartMs = new Date(newStartTimeIso).getTime();
  if (Number.isNaN(newStartMs)) {
    throw new PricingValidationError('Invalid start time.');
  }
  const newEndMs = newStartMs + booking.durationHours * 60 * 60 * 1000;

  if (hasOverlappingBooking(db.bookings, booking.stationId, newStartMs, newEndMs, booking.id, now)) {
    throw new BookingConflictError('Selected new time slot is not available.', 409);
  }

  booking.startTime = new Date(newStartMs).toISOString();
  booking.endTime = new Date(newEndMs).toISOString();
  return booking;
}

/**
 * Cancel booking & create a refund request based on configurable cancellation policy.
 */
export function cancelAndRequestRefundInDb(
  db: DatabaseSchema,
  bookingId: string,
  reason: string,
  requestedBy: string | null,
  now = new Date()
): { booking: Booking; refundRequest: RefundRequest | null } {
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new BookingConflictError('Booking not found.', 404);
  }
  if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'completed') {
    throw new BookingConflictError(`Booking is already ${booking.bookingStatus}.`, 409);
  }

  booking.bookingStatus = 'cancelled';

  let refundRequest: RefundRequest | null = null;
  if (booking.advancePaidInr > 0) {
    const hoursUntilStart =
      (new Date(booking.startTime).getTime() - now.getTime()) / (60 * 60 * 1000);
    const refundPct =
      hoursUntilStart >= db.platformSettings.cancellationCutoffHours
        ? db.platformSettings.refundPctBeforeCutoff
        : 0;
    const refundAmount = Math.round(((booking.advancePaidInr * refundPct) / 100) * 100) / 100;

    refundRequest = {
      id: `ref-${randomUUID().slice(0, 8)}`,
      bookingId: booking.id,
      zoneId: booking.zoneId,
      customerId: booking.customerId,
      amountInr: refundAmount,
      reason: reason || 'Customer cancelled booking',
      status: 'pending',
      requestedBy,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now.toISOString(),
    };
    db.refundRequests.push(refundRequest);
  }

  return { booking, refundRequest };
}
