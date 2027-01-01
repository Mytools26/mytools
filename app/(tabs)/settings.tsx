import AsyncStorage from "../storage";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";

import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useToolStore } from "../../toolStore";
import { Language, loadLanguage, setLanguage, useTranslation } from "../i18n";
import { getCurrentCompanyId } from "../company";
import { friendlyError } from "../errors";
import { supabase } from "../supabase";
import { showAlert } from "../utils/dialog";
import { downloadTextFile } from "../utils/download";

const SETTINGS_KEY = "my-tools-settings";
const STORAGE_KEY = "my-tools-storage";

const LANGUAGES = [
  { code: "en", label: "🇬🇧 English" },
  { code: "el", label: "🇬🇷 Ελληνικά" },
  { code: "de", label: "🇩🇪 Deutsch" },
];

export default function SettingsScreen() {
  const [companyName, setCompanyName] = useState("ToolSync Company");
  const [darkMode, setDarkMode] = useState(true);
  const [workerEmail, setWorkerEmail] = useState("");
  const [addingWorker, setAddingWorker] = useState(false);

  const currentLang = useToolStore((state) => state.language);
  const setStoreLang = useToolStore((state) => state.setLanguage);
  const { t } = useTranslation(); // re-renders on language change!

  useEffect(() => {
    loadSettings();
    loadLanguage().then(() => {});
  }, []);

  const loadSettings = async () => {
    const saved = await AsyncStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      setCompanyName(parsed.companyName || "ToolSync Company");
      setDarkMode(parsed.darkMode ?? true);
    }
  };

  const saveSettings = async () => {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ companyName, darkMode }));
    showAlert(t("saved"), "Settings saved successfully.");
  };

  const handleLanguageChange = async (lang: Language) => {
    await setLanguage(lang);
    setStoreLang(lang);
    showAlert("✅", lang === "el" ? "Γλώσσα άλλαξε!" : lang === "de" ? "Sprache geändert!" : "Language changed!");
  };

  const handleAddWorker = async () => {
    const email = workerEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert(t("error"), "Enter a valid worker email.");
      return;
    }
    setAddingWorker(true);
    try {
      // Server-side invite: supabase/functions/invite-worker verifies the
      // caller is a company manager, then invites/adds the worker.
      const { data: { user } } = await supabase.auth.getUser();
      const companyId = user ? await getCurrentCompanyId(user.id) : null;
      const { data, error } = await supabase.functions.invoke("invite-worker", {
        body: { email, companyId },
      });
      if (error) {
        showAlert(
          "Worker invite not ready",
          "The invite backend is not available yet. Deploy the invite-worker Edge Function, then try again."
        );
        return;
      }
      if (data?.status === "already_member") {
        showAlert(t("success"), `${email} is already in your company.`);
      } else if (data?.status === "added_existing_user") {
        showAlert(t("success"), `${email} was added to your company as worker.`);
      } else {
        showAlert(t("success"), `Invite sent to ${email}.`);
      }
      setWorkerEmail("");
    } catch (e) {
      showAlert(t("error"), "Something went wrong.");
    } finally {
      setAddingWorker(false);
    }
  };

  const handleLogout = async () => {
    showAlert(t("logout"), "Are you sure you want to logout?", [
      { text: t("cancel"), style: "cancel" },
      { text: t("logout"), style: "destructive", onPress: async () => { await supabase.auth.signOut(); router.replace("/login"); } },
    ]);
  };

  const exportBackup = async () => {
    const appData = await AsyncStorage.getItem(STORAGE_KEY);
    const settingsData = await AsyncStorage.getItem(SETTINGS_KEY);
    const backup = { app: "ToolSync", version: "1.0", exportedAt: new Date().toISOString(), settings: settingsData ? JSON.parse(settingsData) : null, storage: appData ? JSON.parse(appData) : null };
    const json = JSON.stringify(backup, null, 2);
    if (!downloadTextFile("toolsync-backup.json", json, "application/json")) {
      await Share.share({ title: "ToolSync Backup", message: json });
    }
  };

  // Cloud export: the real company data (inventory + history) as JSON,
  // plus inventory as CSV for Excel. Local backup alone is not enough
  // for a paying customer who changes phone.
  const exportCloudData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { showAlert(t("error"), "Please login first."); return; }
      const companyId = await getCurrentCompanyId(user.id);
      const invQuery = supabase.from("inventory_items").select("*");
      const { data: inventory, error: invError } = companyId
        ? await invQuery.eq("company_id", companyId)
        : await invQuery.eq("user_id", user.id);
      if (invError) throw invError;
      const { data: history } = await supabase
        .from("history_logs").select("*").eq("user_id", user.id)
        .order("created_at", { ascending: false }).limit(1000);
      const rows = inventory ?? [];
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const csv = [
        "name,quantity,status,worker,location,notes",
        ...rows.map((r: any) => [r.name, r.quantity, r.status, r.worker ?? r.assigned_to ?? "", r.location ?? "", r.notes ?? ""].map(esc).join(",")),
      ].join("\n");
      const json = JSON.stringify({ app: "ToolSync", exportedAt: new Date().toISOString(), inventory: rows, history: history ?? [], inventoryCsv: csv }, null, 2);
      if (downloadTextFile("toolsync-export.json", json, "application/json")) {
        // Separate real CSV file for Excel; browser may ask to allow multiple downloads.
        window.setTimeout(() => downloadTextFile("toolsync-inventory.csv", csv, "text/csv"), 350);
      } else {
        await Share.share({ title: "ToolSync Export", message: json });
      }
    } catch (e) {
      showAlert(t("error"), friendlyError(e, "Export failed. Check your connection."));
    }
  };

  const importBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      const response = await fetch(file.uri);
      const text = await response.text();
      const parsed = JSON.parse(text);
      if (!parsed || parsed.app !== "ToolSync" || (!parsed.settings && !parsed.storage)) {
        showAlert(t("error"), "This is not a ToolSync backup file.");
        return;
      }
      if (parsed.settings) await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(parsed.settings));
      if (parsed.storage) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.storage));
      showAlert("Import Complete", "Backup restored. Restart the app.");
    } catch (error) {
      showAlert(t("error"), "Invalid backup file.");
    }
  };

  const resetApp = async () => {
    const isWeb = Platform.OS === "web";
    showAlert(
      "Reset Application",
      isWeb
        ? "This deletes ToolSync data stored in this browser, including your login session. Company data in the cloud is not deleted. Continue?"
        : "This deletes LOCAL data on this phone only. Company data in the cloud is not deleted. Continue?",
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.clear();
            showAlert("Done", isWeb ? "Browser data deleted. Please login again." : "Local app data deleted. Restart the app.");
            if (isWeb) router.replace("/login");
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{t("settings")}</Text>
      <Text style={styles.subtitle}>{t("appPreferences")}</Text>

      <View style={styles.card}>
        <Text style={styles.label}>🌍 {t("language")}</Text>
        <Text style={styles.hint}>{t("selectLanguage")}</Text>
        <View style={styles.langRow}>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity key={lang.code} style={[styles.langButton, currentLang === lang.code && styles.langButtonActive]} onPress={() => handleLanguageChange(lang.code as Language)}>
              <Text style={[styles.langButtonText, currentLang === lang.code && styles.langButtonTextActive]}>{lang.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("companyName")}</Text>
        <TextInput style={styles.input} value={companyName} onChangeText={setCompanyName} placeholder="Company name" placeholderTextColor="#888" />
        <TouchableOpacity style={styles.saveButton} onPress={saveSettings}>
          <Text style={styles.buttonText}>{t("saveSettings")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{t("darkMode")}</Text>
            <Text style={styles.hint}>Saved for the future theme system</Text>
          </View>
          <Switch value={darkMode} onValueChange={setDarkMode} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("addWorker")}</Text>
        <Text style={styles.hint}>{t("addWorkerHint")}</Text>
        <TextInput style={styles.input} value={workerEmail} onChangeText={setWorkerEmail} placeholder={t("workerEmail")} placeholderTextColor="#888" autoCapitalize="none" keyboardType="email-address" />
        <TouchableOpacity style={styles.addWorkerButton} onPress={handleAddWorker} disabled={addingWorker}>
          <Text style={styles.buttonText}>{addingWorker ? t("adding") : t("addWorkerButton")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>💳 ToolSync Plan</Text>
        <Text style={styles.hint}>Trial and pricing. Billing is not active yet — pilot companies are set up personally.</Text>
        <TouchableOpacity style={styles.exportButton} onPress={() => router.push("/paywall")}>
          <Text style={styles.buttonText}>View Plans</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("account")}</Text>
        <Text style={styles.hint}>{t("loggedIn")}</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.buttonText}>{t("logout")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("backup")}</Text>
        <Text style={styles.hint}>{t("backupHint")}</Text>
        <TouchableOpacity style={styles.exportButton} onPress={exportBackup}>
          <Text style={styles.buttonText}>{t("exportBackup")}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.importButton} onPress={exportCloudData}>
          <Text style={styles.buttonText}>Export Company Data (Cloud)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.importButton} onPress={importBackup}>
          <Text style={styles.buttonText}>{t("importBackup")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dangerCard}>
        <Text style={styles.dangerTitle}>{t("dangerZone")}</Text>
        <Text style={styles.dangerText}>{t("resetHint")}</Text>
        <TouchableOpacity style={styles.resetButton} onPress={resetApp}>
          <Text style={styles.buttonText}>{t("resetApp")}</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020b1f", padding: 16 },
  title: { color: "white", fontSize: 40, fontWeight: "bold", marginTop: 54 },
  subtitle: { color: "#9ca3af", fontSize: 16, marginBottom: 18 },
  card: { backgroundColor: "#111c34", borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#1f2937" },
  label: { color: "white", fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  hint: { color: "#9ca3af", fontSize: 13, lineHeight: 18, marginBottom: 12 },
  input: { backgroundColor: "#020b1f", borderRadius: 12, padding: 14, color: "white", fontSize: 16, borderWidth: 1, borderColor: "#374151" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  langRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  langButton: { backgroundColor: "#020b1f", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#374151", marginBottom: 8 },
  langButtonActive: { backgroundColor: "#ff6b00", borderColor: "#ff6b00" },
  langButtonText: { color: "#9ca3af", fontSize: 14, fontWeight: "bold" },
  langButtonTextActive: { color: "white" },
  saveButton: { backgroundColor: "#ff6b00", padding: 14, borderRadius: 13, alignItems: "center", marginTop: 14 },
  addWorkerButton: { backgroundColor: "#7c3aed", padding: 14, borderRadius: 13, alignItems: "center", marginTop: 14 },
  logoutButton: { backgroundColor: "#7f1d1d", padding: 14, borderRadius: 13, alignItems: "center", marginTop: 4 },
  exportButton: { backgroundColor: "#2563eb", padding: 14, borderRadius: 13, alignItems: "center", marginTop: 4 },
  importButton: { backgroundColor: "#16a34a", padding: 14, borderRadius: 13, alignItems: "center", marginTop: 10 },
  dangerCard: { backgroundColor: "#111c34", borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "#7f1d1d" },
  dangerTitle: { color: "#f87171", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  dangerText: { color: "#d1d5db", fontSize: 14, marginBottom: 14 },
  resetButton: { backgroundColor: "#7f1d1d", padding: 14, borderRadius: 13, alignItems: "center" },
  buttonText: { color: "white", fontSize: 15, fontWeight: "bold" },
});