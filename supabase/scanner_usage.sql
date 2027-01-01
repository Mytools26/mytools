-- ToolSync scanner usage cap (run once in Supabase SQL Editor, project Mytools).
-- Protects Denis: Anthropic is paid per scan by the owner, so free use is
-- capped server-side per company. 20 free scans, then the Edge Function
-- returns SCANNER_LIMIT_REACHED before calling Anthropic.
-- Paid plans keep a limit too (starter 200/month, pro 1000/month) so a
-- growing company has a reason to upgrade. Prices/limits are still a draft
-- until payment + legal setup are final.
--
-- Denis/creator override: plan='owner' is unlimited. claim_scanner_scan
-- always allows it and returns remaining=-1; scans_used still counts for
-- cost visibility. Customers stay capped (free 20, then locked).
-- Owner override examples (run manually in SQL Editor only):
--   insert into public.scanner_usage (company_id, plan, scan_limit)
--   values ('<denis-company-uuid>', 'owner', 0)
--   on conflict (company_id) do update set plan='owner', scan_limit=0, updated_at=now();
--   update public.scanner_usage set plan='starter', scan_limit=200, scans_used=0, period_start=now() where company_id='<uuid>';
--   update public.scanner_usage set plan='pro',     scan_limit=1000, scans_used=0, period_start=now() where company_id='<uuid>';
--   update public.scanner_usage set scan_limit=20, scans_used=0 where company_id='<uuid>'; -- reset free allowance

create table if not exists public.scanner_usage (
  company_id uuid primary key,
  plan text not null default 'free' check (plan in ('free','starter','pro','business','owner')),
  scan_limit integer not null default 20 check (scan_limit >= 0),
  scans_used integer not null default 0 check (scans_used >= 0),
  period_start timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing installs: widen the plan check to include 'owner' (rerunnable).
alter table public.scanner_usage drop constraint if exists scanner_usage_plan_check;
alter table public.scanner_usage
  add constraint scanner_usage_plan_check
  check (plan in ('free','starter','pro','business','owner'));

alter table public.scanner_usage enable row level security;
-- No policies for anon/authenticated on purpose: app users must not read,
-- reset or raise their own counter. Only the Edge Function (service_role)
-- touches this table, through the functions below.
revoke all on public.scanner_usage from anon, authenticated;
grant all on public.scanner_usage to service_role;

-- Atomically claim one scan. Returns allowed=false (without incrementing)
-- when the limit is reached. Paid plans reset monthly; free is one allowance.
create or replace function public.claim_scanner_scan(p_company_id uuid)
returns table (allowed boolean, scans_used integer, scan_limit integer, remaining integer, plan text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.scanner_usage%rowtype;
begin
  insert into public.scanner_usage (company_id) values (p_company_id)
  on conflict (company_id) do nothing;

  -- Monthly reset for paid plans only (never free, never owner).
  update public.scanner_usage su
     set scans_used = 0, period_start = date_trunc('month', now()), updated_at = now()
   where su.company_id = p_company_id
     and su.plan not in ('free', 'owner')
     and su.period_start < date_trunc('month', now());

  -- Owner (Denis, the creator) is unlimited: always allowed, remaining=-1.
  -- scans_used still increments so his own Anthropic cost stays visible.
  update public.scanner_usage su
     set scans_used = su.scans_used + 1, updated_at = now()
   where su.company_id = p_company_id
     and (su.plan = 'owner' or su.scans_used < su.scan_limit)
  returning su.* into v_row;

  if found then
    if v_row.plan = 'owner' then
      return query select true, v_row.scans_used, -1, -1, v_row.plan;
    else
      return query select true, v_row.scans_used, v_row.scan_limit,
                          greatest(v_row.scan_limit - v_row.scans_used, 0), v_row.plan;
    end if;
    return;
  end if;

  select su.* into v_row from public.scanner_usage su where su.company_id = p_company_id;
  return query select false, v_row.scans_used, v_row.scan_limit, 0, v_row.plan;
end;
$$;

-- Give one scan back when the AI provider call fails, so a provider error
-- does not burn the customer's allowance. For owner this only corrects the
-- usage counter; it can never lock him out.
create or replace function public.release_scanner_scan(p_company_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.scanner_usage
     set scans_used = greatest(scans_used - 1, 0), updated_at = now()
   where company_id = p_company_id;
$$;

revoke all on function public.claim_scanner_scan(uuid) from public, anon, authenticated;
revoke all on function public.release_scanner_scan(uuid) from public, anon, authenticated;
grant execute on function public.claim_scanner_scan(uuid) to service_role;
grant execute on function public.release_scanner_scan(uuid) to service_role;
