-- GameSlot Multi-Tenant SaaS Database Schema (PostgreSQL / Supabase)
-- Enforce strict logical tenant isolation via zone_id and Row-Level Security (RLS)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 1. Profiles (extends Supabase auth.users or standalone user accounts)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'owner', 'customer')),
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Subscription Plans (Super Admin configurable)
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL CHECK (code IN ('standard', 'premium')),
  name TEXT NOT NULL,
  price_inr NUMERIC(10, 2) NOT NULL CHECK (price_inr >= 0),
  billing_interval TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_interval IN ('monthly', 'quarterly', 'yearly', 'custom')),
  custom_interval_days INTEGER,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Platform Settings (Global commercial & partnership configuration)
CREATE TABLE IF NOT EXISTS platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  billing_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  partnership_fee_inr NUMERIC(10, 2) NOT NULL DEFAULT 199 CHECK (partnership_fee_inr >= 0),
  partnership_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 50 CHECK (partnership_discount_pct >= 0 AND partnership_discount_pct <= 100),
  partnership_payer_model TEXT NOT NULL DEFAULT 'configurable' CHECK (partnership_payer_model IN ('owner', 'player', 'configurable')),
  default_membership_days INTEGER NOT NULL DEFAULT 30 CHECK (default_membership_days > 0),
  default_membership_usage_limit INTEGER NOT NULL DEFAULT 10 CHECK (default_membership_usage_limit > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Gaming Zones (Tenants)
CREATE TABLE IF NOT EXISTS gaming_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#6366f1',
  accent_color TEXT NOT NULL DEFAULT '#22d3ee',
  address TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  location_url TEXT DEFAULT '',
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  partnership_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gaming_zones_slug ON gaming_zones(slug);
CREATE INDEX IF NOT EXISTS idx_gaming_zones_owner ON gaming_zones(owner_id);

-- 5. Gaming Stations (PS5, Gaming PC, VR, etc.)
CREATE TABLE IF NOT EXISTS stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ps5', 'pc', 'vr', 'other')),
  specs TEXT DEFAULT '',
  hourly_rate_inr NUMERIC(10, 2) NOT NULL CHECK (hourly_rate_inr >= 0),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stations_zone ON stations(zone_id);

-- 6. Game Catalog
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('ps5', 'pc', 'vr', 'multi')),
  genre TEXT NOT NULL DEFAULT 'Action',
  cover_url TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_games_zone ON games(zone_id);

-- 7. Partnership Applications (Premium zones)
CREATE TABLE IF NOT EXISTS partnership_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  proposed_payer_model TEXT NOT NULL DEFAULT 'player' CHECK (proposed_payer_model IN ('owner', 'player')),
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partnership_apps_zone ON partnership_applications(zone_id);

-- 8. Memberships (Flexible partnership memberships)
CREATE TABLE IF NOT EXISTS memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  payer_model TEXT NOT NULL CHECK (payer_model IN ('owner', 'player')),
  fee_inr NUMERIC(10, 2) NOT NULL CHECK (fee_inr >= 0),
  discount_pct NUMERIC(5, 2) NOT NULL CHECK (discount_pct >= 0 AND discount_pct <= 100),
  eligible_station_types JSONB NOT NULL DEFAULT '["ps5","pc","vr","other"]'::jsonb,
  usage_limit INTEGER NOT NULL DEFAULT 10 CHECK (usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expiry_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'pending')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('paid', 'pending', 'waived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memberships_zone_member ON memberships(zone_id, member_id);

-- 9. Promotional Offers & Custom Discount Rules (Premium zones)
CREATE TABLE IF NOT EXISTS promos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  discount_pct NUMERIC(5, 2) NOT NULL CHECK (discount_pct >= 0 AND discount_pct <= 100),
  max_discount_inr NUMERIC(10, 2) NOT NULL DEFAULT 500 CHECK (max_discount_inr >= 0),
  eligible_station_types JSONB NOT NULL DEFAULT '["ps5","pc","vr","other"]'::jsonb,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ NOT NULL,
  usage_limit INTEGER NOT NULL DEFAULT 100 CHECK (usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, code)
);

CREATE INDEX IF NOT EXISTS idx_promos_zone ON promos(zone_id);

