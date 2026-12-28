# ToolSync production / sales-readiness checklist

Status key: [x] done · [ ] open · Owner: D=Denis, M=Muse/dev, L=legal/tax

## Done so far
- [x] Company scoping + RLS on all 13 public tables; `company_members`
      self-promotion hole and `warehouse_stock` open policies fixed;
      manager still sees 29/29 ToolSync Demo inventory rows.
- [x] `scan-tool` Edge Function deployed (503 until Anthropic secret).
- [x] `invite-worker` Edge Function deployed, Verify JWT ON; worker
      `dennisakos2@gmail.com` added to ToolSync Demo (existing user, no
      invite email needed). Invite-email path for a brand-new email is
      still untested.
- [x] ToolSync branding in app; worker view shows only own tools.
- [x] Assign/return/delete cloud-first; history local+cloud merge.
- [x] Onboarding: no skip-login bypass, forgot-password, email
      validation, 8-char password, email-confirmation message,
      idempotent company creation (no duplicate/orphan companies).
- [x] Friendly error messages (`app/errors.ts`); raw backend errors are
      logged, not shown to customers.
- [x] Paywall placeholder (`app/paywall.tsx`, `app/plan.ts`) — shows
      proposed pricing, charges nothing, locks nobody out.
- [x] Export: local backup + cloud company export (JSON + inventory CSV
      inside) from Settings; backup import validates ToolSync files;
      reset clearly states local-only.

## Blockers before first sale
- [ ] D: Anthropic key copy/paste as Supabase secret `ANTHROPIC_API_KEY`
      (owner-only step, key must not pass through chat/logs), then M:
      end-to-end scan test + per-company scan quota/rate limit.
- [ ] D: Decide prices/trial (proposal €19/€49/€99, 14-day no-card
      trial) and pilot-first vs public launch.
- [ ] D+L: Tax/invoice setup for selling software: sole proprietorship
      details, Kleinunternehmer/VAT wording, invoice template,
      cancellation/refund wording. No sale before this is confirmed.
- [ ] D: Stripe account (pilot Payment Links first) — no keys in app/git.
- [ ] D+M: ToolSync name checks: domain (toolsync.de/.app/.com),
      App Store/Google Play name search, DPMA/EUIPO trademark.
- [ ] M: Bundle ID/package/slug migration after domain decision
      (`docs/RELEASE_IDENTITY.md`) — permanent once published.
- [ ] D: Apple Developer ($99/yr) + Google Play ($25 once) accounts.
- [x] M: Real app icon/splash/adaptive/monochrome/favicon in ToolSync
      navy `#0D1933`/orange (source: `assets/images/toolsync-icon-source.webp`;
      old Expo template assets in `assets/images/backup-expo-template/`).
- [ ] M: Google Play feature graphic; screenshots per
      `docs/SCREENSHOTS_PLAN.md`.
- [ ] L: Privacy/terms final review (GDPR/DSGVO, AGB), operator details,
      publish at stable URLs, link in app + store listings.
- [ ] M: Supabase production hardening: confirm email settings +
      password-reset/invite redirect deep links (`toolsync://`), custom
      SMTP for auth emails (default sender is rate-limited and looks
      unprofessional), database backups/PITR decision (Free plan has
      limits), `companies.plan/trial_ends_at` columns + webhook when
      billing starts, `worker_user_id` column migration.
- [ ] M: Test on real devices: fresh install, register→company→invite→
      assign by worker email→worker login→return→PDF→export; offline /
      bad-network behaviour; Android + iOS preview builds via EAS.
- [ ] D: Support channel (support email on own domain) + response-time
      promise; pilot feedback loop.

## Nice before public launch (not pilot blockers)
- [ ] Crash reporting (e.g. Sentry) with privacy note.
- [ ] In-app account/company deletion flow (store requirement) —
      currently only manual via support; define process in privacy text.
- [ ] Multi-manager roles, audit log for invites, scan usage dashboard.
- [ ] Landing page with pricing, privacy/terms, support contact.
