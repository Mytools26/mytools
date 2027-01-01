# ToolSync web (laptop/browser) + Android — next steps

Prepared 2027-01-01 while iOS 1.0.1 build 12 is in TestFlight
processing. Nothing here was deployed, bought, or sent to anyone.
Goal (Denis's decision): the browser version is for **everyone** —
manager and workers, on any laptop, with or without the phone app —
using the **same account and same Supabase data** as mobile. Android
runs in parallel; the long pole there is Google Play testing rules,
not the build.

## Verified locally on 2027-01-01

- `npx tsc --noEmit` — clean.
- First `npx expo export --platform web` **failed**:
  `ReferenceError: window is not defined`, from AsyncStorage's web
  implementation (`window.localStorage`) during Expo Router static
  rendering in Node, reached via the Supabase auth storage adapter.
- Fix applied locally (see commit history): new `app/storage.ts`
  SSR-safe wrapper used by `app/supabase.ts`, `app/i18n.ts`,
  `app/jobs.tsx`, `app/(tabs)/settings.tsx`, `toolStore.ts`. Native
  behaviour unchanged; in a real browser values persist in
  localStorage exactly as AsyncStorage did. Also
  `detectSessionInUrl` is now enabled on web only (guarded by
  `typeof window`), so email confirmation / reset / invite links can
  establish a session once redirect URLs are allow-listed (below).
- After the fix: web export **succeeds** — 36 static routes, ~3.5 MB
  output. `app.json` already had `web.output: "static"` and a favicon;
  bundle ID `com.mytools.app` and slug `my-app` were **not** changed.

So: the app compiles for web today. What remains is behaviour that
silently differs on web, desktop UX, hosting/domain, and auth
redirect configuration — not a rewrite.

## Web blockers found in code (fix before public web launch)

### P0 — `Alert.alert` is a no-op on web

react-native-web's `Alert.alert()` does nothing. The app uses
`Alert.alert` in 14 files (96 Alert/Share call sites total), including
**confirmation dialogs whose button callbacks perform the action**:
logout, delete tool/worker/history, return tools, reset app, scanner
limit/no-tool messages, login errors. On web those buttons would
simply never appear and the actions would never run; error messages
would be invisible.

Fix: one cross-platform `confirm`/`notify` helper (native `Alert` on
iOS/Android; modal or `window.confirm` + toast on web) and migrate
call sites. Mechanical but touches many files — do it as its own
commit with a smoke test per screen, not mixed into other changes.

### P0 — PDF export is broken on web

`app/utils/pdf.ts` uses `Print.printToFileAsync` + `Sharing.shareAsync`.
On web, expo-print's `printToFileAsync` just calls `window.print()`
(prints the current page, ignores the HTML) and returns `undefined`,
so `file.uri` throws and the user gets "PDF Error". expo-sharing on
web only works via `navigator.share` (HTTPS, mostly mobile browsers).

Fix: web branch that opens the report HTML in a print window/iframe
(browser "Save as PDF") or generates a downloadable file. Keep native
path unchanged. Test in Chrome, Edge, Safari.

### P1 — Scanner camera on desktop + upload fallback

`app/scan.tsx` uses expo-camera `CameraView` with `facing="back"`.
On a laptop there is no back camera; web camera needs HTTPS (or
localhost) and browser permission, and `takePictureAsync({base64})`
must be verified in Chrome/Edge/Safari. Many office laptops have no
usable camera or the tool photo already exists as a file.

Fix: add an **"Upload photo"** button next to the shutter using
expo-image-picker's library picker with `base64: true` (on web this is
a normal file dialog; `app/jobs.tsx` photo picking already works this
way). Reuse the same `scan-tool` invoke + limit/no-tool handling for
both sources. Also handle large images (resize/compress before
upload) and HEIC files from iPhones, which browsers may not decode.

Jobs photos: camera button becomes a file input with `capture` on
web — acceptable; library upload is the main desktop path. Upload
already goes to Supabase Storage bucket `job-photos` via blob fetch,
which works on web.

### P1 — Export/import in Settings

- Cloud export and local backup use `Share.share({message})` with a
  big JSON string. On desktop browsers this is unreliable/absent.
  Fix: web branch downloads real files (Blob + anchor download):
  `toolsync-export.json` and `inventory.csv` as separate files —
  better for Excel than CSV embedded in JSON anyway.
