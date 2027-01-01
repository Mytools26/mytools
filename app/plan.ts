// ToolSync plans — single source of truth for the paywall placeholder.
// Prices are the current PROPOSAL (docs/PRICING_TRIAL_PLAN.md). No Stripe
// keys, no checkout and no enforcement exist yet: nothing here charges
// anyone or locks a customer out. Enforcement must be server-side
// (companies.plan / trial_ends_at + RLS/Edge Function checks), never
// only in the app, because app-side checks can be bypassed.

export type PlanId = "trial" | "starter" | "pro" | "business";

export interface Plan {
  id: PlanId;
  name: string;
  priceEurPerMonth: number;
  managers: number;
  workers: number;
  toolLines: number;
  scansPerMonth: number;
  highlights: string[];
}

export const TRIAL_DAYS = 14;

export const PLANS: Plan[] = [
  {
    id: "trial",
    name: "Trial",
    priceEurPerMonth: 0,
    managers: 1,
    workers: 5,
    toolLines: 100,
    scansPerMonth: 20,
    highlights: ["14 days, no card", "Inventory, assign/return, history", "PDF export"],
  },
  {
    id: "starter",
    name: "Starter",
    priceEurPerMonth: 19,
    managers: 1,
    workers: 5,
    toolLines: 200,
    scansPerMonth: 200,
    highlights: ["For solo / very small teams", "200 AI scans/month", "History + PDF proof per worker", "Email support"],
  },
  {
    id: "pro",
    name: "Pro",
    priceEurPerMonth: 49,
    managers: 3,
    workers: 25,
    toolLines: 2000,
    scansPerMonth: 1000,
    highlights: ["Worker invites", "AI camera scanner quota", "Warehouse + search"],
  },
  {
    id: "business",
    name: "Business",
    priceEurPerMonth: 99,
    managers: 10,
    workers: 100,
    toolLines: 10000,
    scansPerMonth: 3000,
    highlights: ["Multiple sites", "Higher scanner quota", "Priority support"],
  },
];

export type TrialState = "active" | "expired" | "unknown";

/** Pure helper for UI copy only — not a security/enforcement check. */
export const trialState = (
  trialEndsAt: string | null | undefined,
  now: Date = new Date()
): { state: TrialState; daysLeft: number | null } => {
  if (!trialEndsAt) return { state: "unknown", daysLeft: null };
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return { state: "unknown", daysLeft: null };
  const msLeft = end - now.getTime();
  if (msLeft <= 0) return { state: "expired", daysLeft: 0 };
  return { state: "active", daysLeft: Math.ceil(msLeft / 86_400_000) };
};
