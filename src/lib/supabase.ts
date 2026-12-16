import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { authSessionStorage } from '@/lib/session-storage';
import type { Database } from '@/types/database';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase configuration. Set EXPO_PUBLIC_SUPABASE_URL and ' +
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart ' +
      'Metro with `npx expo start -c`.'
  );
}

function createSupabaseClient(): SupabaseClient<Database> {
  return createClient<Database>(supabaseUrl!, supabasePublishableKey!, {
    auth: {
      storage: authSessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      flowType: 'pkce',
      detectSessionInUrl: false,
    },
  });
}

type AppStateSubscription = { remove: () => void };

function attachAutoRefresh(client: SupabaseClient<Database>): AppStateSubscription | null {
  if (Platform.OS === 'web') {
    return null;
  }

  return AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      client.auth.startAutoRefresh();
    } else {
      client.auth.stopAutoRefresh();
    }
  });
}

const globalForSupabase = globalThis as typeof globalThis & {
  __supabase?: SupabaseClient<Database>;
  __supabaseAppState?: AppStateSubscription;
};

function getSupabaseClient(): SupabaseClient<Database> {
  if (!globalForSupabase.__supabase) {
    globalForSupabase.__supabaseAppState?.remove();
    const client = createSupabaseClient();
    globalForSupabase.__supabase = client;
    globalForSupabase.__supabaseAppState = attachAutoRefresh(client) ?? undefined;
  }

  return globalForSupabase.__supabase;
}

export const supabase = getSupabaseClient();
