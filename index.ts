// Initialize Newly console log capture before anything else
import './utils/errorLogger';

// Polyfills (must load before any libraries that might require AsyncStorage)
import './utils/polyfills/asyncStorage';
import './utils/polyfills/alert';

import 'expo-router/entry';
