-- Fútbol de Primera: progreso guardado en la cuenta (correr una vez en Supabase → SQL Editor).
-- Cada usuario tiene un solo documento con todo su progreso; solo puede leer y escribir el suyo.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;
-- Permisos de tabla (las reglas de abajo hacen que cada uno vea y toque solo su progreso).
grant select, insert, update, delete on public.saves to authenticated;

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

-- ===== Duelos 1 contra 1 (tateti futbolero y los que vengan) =====
-- La partida (tablero, turnos, jugadas) es pública para quien tenga el link (id al azar).
-- Cada lugar (seat 0 = quien invita, 1 = quien se suma) tiene una clave secreta que solo conoce su dispositivo:
-- solo con esa clave se puede jugar en su turno.
create table if not exists public.duels (
  id text primary key,
  game text not null default 'tateti',
  version int not null default 0,
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.duel_seats (
  id text not null references public.duels (id) on delete cascade,
  seat int not null,
  token text not null,
  primary key (id, seat)
);
alter table public.duels enable row level security;
alter table public.duel_seats enable row level security;
drop policy if exists "ver duelos" on public.duels;
create policy "ver duelos" on public.duels for select using (true);
-- Permiso de lectura para la página (las reglas de arriba limitan qué se ve; las claves están en duel_seats, sin acceso).
grant select on public.duels to anon, authenticated;

-- Actualizaciones en vivo (Supabase Realtime).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'duels') then
    alter publication supabase_realtime add table public.duels;
  end if;
end $$;

create or replace function public.duel_create(p_game text, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
        v_tok text := md5(random()::text || clock_timestamp()::text);
begin
  insert into duels (id, game, state) values (v_id, left(p_game, 20), p_state);
  insert into duel_seats values (v_id, 0, v_tok);
  return jsonb_build_object('id', v_id, 'token', v_tok);
end $$;

-- Sumarse al lugar libre. Devuelve la clave del lugar 1 (o null si ya estaba ocupado).
create or replace function public.duel_join(p_id text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare v_tok text := md5(random()::text || clock_timestamp()::text); v_first int := floor(random() * 2);
begin
  if exists (select 1 from duel_seats where id = p_id and seat = 1) then return null; end if;
  insert into duel_seats values (p_id, 1, v_tok);
  update duels set state = state
      || jsonb_build_object('players', jsonb_build_array(state->'players'->0, left(coalesce(p_name, 'Invitado'), 24)),
                            'status', 'playing', 'turn', v_first, 'turnAt', now()),
    version = version + 1, updated_at = now()
  where id = p_id;
  return v_tok;
end $$;

-- Jugada: solo el lugar que tiene el turno, y sobre la última versión (si no, devuelve false y el cliente recarga).
create or replace function public.duel_update(p_id text, p_token text, p_version int, p_state jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_seat int; v_state jsonb; v_ver int;
begin
  select seat into v_seat from duel_seats where id = p_id and token = p_token;
  if v_seat is null then return false; end if;
  select state, version into v_state, v_ver from duels where id = p_id for update;
  if v_ver <> p_version or v_state->>'status' <> 'playing' or (v_state->>'turn')::int <> v_seat then return false; end if;
  update duels set state = p_state || jsonb_build_object('turnAt', now()), version = version + 1, updated_at = now() where id = p_id;
  return true;
end $$;

-- Si el rival no juega en 60 segundos, el otro puede pasarle el turno.
create or replace function public.duel_skip(p_id text, p_token text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_seat int; v_state jsonb;
begin
  select seat into v_seat from duel_seats where id = p_id and token = p_token;
  if v_seat is null then return false; end if;
  select state into v_state from duels where id = p_id for update;
  if v_state->>'status' <> 'playing' or (v_state->>'turn')::int = v_seat
     or (v_state->>'turnAt')::timestamptz > now() - interval '60 seconds' then return false; end if;
  update duels set state = state || jsonb_build_object('turn', v_seat, 'turnAt', now(),
      'last', jsonb_build_object('seat', 1 - v_seat, 'timeout', true)),
    version = version + 1, updated_at = now() where id = p_id;
  return true;
end $$;

-- Revancha: partida nueva con los mismos dos lugares (y las mismas claves).
create or replace function public.duel_rematch(p_id text, p_token text, p_state jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_seat int; v_new text := substr(md5(random()::text || clock_timestamp()::text), 1, 10); v_old jsonb;
begin
  select seat into v_seat from duel_seats where id = p_id and token = p_token;
  if v_seat is null then return null; end if;
  select state into v_old from duels where id = p_id for update;
  if v_old ? 'rematch' then return v_old->>'rematch'; end if;
  insert into duels (id, game, state) select v_new, game, p_state || jsonb_build_object('turnAt', now()) from duels where id = p_id;
  insert into duel_seats select v_new, seat, token from duel_seats where id = p_id;
  update duels set state = state || jsonb_build_object('rematch', v_new), version = version + 1, updated_at = now() where id = p_id;
  return v_new;
end $$;

grant execute on function public.duel_create(text, jsonb) to anon, authenticated;
grant execute on function public.duel_join(text, text) to anon, authenticated;
grant execute on function public.duel_update(text, text, int, jsonb) to anon, authenticated;
grant execute on function public.duel_skip(text, text) to anon, authenticated;
grant execute on function public.duel_rematch(text, text, jsonb) to anon, authenticated;

-- ===== Novedades ya anunciadas (para no repetir la notificación) =====
create table if not exists public.news_sent (id text primary key, sent_at timestamptz not null default now());
alter table public.news_sent enable row level security;

-- ===== Permisos de la cuenta del servidor (envío de notificaciones, novedades) =====
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
