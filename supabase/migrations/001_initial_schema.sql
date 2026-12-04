-- DSKILUSHANG DESIGNER
-- Initial database schema. Review and run manually in Supabase SQL Editor.
-- This migration does NOT create an administrator account or configure Storage buckets.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.site_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  alt_text text not null default '',
  visibility text not null default 'private'
    check (visibility in ('public', 'private')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null default '',
  description text not null default '',
  category text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  is_visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  url text not null,
  target text not null default '_self'
    check (target in ('_self', '_blank')),
  is_visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists projects_public_order_idx
  on public.projects (position, created_at desc)
  where is_published = true;

create index if not exists services_visible_order_idx
  on public.services (position)
  where is_visible = true;

create index if not exists navigation_visible_order_idx
  on public.navigation_items (position)
  where is_visible = true;

create index if not exists media_assets_visibility_created_idx
  on public.media_assets (visibility, created_at desc);

alter table public.media_assets enable row level security;
alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.navigation_items enable row level security;
alter table public.site_settings enable row level security;

-- Public visitors can read only content explicitly marked as public.
create policy "Public can read published projects"
  on public.projects for select to anon, authenticated
  using (is_published = true);

create policy "Public can read visible services"
  on public.services for select to anon, authenticated
  using (is_visible = true);

create policy "Public can read visible navigation"
  on public.navigation_items for select to anon, authenticated
  using (is_visible = true);

create policy "Public can read public settings"
  on public.site_settings for select to anon, authenticated
  using (is_public = true);

create policy "Public can read public media metadata"
  on public.media_assets for select to anon, authenticated
  using (visibility = 'public');

-- The owner is the only account authorized to manage site content.
create policy "Site admin manages media"
  on public.media_assets for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Site admin manages projects"
  on public.projects for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Site admin manages services"
  on public.services for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Site admin manages navigation"
  on public.navigation_items for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Site admin manages settings"
  on public.site_settings for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

-- Explicit grants; RLS remains the authorization boundary.
grant select on public.media_assets, public.projects, public.services,
  public.navigation_items, public.site_settings to anon, authenticated;

grant insert, update, delete on public.media_assets, public.projects,
  public.services, public.navigation_items, public.site_settings to authenticated;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create trigger services_set_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

create trigger navigation_items_set_updated_at
  before update on public.navigation_items
  for each row execute function public.set_updated_at();

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

commit;

-- IMPORTANT NEXT STEPS (manual, after creating the owner in Supabase Auth):
-- 1. Disable public sign-ups in Supabase Auth settings.
-- 2. Insert only the owner's Auth user UUID:
--    insert into private.site_admins (user_id) values ('OWNER-AUTH-USER-UUID');
-- 3. Configure Storage separately with explicit private/public bucket policies.
-- Do not expose a Supabase secret/service_role key in the website.