-- 10. Bookings (Online + Walk-in reservations)
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  station_id UUID NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  is_walk_in BOOLEAN NOT NULL DEFAULT FALSE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_hours NUMERIC(5, 2) NOT NULL CHECK (duration_hours > 0),
  base_amount_inr NUMERIC(10, 2) NOT NULL CHECK (base_amount_inr >= 0),
  discount_amount_inr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount_inr >= 0),
  final_amount_inr NUMERIC(10, 2) NOT NULL CHECK (final_amount_inr >= 0),
  advance_paid_inr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (advance_paid_inr >= 0),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid', 'refunded')),
  booking_status TEXT NOT NULL DEFAULT 'confirmed' CHECK (booking_status IN ('confirmed', 'completed', 'cancelled', 'no_show')),
  membership_id UUID REFERENCES memberships(id) ON DELETE SET NULL,
  promo_id UUID REFERENCES promos(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_bookings_zone_time ON bookings(zone_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_bookings_station_time ON bookings(station_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);

-- Prevent overlapping active bookings on the same station at the DB level
ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS no_overlapping_station_bookings;
ALTER TABLE bookings
  ADD CONSTRAINT no_overlapping_station_bookings
  EXCLUDE USING gist (
    station_id WITH =,
    tstzrange(start_time, end_time, '[)') WITH &&
  ) WHERE (booking_status IN ('confirmed', 'completed'));

-- 11. Tournaments & Registrations
CREATE TABLE IF NOT EXISTS tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  game_title TEXT NOT NULL,
  description TEXT DEFAULT '',
  announcement TEXT DEFAULT '',
  start_time TIMESTAMPTZ NOT NULL,
  entry_fee_inr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (entry_fee_inr >= 0),
  prize_pool_inr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (prize_pool_inr >= 0),
  max_participants INTEGER NOT NULL DEFAULT 16 CHECK (max_participants > 1),
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tournaments_zone ON tournaments(zone_id);

CREATE TABLE IF NOT EXISTS tournament_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  player_name TEXT NOT NULL,
  player_phone TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'waived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tournament_id, player_phone)
);

-- 12. Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES gaming_zones(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES memberships(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('booking_advance', 'booking_settlement', 'membership_fee', 'tournament_entry', 'refund')),
  amount_inr NUMERIC(10, 2) NOT NULL,
  gateway TEXT NOT NULL DEFAULT 'razorpay_test',
  gateway_ref TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'succeeded' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_zone ON transactions(zone_id);

-- 13. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES gaming_zones(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'sms')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE gaming_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE partnership_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE promos ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Helper function: current user's role
CREATE OR REPLACE FUNCTION current_user_role() RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Gaming zones: public can view approved zones; owners manage their own; super_admin manages all
CREATE POLICY zones_public_read ON gaming_zones FOR SELECT
  USING (status = 'approved' OR owner_id = auth.uid() OR current_user_role() = 'super_admin');

CREATE POLICY zones_owner_update ON gaming_zones FOR UPDATE
  USING (owner_id = auth.uid() OR current_user_role() = 'super_admin');

-- Tenant-scoped tables: stations, games, tournaments, promos (public read for approved zones, owner write for own zone)
CREATE POLICY stations_read ON stations FOR SELECT
  USING (EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND (z.status = 'approved' OR z.owner_id = auth.uid() OR current_user_role() = 'super_admin')));
CREATE POLICY stations_owner_write ON stations FOR ALL
  USING (EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR current_user_role() = 'super_admin')));

CREATE POLICY games_read ON games FOR SELECT
  USING (EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND (z.status = 'approved' OR z.owner_id = auth.uid() OR current_user_role() = 'super_admin')));
CREATE POLICY games_owner_write ON games FOR ALL
  USING (EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR current_user_role() = 'super_admin')));

-- Bookings: customers see own bookings; owners see only their zone's bookings; super_admin sees all
CREATE POLICY bookings_tenant_read ON bookings FOR SELECT
  USING (
    customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND z.owner_id = auth.uid())
    OR current_user_role() = 'super_admin'
  );
CREATE POLICY bookings_tenant_write ON bookings FOR ALL
  USING (
    customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND z.owner_id = auth.uid())
    OR current_user_role() = 'super_admin'
  );

-- Memberships: member sees own; owner sees own zone's memberships
CREATE POLICY memberships_tenant_read ON memberships FOR SELECT
  USING (
    member_id = auth.uid()
    OR EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND z.owner_id = auth.uid())
    OR current_user_role() = 'super_admin'
  );

-- Transactions: owner sees own zone's transactions; customer sees own
CREATE POLICY transactions_tenant_read ON transactions FOR SELECT
  USING (
    customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM gaming_zones z WHERE z.id = zone_id AND z.owner_id = auth.uid())
    OR current_user_role() = 'super_admin'
  );

-- Seed default plans and global platform settings
INSERT INTO subscription_plans (code, name, price_inr, billing_interval, features)
VALUES
  ('standard', 'Standard', 499, 'monthly', '["Customized gaming-zone website","Online slot booking","Gaming station availability","Game catalog","Hourly pricing","Walk-in reservations","Advance payment support","Booking history","Customer accounts","Tournament management","Tournament announcements","Entry-fee information","Tournament prize information","Booking notifications","Daily revenue dashboard","Owner administration panel"]'::jsonb),
  ('premium', 'Premium', 699, 'monthly', '["Everything in Standard","Partnership management","Partnership application and approval","Customer membership features","Membership-based discounts","Special promotional offers","Partnership performance dashboard","Customizable discount rules"]'::jsonb)
ON CONFLICT (code) DO NOTHING;

INSERT INTO platform_settings (id, billing_enabled, partnership_fee_inr, partnership_discount_pct, partnership_payer_model)
VALUES ('global', FALSE, 199, 50, 'configurable')
ON CONFLICT (id) DO NOTHING;
