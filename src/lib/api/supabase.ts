// The connection to Supabase. Owner: Theeksha.
// PRIVATE TO src/lib/api: screens must never import this file (PRD.md, Rules for the AI).
//
// It needs two public values in a file named .env.local in the main project folder:
//   EXPO_PUBLIC_SUPABASE_URL=...
//   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
// Only the public (publishable) key ever goes in the app. Never the secret or service-role key.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { authStorage } from './auth-storage';

let client: SupabaseClient | null = null;

/** True when this phone has the Supabase settings in .env.local. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

/**
 * Returns the Supabase client, creating it the first time. It is created only when needed, so
 * the app (and all the practice data) still works for anyone who hasn't set up .env.local yet.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('Login is not set up on this phone yet. Ask Theeksha for the .env.local settings.');
  }

  client = createClient(url, key, {
    auth: {
      // Keeps people signed in between launches (on phones with expo-sqlite, on the web in the browser).
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  // Refresh the login only while the app is open, as Expo's Supabase guide recommends.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') client?.auth.startAutoRefresh();
    else client?.auth.stopAutoRefresh();
  });

  return client;
}
