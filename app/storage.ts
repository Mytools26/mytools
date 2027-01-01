import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// AsyncStorage's web implementation reads `window.localStorage`, which
// does not exist while Expo Router statically renders routes in Node.
// Without this guard `expo export --platform web` crashes with
// "ReferenceError: window is not defined" (via the Supabase auth
// storage adapter and the persisted Zustand store). On native, and in
// a real browser, behaviour is unchanged: values persist in
// AsyncStorage / localStorage exactly as before.
const isServerRender = Platform.OS === "web" && typeof window === "undefined";

const storage = {
  getItem: async (key: string): Promise<string | null> =>
    isServerRender ? null : AsyncStorage.getItem(key),
  setItem: async (key: string, value: string): Promise<void> => {
    if (!isServerRender) await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (!isServerRender) await AsyncStorage.removeItem(key);
  },
  clear: async (): Promise<void> => {
    if (!isServerRender) await AsyncStorage.clear();
  },
};

export default storage;