- Import uses expo-document-picker (file dialog on web, should work)
  + `fetch(file.uri)`; verify with a real exported file in Chrome.
- "Reset app" clears **all** AsyncStorage keys, which on web includes
  the Supabase session in localStorage — i.e. it also logs the user
  out. Wording/behaviour to align per platform.

### P1 — Auth email links need redirect configuration

Code today: `signUp` and `resetPasswordForEmail` in `app/login.tsx`
pass **no** `redirectTo`; the `invite-worker` Edge Function has its
own redirect secret. Without configuration, email links land on the
Supabase Site URL, not in the app. Needed once the domain exists:

1. Supabase Auth → URL Configuration: Site URL =
   `https://app.<domain>` (final value after domain decision).
2. Redirect allow-list (exact list to enter, replacing `<domain>`):
   - `https://app.<domain>/login`
   - `https://app.<domain>/**`
   - `http://localhost:8081/**` (local dev only)
   - `myapp://**` (current native scheme; do not invent `toolsync://`
     until the identity decision in `docs/RELEASE_IDENTITY.md`)
3. Code: pass `emailRedirectTo` / `redirectTo` built from
   `window.location.origin` on web (native unchanged), and set the
   `invite-worker` redirect secret to the web login URL so invited
   workers without the phone app can still join from a laptop.
4. Custom SMTP + German email templates before customer invites
   (default Supabase sender is rate-limited and looks unprofessional).
5. End-to-end tests: register → confirm email → company created;
   forgot password → reset → login; invite new worker email → join
   company → worker sees only own tools, on laptop and phone.

### P2 — Desktop UX gaps

The UI is a phone layout stretched wide: no `maxWidth` container
anywhere, bottom tab bar is 105 px tall, titles have `marginTop: 54`
(phone status-bar spacing), lists/tables span the full window width.
Usable, but not a product a company office will love. Minimum desktop
pass:

- Centered content column (e.g. max-width ~1100 px) on web, smaller
  top spacing, tab bar height normal for mouse use.
- Consider top navigation/sidebar on wide screens for manager and
  worker; keep bottom tabs on narrow/mobile web.
- Keyboard: Enter submits login/forms, visible focus states, Esc
  closes dialogs (once the Alert replacement exists).
- Hover states are optional; readable table rows for inventory /
  workers / history on wide screens are not.
- Language detection on web currently falls back to English
  (`NativeModules` locale is native-only); use `navigator.language`
  so a German laptop starts in German.

### P2 — Routing notes

- Helper modules living under `app/` (`supabase.ts`, `i18n.ts`,
  `company.ts`, `plan.ts`, `storage.ts`, `utils/pdf.ts`, …) are
  exported as routes (`/supabase`, `/i18n`, …). Harmless (the anon key
  is public by design) but ugly; moving helpers to `lib/` is a
  dedicated refactor — not while a TestFlight build is being tested.
- Static hosting must serve the exported `.html` files and handle
  direct visits/refresh on deep links (e.g. `/jobs`, `/worker-view`)
  without 404s; verify the chosen host's rewrite/fallback settings.
- The auth guard in `app/_layout.tsx` is client-side only. Real
  protection is Supabase RLS — which is why RLS/company scoping must
  stay verified for every new table (already done for current tables;
  `scanner_usage` is service-role only).

## Storage & session differences on web

- AsyncStorage on web = `localStorage`, per browser profile. The
  Supabase session token, language, settings, jobs cache, and the
  persisted Zustand tool store live there. Same account/data as
  mobile because the source of truth is Supabase; local caches are
  per-device and can differ until refreshed from cloud.
- Clearing site data / private window = logged out + local cache
  gone; cloud company data is unaffected. Say this in support docs.
- Shared office laptop risk: anyone with the browser profile is
  logged in as that user. Mitigations: visible logout (needs the
  Alert fix), consider shorter session lifetime for web, and never
  store service-role/Anthropic keys client-side (already the case;
  only the publishable anon key ships, protected by RLS).
- A cookie-based Supabase SSR auth setup would be a separate web
  architecture; not required for launch, revisit if enterprise
  customers demand it.

## Security / privacy before customers use the web version

