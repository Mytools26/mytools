import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";

import { Redirect, Stack, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { supabase } from "./supabase";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState<"manager" | "worker" | null>(null);
  const segments = useSegments();

  const checkRoleAndSession = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("company_members")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

      // No membership row must not silently grant manager UI.
      setRole(data?.role === "worker" ? "worker" : data?.role === "manager" ? "manager" : null);
    } catch {
      setRole(null);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        setLoggedIn(true);
        await checkRoleAndSession(data.session.user.id);
      } else {
        setLoggedIn(false);
      }
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session) {
          setLoggedIn(true);
          await checkRoleAndSession(session.user.id);
        } else {
          setLoggedIn(false);
          setRole(null);
        }
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, backgroundColor: "#020b1f", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#ff6b00" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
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
    </ThemeProvider>
  );
}