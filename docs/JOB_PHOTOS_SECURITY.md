# Job photos security: private bucket + signed URLs

Status: **local prep only (2027-01-01). Nothing has been applied to live
Supabase.** The migration draft must not be run until explicitly approved
and the order below is followed.

## Current state (before migration)

- Storage bucket `job-photos` is `public = true`: anyone who has a photo URL
  can view it without logging in. URLs are unguessable, but they leak via
  screenshots, shared links, logs, or a former worker keeping them.
- Authenticated write policies on `storage.objects` are not company-scoped:
  any logged-in user can upload/replace/delete objects in any company's
  folder (they would need to know/guess paths for replace/delete, but
  upload into another company's folder needs only that company's UUID).
- `app/jobs.tsx` uploads to `<companyId>/<timestamp>-<random>.jpg` and stores
  the **public URL** in `jobs.photos` (text[]). The `jobs` table itself is
  company-scoped by RLS (`supabase/jobs_cloud.sql`).
- The bucket and its current policies were configured in the dashboard;
  their names/definitions are not in this repo.

## What changed locally (safe to ship before migration)

`app/jobPhotos.ts` (new) + `app/jobs.tsx`:

1. **Path derivation, no data migration.** `parseJobPhotoPath()` extracts
   `<companyId>/<file>.jpg` from a stored public URL, signed URL, or bare
   path. Values that are not job-photos objects (local picker URIs, external
   URLs) return null and render as-is. Root-level or nested objects are
   rejected, matching what the planned policies would authorize.
2. **Signed URLs at display time with fallback.** The jobs screen resolves
   all photo values through `resolveJobPhotoUrls()` (one batched
   `createSignedUrls` call, 1-hour TTL, in-memory cache only — signed URLs
   are never persisted). If signing fails for any reason, the stored value
   is used unchanged, so today's public URLs keep working while the bucket
   is still public and even if the current policies don't permit signing.
3. **Upload path validation.** `buildJobPhotoPath()` refuses to upload when
   the company id is not a UUID, instead of creating an object the future
   company-scoped policies could never authorize. The existing local-URI
   fallback on upload failure is unchanged.
4. **Stored format unchanged on purpose.** New uploads still store the
   public URL in `jobs.photos`, because already-installed app versions
   render those entries directly as image URIs and would break on a bare
   storage path. The parser already accepts bare paths, so switching the
   stored format later is a small, separate step.

Net effect before migration: no behaviour change for users (photos display
as before; possibly via signed URL), no schema change, fully reversible by
reverting the commit.

## Migration draft

- `supabase/job_photos_private.sql` — **DO NOT RUN until approved.**
  In one transaction: drops existing policies whose expressions mention
  `job-photos` (names unknown locally, matched dynamically), creates
  SELECT/INSERT/UPDATE/DELETE policies scoped by
  `exists (select 1 from public.company_members cm
           where cm.company_id::text = (storage.foldername(name))[1]
             and cm.user_id = auth.uid())`,
  then sets `storage.buckets.public = false` last.
- `supabase/job_photos_private_rollback.sql` — emergency rollback: drops the
  scoped policies, restores generic authenticated write policies and
  `public = true`. Stored public URLs work again immediately; no data was
  rewritten, so nothing to restore. It re-opens the original hole — fix
  forward after using it.

Known gap the draft deliberately does not close: a **generic**
`storage.objects` policy that doesn't mention `job-photos` (e.g.
"authenticated can upload to any bucket") would survive and keep
cross-company writes possible. The draft doesn't drop generic policies
because they may serve other buckets. Preflight must list all
`storage.objects` policies and a human must decide on any generic ones
before/while running the migration.

## Migration order

1. Ship the app version containing `app/jobPhotos.ts` (iOS first, then
   Android/web). Verify job photos still display and upload.
