import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearInMemoryDbForTests,
  hydrateDbFromSupabase,
  mutateDbAsync,
  readDb,
} from '@/lib/db/store';
import { createSeedDatabase } from '@/lib/db/seed';
import * as supabaseModule from '@/lib/db/supabase';
import { GET as healthGet } from '@/app/api/health/route';

describe('Supabase Persistent Database Store', () => {
  beforeEach(() => {
    clearInMemoryDbForTests();
    vi.restoreAllMocks();
  });

  it('hydrates from Supabase when configured and persists mutations via mutateDbAsync', async () => {
    const seeded = createSeedDatabase();
    seeded.platformSettings.maintenanceMessage = 'Loaded from Supabase';

    vi.spyOn(supabaseModule, 'isSupabaseConfigured').mockReturnValue(true);
    const fetchSpy = vi
      .spyOn(supabaseModule, 'fetchStateFromSupabase')
      .mockResolvedValue(seeded);
    const saveSpy = vi
      .spyOn(supabaseModule, 'saveStateToSupabase')
      .mockResolvedValue();

    const hydrated = await hydrateDbFromSupabase();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(hydrated.platformSettings.maintenanceMessage).toBe('Loaded from Supabase');

    // Subsequent readDb() uses hydrated cache synchronously
    expect(readDb().platformSettings.maintenanceMessage).toBe('Loaded from Supabase');

    await mutateDbAsync((db) => {
      db.platformSettings.maintenanceMessage = 'Updated in Supabase';
    });

    expect(saveSpy).toHaveBeenCalled();
    expect(readDb().platformSettings.maintenanceMessage).toBe('Updated in Supabase');
  });

  it('reports local-json persistence mode in /api/health when Supabase env vars are unset', async () => {
    vi.spyOn(supabaseModule, 'isSupabaseConfigured').mockReturnValue(false);
    vi.spyOn(supabaseModule, 'checkSupabaseHealth').mockResolvedValue({
      configured: false,
      connected: false,
    });

    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.persistenceMode).toBe('local-json');
    expect(json.counts.zones).toBeGreaterThan(0);
  });
});
