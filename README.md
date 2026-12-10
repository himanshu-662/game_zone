# GameSlot — Multi-Tenant Gaming-Zone Booking & Management SaaS

GameSlot is a multi-tenant SaaS platform that lets gaming-zone owners launch their own customized gaming-zone website with PS5/PC/VR station booking, walk-in reservations, tournament management, advance payments, customer accounts, partnership memberships, and daily revenue analytics.

## Key Features
- **Multi-Tenant Architecture**: Logical tenant isolation via `zone_id`, `/z/[slug]` branded storefronts, server-side RBAC (`requireRole`, `requireZoneAccess`), and PostgreSQL Row-Level Security (`supabase/migrations/0001_initial_schema.sql`).
- **Configurable Subscription Packages**:
  - **Standard (₹499 default)** & **Premium (₹699 default)** with Super Admin-configurable pricing, billing intervals, and a `billing_enabled` toggle (disabled by default until commercial terms are finalized).
- **Flexible Partnership Membership (Premium Zones)**:
  - Configurable fee (₹199 default) and discount (50% default) supporting both `owner`-paid and `player`-paid models.
  - Server-authoritative discount & pricing engine (`src/lib/services/pricing.ts`) that verifies status, expiry, zone/station eligibility, and usage limits.
- **3 Role Portals**:
  - **Super Admin (`/admin`)**: Approve/reject/suspend zones, manage packages & partnership commercial rules, review partnership applications.
  - **Gaming-Zone Owner (`/owner`)**: Station & game catalog CRUD, online & walk-in booking desk, tournament management, daily revenue dashboard, and Premium partnership/promo tools.
  - **Customer / Player (`/z/[slug]` & `/account`)**: Browse zones, book slots online, join tournaments, activate memberships, and track bookings/notifications.

## Quick Start
```bash
npm install
npm test
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts (Password: `GameSlot@123`)
- **Super Admin**: `admin@gameslot.in`
- **Owner (Premium — Cyber Arena)**: `owner@cyberarena.in`
- **Owner (Standard — Pixel Den)**: `owner@pixelden.in`
- **Player / Customer**: `player@gameslot.in`

## Deployment (Vercel + Supabase)
1. Provision a Supabase project and run `supabase/migrations/0001_initial_schema.sql`.
2. Set environment variables from `.env.example` (`AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
3. Deploy with `npm run build` on Vercel.
# game_zone
