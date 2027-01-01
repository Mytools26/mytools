-- ============================================================================
-- DO NOT RUN unless rolling back supabase/job_photos_private.sql.
-- Emergency rollback draft (prepared 2027-01-01).
-- ============================================================================
-- Restores the pre-migration behaviour: bucket public again (stored public
-- URLs in jobs.photos work immediately, including on old app versions) and
-- authenticated users can write without company scoping.
--
-- WARNING: this re-opens the original hole (anyone with a URL can view a
-- photo; any authenticated user can write into any company folder). Use
-- only to un-break production, then fix forward.
--
-- Note: the exact original policy names/definitions are not in this repo
-- (dashboard-configured). Save the pg_policies output from the preflight in
-- job_photos_private.sql before migrating; if exact restoration matters,
-- recreate those saved definitions instead of the generic ones below.
-- Signed URLs already issued keep working until they expire either way.
-- No data is lost by rolling back: jobs.photos was never rewritten.
-- ============================================================================

begin;

drop policy if exists "job-photos company members can read" on storage.objects;
drop policy if exists "job-photos company members can upload" on storage.objects;
drop policy if exists "job-photos company members can update" on storage.objects;
drop policy if exists "job-photos company members can delete" on storage.objects;

-- Generic authenticated write access, matching the pre-migration state as
-- described (not company-scoped). Reads are served by the public bucket.
create policy "job-photos authenticated can upload (rollback)"
on storage.objects for insert to authenticated
with check (bucket_id = 'job-photos');

create policy "job-photos authenticated can update (rollback)"
on storage.objects for update to authenticated
using (bucket_id = 'job-photos')
with check (bucket_id = 'job-photos');

create policy "job-photos authenticated can delete (rollback)"
on storage.objects for delete to authenticated
using (bucket_id = 'job-photos');

update storage.buckets set public = true where id = 'job-photos';

commit;
