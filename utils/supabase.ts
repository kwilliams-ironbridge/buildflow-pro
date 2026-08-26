import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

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
