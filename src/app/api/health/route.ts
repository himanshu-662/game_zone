import { NextResponse } from 'next/server';
import { hydrateDbFromSupabase } from '@/lib/db/store';
import { checkSupabaseHealth, isSupabaseConfigured } from '@/lib/db/supabase';

export async function GET() {
  const supabase = await checkSupabaseHealth();
  const db = await hydrateDbFromSupabase();

  const persistenceMode = isSupabaseConfigured()
    ? 'supabase'
    : process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
      ? 'ephemeral-tmp'
      : 'local-json';

  return NextResponse.json({
    ok: !supabase.configured || supabase.connected,
    persistenceMode,
    supabase,
    counts: {
      zones: db.gamingZones.length,
      stations: db.stations.length,
      games: db.games.length,
      profiles: db.profiles.length,
    },
  });
}
