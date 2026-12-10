import { z } from 'zod';

export type UserRole = 'super_admin' | 'admin' | 'customer';
export type AdminPermission =
  | 'manage_bookings'
  | 'verify_qr'
  | 'manage_sessions'
  | 'manage_stations'
  | 'handle_complaints'
  | 'issue_refunds'
  | 'view_reports';

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
  'manage_bookings',
  'verify_qr',
  'manage_sessions',
  'manage_stations',
  'handle_complaints',
  'issue_refunds',
  'view_reports',
];

export type PlanCode = 'standard' | 'premium';
export type BillingInterval = 'monthly' | 'quarterly' | 'yearly' | 'custom';
export type ZoneStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type StationType = 'ps5' | 'pc' | 'vr' | 'other';
export type StationStatus = 'available' | 'maintenance' | 'inactive';
export type PayerModel = 'owner' | 'player';
export type BookingStatus =
  | 'held'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'no_show';
export type PaymentStatus = 'pending' | 'partial' | 'paid' | 'refunded';
export type PaymentMethod = 'upi' | 'phonepe' | 'gpay' | 'card' | 'cash';
export type MembershipStatus = 'active' | 'expired' | 'cancelled' | 'pending';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  permissions: AdminPermission[];
  assignedZoneId?: string | null;
  isSuspended: boolean;
  knownDevices: string[];
  passwordHash: string;
  createdAt: string;
}

