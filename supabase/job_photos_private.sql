-- ============================================================================
-- DO NOT RUN until explicitly approved. Draft only (prepared 2027-01-01).
-- ============================================================================
-- Goal: make the `job-photos` storage bucket private and scope every
-- read/write to members of the company that owns the object folder
-- (`<companyId>/<file>.jpg`, the path app/jobs.tsx already uploads to).
--
-- Why: today the bucket is public=true and the authenticated write policies
-- are not company-scoped, so anyone who obtains a photo URL can view it
-- without logging in, and any authenticated user can write into any
-- company's folder.
--
-- Prerequisites (see docs/JOB_PHOTOS_SECURITY.md for the full order):
--   1. App version with app/jobPhotos.ts (signed-URL display + public-URL
--      fallback) is released AND is the minimum version in use. Older app
--      versions render jobs.photos public URLs directly and WILL show broken
--      images the moment this runs.
--   2. Preflight queries below have been run and reviewed (existing policy
--      names/definitions saved for rollback, no root-level or non-UUID
--      folder objects that would become unreachable).
--   3. No generic storage.objects policy (one that does not mention
--      'job-photos', e.g. "authenticated can upload to any bucket") is left
--      in place: such a policy would keep cross-company writes possible
--      even after this file runs. This draft deliberately does NOT drop
--      generic policies, because they may serve other buckets; removing or
--      narrowing them is a separate, reviewed decision.
--
-- Preflight (read-only; run manually first, save the output):
--   select id, public from storage.buckets where id = 'job-photos';
--   select policyname, cmd, roles, qual, with_check
--     from pg_policies
--    where schemaname = 'storage' and tablename = 'objects';
--   -- Objects that would become unreachable (not <uuid>/<file>):
--   select name from storage.objects
--    where bucket_id = 'job-photos'
--      and name !~ '^[0-9a-fA-F-]{36}/[^/]+$';
--   -- Folders that are not a known company:
--   select distinct (storage.foldername(name))[1] as folder
--     from storage.objects
--    where bucket_id = 'job-photos'
--      and (storage.foldername(name))[1] not in
--          (select id::text from public.companies);
--
-- Assumptions (verified from app code, re-check in preflight):
--   * public.company_members(company_id uuid, user_id uuid, role text)
--     exists and authenticated users can select their own membership rows
--     (the jobs table policy in supabase/jobs_cloud.sql already relies on
--     the same subquery pattern).
--   * All job photos live at <companyId>/<file>.jpg (app/jobs.tsx upload).
--
-- Rollback: supabase/job_photos_private_rollback.sql
-- ============================================================================

begin;

-- 1. Drop existing policies that specifically target this bucket. The old
--    policy names are not in this repo (bucket was configured in the
--    dashboard), so match on the policy expressions mentioning the bucket
--    instead of guessing names. Generic policies are intentionally left
--    alone (see prerequisite 3 above).
do $$
declare
  pol record;
begin
  for pol in
    select policyname
      from pg_policies
     where schemaname = 'storage'
       and tablename = 'objects'
       and (coalesce(qual, '') ilike '%job-photos%'
            or coalesce(with_check, '') ilike '%job-photos%')
  loop
    execute format('drop policy %I on storage.objects', pol.policyname);
    raise notice 'dropped storage.objects policy: %', pol.policyname;
  end loop;
end $$;

-- 2. Company-scoped policies. The first path folder is the company id;
--    only members of that company may read, upload, replace or delete.
--    Root-level objects have foldername[1] = null and are denied to
--    everyone except service_role. No anon policies: a private bucket plus
--    these policies means photos are reachable only via signed URLs minted
--    for a company member (or the service role).
drop policy if exists "job-photos company members can read" on storage.objects;
create policy "job-photos company members can read"
on storage.objects for select to authenticated
using (
  bucket_id = 'job-photos'
  and exists (
    select 1 from public.company_members cm
     where cm.company_id::text = (storage.foldername(name))[1]
       and cm.user_id = auth.uid()
  )
);

drop policy if exists "job-photos company members can upload" on storage.objects;
create policy "job-photos company members can upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'job-photos'
  and exists (
    select 1 from public.company_members cm
     where cm.company_id::text = (storage.foldername(name))[1]
       and cm.user_id = auth.uid()
  )
);

drop policy if exists "job-photos company members can update" on storage.objects;
create policy "job-photos company members can update"
on storage.objects for update to authenticated
using (
  bucket_id = 'job-photos'
  and exists (
    select 1 from public.company_members cm
     where cm.company_id::text = (storage.foldername(name))[1]
       and cm.user_id = auth.uid()
  )
)
with check (
  bucket_id = 'job-photos'
  and exists (
    select 1 from public.company_members cm
     where cm.company_id::text = (storage.foldername(name))[1]
       and cm.user_id = auth.uid()
  )
);

drop policy if exists "job-photos company members can delete" on storage.objects;
create policy "job-photos company members can delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'job-photos'
  and exists (
    select 1 from public.company_members cm
     where cm.company_id::text = (storage.foldername(name))[1]
       and cm.user_id = auth.uid()
  )
);

-- 3. Make the bucket private LAST, in the same transaction, so there is no
--    window where the bucket is private but the scoped policies are absent.
--    jobs.photos keeps storing the old public URLs; the app derives the
--    storage path from them and signs at display time, so no data update
--    is needed here. (Optional later phase, only after a minimum app
--    version is enforced: rewrite stored URLs to bare paths and switch
--    uploads to store the path. Old clients would break on bare paths.)
update storage.buckets set public = false where id = 'job-photos';

commit;

-- Post-checks (read-only, run after commit):
--   select id, public from storage.buckets where id = 'job-photos';  -- false
--   select policyname, cmd, roles, qual, with_check
--     from pg_policies
--    where schemaname = 'storage' and tablename = 'objects'
--      and (coalesce(qual, '') ilike '%job-photos%'
--           or coalesce(with_check, '') ilike '%job-photos%');
-- Then run the manual test plan in docs/JOB_PHOTOS_SECURITY.md.