2. Wait until that version is effectively the minimum in use (old versions
   render public URLs directly). With a tiny user base this can be a
   direct check with known users rather than a forced-update mechanism,
   but it must be a conscious decision, not an assumption.
3. Preflight (read-only queries at the top of the SQL draft): save current
   bucket flag + all `storage.objects` policy definitions for rollback;
   confirm no root-level/non-UUID-folder objects; confirm every folder is
   a known company; review generic policies (see gap above); confirm
   `company_members` shape/RLS allows the policy subquery (same pattern as
   the existing `jobs` policy).
4. Run `supabase/job_photos_private.sql` in a low-traffic moment.
5. Run the post-checks in the SQL file and the test plan below.
6. Optional later phase (separate approval): switch uploads to store the
   bare path and backfill `jobs.photos` URLs to paths. Only after a
   minimum app version is enforced — old clients break on bare paths.
   Not required for security; the private bucket + signed display already
   closes the hole.

## What breaks if applied early

- **Old app versions:** job photos show as broken images (public URL now
  returns an error). Jobs, comments and uploads from old versions still
  work (upload path format is unchanged and company members are authorized),
  only photo display breaks.
- **Any external use of the public URLs** (shared links, documents,
  exports embedding them) stops working. No such use exists in the app
  code today (only `app/jobs.tsx` references the bucket).
- **Objects not under `<companyId>/`** become unreachable for app users
  (service role still sees them). Preflight must find these first.
- **A worker removed from `company_members`** immediately loses photo
  access — intended, but worth knowing before running it.
- Nothing breaks for the new app version: it derives paths from stored
  URLs and signs them; the fallback simply stops being usable.

## Risks / notes

- Signed URLs are bearer links until expiry (1 hour). Anyone a member
  shares one with can view that photo for up to an hour. Acceptable for
  job photos; shorten TTL in `app/jobPhotos.ts` if not.
- Signing adds one batched request per jobs-screen load (cached in memory
  for the TTL). If it fails, display falls back to the stored URL — which
  after migration will be a broken image rather than a security issue.
- A photo screen left open longer than the TTL may fail to reload images
  until the screen is revisited. Revisit re-signs.
- The policy subquery reads `public.company_members` as the authenticated
  user; if that table's RLS ever stops letting users see their own
  membership rows, photo access (and the existing `jobs` policy) breaks
  together. Test plan covers this.
- Company UUIDs appear in object paths and signed URLs. They are
  identifiers, not secrets; authorization comes from `company_members`,
  not from hiding the UUID.
- Local AsyncStorage cache (`toolsync-jobs-v1`) stores the public URLs,
  not signed URLs, so no expiring/leaked links persist on device. After
  migration those cached URLs are only used to derive paths.

## Test plan

Local (done with this prep): parser/resolver unit checks (public URL,
signed URL, bare path, local URI, foreign bucket, root object, nested
path, non-UUID company, cross-company path check, signed resolution with
stubbed storage), `npx tsc --noEmit`, `expo export --platform web`.

After migration, with two test companies A and B and one user each:

1. A uploads a job photo; A sees it (signed URL), including after app
   restart and on web.
2. B cannot see A's job (existing RLS) and, given A's object path, cannot
   create a signed URL or download it (expect storage error/403).
3. B cannot upload into A's folder; A cannot upload into B's folder.
4. B cannot delete/replace an object in A's folder.
5. Anonymous request to the old public URL fails (bucket private).
6. A job created before migration (stored public URL) still displays for A.
7. Removing a user from `company_members` revokes their photo access;
   re-adding restores it.
8. Signed URL works until expiry and fails after (spot-check with a short
   TTL in a test build or manual `createSignedUrl` call).
9. Local/offline photo fallback still behaves as before (job created
   without upload keeps local URI; unchanged behaviour).
10. Rollback drill (staging or accept the risk window): run rollback,
    confirm public URLs and old-version display work again, then re-apply
    migration and repeat checks 1–6.
