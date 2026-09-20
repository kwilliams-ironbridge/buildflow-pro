import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// LAUNCH-CRASH FIX (build 22).
// These were read with a non-null assertion and handed straight to
// createClient at MODULE SCOPE. .env is gitignored and eas.json carries no
// env block, so on an EAS production build both are undefined and
// createClient throws "supabaseUrl is required." during import. utils/api.ts
// imports this file and the home tab imports utils/api, so the throw happened
// on launch and killed the process before anything could report it.
//
// Now: never throw at import. Fall back to a syntactically valid placeholder
// so the module loads, and export a flag so callers can degrade instead of
// blowing up. Supabase calls made against the placeholder fail as normal
// network errors, which is recoverable; an import-time throw is not.
const ENV_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ENV_SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured =
  typeof ENV_SUPABASE_URL === 'string' &&
  ENV_SUPABASE_URL.length > 0 &&
  typeof ENV_SUPABASE_ANON_KEY === 'string' &&
  ENV_SUPABASE_ANON_KEY.length > 0;

const supabaseUrl = isSupabaseConfigured
  ? (ENV_SUPABASE_URL as string)
  : 'https://placeholder.supabase.co';
const supabaseAnonKey = isSupabaseConfigured
  ? (ENV_SUPABASE_ANON_KEY as string)
  : 'placeholder-anon-key';

// Custom storage adapter for Expo — uses expo-secure-store instead of AsyncStorage.
// AsyncStorage requires a native module that's unavailable in standard Expo Go,
// causing "Native module is null" errors. SecureStore works reliably in all environments.
const expoSecureStorage = {
  getItem: async (key: string) => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Silently ignore errors in web/test environments where SecureStore may not work
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Silently ignore errors in web/test environments where SecureStore may not work
    }
  },
};

// Use SecureStore storage for native, but fall back to a no-op for web where it's not available
const storage = Platform.OS === 'web'
  ? undefined // Supabase will use its default in-memory storage for web
  : expoSecureStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
