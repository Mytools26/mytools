import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { PLANS, TRIAL_DAYS } from "./plan";

// Paywall PLACEHOLDER. Billing is not live: no Stripe keys, no checkout,
// no charge, no lock-out. This screen exists so pricing can be shown in
// demos and so the real checkout has a home later. Do not add payment
// buttons that pretend to work — wire Stripe (web) / store IAP only
// after the billing + tax decisions in docs/PRICING_TRIAL_PLAN.md.
export default function PaywallScreen() {
  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>‹ Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>ToolSync Plans</Text>
      <Text style={styles.subtitle}>
        Start with a {TRIAL_DAYS}-day free trial, no card required. Billing is
        not active yet — pilot companies are set up personally.
      </Text>

      {PLANS.map((plan) => (
        <View key={plan.id} style={[styles.card, plan.id === "pro" && styles.cardFeatured]}>
          <View style={styles.row}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.price}>
              {plan.priceEurPerMonth === 0 ? "Free" : `€${plan.priceEurPerMonth}/month`}
            </Text>
          </View>
          <Text style={styles.limits}>
            {plan.managers} manager{plan.managers > 1 ? "s" : ""} · {plan.workers} workers ·{" "}
            {plan.toolLines.toLocaleString()} tool lines
            {plan.scansPerMonth > 0 ? ` · ${plan.scansPerMonth} AI scans/month` : ""}
          </Text>
          {plan.highlights.map((h) => (
            <Text key={h} style={styles.highlight}>✓ {h}</Text>
          ))}
        </View>
      ))}

      <Text style={styles.note}>
        Prices are a proposal and may change before launch. After a trial ends
        your data stays readable and exportable — it is never deleted just
        because a trial ended.
      </Text>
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
});
