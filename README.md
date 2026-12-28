# ToolSync

Formerly MyTools.

Mobile app (React Native / Expo + Supabase) for technical companies to track
tools: inventory, assign/return to workers, warehouse stock, history, search,
PDF export, EN/GR/DE, and AI camera scanner.

Demo flow and pre-customer checklist: `docs/DEMO_CHECKLIST.md`.
Demo script (Greek/German): `docs/DEMO_SCRIPT_EL_DE.md`.
Trial/pricing proposal: `docs/PRICING_TRIAL_PLAN.md`.
Production/sales checklist: `docs/PRODUCTION_CHECKLIST.md`.
Store metadata drafts: `docs/STORE_METADATA_DE_EN_GR.md`.
Release identity (bundle/slug) proposal: `docs/RELEASE_IDENTITY.md`.
Terms/privacy drafts (not published): `docs/TERMS_DRAFT.md`,
`docs/PRIVACY_DRAFT.md`.

## Run locally

```bash
npm install
cp .env.example .env   # fill in public Supabase config only
npx expo start -c
```

## Security rules

- **Never put secrets in the mobile app.** `EXPO_PUBLIC_*` values are embedded
  in the app bundle and can be extracted by anyone.
- The Anthropic key lives only as a Supabase Edge Function secret:
  `supabase/functions/scan-tool` reads `ANTHROPIC_API_KEY` server-side.
- The Supabase publishable/anon key is public by design; real protection is
  Row Level Security (RLS) on every table. RLS must scope rows by company.
- Never commit `.env`.

## Backends (Supabase Edge Functions)

- `scan-tool` — deployed; returns `503 Scanner is not configured` until the
  owner adds the Anthropic key as a secret (owner copy/paste step, the key
  must not pass through chat/logs):

  ```bash
  supabase secrets set ANTHROPIC_API_KEY=<new key>
  supabase functions deploy scan-tool
  ```

- `invite-worker` — **deployed** (Verify JWT ON). A manager invites a
  worker by email; the function verifies the manager role server-side
  and adds the worker to `company_members`. Existing-user add is
  verified; invite email to a brand-new address is still to be tested.

  ```bash
  supabase functions deploy invite-worker
  # optional: where the invite email link should land
  supabase secrets set INVITE_REDIRECT_TO=<app-or-web-url>
  ```

  Deploy readiness: `verify_jwt = true` is set for both functions in
  `supabase/config.toml`; the function also verifies the caller JWT and
  manager role in code, accepts an optional `companyId` (the app sends
  it), and returns `company_id` with the invite status.

The old Anthropic key that was once committed has been revoked; use only a
new key as the secret above.

## Data flow notes

- Assign/return/delete write to Supabase first; local state changes only on
  cloud success, so app and cloud do not diverge silently. Partial
  assign/return splits the cloud row quantity like the local store.
- Tool movements also insert into `history_logs` (best-effort) and the
  History screen merges local + cloud entries without duplicates.
- Assignments use free text typed by the manager. Convention: type the
  worker's **email**; the worker view then shows that worker only their
  own tools (matched by email/profile name, `app/workerIdentity.ts`).
  A `worker_user_id` column is the long-term schema step.

## Checks

```bash
npx tsc --noEmit
npm run lint
npx expo-doctor
```
