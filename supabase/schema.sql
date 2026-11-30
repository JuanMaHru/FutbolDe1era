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

-- ===== Avisos (notificaciones push) =====
-- Cada dispositivo que acepta avisos deja su "suscripción". Nadie puede leer la tabla desde la página:
-- solo se anota o se borra con las dos funciones de abajo, y la lee el envío diario (con la service_role, en GitHub).
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  lang text not null default 'es',
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;

create or replace function public.subscribe_push(p_endpoint text, p_p256dh text, p_auth text, p_lang text default 'es')
returns void language sql security definer set search_path = public as $$
  insert into public.push_subs (endpoint, p256dh, auth, lang) values (p_endpoint, p_p256dh, p_auth, coalesce(p_lang, 'es'))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
$$;
create or replace function public.unsubscribe_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint;
$$;
grant execute on function public.subscribe_push(text, text, text, text) to anon, authenticated;
grant execute on function public.unsubscribe_push(text) to anon, authenticated;
