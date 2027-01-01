import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";

import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useToolStore } from "../toolStore";
import { useTranslation } from "./i18n";
import { supabase } from "./supabase";
import { showAlert } from "./utils/dialog";
import { isTimeoutError, withTimeout } from "./utils/timeout";

const getToolEmoji = (toolName: string) => {
  const name = String(toolName || "").toLowerCase();

  if (name.includes("thermal") || name.includes("camera") || name.includes("diagnostic")) return "📷";
  if (name.includes("voltage") || name.includes("tester") || name.includes("meter") || name.includes("tracer")) return "📟";
  if (name.includes("chainsaw") || name.includes("hedge") || name.includes("blower")) return "🌿";
  if (name.includes("welding") || name.includes("plasma")) return "🔥";
  if (name.includes("mixer") || name.includes("compactor") || name.includes("generator") || name.includes("compressor")) return "🏗️";
  if (name.includes("drill")) return "🛠️";
  if (name.includes("screwdriver")) return "🪛";
  if (name.includes("battery")) return "🔋";
  if (name.includes("grinder")) return "⚙️";
  if (name.includes("saw")) return "🪚";
  if (name.includes("ladder")) return "🪜";
  if (name.includes("light") || name.includes("laser")) return "💡";
  if (name.includes("wrench")) return "🔧";
  if (name.includes("pliers") || name.includes("crimping") || name.includes("press")) return "🗜️";
  if (name.includes("hammer")) return "🔨";

  return "🔧";
};

const isNoToolDetected = (tool: any) =>
  String(tool?.name || "").trim().toLowerCase() === "no tool detected" ||
  String(tool?.keyword || "").trim().toLowerCase() === "none";

const safeJsonParse = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;

    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
};

