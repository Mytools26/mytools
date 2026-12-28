# ToolSync release identity proposal (not applied)

Current identity is still the old MyTools/template identity:

- Expo slug: `my-app`
- URL scheme: `myapp`
- iOS bundle ID: `com.mytools.app`
- Android package: `com.mytools.app`
- EAS project: existing project id in `app.json` (keep until a deliberate
  migration; changing it breaks updates for installed builds)

Do **not** change these casually. Bundle ID/package are permanent once
published in a store, and slug/scheme affect deep links and updates.

## Recommended target (after checks)

- App name: **ToolSync**
- Expo slug: `toolsync`
- URL scheme: `toolsync`
- iOS bundle ID / Android package: `de.toolsync.app` if a German
  `toolsync.de` domain is owned; otherwise `app.toolsync.mobile` or
  another reverse-domain Denis actually controls.

Avoid `com.toolsync.app` unless Denis owns/controls `toolsync.com` or
has the trademark position checked. A bundle ID does not legally prove
ownership, but using another company's domain invites store/trademark
trouble.

## Checks before changing anything

1. Domain: `toolsync.de`, `toolsync.app`, `toolsync.com` availability/price.
2. App Store + Google Play: existing apps named ToolSync.
3. Trademark: DPMA/EUIPO search for ToolSync in software classes.
4. Company register / web search for German firms already using it.
5. Decide operator name for store listing (Denis / sole proprietorship).

## Migration order when Denis approves

1. Register domain, create support email on that domain.
2. Create new EAS project or rename slug deliberately; test preview build.
3. Change slug/scheme/bundle/package in one commit; fresh install test.
4. Set invite redirect + password-reset deep links to `toolsync://`.
5. Only then store listings, screenshots, privacy/terms URLs.

Until then the demo can run with the current identity; it is invisible
to a customer watching the app screens.
