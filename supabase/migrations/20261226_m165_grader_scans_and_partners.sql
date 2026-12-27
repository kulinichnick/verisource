-- 20261226_m165_grader_scans_and_partners.sql
-- Top-of-funnel public grader scan telemetry + 25% recurring affiliate partner registry

create table if not exists public.grader_scans (
  id uuid default gen_random_uuid() primary key,
  hostname text not null,
  brand_name text not null,
  visibility_score integer not null check (visibility_score >= 0 and visibility_score <= 100),
  detected_platform text,
  is_shopify boolean not null default false,
  llms_txt_status text,
  agents_md_status text,
  json_ld_pillars_passed integer not null default 0 check (json_ld_pillars_passed >= 0 and json_ld_pillars_passed <= 3),
  waf_blocked boolean not null default false,
  scan_source text not null default 'web_grader',
  user_id uuid references public.profiles(id) on delete set null,
  user_email text,
  referrer text,
  created_at timestamptz not null default now()
);

create index if not exists idx_grader_scans_created_at on public.grader_scans(created_at desc);
create index if not exists idx_grader_scans_hostname on public.grader_scans(hostname);

alter table public.grader_scans enable row level security;

create table if not exists public.affiliate_partners (
  id uuid default gen_random_uuid() primary key,
  partner_slug text unique not null,
  partner_name text not null,
  partner_email text not null,
  channel_url text not null,
  user_id uuid references public.profiles(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'paused', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_affiliate_partners_email on public.affiliate_partners(partner_email);

alter table public.affiliate_partners enable row level security;

drop policy if exists "affiliate_partners_select_own" on public.affiliate_partners;
create policy "affiliate_partners_select_own" on public.affiliate_partners
  for select to authenticated using (auth.uid() = user_id);

notify pgrst, 'reload schema';
