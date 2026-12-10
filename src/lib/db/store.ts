import fs from 'fs';
import os from 'os';
import path from 'path';
import type { DatabaseSchema } from '@/lib/types';
import { createSeedDatabase } from './seed';
import {
  fetchStateFromSupabase,
  isSupabaseConfigured,
  saveStateToSupabase,
} from './supabase';

let customDbPath: string | null = null;
let memoryOverride: DatabaseSchema | null = null;
let supabaseCache: DatabaseSchema | null = null;
let supabaseHydrated = false;

function getDbFilePath(): string {
  if (customDbPath) return customDbPath;
  if (process.env.GAMESLOT_DB_PATH) return process.env.GAMESLOT_DB_PATH;
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'gameslot-db.json');
  }
  return path.join(process.cwd(), '.data', 'gameslot-db.json');
}

/**
 * Releases expired temporary slot holds so abandoned checkouts never block slots.
 */
export function releaseExpiredHolds(db: DatabaseSchema, now = new Date()): boolean {
  let changed = false;
  const nowMs = now.getTime();
  for (const b of db.bookings) {
    if (b.bookingStatus === 'held' && b.holdExpiresAt) {
      if (new Date(b.holdExpiresAt).getTime() <= nowMs) {
        b.bookingStatus = 'expired';
        changed = true;
      }
    }
  }
  return changed;
}

function normalizeDb(db: DatabaseSchema): DatabaseSchema {
  db.adminInvitations ??= [];
  db.loginChallenges ??= [];
  db.refundRequests ??= [];
  db.complaints ??= [];
  db.auditLogs ??= [];
  db.processedWebhookIds ??= [];
  db.platformSettings.holdTtlMinutes ??= 5;
  db.platformSettings.maxAdvanceDays ??= 30;
  db.platformSettings.cancellationCutoffHours ??= 2;
  db.platformSettings.refundPctBeforeCutoff ??= 80;
  db.platformSettings.maxPlayersPerStation ??= 4;
  db.platformSettings.multiplayerSurchargePct ??= 25;
  db.platformSettings.emergencyMaintenanceMode ??= false;
  db.platformSettings.maintenanceMessage ??= '';

  for (const p of db.profiles) {
    p.permissions ??= [];
    p.isSuspended ??= false;
    p.knownDevices ??= [];
    if ((p.role as string) === 'owner') {
      p.role = 'admin';
    }
  }
  for (const z of db.gamingZones) {
    z.openTime ??= '09:00';
    z.closeTime ??= '23:00';
  }
  for (const s of db.stations) {
    s.maxPlayers ??= 4;
  }
  for (const b of db.bookings) {
    b.playerCount ??= 1;
    b.paymentMethod ??= 'upi';
    b.holdExpiresAt ??= null;
    b.qrToken ??= b.bookingStatus === 'confirmed' ? `GZ-${b.id.toUpperCase()}` : null;
    b.qrVerifiedAt ??= null;
    b.sessionStartedAt ??= null;
    b.sessionEndsAt ??= null;
  }
  return db;
}

/**
 * Used by automated tests to isolate test runs in memory without touching .data/gameslot-db.json.
 */
export function useInMemoryDbForTests(seed?: DatabaseSchema): void {
  memoryOverride = normalizeDb(seed ? structuredClone(seed) : createSeedDatabase());
}

export function clearInMemoryDbForTests(): void {
  memoryOverride = null;
  customDbPath = null;
  supabaseCache = null;
  supabaseHydrated = false;
}

/**
 * Hydrates in-memory cache from Supabase PostgreSQL when configured.
 * Safe no-op in tests or local JSON mode.
 */
export async function hydrateDbFromSupabase(): Promise<DatabaseSchema> {
  if (memoryOverride) {
    releaseExpiredHolds(memoryOverride);
    return memoryOverride;
  }
  if (!isSupabaseConfigured()) {
    return readDb();
  }
  if (supabaseHydrated && supabaseCache) {
    if (releaseExpiredHolds(supabaseCache)) {
      await saveStateToSupabase(supabaseCache).catch(() => undefined);
    }
    return supabaseCache;
  }

  const remote = await fetchStateFromSupabase().catch(() => null);
  if (remote) {
    supabaseCache = normalizeDb(remote);
    if (releaseExpiredHolds(supabaseCache)) {
      await saveStateToSupabase(supabaseCache).catch(() => undefined);
    }
    supabaseHydrated = true;
    return supabaseCache;
  }

  const seed = normalizeDb(createSeedDatabase());
  supabaseCache = seed;
  supabaseHydrated = true;
  await saveStateToSupabase(seed).catch(() => undefined);
  return seed;
}

export function readDb(): DatabaseSchema {
  if (memoryOverride) {
    releaseExpiredHolds(memoryOverride);
    return memoryOverride;
  }

  if (isSupabaseConfigured() && supabaseCache) {
    if (releaseExpiredHolds(supabaseCache)) {
      void saveStateToSupabase(supabaseCache).catch(() => undefined);
    }
    return supabaseCache;
  }

  const filePath = getDbFilePath();
  if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    const seed = normalizeDb(createSeedDatabase());
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
        fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
      }
      fs.writeFileSync(/*turbopackIgnore: true*/ filePath, JSON.stringify(seed, null, 2), 'utf-8');
    } catch {
      // Read-only filesystem fallback: keep seeded state in memory
      memoryOverride = seed;
    }
    return seed;
  }

  const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, 'utf-8');
  const parsed = normalizeDb(JSON.parse(raw) as DatabaseSchema);
  if (releaseExpiredHolds(parsed)) {
    writeDb(parsed);
  }
  return parsed;
}

export function writeDb(data: DatabaseSchema): void {
  if (memoryOverride) {
    memoryOverride = data;
    return;
  }

  if (isSupabaseConfigured()) {
    supabaseCache = data;
    supabaseHydrated = true;
    void saveStateToSupabase(data).catch(() => undefined);
    return;
  }

  const filePath = getDbFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
    }
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(/*turbopackIgnore: true*/ tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(/*turbopackIgnore: true*/ tmpPath, filePath);
  } catch {
    memoryOverride = data;
  }
}

export function mutateDb<T>(fn: (db: DatabaseSchema) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}

export async function mutateDbAsync<T>(fn: (db: DatabaseSchema) => T): Promise<T> {
  const db = await hydrateDbFromSupabase();
  const result = fn(db);
  if (!memoryOverride && isSupabaseConfigured()) {
    supabaseCache = db;
    supabaseHydrated = true;
    await saveStateToSupabase(db);
  } else {
    writeDb(db);
  }
  return result;
}
