# ToolSync demo checklist

Demo company: **ToolSync Demo** (manager account already created in Supabase).
The AI scanner is **not** part of the demo until the Anthropic key is added
as a Supabase secret by the account owner; everything below works without it.

## Demo flow (manager)

1. Login as manager.
2. Inventory: show tools, search by name/worker/status/location.
3. Add tool from catalog (e.g. Drill x2) → appears in inventory.
4. Assign a tool to a worker name with a location → Workers tab shows it.
5. Partial assign/return from tool details (quantity split).
6. Return all from a worker → tools back in Warehouse.
7. History: ADD / ASSIGN / RETURN entries (local + cloud `history_logs`).
8. Dashboard / worker PDF export.
9. Settings: language EN/GR/DE, company name, backup export.

## Worker invite (backend deployed)

Settings → Add Worker sends the email to the deployed `invite-worker`
Edge Function (Verify JWT ON). Adding an existing user as worker is
verified; sending an invite email to a brand-new address still needs
one real test, including where the invite link lands
(`INVITE_REDIRECT_TO` secret / deep link).

Assignment convention (no schema change): assign tools using the
worker's **email address** as the worker name. The worker view now only
shows tools whose holder matches the signed-in worker's email, email
local-part, or profile name (`app/workerIdentity.ts`) — a worker no
longer sees every In Use tool in the company. A real `worker_user_id`
column is still the clean long-term schema step.

## Scanner (pending owner step)

`scan-tool` Edge Function is deployed but returns
`503 Scanner is not configured` until the owner adds the Anthropic key as
the `ANTHROPIC_API_KEY` Supabase secret. The key must never go in the app,
chat, or git.

## Before a paying customer

- [x] Deploy `invite-worker`; existing worker added. Still test invite email to a brand-new address.
- [ ] Add `ANTHROPIC_API_KEY` secret, test scan end to end.
- [x] RLS verified/fixed on all 13 public tables (company_members and
      warehouse_stock holes closed; manager sees 29/29 demo inventory).
- [ ] Decide bundle ID / package / slug (still `com.mytools.app` / `my-app`)
      before store builds; proposal + checks in `docs/RELEASE_IDENTITY.md`.
- [ ] Publish terms/privacy (drafts in `docs/`) with real operator details
      and legal review; add links in app/store listing.
- [ ] Trial/billing decision — proposal in `docs/PRICING_TRIAL_PLAN.md`,
      not implemented.
- [ ] Clean demo data in Supabase only with owner approval (nothing was
      deleted during demo preparation).
