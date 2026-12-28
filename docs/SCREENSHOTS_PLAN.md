# ToolSync screenshots & store assets plan

App icon/splash/adaptive/monochrome/favicon are done (2026-12-28) from
`assets/images/toolsync-icon-source.webp`. Brand: dark navy `#0D1933`,
orange wrench, blue gear, white check. Old Expo template assets are kept
in `assets/images/backup-expo-template/`.

## Assets to produce
- ~~App icon 1024×1024, Android adaptive foreground/background/monochrome,
  splash, favicon~~ — done.
- Google Play feature graphic 1024×500.
- Phone screenshots: iPhone 6.7" + 6.5", Android phone; tablet only if
  listing targets tablets. DE first, then EN, GR optional.

## Screenshot set (6, same order every language)
1. Dashboard — "Know who has which tool" / counts visible.
2. Inventory — search + statuses (Available / In Use).
3. Assign tool to worker (email convention visible in demo data).
4. Worker view — only own tools.
5. History — ADD/ASSIGN/RETURN movements.
6. PDF export / worker report.
Scanner screenshot only after Anthropic key + real scan test.

## Demo data for screenshots
Use a clean screenshot company (fictional Elektro firm, ~12 realistic
tools, 3 workers with example emails on a domain Denis controls or
`example.com`). No real customer names, no personal emails, no
ToolSync Demo test rows. See `docs/ADMIN_DEMO_DATA_PLAN.md`.

## Capture method
EAS preview build on real device/simulator, consistent status bar,
dark theme, same data set per language (switch app language EN/DE/GR).
Keep source PNGs outside git or in `store-assets/` if small; do not
commit huge binaries without need.
