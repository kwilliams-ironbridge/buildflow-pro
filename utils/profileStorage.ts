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

export const DEFAULT_PROFILE: ProfileData = {
  fullName: "Alex Johnson",
  businessName: "Johnson Contracting",
  role: "General Contractor",
  email: "alex@johnsoncontracting.com",
  phone: "(555) 012-3456",
};

export async function getProfile(): Promise<ProfileData> {
  try {
    let raw: string | null = null;
    if (Platform.OS === "web") {
      raw = localStorage.getItem(PROFILE_KEY);
    } else {
      raw = await SecureStore.getItemAsync(PROFILE_KEY);
    }
    if (!raw) return { ...DEFAULT_PROFILE };
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PROFILE };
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