const normalizeDetectedTool = (parsed: any) => {
  let normalizedName = String(parsed.name || "Unknown Tool").trim();
  let normalizedCategory = String(parsed.category || "General");
  let normalizedKeyword = String(parsed.keyword || "").toLowerCase().trim();
  let normalizedIcon = parsed.icon || getToolEmoji(normalizedName);
  let normalizedConfidence = ["high", "medium", "low"].includes(parsed.confidence)
    ? parsed.confidence
    : "low";

  if (isNoToolDetected(parsed)) {
    return {
      name: "No Tool Detected",
      category: "General",
      keyword: "none",
      icon: "🔧",
      confidence: "low",
    };
  }

  const rawText = `${normalizedName} ${normalizedCategory} ${normalizedKeyword}`.toLowerCase();

  // Specialist tools first, so generic substring rules below do not collapse
  // e.g. an insulation tester into a voltage tester or a rotary hammer into
  // a plain hammer.
  const specialistRules: [string[], string, string, string][] = [
    [["insulation tester"], "Insulation Tester", "MeasuringTools", "insulation"],
    [["cable tracer", "wire tracer"], "Cable Tracer", "DiagnosticEquipment", "tracer"],
    [["thermal camera", "thermal imager"], "Thermal Camera", "DiagnosticEquipment", "thermal"],
    [["crimping"], "Crimping Tool", "CableTools", "crimping"],
    [["drain camera", "inspection camera"], "Drain Camera", "DrainageTools", "drain"],
    [["manifold gauge", "refrigerant manifold"], "Refrigerant Manifold Gauge", "RefrigerationTools", "manifold"],
    [["vacuum pump"], "Vacuum Pump", "RefrigerationTools", "vacuum"],
    [["recovery machine"], "Recovery Machine", "RefrigerationTools", "recovery"],
    [["press tool", "pressing tool"], "Press Tool", "PipeWorkingTools", "press"],
    [["pipe cutter"], "Pipe Cutter", "PipeCuttingTools", "pipe"],
    [["nail gun"], "Nail Gun", "PowerTools", "nail"],
    [["biscuit joiner"], "Biscuit Joiner", "PowerTools", "biscuit"],
    [["drywall screw gun"], "Drywall Screw Gun", "PowerTools", "drywall"],
    [["tile cutter"], "Tile Cutter", "HandTools", "tile"],
    [["plasma cutter"], "Plasma Cutter", "WeldingMachines", "plasma"],
    [["welding inverter", "welder"], "Welding Inverter", "WeldingMachines", "welding"],
    [["chainsaw", "chain saw"], "Chainsaw", "GroundsEquipment", "chainsaw"],
    [["hedge trimmer"], "Hedge Trimmer", "GroundsEquipment", "hedge"],
    [["leaf blower"], "Leaf Blower", "GroundsEquipment", "blower"],
    [["laser level"], "Laser Level", "MeasuringTools", "laser"],
    [["rotary hammer"], "Rotary Hammer", "DrillingTools", "rotary"],
    [["core drill"], "Core Drill", "DrillingTools", "core"],
    [["concrete mixer"], "Concrete Mixer", "MixingEquipment", "mixer"],
    [["plate compactor", "compactor"], "Plate Compactor", "ConcreteTools", "compactor"],
    [["generator"], "Generator", "PowerTools", "generator"],
    [["compressor"], "Compressor", "PowerTools", "compressor"],
    [["torque wrench"], "Torque Wrench", "HandTools", "torque"],
    [["impact wrench"], "Impact Wrench", "PowerTools", "impact"],
    [["diagnostic scanner", "obd scanner"], "Diagnostic Scanner", "DiagnosticEquipment", "diagnostic"],
    [["router"], "Router", "Routers", "router"],
    [["planer"], "Planer", "ChiselsPlanes", "planer"],
  ];

  for (const [needles, name, category, keyword] of specialistRules) {
    if (needles.some((needle) => rawText.includes(needle))) {
      return {
        name,
        category,
        keyword,
        icon: getToolEmoji(name),
        confidence: normalizedConfidence,
      };
    }
  }

  if (
    rawText.includes("voltage tester") ||
    rawText.includes("phase tester") ||
    rawText.includes("electrical tester") ||
    rawText.includes("neon tester") ||
    rawText.includes("test screwdriver")
  ) {
    normalizedName = "Voltage Tester";
    normalizedCategory = "MeasuringTools";
    normalizedKeyword = "tester";
    normalizedIcon = "📟";
    normalizedConfidence = normalizedConfidence === "high" ? "high" : "medium";
  } else if (rawText.includes("screwdriver")) {
    normalizedName = "Screwdriver";
    normalizedCategory = "Screwdrivers";
    normalizedKeyword = "screwdriver";
    normalizedIcon = "🪛";
  } else if (rawText.includes("drill")) {
    normalizedName = "Drill";
    normalizedCategory = "PowerTools";
    normalizedKeyword = "drill";
    normalizedIcon = "🛠️";
  } else if (rawText.includes("pliers")) {
    normalizedName = "Pliers";
    normalizedCategory = "HandTools";
    normalizedKeyword = "pliers";
    normalizedIcon = "🗜️";
  } else if (rawText.includes("wrench")) {
    normalizedName = "Wrench";
    normalizedCategory = "HandTools";
    normalizedKeyword = "wrench";
    normalizedIcon = "🔧";
  } else if (rawText.includes("hammer")) {
    normalizedName = "Hammer";
    normalizedCategory = "HandTools";
    normalizedKeyword = "hammer";
    normalizedIcon = "🔨";
  }

  if (!normalizedKeyword) {
    normalizedKeyword = normalizedName.toLowerCase().split(/\s+/)[0] || "tool";
  }

  return {
    name: normalizedName,
    category: normalizedCategory,
    keyword: normalizedKeyword,
    icon: normalizedIcon,
    confidence: normalizedConfidence,
  };
};