export interface AdminInvitation {
  id: string;
  email: string;
  fullName: string;
  zoneId: string;
  permissions: AdminPermission[];
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface LoginChallenge {
  id: string;
  userId: string;
  deviceId: string;
  code: string;
  expiresAt: string;
  verified: boolean;
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  code: PlanCode;
  name: string;
  priceInr: number;
  billingInterval: BillingInterval;
  customIntervalDays?: number;
  features: string[];
  isActive: boolean;
}

export interface PlatformSettings {
  id: 'global';
  billingEnabled: boolean;
  partnershipFeeInr: number;
  partnershipDiscountPct: number;
  partnershipPayerModel: PayerModel | 'configurable';
  defaultMembershipDays: number;
  defaultMembershipUsageLimit: number;
  // GameZone Booking Policies & Security
  holdTtlMinutes: number;
  maxAdvanceDays: number;
  cancellationCutoffHours: number;
  refundPctBeforeCutoff: number;
  maxPlayersPerStation: number;
  multiplayerSurchargePct: number;
  emergencyMaintenanceMode: boolean;
  maintenanceMessage: string;
  updatedAt: string;
}

export interface GamingZone {
  id: string;
  slug: string;
  ownerId: string;
  planCode: PlanCode;
  name: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  address: string;
  city: string;
  locationUrl: string;
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  facilities: string[];
  status: ZoneStatus;
  partnershipEnabled: boolean;
  createdAt: string;
}

export interface Station {
  id: string;
  zoneId: string;
  name: string;
  type: StationType;
  specs: string;
  hourlyRateInr: number;
  maxPlayers: number;
  status: StationStatus;
  createdAt: string;
}

export interface GameItem {
  id: string;
  zoneId: string;
  title: string;
  platform: 'ps5' | 'pc' | 'vr' | 'multi';
  genre: string;
  coverUrl: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface Booking {
  id: string;
  zoneId: string;
  stationId: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  playerCount: number;
  isWalkIn: boolean;
  startTime: string;
  endTime: string;
  durationHours: number;
  baseAmountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  advancePaidInr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  holdExpiresAt: string | null;
  qrToken: string | null;
  qrVerifiedAt: string | null;
  sessionStartedAt: string | null;
  sessionEndsAt: string | null;
  membershipId: string | null;
  promoId: string | null;
  notes: string;
  createdAt: string;
}

export interface Tournament {
  id: string;
  zoneId: string;
  title: string;
  gameTitle: string;
  description: string;
  announcement: string;
  startTime: string;
  entryFeeInr: number;
  prizePoolInr: number;
  maxParticipants: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface TournamentRegistration {
  id: string;
  zoneId: string;
  tournamentId: string;
  customerId: string | null;
  playerName: string;
  playerPhone: string;
  paymentStatus: 'pending' | 'paid' | 'waived';
  createdAt: string;
}

export interface PartnershipApplication {
  id: string;
  zoneId: string;
  ownerId: string;
  proposedPayerModel: PayerModel;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface Membership {
  id: string;
  zoneId: string;
  memberId: string;
  payerModel: PayerModel;
  feeInr: number;
  discountPct: number;
  eligibleStationTypes: StationType[];
  usageLimit: number;
  usedCount: number;
  startDate: string;
  expiryDate: string;
  status: MembershipStatus;
  paymentStatus: 'paid' | 'pending' | 'waived';
  createdAt: string;
}

export interface PromoOffer {
  id: string;
  zoneId: string;
  code: string;
  title: string;
  discountPct: number;
  maxDiscountInr: number;
  eligibleStationTypes: StationType[];
  validFrom: string;
  validUntil: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  zoneId: string;
  bookingId: string | null;
  membershipId: string | null;
  customerId: string | null;
  type: 'booking_advance' | 'booking_settlement' | 'membership_fee' | 'tournament_entry' | 'refund';
  amountInr: number;
  gateway: string;
  gatewayRef: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  bookingId: string;
  zoneId: string;
  customerId: string | null;
  amountInr: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  requestedBy: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface Complaint {
  id: string;
  zoneId: string;
  bookingId: string | null;
  customerId: string | null;
  customerName: string;
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  resolutionNotes: string;
  assignedAdminId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  zoneId: string | null;
  userId: string | null;
  title: string;
  message: string;
  channel: 'in_app' | 'email' | 'sms';
  isRead: boolean;
  createdAt: string;
}

export interface DatabaseSchema {
  profiles: Profile[];
  adminInvitations: AdminInvitation[];
  loginChallenges: LoginChallenge[];
  subscriptionPlans: SubscriptionPlan[];
  platformSettings: PlatformSettings;
  gamingZones: GamingZone[];
  stations: Station[];
  games: GameItem[];
  bookings: Booking[];
  tournaments: Tournament[];
  tournamentRegistrations: TournamentRegistration[];
  partnershipApplications: PartnershipApplication[];
  memberships: Membership[];
  promos: PromoOffer[];
  transactions: Transaction[];
  refundRequests: RefundRequest[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
  notifications: NotificationItem[];
  processedWebhookIds?: string[];
}

// Validation Schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  deviceId: z.string().optional(),
});

// Public registration ONLY creates 'customer' accounts.
// Admin accounts require Super Admin invitation; Super Admin is privately provisioned.
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2).max(100),
  phone: z.string().min(8).max(20),
});

export const acceptAdminInviteSchema = z.object({
  token: z.string().min(6),
  password: z.string().min(8),
  phone: z.string().min(8).max(20),
});

export const createZoneSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  planCode: z.enum(['standard', 'premium']).default('standard'),
  tagline: z.string().max(180).optional().default(''),
  logoUrl: z.string().max(500).optional().default(''),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#6366f1'),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#22d3ee'),
  address: z.string().min(4).max(300),
  city: z.string().min(2).max(80),
  locationUrl: z.string().max(500).optional().default(''),
  openTime: z.string().regex(/^\d{2}:\d{2}$/).optional().default('09:00'),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/).optional().default('23:00'),
  facilities: z.array(z.string().max(60)).optional().default([]),
});

export const createStationSchema = z.object({
  name: z.string().min(2).max(80),
  type: z.enum(['ps5', 'pc', 'vr', 'other']),
  specs: z.string().max(200).optional().default(''),
  hourlyRateInr: z.number().min(0).max(50000),
  maxPlayers: z.number().int().min(1).max(10).optional().default(4),
  status: z.enum(['available', 'maintenance', 'inactive']).optional().default('available'),
});

export const createBookingSchema = z.object({
  zoneId: z.string().min(1),
  stationId: z.string().min(1),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(8).max(20),
  playerCount: z.number().int().min(1).max(10).optional().default(1),
  startTime: z.string().datetime(),
  durationHours: z.number().min(0.5).max(12),
  isWalkIn: z.boolean().optional().default(false),
  paymentMethod: z.enum(['upi', 'phonepe', 'gpay', 'card', 'cash']).optional().default('upi'),
  advancePaidInr: z.number().min(0).optional().default(0),
  membershipId: z.string().nullable().optional().default(null),
  promoCode: z.string().nullable().optional().default(null),
  notes: z.string().max(300).optional().default(''),
});
