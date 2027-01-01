import "react-native-url-polyfill/auto";

import AsyncStorage from "./storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL || "https://sdfvialxrfzeldstlwfy.supabase.co";

const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_c_XY1bp5K67R7XTMl3d-fA_HKdR8X4m";

const supabaseStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: supabaseStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Web only: let email confirmation / password-reset / invite links
    // establish a session from the URL. Native keeps the previous
    // behaviour; the window guard keeps static rendering in Node safe.
    // The matching redirect URLs still have to be allow-listed in
    // Supabase Auth settings (see docs/WEB_AND_ANDROID_NEXT.md).
    detectSessionInUrl: Platform.OS === "web" && typeof window !== "undefined",
  },
});