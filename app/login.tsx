import { router } from "expo-router";
import React, { useState } from "react";

import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { friendlyError, isValidEmail } from "./errors";
import { supabase } from "./supabase";
import { showAlert } from "./utils/dialog";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [busy, setBusy] = useState(false);

  const login = async () => {
    if (!isValidEmail(email) || !password) {
      showAlert("Error", "Please enter a valid email and your password.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        showAlert("Login Error", friendlyError(error, "Login failed. Check email and password."));
        return;
      }
      router.replace("/(tabs)/dashboard");
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    if (!isValidEmail(email)) {
      showAlert("Error", "Enter your email above first, then tap Forgot password.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) {
        showAlert("Error", friendlyError(error, "Could not send reset email."));
        return;
      }
      showAlert("Check your email", "If this email has an account, a password reset link is on its way.");
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    if (!isValidEmail(email) || password.length < 8) {
      showAlert("Error", "Please enter a valid email and a password of at least 8 characters.");
      return;
    }
    if (!companyName.trim()) {
      showAlert("Error", "Please enter your company name.");
      return;
    }

    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      // Step 1: Register. If email confirmation is enabled in Supabase,
      // signUp returns no session: the company must then be created on
      // first confirmed login (see docs/PRODUCTION_CHECKLIST.md), so say
      // that honestly instead of failing with a confusing login error.
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });
      if (signUpError) {
        showAlert("Register Error", friendlyError(signUpError, "Registration failed."));
        return;
      }
      let user = signUpData.session?.user ?? null;
      if (!user) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (loginError || !loginData.user) {
          showAlert(
            "Confirm your email",
            "We sent a confirmation link to your email. Confirm it, then log in and create your company."
          );
          setIsRegistering(false);
          return;
        }
        user = loginData.user;
      }

      // Step 2: Company creation is idempotent — retrying after a
      // half-finished registration reuses the existing membership/company
      // instead of creating duplicates or orphan companies.
      const { data: existingMember } = await supabase
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (!existingMember?.company_id) {
        const { data: owned } = await supabase
          .from("companies")
          .select("id")
          .eq("owner_id", user.id)
          .limit(1)
          .maybeSingle();
        let companyId = owned?.id as string | undefined;
        if (!companyId) {
          const { data: company, error: companyError } = await supabase
            .from("companies")
            .insert({ name: companyName.trim(), owner_id: user.id })
            .select("id")
            .single();
          if (companyError || !company) {
            showAlert("Company Error", friendlyError(companyError, "Company could not be created."));
            return;
          }
          companyId = company.id;
        }
        const { error: memberError } = await supabase.from("company_members").insert({
          company_id: companyId,
          user_id: user.id,
          role: "manager",
        });
        if (memberError) {
          showAlert("Company Error", friendlyError(memberError, "Company membership could not be created."));
          return;
        }
      }

      showAlert("Success", `Welcome! Company "${companyName.trim()}" is ready.`);
      router.replace("/(tabs)/dashboard");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ToolSync</Text>
      <Text style={styles.subtitle}>
        {isRegistering ? "Create your account" : "Welcome back"}
      </Text>

      <TextInput
        placeholder="Email"
        placeholderTextColor="#888"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#888"
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {isRegistering && (
        <TextInput
          placeholder="Company Name (e.g. Elektro GmbH)"
          placeholderTextColor="#888"
          style={styles.input}
          value={companyName}
          onChangeText={setCompanyName}
        />
      )}

      {isRegistering ? (
        <>
          <TouchableOpacity style={styles.loginButton} onPress={register} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Please wait..." : "Create Account"}</Text>
          </TouchableOpacity>
          <Text style={styles.termsText}>By creating an account you accept the ToolSync Terms and Privacy Policy (links are published with the store listing).</Text>
          <TouchableOpacity
            style={styles.switchButton}
            onPress={() => setIsRegistering(false)}
          >
            <Text style={styles.switchText}>Already have an account? Login</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <TouchableOpacity style={styles.loginButton} onPress={login} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Please wait..." : "Login"}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => setIsRegistering(true)}
          >
            <Text style={styles.buttonText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={forgotPassword} disabled={busy}>
            <Text style={styles.skipText}>Forgot password?</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020b1f",
    padding: 24,
    justifyContent: "center",
  },
  title: {
    color: "white",
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    color: "#9ca3af",
    fontSize: 18,
    marginBottom: 30,
  },
  input: {
    backgroundColor: "#111c34",
    color: "white",
    padding: 18,
    borderRadius: 16,
    fontSize: 18,
    marginBottom: 16,
  },
  loginButton: {
    backgroundColor: "#ff6b00",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 8,
  },
  registerButton: {
    backgroundColor: "#2563eb",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 12,
  },
  switchButton: {
    marginTop: 20,
    alignItems: "center",
  },
  switchText: {
    color: "#60a5fa",
    fontSize: 16,
    fontWeight: "bold",
  },
  buttonText: {
    color: "white",
    fontSize: 19,
    fontWeight: "bold",
  },
  termsText: {
    color: "#6b7280",
    fontSize: 12,
    textAlign: "center",
    marginTop: 14,
    lineHeight: 17,
  },
  skipText: {
    color: "#9ca3af",
    fontSize: 16,
    textAlign: "center",
    marginTop: 24,
    fontWeight: "bold",
  },
});