- `job-photos` bucket is public-read (known issue): anyone with a
  photo URL can view it. Move to private bucket + signed URLs +
  company-scoped policies before real customer job photos accumulate.
- HTTPS everywhere (host provides), security headers/CSP on the host,
  no secrets in the web bundle (verify exported JS contains only the
  publishable key).
- Impressum / Datenschutz / AGB pages on the same domain, linked from
  login + settings + store listings; legal drafts exist
  (`legal/`, `docs/PRIVACY_DRAFT.md`, `docs/TERMS_DRAFT.md`) but need
  operator details + review. Assess localStorage consent notice
  (technically necessary storage usually needs no banner — confirm in
  legal review, do not guess).
- Processors list must include the hosting provider and domain
  registrar alongside Supabase/Anthropic; check AVV/DPA availability
  and data location (EU preferred) when choosing the host.
- Account/company deletion flow (store requirement on mobile too) and
  data export must work from web, not only via support email.

## Domain & hosting — decisions for Denis (no purchase yet)

Nothing was bought or checked live in this pass. Before any purchase,
Muse must show Denis the exact item, first-year and renewal price,
contract term, and what happens on cancellation — then Denis approves
and pays himself through the official link.

Decisions needed from Denis:

1. **Domain name**: `toolsync.de` first choice? Alternatives if taken
   or expensive (`toolsync.app`, `gettoolsync.de`, …). Also decides
   support email (`support@<domain>`) and later bundle identity.
2. **Budget ceiling** per year for domain + hosting combined.
3. **Registrar/hosting account in Denis's name** (his sole
   proprietorship), Muse only prepares and guides.

Options to price-check at decision time (verify current prices,
renewal prices, EU data location, commercial-use terms, free-tier
limits, custom-domain + SSL, static-site fallback behaviour):

- Domain: German registrars (e.g. Hetzner, IONOS, INWX) vs Cloudflare
  Registrar — check `.de` availability and whether the registrar
  supports it, WHOIS privacy, transfer-out fees.
- Static hosting for the Expo web export: Cloudflare Pages, Netlify,
  Vercel, Hetzner web hosting, or Expo/EAS Hosting. The export is
  plain static files (~3.5 MB), so the cheapest reliable option with
  custom domain + HTTPS + preview deploys wins; check bandwidth/build
  limits and what the first paid tier costs when free limits end.
- Subdomain layout proposal: `app.<domain>` = ToolSync web app,
  `<domain>` = simple landing page with pricing/Impressum/Datenschutz
  later. One domain, no extra cost.

## Android readiness checklist

Already in place: Android package `com.mytools.app`, adaptive icon
(foreground/background/monochrome, navy `#0D1933`), EAS production
profile with `autoIncrement`, camera permission string via
expo-camera plugin, `edgeToEdgeEnabled`. No Android submit config in
`eas.json` yet, no Play listing assets yet.

Build/test steps (in order):

1. `eas build --platform android --profile production` → AAB.
   Check EAS build credits/cost before starting; Denis approves any
   spend. Keep the EAS-managed keystore in Denis's Expo account;
   back up credentials info (losing the upload key is recoverable via
   Play support, losing the app signing key is not — Play App Signing
   enrolment at first upload).
2. Test in Android emulator first (Denis has no Android phone):
   login, company, Jobs + photo upload, assign/return, scanner
   (emulator camera is limited — real-device scan test still needed),
   PDF export, language switch, back-button behaviour
   (`predictiveBackGestureEnabled: false` is set — verify UX).
3. Internal testing track in Play Console with Denis + friend first,
   then closed testing for the 12-tester rule (below).
4. Listing assets: feature graphic 1024×500, phone screenshots
   (DE first, then EN/GR; set per `docs/SCREENSHOTS_PLAN.md`), app
   icon 512×512, short + full description (drafts in
   `docs/STORE_METADATA_DE_EN_GR.md`), category, support email,
   privacy policy URL (needs domain), Data safety form, content
   rating questionnaire, account-deletion URL/flow declaration.
5. Target API level and policy requirements must be re-checked at
   submission time; they change yearly.

Google Play account — verify before paying anything:

- Developer registration fee is commonly **$25 one-time**; verify the
  current amount, taxes, and payment method at signup, and show Denis
  the exact total before he pays.
