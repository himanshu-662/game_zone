import type {
  GamingZone,
  Membership,
  PromoOffer,
  Station,
} from '@/lib/types';

export interface PriceCalculationInput {
  zone: GamingZone;
  station: Station;
  durationHours: number;
  playerCount?: number;
  multiplayerSurchargePct?: number;
  membership: Membership | null;
  promo: PromoOffer | null;
  customerId: string | null;
  now?: Date;
}

export interface PriceCalculationResult {
  baseAmountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  appliedMembershipId: string | null;
  appliedPromoId: string | null;
  discountReason: string | null;
}

export class PricingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PricingValidationError';
  }
}

/**
 * Server-authoritative price & discount calculator.
 * Never trusts client-supplied discount amounts or percentages.
 * Prevents discounts from being applied beyond permitted limits.
 */
export function calculateServerBookingPrice(
  input: PriceCalculationInput
): PriceCalculationResult {
  const { zone, station, durationHours, membership, promo, customerId } = input;
  const playerCount = input.playerCount ?? 1;
  const surchargePct = input.multiplayerSurchargePct ?? 0;
  const now = input.now ?? new Date();

  if (durationHours <= 0 || durationHours > 12) {
    throw new PricingValidationError('Booking duration must be between 0.5 and 12 hours.');
  }
  if (playerCount < 1 || playerCount > (station.maxPlayers || 4)) {
    throw new PricingValidationError(
      `Player count must be between 1 and ${station.maxPlayers || 4} for this station.`
    );
  }
  if (station.zoneId !== zone.id) {
    throw new PricingValidationError('Station does not belong to the specified gaming zone.');
  }
  if (station.status !== 'available') {
    throw new PricingValidationError('Selected station is currently unavailable or under maintenance.');
  }

  const singleBase = station.hourlyRateInr * durationHours;
  const extraPlayers = Math.max(0, playerCount - 1);
  const multiplayerMultiplier = 1 + (extraPlayers * surchargePct) / 100;
  const baseAmountInr = Math.round(singleBase * multiplayerMultiplier * 100) / 100;

  let discountAmountInr = 0;
  let appliedMembershipId: string | null = null;
  let appliedPromoId: string | null = null;
  let discountReason: string | null = null;

  // 1. Verify Membership Discount (Premium zones with partnership enabled only)
  if (membership) {
    if (zone.planCode !== 'premium' || !zone.partnershipEnabled) {
      throw new PricingValidationError('Membership discounts are not enabled for this gaming zone.');
    }
    if (membership.zoneId !== zone.id) {
      throw new PricingValidationError('Membership is not valid for this gaming zone.');
    }
    if (customerId && membership.memberId !== customerId) {
      throw new PricingValidationError('Membership does not belong to this customer.');
    }
    if (membership.status !== 'active') {
      throw new PricingValidationError(`Membership is ${membership.status} and cannot be used.`);
    }
    if (membership.paymentStatus === 'pending') {
      throw new PricingValidationError('Membership fee payment is still pending.');
    }
    if (new Date(membership.expiryDate).getTime() <= now.getTime()) {
      throw new PricingValidationError('Membership has expired.');
    }
    if (membership.usedCount >= membership.usageLimit) {
      throw new PricingValidationError('Membership usage limit has been reached.');
    }
    if (!membership.eligibleStationTypes.includes(station.type)) {
      throw new PricingValidationError(
        `Membership does not cover ${station.type.toUpperCase()} stations.`
      );
    }

    const boundedPct = Math.min(Math.max(membership.discountPct, 0), 100);
    discountAmountInr = Math.round(((baseAmountInr * boundedPct) / 100) * 100) / 100;
    appliedMembershipId = membership.id;
    discountReason = `Partnership Membership (${boundedPct}% off)`;
  }

  // 2. Verify Promo Offer (Premium zones only, cannot stack beyond 100% or exceed maxDiscountInr)
  if (promo && !appliedMembershipId) {
    if (zone.planCode !== 'premium') {
      throw new PricingValidationError('Promotional offers are only available on Premium zones.');
    }
    if (promo.zoneId !== zone.id) {
      throw new PricingValidationError('Promo code does not belong to this gaming zone.');
    }
    if (!promo.isActive) {
      throw new PricingValidationError('Promo code is inactive.');
    }
    if (
      now.getTime() < new Date(promo.validFrom).getTime() ||
      now.getTime() > new Date(promo.validUntil).getTime()
    ) {
      throw new PricingValidationError('Promo code is outside its validity window.');
    }
    if (promo.usedCount >= promo.usageLimit) {
      throw new PricingValidationError('Promo code usage limit has been reached.');
    }
    if (!promo.eligibleStationTypes.includes(station.type)) {
      throw new PricingValidationError(`Promo code is not valid for ${station.type.toUpperCase()} stations.`);
    }

    const boundedPct = Math.min(Math.max(promo.discountPct, 0), 100);
    const rawDiscount = (baseAmountInr * boundedPct) / 100;
    discountAmountInr =
      Math.round(Math.min(rawDiscount, promo.maxDiscountInr, baseAmountInr) * 100) / 100;
    appliedPromoId = promo.id;
    discountReason = `Promo ${promo.code} (${boundedPct}% off, max ₹${promo.maxDiscountInr})`;
  }

  discountAmountInr = Math.min(discountAmountInr, baseAmountInr);
  const finalAmountInr = Math.max(0, Math.round((baseAmountInr - discountAmountInr) * 100) / 100);

  return {
    baseAmountInr,
    discountAmountInr,
    finalAmountInr,
    appliedMembershipId,
    appliedPromoId,
    discountReason,
  };
}
