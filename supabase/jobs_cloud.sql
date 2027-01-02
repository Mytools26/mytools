create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  created_by uuid not null,
  title text not null,
  address text default '',
  worker text default '',
  job_date text default '',
  start_time text default '',
  end_time text default '',
  break_minutes integer default 0,
  notes text default '',
  photos text[] default '{}',
  comments jsonb default '[]'::jsonb,
  done boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.jobs enable row level security;
drop policy if exists "Company members can access jobs" on public.jobs;
create policy "Company members can access jobs" on public.jobs
for all to authenticated
using (exists (select 1 from public.company_members cm where cm.company_id = jobs.company_id and cm.user_id = auth.uid()))
with check (exists (select 1 from public.company_members cm where cm.company_id = jobs.company_id and cm.user_id = auth.uid()));

alter table public.jobs add column if not exists job_date text default '';
alter table public.jobs add column if not exists start_time text default '';
alter table public.jobs add column if not exists end_time text default '';
alter table public.jobs add column if not exists break_minutes integer default 0;