- **Personal vs organization account** matters: new *personal*
  accounts must run a closed test with **at least 12 testers opted in
  for 14 consecutive days** before applying for public release.
  Organization accounts may be exempt but can require a D-U-N-S number
  and business verification. Denis has a sole proprietorship —
  whether that qualifies as an organization account, and what proof
  Google wants, must be checked in the current Play Console signup
  flow **before** choosing account type, because switching later is
  painful. Do not assume either way.
- The 12/14 rule details (opt-in counting, consecutive days, feedback
  expectations) must be re-verified against current Google
  documentation when the account is created; rules have changed
  before.

Tester recruitment plan (start before the Play account exists):

- Target 15–18 recruits so 12 stay opted in for 14 straight days
  even if a few drop out. Testers need an Android phone + Google
  account email for the closed-test opt-in link.
- Sources, in order: friend's company workers, Denis's colleagues,
  Karlsruhe technical firms he knows, Greek/German trades contacts,
  pilot customers. Only contact people with Denis's approval and
  exact message text shown first; no bought/fake testers, no
  incentivised reviews.
- Give testers a 10-minute script (install, login/register, add tool,
  assign, return, Jobs photo, scanner) and a simple feedback channel;
  check opt-in count daily during the 14 days; keep a list of who
  opted in and when (names/emails only with their consent).
- Denis's own people mostly have iPhones, so recruitment outside his
  circle is the critical path — begin as soon as he approves the
  outreach list, in parallel with web work.

## Proposed sequence from here

1. Denis tests iOS 1.0.1 build 12 (scanner limit/no-tool/specialist);
   then specialist scanner backend deploy (existing rollout order).
2. Web code sprint (local, no deploy): Alert/confirm replacement,
   PDF web branch, scanner upload-photo fallback, export downloads,
   desktop container/nav pass, `navigator.language`. Smoke-test the
   static export locally in a browser.
3. Denis decides domain + budget; Muse price-checks registrar/host
   with exact totals; Denis approves and pays; Muse deploys static
   export to `app.<domain>`, sets Supabase Site URL + redirect
   allow-list, runs auth/invite/reset end-to-end tests with the same
   account on laptop + iPhone.
4. Android: verify Play account type/fee/12-14 rule with Denis, AAB
   build, emulator test, internal track, listing assets; recruit
   testers in parallel from step 2 onward.
5. Before charging anyone on any platform: Gewerbe-Ummeldung
   expansion, final Impressum/Datenschutz/AGB, payment route
   (Stripe vs store IAP rules), private job-photos bucket.

## Implemented locally after Denis approval (2027-01-01)

No deploy, purchase, domain/hosting change, name/bundle/slug change, or
external contact was made.

- Cross-platform `showAlert` helper (`app/utils/dialog.ts`): native keeps
  system `Alert`; web uses browser alert/confirm/prompt and executes the
  selected callback. Migrated all app `Alert.alert` call sites, including
  logout, delete, return, reset, login/scanner errors and limit/no-tool.
- PDF export web branch (`app/utils/pdf.ts`): prints the report HTML in a
  hidden iframe so the browser dialog can Save as PDF; native
  print-to-file + sharing unchanged.
- Settings export web branch: local backup downloads
  `toolsync-backup.json`; cloud export downloads `toolsync-export.json`
  and separate `toolsync-inventory.csv` (browser may ask to allow
  multiple downloads). Native Share unchanged. Web reset wording now
  states browser data/login session are deleted, then returns to login.
- Scanner upload-photo fallback (`app/scan.tsx`): Upload Photo on the
  camera screen and on the camera-permission screen, using the same
  `scan-tool` backend, free-limit, remaining-count and no-tool handling
  as camera scans. HEIC/HEIF and very large photos get a clear message.
  Web camera uses front facing; native camera remains back facing.
- Desktop basics: centered web content column max-width 1100 px, web tab
  bar 68 px instead of phone-height 105 px, and initial language from
  `navigator.language` on web (saved language still wins).

Verified locally: `npx tsc --noEmit` clean; `npx expo export --platform
web` succeeds (38 static routes, about 3.6 MB export). Browser smoke
tests in Chrome/Edge/Safari, auth redirect configuration, private
job-photos bucket, legal pages, domain/hosting and Android tester work
remain before public web/customer launch.
