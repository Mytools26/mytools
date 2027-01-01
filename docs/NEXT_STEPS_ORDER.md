# ToolSync — Next steps in order (2027-01-01)

Status: iOS 1.0.0 released free in 174 countries/regions. Scanner limit live in
Supabase: 20 free scans per company, then lockout. Name ToolSync kept for now;
ambition Europe and outside; languages EN/GR/DE. No purchase, signup, external
contact, App Store review, or live Supabase change was made in this round.

## 0. Waiting — TestFlight test first

- Denis tests 1.0.1 build 12: no-tool photo (coffee/table/hand) must show a
  clear no-tool message without Add/Assign; common tool; specialist tool.
- Do NOT deploy the specialist scanner backend until this test passes.
  Rollout order: app build first, backend second, so old app versions never
  show "No Tool Detected" as an addable result.

## 1. Domain and hosting (research done, nothing bought)

- Availability is UNVERIFIED for toolsync.eu / toolsync.app / toolsync.de.
  Public search is not proof. Live registrar/RDAP check required, in that
  order, including premium price, VAT, renewal, minimum term, cancellation,
  and .eu eligibility.
- toolsync.com appears taken / listed for sale (stale listing). toolcrew.app
  is taken and in use. Brand conflicts exist: another ToolSync CMMS product,
  ToolPilot AI directory, Crew Tools film product. Keeping ToolSync for now
  is workable; do not assume the name is clear internationally.
- Price signals: IONOS renewal .de €15.60/yr, .eu €24/yr, .app €33/yr,
  .io €111/yr (promo first year much lower; judge by renewal + term).
  INWX .app €12 promo first year, €20.10 regular; other INWX prices
  unverified. Cloudflare Registrar reportedly does not support .de/.eu.
- Recommendation: one domain at INWX (German/EU registrar), host root/legal
  pages and app.<domain> on Cloudflare Pages Free (HTTPS, headers/CSP,
  deep-link fallback), Cloudflare DNS. Support email start: Cloudflare Email
  Routing forwarding (free, but cannot reply as support@<domain>); real
  mailbox via Hetzner (reported ~€1.90/month, verify) for professional replies
  and EU hosting. Expected start: €0/month hosting + roughly €5–25/year
  domain, excluding premium names.
- Avoid initially: .io, multiple defensive TLDs, IONOS promo bundle without
  full term check, Vercel Hobby (non-commercial only), EAS paid hosting just
  for a custom domain (reported Starter $19/month).
- Denis decision: approve live availability check and a purchase ceiling;
  registrar/hosting account in his name / sole proprietorship; exact total
  shown before any payment, he pays himself.

## 2. Job-photos security (local prep done, NOT applied live)

- Commits ca5330c, b6d6091. New app/jobPhotos.ts resolves signed URLs
  (1h TTL, in-memory only) with fallback to stored public URL; stored format
  unchanged so old app versions keep working. Upload path validated as
  <companyId>/<file>.jpg.
- supabase/job_photos_private.sql is a DO-NOT-RUN draft: company-scoped
  SELECT/INSERT/UPDATE/DELETE via company_members, bucket public=false last.
  Rollback draft and test plan: supabase/job_photos_private_rollback.sql,
  docs/JOB_PHOTOS_SECURITY.md.
- Migration order: ship app with jobPhotos.ts → confirm it is effectively
  the minimum version in use → preflight (save current policies, check
  root/non-UUID objects, check generic storage policies that do not mention
  job-photos — main risk) → Denis/parent approval → run in low-traffic
  moment → two-company tests.
- If applied early: old app versions show broken job photos; external public
  URLs die. Jobs/comments/uploads still work.

## 3. Android readiness (research done, no payment/signup/contact)

- Google Play developer registration: one-off USD $25 (official EEA page).
- Personal accounts created after 2023-11-13 must run closed testing with at
  least 12 testers opted in continuously for at least 14 days before
  production access (official). Internal testing does not substitute.
  Opting out resets that tester. Recruit 18, confirm 15 installed day 1;
  late joiners cannot replace day-1 testers. Tasks day 1 / 4 / 10, reminders
  day 7 / 13, do not opt out before day 15. No paid tester farms/fake
  accounts/emulators.
- Organisation account requires D-U-N-S (free via Dun & Bradstreet; beware
  paid third parties) and likely avoids the closed-test rule — confirm in
  Console. Sole-proprietor classification is ambiguous in official sources:
  key Denis decision, personal (faster, closed test, possible Android-device
  verification, public legal name/address when monetising) vs organisation
  (D-U-N-S delay, public address/phone/D-U-N-S, verified website).
  Personal → organisation conversion is possible later; reverse is not.
