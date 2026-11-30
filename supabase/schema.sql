-- Fútbol de Primera: progreso guardado en la cuenta (correr una vez en Supabase → SQL Editor).
-- Cada usuario tiene un solo documento con todo su progreso; solo puede leer y escribir el suyo.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists "leer mi progreso" on public.saves;
create policy "leer mi progreso" on public.saves for select using (auth.uid() = user_id);
drop policy if exists "crear mi progreso" on public.saves;
create policy "crear mi progreso" on public.saves for insert with check (auth.uid() = user_id);
drop policy if exists "actualizar mi progreso" on public.saves;
create policy "actualizar mi progreso" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "borrar mi progreso" on public.saves;
create policy "borrar mi progreso" on public.saves for delete using (auth.uid() = user_id);
