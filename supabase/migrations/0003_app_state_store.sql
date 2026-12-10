-- Persistent state store for GameZone multi-tenant SaaS on serverless deployments (Vercel + Supabase)
create table if not exists public.gameslot_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.gameslot_state enable row level security;

-- Only service_role (server-side API routes) should read/write full platform state
drop policy if exists "Service role full access on gameslot_state" on public.gameslot_state;
create policy "Service role full access on gameslot_state"
  on public.gameslot_state
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