export default function ScanScreen() {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scansRemaining, setScansRemaining] = useState<number | null>(null);
  const [scannerPlan, setScannerPlan] = useState<string | null>(null);
  // Denis (creator/owner) is unlimited: backend returns plan 'owner',
  // remaining -1. Owner must never see a countdown or a locked scanner.
  const isOwnerUnlimited = scannerPlan === "owner" || scansRemaining === -1;
  const scannerLocked = !isOwnerUnlimited && scansRemaining === 0;
  const applyUsage = (usage: any) => {
    if (typeof usage?.plan === "string") setScannerPlan(usage.plan);
    if (typeof usage?.remaining === "number") setScansRemaining(usage.remaining);
  };
  const cameraRef = useRef<any>(null);
  const tools = useToolStore((state) => state.tools || []);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [aiResponse, setAiResponse] = useState("");
  const [workerName, setWorkerName] = useState("");

  const matchingTools = useMemo(() => {
    if (!result || isNoToolDetected(result)) return [];
    if (!result?.keyword && !result?.name) return [];

    const keyword = String(result.keyword || "").toLowerCase().trim();
    const name = String(result.name || "").toLowerCase().trim();

    return tools.filter((tool) => {
      const toolName = String(tool.name || "").toLowerCase();
      const toolCategory = String(tool.category || "").toLowerCase();
      const toolImage = String(tool.image || "").toLowerCase();

      return (
        (keyword && toolName.includes(keyword)) ||
        (keyword && toolCategory.includes(keyword)) ||
        (keyword && toolImage.includes(keyword)) ||
        (name && toolName.includes(name))
      );
    });
  }, [result, tools]);

  const firstMatch = matchingTools[0];


  const scanImage = async (imageBase64: string, mediaType = "image/jpeg") => {
    try {
      setLoading(true);
      setResult(null);
      setAiResponse("");

      // SECURITY: the Anthropic key must never ship in the app. The scan
      // goes through the Supabase Edge Function "scan-tool", which holds
      // ANTHROPIC_API_KEY as a server secret, requires auth, and enforces
      // the per-company free-scan limit before calling Anthropic.
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 25000);
      let invokeResult;
      try {
        invokeResult = await withTimeout(
          supabase.functions.invoke("scan-tool", {
            body: { imageBase64, mediaType },
            signal: controller.signal,
          }),
          30000
        );
      } finally {
        clearTimeout(abortTimer);
      }
      const { data, error } = invokeResult;

      if (error) {
        let code = "";
        let usage: any = null;
        try {
          const body = await (error as any)?.context?.clone?.().json();
          code = body?.code || "";
          usage = body?.usage || null;
        } catch {}
        const ownerUsage = usage?.plan === "owner" || usage?.remaining === -1;
        if (code === "SCANNER_LIMIT_REACHED" && !ownerUsage && !isOwnerUnlimited) {
          setScansRemaining(0);
          showAlert(t("scannerLimitTitle"), t("scannerLimitMessage"));
          return;
        }
        applyUsage(usage);
        showAlert(
          "AI scanner not available",
          "The secure scanner backend is not deployed yet, or the request failed. Please try again later."
        );
        return;
      }

      const ownerUsage = data?.usage?.plan === "owner" || data?.usage?.remaining === -1;
      if (data?.code === "SCANNER_LIMIT_REACHED" && !ownerUsage && !isOwnerUnlimited) {
        setScansRemaining(0);
        showAlert(t("scannerLimitTitle"), t("scannerLimitMessage"));
        return;
      }
      applyUsage(data?.usage);

      const text = typeof data?.text === "string" ? data.text : "";
      setAiResponse(text);
      const parsed = data?.result || safeJsonParse(text);

      if (!parsed?.name) {
        showAlert(t("scannerNoToolTitle"), t("scannerNoToolMessage"));
        return;
      }

      const finalResult = normalizeDetectedTool(parsed);
      if (isNoToolDetected(finalResult)) {
        setResult(null);
        showAlert(t("scannerNoToolTitle"), t("scannerNoToolMessage"));
        return;
      }
      setResult(finalResult);
    } catch (error) {
      console.error("SCAN ERROR:", error instanceof Error ? error.message : "unknown");
      if (isTimeoutError(error)) {
        showAlert(t("scannerTimeoutTitle"), t("scannerTimeoutMessage"));
      } else {
        showAlert("Error", "Failed to scan. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        base64: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const mime = String(asset.mimeType || "image/jpeg").toLowerCase();
      if (mime.includes("heic") || mime.includes("heif")) {
        showAlert("Photo format", "HEIC photos cannot be scanned in the browser. Please choose a JPG or PNG photo.");
        return;
      }
      if (!asset.base64) {
        showAlert("Photo error", "Could not read this photo. Please choose another JPG or PNG photo.");
        return;
      }
      // Roughly 5 MB binary; prevents huge desktop uploads / backend timeouts.
      if (asset.base64.length > 7_000_000) {
        showAlert("Photo too large", "Please choose a smaller photo of the tool.");
        return;
      }
      const mediaType = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mime)
        ? mime
        : "image/jpeg";
      await scanImage(asset.base64, mediaType);
    } catch {
      showAlert("Photo error", "Could not open this photo. Please try another JPG or PNG photo.");
    }
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Loading camera...</Text>
      </View>
    );
  }

  if (!permission.granted && !result) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Camera permission required</Text>
        <TouchableOpacity style={styles.scanButton} onPress={requestPermission}>
          <Text style={styles.scanButtonText}>Allow Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.uploadButton, scannerLocked && styles.scanButtonLocked]}
          onPress={handleUploadPhoto}
          disabled={loading || scannerLocked}
        >
          <Text style={styles.scanButtonText}>{loading ? "AI Scanning..." : "Upload Photo"}</Text>
        </TouchableOpacity>
        {result ? <Text style={styles.text}>{result.icon} {result.name}</Text> : null}
      </View>
    );
  }

  const openAddTool = (assignedWorker?: string) => {
    if (!result?.name || isNoToolDetected(result)) return;

    router.push({
      pathname: "/add-tool",
      params: {
        prefillName: result.name,
        prefillCategory: result.category || "General",
        workerName: assignedWorker || "",
        location: assignedWorker ? "Assigned from Scanner" : "Warehouse",
      },
    } as any);
  };

  const openMatchedTool = (tool: any) => {
    const assignedWorker = tool.borrowedBy || tool.holder;

    if (assignedWorker) {
      router.push({
        pathname: "/worker-details",
        params: { workerName: assignedWorker },
      } as any);
      return;
    }

    router.push("/(tabs)" as any);
  };

  const handleAssignToWorker = () => {
    const cleanWorker = workerName.trim();

    if (!cleanWorker) {
      showAlert("Worker required", "Write worker name first, e.g. Worker A or Ali.");
      return;
    }

    openAddTool(cleanWorker);
  };

  const handleScan = async () => {
    if (loading) return;
    try {
      if (!cameraRef.current) return;
      setLoading(true);
      const photo: any = await withTimeout(
        cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: true,
          skipProcessing: false,
        }),
        15000
      );
      if (!photo?.base64) {
        showAlert("Camera error", "Could not capture image data.");
        return;
      }
      await scanImage(photo.base64, "image/jpeg");
    } catch (error) {
      console.error("SCAN ERROR:", error instanceof Error ? error.message : "unknown");
      if (isTimeoutError(error)) {
        showAlert(t("scannerTimeoutTitle"), t("scannerTimeoutMessage"));
      } else {
        showAlert("Error", "Failed to scan. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing={Platform.OS === "web" ? "front" : "back"} />

      <View style={styles.overlay}>
        <Text style={styles.title}>AI Tool Scanner</Text>
        <Text style={styles.subtitle}>Scan, find, add, or assign tools</Text>
        {isOwnerUnlimited ? (
          <Text style={styles.remainingText}>{t("scannerUnlimited")}</Text>
        ) : scansRemaining !== null ? (
          <Text style={styles.remainingText}>
            {scansRemaining > 0
              ? t("scannerRemaining").replace("{remaining}", String(scansRemaining))
              : t("scannerLimitTitle")}
          </Text>
        ) : null}

        <View style={styles.scanBox} />

        {result ? (
          <ScrollView style={styles.resultsContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.resultCard}>
              <Text style={styles.resultIcon}>{result.icon}</Text>
              <Text style={styles.resultTitle}>{result.name}</Text>
              <Text style={styles.resultCategory}>{result.category}</Text>
              <Text
                style={[
                  styles.resultCategory,
                  { color: result.confidence === "high" ? "#22c55e" : "#f59e0b" },
                ]}
              >
                {result.confidence === "high" ? "High confidence" : "Low/Medium confidence"}
              </Text>
            </View>

            <View style={styles.actionCard}>
              <Text style={styles.actionTitle}>What do you want to do?</Text>

              <TouchableOpacity style={styles.actionButton} onPress={() => openAddTool()}>
                <Text style={styles.actionButtonText}>+ Add to Inventory</Text>
              </TouchableOpacity>

              <TextInput
                placeholder="Worker name: e.g. Worker A, Ali, Mehmet"
                placeholderTextColor="#888"
                style={styles.workerInput}
                value={workerName}
                onChangeText={setWorkerName}
              />

              <TouchableOpacity style={styles.assignButton} onPress={handleAssignToWorker}>
                <Text style={styles.actionButtonText}>Assign to Worker</Text>
              </TouchableOpacity>

              {firstMatch ? (
                <TouchableOpacity style={styles.openButton} onPress={() => openMatchedTool(firstMatch)}>
                  <Text style={styles.actionButtonText}>Open Matching Tool</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {matchingTools.length > 0 ? (
              <>
                <Text style={styles.matchTitle}>Found in Inventory</Text>

                {matchingTools.map((tool, index) => {
                  const realId = tool.id || `old-tool-${index}`;

                  return (
                    <TouchableOpacity
                      key={realId}
                      style={styles.matchCard}
                      onPress={() => openMatchedTool(tool)}
                    >
                      <View style={styles.matchLeft}>
                        <Text style={styles.matchEmoji}>{getToolEmoji(tool.name || "")}</Text>

                        <View style={{ flex: 1 }}>
                          <Text style={styles.matchName}>{tool.name}</Text>
                          <Text style={styles.matchMeta}>
                            Qty: {tool.quantity || "0"} · {tool.borrowedBy || tool.holder || "Storage"}
                          </Text>
                          <Text style={styles.matchMeta}>
                            {tool.category || "General"} · {tool.status || "Unknown"}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.openBadge}>
                        <Text style={styles.openText}>OPEN</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            ) : (
              <View style={styles.noMatchCard}>
                <Text style={styles.noMatchText}>No matching tools in inventory yet.</Text>
              </View>
            )}

            {aiResponse ? <Text style={styles.debugText}>AI: {aiResponse}</Text> : null}
          </ScrollView>
        ) : null}

        <TouchableOpacity
          style={[styles.scanButton, scannerLocked && styles.scanButtonLocked]}
          onPress={handleScan}
          disabled={loading || scannerLocked}
        >
          <Text style={styles.scanButtonText}>
            {loading ? "AI Scanning..." : scannerLocked ? t("scannerLimitTitle") : "Scan Tool"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.uploadButton, scannerLocked && styles.scanButtonLocked]}
          onPress={handleUploadPhoto}
          disabled={loading || scannerLocked}
        >
          <Text style={styles.scanButtonText}>Upload Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  camera: { flex: 1 },
  overlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-end",
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  title: {
    color: "white",
    fontSize: 34,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    color: "#d1d5db",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
  },
  scanBox: {
    borderWidth: 3,
    borderColor: "#ff6b00",
    borderRadius: 24,
    width: 260,
    height: 260,
    alignSelf: "center",
    marginBottom: 30,
  },
  resultsContainer: { maxHeight: 420, marginBottom: 20 },
  resultCard: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 18,
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  resultIcon: { fontSize: 42, marginBottom: 10 },
  resultTitle: { color: "white", fontSize: 24, fontWeight: "bold" },
  resultCategory: { color: "#9ca3af", fontSize: 15, marginTop: 4 },
  actionCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  actionTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  actionButton: {
    backgroundColor: "#ff6b00",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  assignButton: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  openButton: {
    backgroundColor: "#16a34a",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  actionButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
  workerInput: {
    backgroundColor: "#020b1f",
    color: "white",
    padding: 14,
    borderRadius: 14,
    fontSize: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#374151",
  },
  matchTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
  },
  noMatchCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    marginBottom: 10,
  },
  noMatchText: { color: "#9ca3af", fontSize: 15 },
  matchCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#1f2937",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  matchLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  matchEmoji: { fontSize: 26, marginRight: 12 },
  matchName: { color: "white", fontSize: 16, fontWeight: "bold" },
  matchMeta: { color: "#9ca3af", fontSize: 12, marginTop: 3 },
  openBadge: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginLeft: 8,
  },
  openText: { color: "#60a5fa", fontSize: 11, fontWeight: "bold" },
  scanButton: {
    backgroundColor: "#ff6b00",
    padding: 18,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: 12,
  },
  scanButtonText: { color: "white", fontSize: 18, fontWeight: "bold" },
  scanButtonLocked: { backgroundColor: "#374151" },
  uploadButton: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: 12,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  remainingText: {
    color: "#fbbf24",
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  backButton: {
    borderWidth: 1,
    borderColor: "#374151",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 30,
    backgroundColor: "#111827",
  },
  backButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
  center: {
    flex: 1,
    backgroundColor: "#020b1f",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  text: { color: "white", fontSize: 18, marginBottom: 20 },
  debugText: {
    color: "#9ca3af",
    fontSize: 11,
    marginTop: 10,
    marginBottom: 10,
  },
});