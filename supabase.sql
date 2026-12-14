create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  photo_url text not null,
  created_at timestamptz not null default now()
);

alter table public.wishes enable row level security;

create policy "Anyone can submit wishes"
  on public.wishes for insert
  to anon
  with check (true);

create policy "Anyone can view wishes"
  on public.wishes for select
  to anon
  using (true);
