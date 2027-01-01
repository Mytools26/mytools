import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";

import { Redirect, Stack, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Text, TouchableOpacity, View } from "react-native";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTranslation } from "./i18n";
import { supabase } from "./supabase";
import { withTimeout } from "./utils/timeout";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const [checking, setChecking] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState<"manager" | "worker" | null>(null);
  const segments = useSegments();
  const mountedRef = useRef(true);
  const attemptRef = useRef(0);

  const checkRole = useCallback(async (userId: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const { data, error } = await withTimeout(
        supabase
          .from("company_members")
          .select("role")
          .eq("user_id", userId)
          .abortSignal(controller.signal)
          .maybeSingle(),
        7000
      );
      if (error) throw error;
      if (!mountedRef.current) return;
      // No membership row must not silently grant manager UI.
      setRole(data?.role === "worker" ? "worker" : data?.role === "manager" ? "manager" : null);
    } finally {
      clearTimeout(timer);
    }
  }, []);

  const loadSession = useCallback(async () => {
    const attempt = ++attemptRef.current;
    setChecking(true);
    setLoadError(false);
    try {
      const { data, error } = await withTimeout(supabase.auth.getSession(), 8000);
      if (error) throw error;
      if (!mountedRef.current || attempt !== attemptRef.current) return;
      if (data.session) {
        setLoggedIn(true);
        await checkRole(data.session.user.id);
      } else {
        setLoggedIn(false);
        setRole(null);
      }
      if (mountedRef.current && attempt === attemptRef.current) setChecking(false);
    } catch {
      // Never leave the launch spinner up forever: offer a retry instead.
      if (mountedRef.current && attempt === attemptRef.current) {
        setChecking(false);
        setLoadError(true);
      }
    }
  }, [checkRole]);

  useEffect(() => {
    mountedRef.current = true;
    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Do not await Supabase queries inside this callback: it can deadlock
      // against the auth lock and freeze the app on the launch spinner.
      // Defer the role lookup until the callback has returned.
      setTimeout(() => {
        if (!mountedRef.current) return;
        if (session) {
          setLoggedIn(true);
          checkRole(session.user.id).catch(() => {
            if (mountedRef.current) setRole(null);
          });
        } else {
          setLoggedIn(false);
          setRole(null);
        }
      }, 0);
    });

    return () => {
      mountedRef.current = false;
      listener.subscription.unsubscribe();
    };
  }, [checkRole, loadSession]);

  if (checking) {
    return (
      <View style={{ flex: 1, backgroundColor: "#020b1f", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#ff6b00" />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={{ flex: 1, backgroundColor: "#020b1f", justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ color: "white", fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: 12 }}>
          {t("startupErrorTitle")}
        </Text>
        <Text style={{ color: "#d1d5db", fontSize: 16, textAlign: "center", marginBottom: 24 }}>
          {t("startupErrorMessage")}
        </Text>
        <TouchableOpacity
          onPress={loadSession}
          style={{ backgroundColor: "#ff6b00", paddingVertical: 16, paddingHorizontal: 32, borderRadius: 16 }}
        >
          <Text style={{ color: "white", fontSize: 17, fontWeight: "bold" }}>{t("retry")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: Platform.OS === "web" ? 1100 : undefined,
          alignSelf: "center",
          backgroundColor: "#020b1f",
        }}
      >
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="add-tool" options={{ headerShown: false }} />
        <Stack.Screen name="edit-tool" options={{ headerShown: false }} />
        <Stack.Screen name="worker-view" options={{ headerShown: false }} />
        <Stack.Screen name="paywall" options={{ headerShown: false }} />
        <Stack.Screen name="jobs" options={{ headerShown: false }} />
      </Stack>

      {/* Redirect only from login/root, otherwise every navigation
          would bounce back to dashboard/login. */}
      {!loggedIn && segments[0] !== "login" ? (
        <Redirect href="/login" />
      ) : loggedIn && (!segments[0] || segments[0] === "login") ? (
        role === "worker" ? (
          <Redirect href="/worker-view" />
        ) : (
          <Redirect href="/(tabs)/dashboard" />
        )
      ) : null}

      <StatusBar style="auto" />
      </View>
    </ThemeProvider>
  );
}