- Denis has no Android phone: plan to borrow a trusted Android phone for
  verification/real-device test, or buy a cheap test device later only with
  approval.
- Target API: from 2026-08-31 new apps/updates target Android 16 / API 36+.
  Confirm EAS build targetSdk >= 36, 64-bit AAB, package com.mytools.app.
- Required before submission: Data safety form, privacy policy URL, in-app
  account deletion AND web deletion-request page, reviewer demo accounts.
  Data draft: name, email, user IDs, job photos, scanner photo (Anthropic),
  job comments/notes; no location/financial/contacts in free version;
  SDK audit (Expo/Supabase/Anthropic/analytics/crash) still needed.
- Assets: icon 512x512, feature graphic 1024x500, 6–8 phone screenshots
  (DE/EN/EL sets, demo data only), title/short/full descriptions DE/EN/EL,
  Business category, content-rating questionnaire with honest UGC answers,
  ads = no, in-app purchases = no for free launch.
- Tester messages in German and Greek are drafted in research; exact text
  and list must be shown to Denis and approved before any contact.

## 4. Legal / business prep (no submission)

- Gewerbe-Ummeldung Karlsruhe: form GewA 2, fee €53, email
  gewerbewesen@oa.karlsruhe.de or post Ordnungs- und Bürgeramt,
  Kaiserallee 8, 76133 Karlsruhe. Packet: signed GewA 2, ID/passport +
  Meldebescheinigung, current Gewerbe details, change = Erweiterung der
  Tätigkeit, keep existing activities. Proposed added wording:
  "Entwicklung, Bereitstellung, Vertrieb und Support von Software und
  mobilen Anwendungen (Apps), insbesondere Software-as-a-Service für
  Unternehmen zur Verwaltung von Werkzeugen, Arbeitsaufträgen, Dokumentation
  und betrieblichen Abläufen, einschließlich kostenpflichtiger Abonnements
  und digitaler Zusatzleistungen."
  Denis gives final approval/signature only; packet prepared for him.
  Confirm payment method from invoice; do not prepay an unknown account.
- Finanzamt follow-up: confirm tax number, Kleinunternehmer status, USt-IdNr
  need, ELSTER, invoice requirements, EÜR separation for app income/expenses.
- Impressum/Datenschutz/AGB gaps: public address decision, controller
  identity, Supabase/Anthropic processors and transfers, company/worker
  roles, photo visibility, scanner AI disclaimer, retention/deletion,
  subscription terms, cancellation, liability, B2B vs consumer. Lawyer review
  recommended before charging; drafts are not legal advice.
- Support email on owned domain (support@<domain>), SPF/DKIM/DMARC, website
  with landing, Impressum, Datenschutz, AGB, delete-account, support.
- Payments before charging: in-app digital subscriptions via Apple IAP and
  Google Play Billing; Stripe only for web/B2B sales with store-policy review
  (steering from apps to web checkout is restricted). One entitlement system
  in Supabase, restore purchases, refunds/cancellation, server-side scan
  limits. Kleinunternehmer / EU VAT / OSS: confirm with Finanzamt or
  Steuerberater before first paid EU sale; platform VAT handling differs.

## 5. Web remaining before public launch

- Browser smoke test Chrome/Edge/Safari: login, dialogs, PDF Save as PDF,
  JSON/CSV downloads, scanner upload, Jobs photo upload, import backup.
- Domain deploy with HTTPS, security headers/CSP, deep-link fallback.
- Supabase Site URL + redirect allow-list, redirectTo in register/reset/
  invite, custom SMTP and German templates, end-to-end auth tests
  laptop + iPhone same account.
- Legal pages on same domain; deeper desktop UX later (sidebar/top nav,
  keyboard/focus, wide tables).

## Blockers and exact Denis decisions next

| # | Decision / blocker | Who |
|---|---|---|
| 1 | Test TestFlight 1.0.1 build 12 scanner; report result | Denis |
| 2 | Approve live domain check order toolsync.eu → .app → .de and purchase ceiling | Denis |
| 3 | Registrar/hosting account in his name; pay himself after exact total shown | Denis |
| 4 | Approve job-photos migration only after new app is minimum version + preflight | Denis |
| 5 | Play account: personal vs organisation; borrow Android phone or not | Denis |
| 6 | Approve tester list and exact DE/GR message before any contact | Denis |
| 7 | Approve Gewerbe wording, public address, support email; final signature | Denis |
| 8 | Keep charging off until Gewerbe, AGB/Datenschutz, IAP/Play Billing, VAT/invoices ready | Both |
