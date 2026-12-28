# MyTools — Έλεγχος και διορθώσεις (28 Δεκ 2026)

Τοπικός έλεγχος μόνο. Δεν έγινε git push, δεν άλλαξε Supabase/GitHub remote,
δεν χρησιμοποιήθηκαν πραγματικά keys. Το `.env` λείπει τοπικά (αναμενόμενο).

## Αποτελέσματα ελέγχων

- `npx tsc --noEmit` → καθαρό (0 errors). Πριν: καθαρό.
- `npm run lint` → 0 errors, 19 warnings. Πριν: 3 errors, 20 warnings.
- `npx expo-doctor` → 18/18 checks passed. Πριν: 16/18.
- `npx expo config` → OK.
- Secret scan (sk-ant / service_role / EXPO_PUBLIC_CLAUDE) → τίποτα στον κώδικα.

## Τι δουλεύει (από κώδικα, όχι live test με λογαριασμό)

Login/register + δημιουργία εταιρείας, inventory, add/assign/return,
warehouse, history (τοπικό), search, PDF export, EN/GR/DE, κατάλογος
εργαλείων, scanner UI + normalization (Voltage Tester κ.λπ.).

## Κρίσιμα ευρήματα

1. **Claude key στο client**: `EXPO_PUBLIC_CLAUDE_KEY` μπαίνει μέσα στο app
   bundle και μπορεί να εξαχθεί από οποιονδήποτε. Για πελάτες απαγορεύεται.
2. **Add worker σπασμένο**: query σε `auth.users` από mobile client δεν
   δουλεύει. Χρειάζεται backend invite (Edge Function/RPC/invite table).
3. **Tools ανά user_id, όχι company**: manager και worker διαφορετικοί
   χρήστες δεν έβλεπαν ίδια εργαλεία. Worker view έψαχνε δικά του user_id.
4. **Cloud duplicates**: duplicate merge υπήρχε μόνο τοπικά· στο Supabase
   κάθε add έβαζε νέο row, οπότε duplicates επέστρεφαν μετά από reload.
5. **Warehouse χωρίς user scope**: select/upsert μόνο με tool_name,
   κίνδυνος σύγκρουσης μεταξύ χρηστών/εταιρειών.
6. **Layout redirect πάντα ενεργό**: κίνδυνος bounce σε dashboard/login
   σε κάθε navigation· χωρίς membership έδινε manager UI.
7. Παλιό εκτεθειμένο Anthropic key (context file): πρέπει revoke.

## Τι διορθώθηκε τοπικά

- Scanner: αφαιρέθηκε direct Anthropic call + EXPO_PUBLIC key από client.
  Τώρα καλεί Supabase Edge Function `scan-tool` (auth required).
  Προστέθηκε server κώδικας `supabase/functions/scan-tool/index.ts`
  (ANTHROPIC_API_KEY μόνο ως server secret, όριο μεγέθους εικόνας).
  **Δεν έγινε deploy** — scanner δεν θα δουλέψει μέχρι deploy + secret.
- Company scoping: νέο `app/company.ts`, tools φορτώνονται/ψάχνονται ανά
  company_id (fallback user_id), add-tool γράφει company_id.
- Cloud duplicate merge στο add-tool: ίδιο εργαλείο αυξάνει quantity στο
  Supabase αντί για νέο row, χωρίς double-count τοπικά.
- toolStore: trim/case-insensitive merge, brand στο match, quantity
  sanitization σε add/assign/return.
- Warehouse: φίλτρο/upsert ανά user_id, onConflict user_id,tool_name.
- Settings add-worker: σταμάτησε το σπασμένο auth.users query· δείχνει
  καθαρά ότι χρειάζεται backend invite, δεν fingάρει επιτυχία.
- Login: validation email/password, έλεγχος error στο company_members.
- Layout: redirect μόνο από login/root, χωρίς membership όχι manager.
- Search: sanitization PostgREST filter χαρακτήρων.
- PDF: HTML escaping + πίνακας εργαλείων στο report (ήταν unused).
- Supabase client: env vars με fallback στο υπάρχον public config.
- `.gitignore` για `.env*`, `.env.example` χωρίς secrets, README setup.
- app.json: όνομα MyTools, expo-camera permission text.
- Dependencies: expo patch updates, αφαίρεση @types/react-native.
- Lint errors διορθώθηκαν, tsconfig exclude για Edge Functions (Deno).

## Τι λείπει για πελάτες

1. Deploy Edge Function scan-tool + νέο Anthropic key ως secret +
   revoke παλιού key + rate limit ανά χρήστη/εταιρεία.
2. Worker invite backend + σύνδεση worker account με assigned tools
   (τώρα assignment είναι ελεύθερο όνομα, όχι user id/email).
3. Έλεγχος RLS σε όλα τα tables με πραγματικούς λογαριασμούς
   manager/worker άλλης εταιρείας (tenant isolation test).
4. Επιβεβαίωση schema: tools.company_id, warehouse_stock unique
   (user_id, tool_name), history_logs cloud insert (τώρα history κυρίως
   τοπικό, cloud μόνο ανάγνωση).
5. Assign/return με ποσότητες παντού συνεπές cloud+local, transfer
   worker→worker, καθαρισμός test data, demo screenshots.
6. Trial/subscription (Stripe), όροι/απόρρητο, λογαριασμοί διαγραφής,
   EAS production builds, App Store / Google Play στοιχεία.
7. Tests (unit/e2e) — τώρα κανένα test framework στο repo.
8. i18n: πολλές οθόνες ακόμα hardcoded αγγλικά.

## Τι χρειάζεται από Denis

- Έγκριση για GitHub write/push των τοπικών αλλαγών.
- Supabase access για RLS/schema έλεγχο και deploy Edge Function.
- Revoke παλιό Anthropic key, νέο key μόνο μέσω secure flow ως secret.
- Απόφαση: worker invite τρόπος, τιμολόγηση/trial, όνομα app τελικό.
- Apple/Google developer + Stripe όταν φτάσουμε δημοσίευση.

## Επόμενα βήματα με προτεραιότητα

1. RLS + schema επαλήθευση στο Supabase (ασφάλεια εταιρειών).
2. Deploy scan-tool + revoke/new key + rate limit.
3. Worker invite backend και worker assignment με πραγματικό user.
4. Live test manager+worker σε 2 συσκευές, demo data καθαρό.
5. Trial/Stripe, legal, store builds.
