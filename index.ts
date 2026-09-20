// Development-only console capture. It no-ops in release builds;
// see utils/errorLogger.ts.
import './utils/errorLogger';

// Polyfills (must load before any libraries that might require AsyncStorage)
import './utils/polyfills/asyncStorage';
import './utils/polyfills/alert';

import 'expo-router/entry';
