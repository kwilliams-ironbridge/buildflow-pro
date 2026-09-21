import Constants from "expo-constants";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const _PROJECT_SCOPE =
  Constants.expoConfig?.extra?.nativelyProjectId ||
  Constants.expoConfig?.slug ||
  "app";
const PROFILE_KEY = `profile_data_${_PROJECT_SCOPE}`;

export interface ProfileData {
  fullName: string;
  businessName: string;
  role: string;
  email: string;
  phone: string;
}

// An unfilled profile is EMPTY, not a fake contractor. Never merge sample
// data underneath a real user's profile: a blank field means "not filled in
// yet", and the UI should say so rather than inventing a name.
export const EMPTY_PROFILE: ProfileData = {
  fullName: "",
  businessName: "",
  role: "",
  email: "",
  phone: "",
};

/** Sample data for previews and screenshots ONLY. Never a fallback. */
export const SAMPLE_PROFILE: ProfileData = {
  fullName: "Alex Johnson",
  businessName: "Johnson Contracting",
  role: "General Contractor",
  email: "alex@johnsoncontracting.com",
  phone: "(555) 012-3456",
};

/** True once the user has given us anything at all to show. */
export function hasProfile(p: ProfileData): boolean {
  return Boolean(p.fullName.trim() || p.businessName.trim());
}

/** What to show wherever the user's name appears. Never a fake name. */
export function displayName(p: ProfileData): string {
  return p.businessName.trim() || p.fullName.trim() || "Set up your profile";
}

/**
 * Just the first name, for the Home greeting. Falls back to the business
 * name, then to a neutral word. Never a sample name: the greeting used to
 * be the literal string "Alex", so a real user was greeted by a stranger.
 */
export function greetingName(p: ProfileData): string {
  const first = p.fullName.trim().split(/\s+/)[0];
  if (first) return first;
  const biz = p.businessName.trim();
  if (biz) return biz;
  return "there";
}

export async function getProfile(): Promise<ProfileData> {
  try {
    let raw: string | null = null;
    if (Platform.OS === "web") {
      raw = localStorage.getItem(PROFILE_KEY);
    } else {
      raw = await SecureStore.getItemAsync(PROFILE_KEY);
    }
    if (!raw) return { ...EMPTY_PROFILE };
    const saved = JSON.parse(raw) as Partial<ProfileData>;
    // EMPTY_PROFILE underneath guarantees every key exists as a string,
    // so callers never hit undefined. It does NOT reintroduce sample data.
    return { ...EMPTY_PROFILE, ...saved };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

/**
 * Erases the saved profile.
 *
 * "Delete Everything" used to leave this behind: it wiped the business records
 * and the onboarding flag, but the name, business name, role, email and phone
 * stayed in the keychain. The user wiped the app, came back, and was still
 * greeted by their own initials on a screen that was supposed to be blank.
 */
export async function clearProfile(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      localStorage.removeItem(PROFILE_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(PROFILE_KEY);
  } catch {
    // A missing key is not an error. Nothing left to clear either way.
  }
}

export async function saveProfile(data: ProfileData): Promise<void> {
  const raw = JSON.stringify(data);
  if (Platform.OS === "web") {
    localStorage.setItem(PROFILE_KEY, raw);
    return;
  }
  await SecureStore.setItemAsync(PROFILE_KEY, raw);
}
