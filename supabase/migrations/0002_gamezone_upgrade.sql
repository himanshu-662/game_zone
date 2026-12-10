-- GameZone Upgrade Migration: Granular Admin RBAC, Slot Holds, QR Passes,
-- Live Sessions, Refunds, Complaints, Operating Hours, Policies & Audit Logs

ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('super_admin', 'admin', 'customer'));

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS known_devices JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE gaming_zones
  ADD COLUMN IF NOT EXISTS open_time TEXT NOT NULL DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS close_time TEXT NOT NULL DEFAULT '23:00';

ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_booking_status_check;
ALTER TABLE bookings
  ADD CONSTRAINT bookings_booking_status_check
  CHECK (booking_status IN ('held', 'confirmed', 'in_progress', 'completed', 'cancelled', 'expired', 'no_show'));

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS player_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'upi',
  ADD COLUMN IF NOT EXISTS hold_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS qr_token TEXT,
  ADD COLUMN IF NOT EXISTS qr_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS session_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS session_ends_at TIMESTAMPTZ;

-- Update exclusion constraint to also block active 'held' and 'in_progress' slots
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS no_overlapping_station_bookings;
ALTER TABLE bookings
  ADD CONSTRAINT no_overlapping_station_bookings
  EXCLUDE USING gist (
    station_id WITH =,
    tstzrange(start_time, end_time, '[)') WITH &&
  ) WHERE (booking_status IN ('held', 'confirmed', 'in_progress', 'completed'));

CREATE TABLE IF NOT EXISTS admin_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  zone_id UUID REFERENCES gaming_zones(id) ON DELETE CASCADE,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  amount_inr NUMERIC(10, 2) NOT NULL CHECK (amount_inr >= 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processed')),
  requested_by UUID REFERENCES profiles(id),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
  resolution_notes TEXT DEFAULT '',
  assigned_admin_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
