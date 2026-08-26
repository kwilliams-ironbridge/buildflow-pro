// Uses expo-secure-store which is compatible with standard Expo Go, web, and production builds.
// DO NOT replace with @react-native-async-storage/async-storage — it requires a native/dev build
// and will crash with "Native module is null" in standard Expo Go.
import Constants from "expo-constants";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Scoped per project so different apps on the same Expo Go device don't share onboarding state
let _PROJECT_SCOPE = "app";
try {
  _PROJECT_SCOPE = Constants.expoConfig?.extra?.nativelyProjectId || Constants.expoConfig?.slug || "app";
  console.log('[onboardingStorage] _PROJECT_SCOPE initialized:', _PROJECT_SCOPE);
} catch (error) {
  console.error('[onboardingStorage] Error accessing Constants.expoConfig:', error);
}

const ONBOARDING_KEY = `onboarding_complete_${_PROJECT_SCOPE}`;

export async function isOnboardingComplete(): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      return localStorage.getItem(ONBOARDING_KEY) === "true";
    }
    console.log('[onboardingStorage] Attempting SecureStore.getItemAsync with key:', ONBOARDING_KEY);
    const value = await SecureStore.getItemAsync(ONBOARDING_KEY);
    console.log('[onboardingStorage] SecureStore.getItemAsync returned:', value);
    return value === "true";
  } catch (error) {
    console.error('[onboardingStorage] Error in isOnboardingComplete:', error);
    return false;
  }
}

export async function completeOnboarding(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      localStorage.setItem(ONBOARDING_KEY, "true");
      console.log('[onboardingStorage] Onboarding completed (web)');
      return;
    }
    console.log('[onboardingStorage] Attempting SecureStore.setItemAsync with key:', ONBOARDING_KEY);
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
    console.log('[onboardingStorage] Onboarding completed (iOS)');
  } catch (error) {
    console.error('[onboardingStorage] Error in completeOnboarding:', error);
    throw error;
  }
}

export async function resetOnboarding(): Promise<void> {
  if (Platform.OS === "web") {
    localStorage.removeItem(ONBOARDING_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(ONBOARDING_KEY);
}

/**
 * Permanently deletes all locally persisted user data.
 * Called as part of the account deletion flow — clears onboarding state
 * and any other keys stored under this project's scope.
 */
export async function clearAllUserData(): Promise<void> {
  if (Platform.OS === "web") {
    // Clear all scoped keys from localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.includes(_PROJECT_SCOPE)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    return;
  }
  await SecureStore.deleteItemAsync(ONBOARDING_KEY);
}
