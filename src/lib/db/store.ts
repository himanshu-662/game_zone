import fs from 'fs';
import path from 'path';
import type { DatabaseSchema } from '@/lib/types';
import { createSeedDatabase } from './seed';

let customDbPath: string | null = null;
let memoryOverride: DatabaseSchema | null = null;

function getDbFilePath(): string {
  if (customDbPath) return customDbPath;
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
}

export function readDb(): DatabaseSchema {
  if (memoryOverride) {
    releaseExpiredHolds(memoryOverride);
    return memoryOverride;
  }

  const filePath = getDbFilePath();
  if (!fs.existsSync(filePath)) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const seed = normalizeDb(createSeedDatabase());
    fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }

  const raw = fs.readFileSync(filePath, 'utf-8');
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

  const filePath = getDbFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export function mutateDb<T>(fn: (db: DatabaseSchema) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}
