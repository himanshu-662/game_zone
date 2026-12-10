import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DatabaseSchema } from '@/lib/types';

const STATE_TABLE = 'gameslot_state';
const PRIMARY_STATE_ID = 'primary';

function getSupabaseServerKey(): string | undefined {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = getSupabaseServerKey();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function fetchStateFromSupabase(): Promise<DatabaseSchema | null> {
  const client = createSupabaseAdminClient();
  if (!client) return null;

  const { data, error } = await client
    .from(STATE_TABLE)
    .select('payload')
    .eq('id', PRIMARY_STATE_ID)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase read failed: ${error.message}`);
  }
  if (!data?.payload) return null;
  return data.payload as DatabaseSchema;
}

export async function saveStateToSupabase(payload: DatabaseSchema): Promise<void> {
  const client = createSupabaseAdminClient();
  if (!client) return;

  const { error } = await client.from(STATE_TABLE).upsert(
    {
      id: PRIMARY_STATE_ID,
      payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    throw new Error(`Supabase write failed: ${error.message}`);
  }
}

export async function checkSupabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    const client = createSupabaseAdminClient();
    if (!client) return { configured: false, connected: false };
    const { error } = await client.from(STATE_TABLE).select('id').limit(1);
    if (error) {
      return { configured: true, connected: false, error: error.message };
    }
    return { configured: true, connected: true };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : 'Unknown Supabase error',
    };
  }
}
