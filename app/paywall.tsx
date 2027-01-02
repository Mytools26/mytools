import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { PLANS, TRIAL_DAYS } from "./plan";
import { useTranslation } from "./i18n";
import { showAlert } from "./utils/dialog";

// Paywall PLACEHOLDER. Billing is not live: no Stripe keys, no checkout,
// no charge, no lock-out. This screen exists so pricing can be shown in
// demos and so the real checkout has a home later. Do not add payment
// buttons that pretend to work — wire Stripe (web) / store IAP only
// after the billing + tax decisions in docs/PRICING_TRIAL_PLAN.md.
export default function PaywallScreen() {
  const { t, language } = useTranslation();
  const copy = {
    en: { title: "ToolSync Plans", subtitle: `Start with a ${TRIAL_DAYS}-day free trial, no card required. Billing is not active yet — pilot companies are set up personally.`, free: "Free", month: "month", manager: "manager", managers: "managers", workers: "workers", toolLines: "tool lines", scans: "AI scans/month", choose: "I am interested", note: "Prices are a proposal and may change before launch. After a trial ends your data stays readable and exportable — it is never deleted just because a trial ended.", alertTitle: "Billing is not active yet", alertBody: "This plan cannot be bought in the app yet. Pilot companies are set up personally, with no charge from this button." },
    el: { title: "Πακέτα ToolSync", subtitle: `Ξεκίνα με ${TRIAL_DAYS} ημέρες δωρεάν δοκιμή, χωρίς κάρτα. Η χρέωση δεν είναι ακόμα ενεργή — οι πρώτες εταιρείες στήνονται προσωπικά.`, free: "Δωρεάν", month: "μήνα", manager: "manager", managers: "managers", workers: "εργάτες", toolLines: "γραμμές εργαλείων", scans: "AI σκαναρίσματα/μήνα", choose: "Με ενδιαφέρει", note: "Οι τιμές είναι πρόταση και μπορεί να αλλάξουν πριν την επίσημη κυκλοφορία. Μετά τη δοκιμή, τα δεδομένα σου μένουν αναγνώσιμα και εξαγώγιμα — δεν διαγράφονται επειδή τελείωσε η δοκιμή.", alertTitle: "Η χρέωση δεν είναι ακόμα ενεργή", alertBody: "Αυτό το πακέτο δεν αγοράζεται ακόμα μέσα στην εφαρμογή. Οι πρώτες εταιρείες στήνονται προσωπικά και αυτό το κουμπί δεν χρεώνει τίποτα." },
    de: { title: "ToolSync Pakete", subtitle: `Starten Sie mit ${TRIAL_DAYS} Tagen kostenloser Testphase, ohne Karte. Die Abrechnung ist noch nicht aktiv — Pilotfirmen werden persönlich eingerichtet.`, free: "Kostenlos", month: "Monat", manager: "Manager", managers: "Manager", workers: "Mitarbeiter", toolLines: "Werkzeugzeilen", scans: "KI-Scans/Monat", choose: "Ich habe Interesse", note: "Die Preise sind ein Vorschlag und können sich vor dem Start ändern. Nach der Testphase bleiben Ihre Daten lesbar und exportierbar — sie werden nicht gelöscht, nur weil die Testphase endet.", alertTitle: "Abrechnung noch nicht aktiv", alertBody: "Dieses Paket kann in der App noch nicht gekauft werden. Pilotfirmen werden persönlich eingerichtet, dieser Button belastet nichts." },
  }[language];
  const highlights: Record<string, string[]> = language === "el" ? {
    trial: ["14 ημέρες, χωρίς κάρτα", "Απογραφή, ανάθεση/επιστροφή, ιστορικό", "Εξαγωγή PDF"],
    starter: ["Για solo / πολύ μικρές ομάδες", "200 AI σκαναρίσματα/μήνα", "Ιστορικό + PDF ανά εργάτη", "Υποστήριξη email"],
    pro: ["Προσκλήσεις εργατών", "Όριο AI scanner κάμερας", "Αποθήκη + αναζήτηση"],
    business: ["Πολλά εργοτάξια / σημεία", "Μεγαλύτερο όριο scanner", "Προτεραιότητα υποστήριξης"],
  } : language === "de" ? {
    trial: ["14 Tage, ohne Karte", "Inventar, Zuweisung/Rückgabe, Verlauf", "PDF-Export"],
    starter: ["Für Solo / sehr kleine Teams", "200 KI-Scans/Monat", "Verlauf + PDF pro Mitarbeiter", "E-Mail-Support"],
    pro: ["Mitarbeiter einladen", "KI-Kamera-Scanner-Kontingent", "Lager + Suche"],
    business: ["Mehrere Standorte", "Höheres Scanner-Kontingent", "Prioritäts-Support"],
  } : {};
  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>‹ {t("back")}</Text>
      </TouchableOpacity>
      <Text style={styles.title}>{copy.title}</Text>
<Text style={styles.subtitle}>{copy.subtitle}</Text>

      {PLANS.map((plan) => (
        <View key={plan.id} style={[styles.card, plan.id === "pro" && styles.cardFeatured]}>
          <View style={styles.row}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.price}>
              {plan.priceEurPerMonth === 0 ? copy.free : `€${plan.priceEurPerMonth}/${copy.month}`}
            </Text>
          </View>
          <Text style={styles.limits}>
            {plan.managers} {plan.managers > 1 ? copy.managers : copy.manager} · {plan.workers} {copy.workers} ·{" "}
            {plan.toolLines.toLocaleString()} {copy.toolLines}
            {plan.scansPerMonth > 0 ? ` · ${plan.scansPerMonth} ${copy.scans}` : ""}
          </Text>
          {(highlights[plan.id] || plan.highlights).map((h) => (
            <Text key={h} style={styles.highlight}>✓ {h}</Text>
          ))}
          <TouchableOpacity style={styles.chooseButton} onPress={() => showAlert(copy.alertTitle, `${plan.name}\n\n${copy.alertBody}`)}>
            <Text style={styles.chooseText}>{copy.choose}</Text>
          </TouchableOpacity>
        </View>
      ))}

<Text style={styles.note}>{copy.note}</Text>
      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020b1f", padding: 16 },
  back: { color: "#60a5fa", fontSize: 17, fontWeight: "bold", marginTop: 54, marginBottom: 8 },
  title: { color: "white", fontSize: 36, fontWeight: "bold" },
  subtitle: { color: "#9ca3af", fontSize: 15, lineHeight: 21, marginVertical: 12 },
  card: { backgroundColor: "#111c34", borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#1f2937" },
  cardFeatured: { borderColor: "#ff6b00" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  planName: { color: "white", fontSize: 21, fontWeight: "bold" },
  price: { color: "#ff6b00", fontSize: 18, fontWeight: "bold" },
  limits: { color: "#d1d5db", fontSize: 14, marginVertical: 8 },
  highlight: { color: "#9ca3af", fontSize: 14, lineHeight: 20 },
  note: { color: "#6b7280", fontSize: 13, lineHeight: 18, marginTop: 4 },
  chooseButton: { backgroundColor: "#ff6b00", padding: 14, borderRadius: 14, alignItems: "center", marginTop: 14 },
  chooseText: { color: "white", fontSize: 16, fontWeight: "bold" },
});
