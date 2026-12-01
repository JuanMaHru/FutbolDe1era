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

-- ===== Métricas propias (anónimas) =====
-- Cada dispositivo tiene un id al azar (no se guarda nombre, correo ni IP). La página solo puede anotar eventos;
-- leer los totales lo puede hacer solo un administrador (ver tabla admins) desde /metricas.
create table if not exists public.events (
  id bigserial primary key,
  at timestamptz not null default now(),
  day date not null default (now() at time zone 'America/Argentina/Buenos_Aires')::date,
  device text not null,
  name text not null,
  props jsonb not null default '{}'::jsonb
);
create index if not exists events_day_name on public.events (day, name);
create index if not exists events_device on public.events (device);
alter table public.events enable row level security;

create or replace function public.track_events(p_events jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.events (device, name, props)
  select left(e->>'d', 40), left(e->>'n', 40), coalesce(e->'p', '{}'::jsonb)
  from jsonb_array_elements(p_events) with ordinality as x(e, i)
  where i <= 50 and coalesce(e->>'d', '') <> '' and coalesce(e->>'n', '') <> '' and length((e->'p')::text) < 500;
$$;
grant execute on function public.track_events(jsonb) to anon, authenticated;

-- Administradores (los que pueden ver /metricas). Agregá tu correo UNA vez, a mano, en el SQL Editor:
--   insert into public.admins (email) values ('tu-correo@gmail.com') on conflict do nothing;
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;

create or replace function public.metrics(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public as $$
declare since date := (now() at time zone 'America/Argentina/Buenos_Aires')::date - greatest(1, least(p_days, 180)) + 1;
begin
  if not exists (select 1 from public.admins where email = auth.jwt()->>'email') then
    raise exception 'no autorizado';
  end if;
  return jsonb_build_object(
    'since', since,
    'daily', (select coalesce(jsonb_agg(d order by d->>'day'), '[]') from (
        select jsonb_build_object('day', day, 'devices', count(distinct device),
          'new', count(distinct device) filter (where name = 'visit' and (props->>'new')::boolean)) as d
        from events where day >= since group by day) s),
    'totals', jsonb_build_object(
        'devices', (select count(distinct device) from events),
        'devices_period', (select count(distinct device) from events where day >= since),
        'active7', (select count(distinct device) from events where day > (now() at time zone 'America/Argentina/Buenos_Aires')::date - 7)),
    'games', (select coalesce(jsonb_agg(g order by (g->>'opens')::int desc), '[]') from (
        select jsonb_build_object('game', props->>'game',
          'opens', count(*) filter (where name = 'game_open'),
          'ends', count(*) filter (where name = 'game_end'),
          'wins', count(*) filter (where name = 'game_end' and (props->>'won')::boolean),
          'shares', count(*) filter (where name = 'share')) as g
        from events where day >= since and name in ('game_open', 'game_end', 'share') and props ? 'game'
        group by props->>'game') s),
    'events', (select coalesce(jsonb_object_agg(name, n), '{}') from (
        select name, count(*) n from events where day >= since group by name) s),
    'sources', (select coalesce(jsonb_object_agg(src, n), '{}') from (
        select coalesce(nullif(props->>'src', ''), 'directo') src, count(*) n from events
        where day >= since and name = 'visit' and (props->>'new')::boolean group by 1) s),
    'retention', (select jsonb_build_object(
        'cohort', count(*),
        'd1', count(*) filter (where exists (select 1 from events e2 where e2.device = f.device and e2.day = f.first + 1)),
        'd7', count(*) filter (where exists (select 1 from events e2 where e2.device = f.device and e2.day between f.first + 6 and f.first + 8))
      ) from (select device, min(day) first from events group by device having min(day) >= since and min(day) <= (now() at time zone 'America/Argentina/Buenos_Aires')::date - 8) f)
  );
end $$;
grant execute on function public.metrics(int) to authenticated;

-- ===== Borrar mi cuenta (lo exigen las tiendas) =====
-- Borra al usuario que llama y, en cascada, su progreso guardado.
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- ===== Notificaciones automáticas personalizadas =====
-- Cada dispositivo anotado informa (sin datos personales) cuándo jugó por última vez, su racha de días y cuántos
-- sobres tiene sin abrir. Así el recordatorio de la noche le llega solo a quien no jugó, y el de sobres solo a quien tiene.
alter table public.push_subs add column if not exists last_play date;
alter table public.push_subs add column if not exists streak int not null default 0;
alter table public.push_subs add column if not exists packs int not null default 0;
alter table public.push_subs add column if not exists seen_at timestamptz;

create or replace function public.push_state(p_endpoint text, p_last_play date, p_streak int, p_packs int)
returns void language sql security definer set search_path = public as $$
  update public.push_subs
  set last_play = greatest(coalesce(last_play, p_last_play), p_last_play),
      streak = greatest(0, least(p_streak, 10000)), packs = greatest(0, least(p_packs, 1000)), seen_at = now()
  where endpoint = p_endpoint;
$$;
grant execute on function public.push_state(text, date, int, int) to anon, authenticated;
