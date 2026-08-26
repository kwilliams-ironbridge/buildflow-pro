// Mock AsyncStorage for Expo Go compatibility
// In Expo Go, AsyncStorage requires a native module that isn't available.
// This polyfill provides a no-op implementation so Supabase's auth-js doesn't crash.

const mockAsyncStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
  multiGet: async () => [],
  multiSet: async () => undefined,
  multiRemove: async () => undefined,
  clear: async () => undefined,
  getAllKeys: async () => [],
  flushGetRequests: async () => undefined,
};

// Register the mock in the global module cache before Supabase tries to load AsyncStorage
if (typeof global !== 'undefined' && !global.__asyncStorageMocked) {
  global.__asyncStorageMocked = true;

  // Try to mock the require cache if available (Node/Expo environment)
  if (typeof require !== 'undefined' && require.cache) {
    const asyncStoragePath = '@react-native-async-storage/async-storage';
    if (require.cache[asyncStoragePath]) {
      delete require.cache[asyncStoragePath];
    }
  }
}

export default mockAsyncStorage;
