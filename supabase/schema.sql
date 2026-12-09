-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query

-- 1. Categories table
create table if not exists public.work_categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Projects / Latest Work items table
create table if not exists public.work_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null default '',
  media_type text not null check (media_type in ('image', 'video')),
  src text not null,
  poster text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Seed the 4 default categories
insert into public.work_categories (name, sort_order)
values
  ('Interiors', 1),
  ('Exteriors', 2),
  ('Construction', 3),
  ('Architecture', 4)
on conflict (name) do nothing;

-- 4. Enable Row Level Security (RLS)
alter table public.work_categories enable row level security;
alter table public.work_items enable row level security;

-- Public read access for all website visitors
create policy "Public can read work_categories"
  on public.work_categories for select
  using (true);

create policy "Public can read work_items"
  on public.work_items for select
  using (true);

-- Only logged-in admin users can insert/update/delete
create policy "Authenticated can insert work_categories"
  on public.work_categories for insert
  to authenticated
  with check (true);

create policy "Authenticated can update work_categories"
  on public.work_categories for update
  to authenticated
  using (true);

create policy "Authenticated can delete work_categories"
  on public.work_categories for delete
  to authenticated
  using (true);

create policy "Authenticated can insert work_items"
  on public.work_items for insert
  to authenticated
  with check (true);

create policy "Authenticated can update work_items"
  on public.work_items for update
  to authenticated
  using (true);

create policy "Authenticated can delete work_items"
  on public.work_items for delete
  to authenticated
  using (true);

-- 5. Create public storage bucket for uploaded photos and videos
insert into storage.buckets (id, name, public)
values ('latest-work', 'latest-work', true)
on conflict (id) do nothing;

-- Storage RLS: anyone can view, only logged-in admin can upload/delete
create policy "Public can view latest-work media"
  on storage.objects for select
  using (bucket_id = 'latest-work');

create policy "Authenticated can upload latest-work media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'latest-work');

create policy "Authenticated can update latest-work media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'latest-work');

create policy "Authenticated can delete latest-work media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'latest-work');
