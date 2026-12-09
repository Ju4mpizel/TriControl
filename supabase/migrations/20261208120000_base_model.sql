-- TriControl · modelo v2 (docs/DATABASE.md)
-- Tablas, restricciones, triggers, RLS, server_now() y Realtime.
-- Columnas en snake_case; la app traduce a camelCase en src/data/repo/rows.js.
-- Además del modelo, cada tabla lleva created_at / updated_at.

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  global_role text not null default 'user' check (global_role in ('developer', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  date date not null,
  location text not null default '',
  status text not null default 'scheduled'
    check (status in ('draft', 'scheduled', 'live', 'finished')),
  is_test boolean not null default false,
  max_participants int check (max_participants > 0),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.races (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  modality text not null default 'custom' check (modality in (
    'super_sprint', 'sprint', 'paratriathlon', 'olympic',
    'half_ironman', 'ironman', 'ultraman', 'custom'
  )),
  swim_distance int check (swim_distance > 0),
  bike_distance int check (bike_distance > 0),
  run_distance int check (run_distance > 0),
  swim_type text not null default 'pool' check (swim_type in ('pool', 'open_water')),
  pool_length int check (pool_length > 0),
  lane_numbers int[] not null default '{}',
  max_per_lane int not null default 5 check (max_per_lane > 0),
  open_water_laps int check (open_water_laps > 0),
  min_split_seconds int not null default 20 check (min_split_seconds >= 0),
  scheduled_start_at timestamptz,
  countdown_seconds int not null default 5 check (countdown_seconds in (3, 5, 10)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- En piscina la distancia debe ser un número entero de largos (SPEC §4).
  constraint races_whole_lengths check (
    swim_type <> 'pool' or swim_distance is null or pool_length is null
    or swim_distance % pool_length = 0
  ),
  constraint races_lanes_positive check (0 < all (lane_numbers))
);
create index races_event_id_idx on public.races (event_id);

create table public.swim_checkpoints (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races (id) on delete cascade,
  position int not null check (position > 0),
  name text not null check (length(trim(name)) > 0),
  distance_from_start int not null check (distance_from_start > 0),
  is_exit boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (race_id, position)
);
-- Como mucho una salida por distancia (que haya exactamente una lo valida la configuración).
create unique index swim_checkpoints_one_exit on public.swim_checkpoints (race_id) where is_exit;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  gender text check (gender in ('F', 'M')),
  age_min int check (age_min >= 0),
  age_max int check (age_max >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (age_min is null or age_max is null or age_min <= age_max)
);
create index categories_race_id_idx on public.categories (race_id);

create table public.event_staff (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('head_judge', 'judge')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index event_staff_user_id_idx on public.event_staff (user_id);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  first_name text not null check (length(trim(first_name)) > 0),
  last_name text not null default '',
  gender text check (gender in ('F', 'M')),
  birth_year int check (birth_year between 1900 and 2100),
  club text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index participants_user_id_idx on public.participants (user_id);
create index participants_email_idx on public.participants (lower(email));

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  race_id uuid not null references public.races (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  participant_id uuid not null references public.participants (id) on delete cascade,
  bib int not null check (bib > 0),
  cap_color text,
  status text not null default 'registered' check (status in (
    'registered', 'present', 'absent', 'swimming', 'out', 'dns', 'dnf', 'dsq'
  )),
  status_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, bib),
  unique (race_id, participant_id)
);
create index registrations_race_id_idx on public.registrations (race_id);
create index registrations_participant_id_idx on public.registrations (participant_id);

create table public.lane_assignments (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races (id) on delete cascade,
  lane int not null,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  judge_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (race_id, registration_id)
);
create index lane_assignments_race_lane_idx on public.lane_assignments (race_id, lane);

create table public.checkpoint_assignments (
  id uuid primary key default gen_random_uuid(),
  checkpoint_id uuid not null references public.swim_checkpoints (id) on delete cascade,
  judge_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (checkpoint_id, judge_id)
);

create table public.timing_events (
  -- El id lo genera el celular: reenviar con upsert nunca duplica.
  id uuid primary key,
  event_id uuid not null references public.events (id) on delete cascade,
  race_id uuid not null references public.races (id) on delete cascade,
  attempt int not null default 1 check (attempt > 0),
  registration_id uuid references public.registrations (id) on delete cascade,
  checkpoint_id uuid references public.swim_checkpoints (id) on delete set null,
  type text not null check (type in (
    'WAVE_COUNTDOWN_STARTED', 'WAVE_COUNTDOWN_CANCELLED', 'WAVE_STARTED', 'WAVE_STOPPED',
    'WAVE_RESUMED', 'WAVE_RESTARTED', 'LAP', 'CHECKPOINT', 'SWIM_EXIT', 'STATUS_CHANGED',
    'CORRECTION'
  )),
  lap_number int check (lap_number > 0),
  captured_at timestamptz not null,
  judge_id uuid not null references public.profiles (id),
  device_id text not null,
  voided boolean not null default false,
  voided_by uuid references public.profiles (id),
  voided_at timestamptz,
  void_reason text,
  meta jsonb,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index timing_events_race_attempt_idx on public.timing_events (race_id, attempt);
create index timing_events_registration_idx on public.timing_events (registration_id);

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'events', 'races', 'swim_checkpoints', 'categories', 'event_staff',
    'participants', 'registrations', 'lane_assignments', 'checkpoint_assignments', 'timing_events'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Funciones de permisos (security definer: leen sin pasar por RLS y evitan recursión)
-- ---------------------------------------------------------------------------

create function public.is_developer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and global_role = 'developer'
  );
$$;

create function public.staff_role(p_event uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.event_staff where event_id = p_event and user_id = auth.uid();
$$;

create function public.is_staff(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.staff_role(p_event) is not null;
$$;

create function public.is_head_judge(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.staff_role(p_event) = 'head_judge', false);
$$;

create function public.participates(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.registrations r
    join public.participants p on p.id = r.participant_id
    where r.event_id = p_event and p.user_id = auth.uid()
  );
$$;

-- Developer, staff, participante, o evento publicado que no es de prueba.
create function public.can_read_event(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_developer()
      or public.is_staff(p_event)
      or public.participates(p_event)
      or exists (
        select 1 from public.events
        where id = p_event and not is_test and status <> 'draft'
      );
$$;

create function public.race_event(p_race uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select event_id from public.races where id = p_race;
$$;

create function public.checkpoint_event(p_checkpoint uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select r.event_id
  from public.swim_checkpoints c join public.races r on r.id = c.race_id
  where c.id = p_checkpoint;
$$;

-- ¿Comparto algún evento con esa cuenta? (para ver el nombre de los otros jueces)
create function public.shares_event_with(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.event_staff mine
    join public.event_staff theirs on theirs.event_id = mine.event_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user
  );
$$;

-- ---------------------------------------------------------------------------
-- Cuentas: perfil automático y vínculo con participantes por correo
-- ---------------------------------------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1))
  );
  -- Si el admin ya cargó a esta persona con su correo, queda vinculada.
  update public.participants
  set user_id = new.id
  where user_id is null and lower(email) = lower(new.email);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nadie se da a sí mismo el rol developer ni cambia su correo desde la app.
-- (Desde el SQL Editor de Supabase, auth.uid() es null y el cambio se permite.)
create function public.guard_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_developer() then
    if new.global_role is distinct from old.global_role then
      raise exception 'Solo un developer puede cambiar roles.'
        using errcode = '42501', hint = 'FORBIDDEN';
    end if;
    if new.email is distinct from old.email then
      raise exception 'El correo no se cambia desde aquí.'
        using errcode = '42501', hint = 'FORBIDDEN';
    end if;
  end if;
  return new;
end $$;

create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create function public.link_participant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := nullif(lower(trim(new.email)), '');
  if new.user_id is null and new.email is not null then
    select id into new.user_id from public.profiles where lower(email) = new.email;
  end if;
  return new;
end $$;

create trigger link_participant before insert or update of email on public.participants
  for each row execute function public.link_participant();

-- ---------------------------------------------------------------------------
-- Integridad
-- ---------------------------------------------------------------------------

-- Inscripción: distancia del evento, categoría de la distancia, cupo, y el staff solo cambia
-- gorro y estado.
create function public.check_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_count int;
begin
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_developer() then
    if (new.event_id, new.race_id, new.category_id, new.participant_id, new.bib)
       is distinct from (old.event_id, old.race_id, old.category_id, old.participant_id, old.bib)
    then
      raise exception 'Solo puedes cambiar el gorro y el estado.'
        using errcode = '42501', hint = 'FORBIDDEN';
    end if;
  end if;

  if public.race_event(new.race_id) is distinct from new.event_id then
    raise exception 'La distancia es de otro evento.' using hint = 'RACE_OTHER_EVENT';
  end if;
  if new.category_id is not null and not exists (
    select 1 from public.categories where id = new.category_id and race_id = new.race_id
  ) then
    raise exception 'La categoría es de otra distancia.' using hint = 'CATEGORY_OTHER_RACE';
  end if;

  if tg_op = 'INSERT' then
    select max_participants into v_max from public.events where id = new.event_id;
    if v_max is not null then
      select count(*) into v_count from public.registrations where event_id = new.event_id;
      if v_count >= v_max then
        raise exception 'El evento ya llegó a su cupo de % participantes.', v_max
          using hint = 'EVENT_FULL';
      end if;
    end if;
  end if;
  return new;
end $$;

create trigger check_registration before insert or update on public.registrations
  for each row execute function public.check_registration();

-- Carril: piscina, carril habilitado, nadador de la distancia, un solo juez por carril y
-- máximo por carril. El candado evita que dos jueces ganen la carrera al mismo tiempo.
create function public.check_lane_assignment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_race public.races;
  v_count int;
begin
  perform pg_advisory_xact_lock(hashtext(new.race_id::text));
  select * into v_race from public.races where id = new.race_id;

  if v_race.swim_type <> 'pool' then
    raise exception 'Esta distancia es en aguas abiertas: no tiene carriles.'
      using hint = 'NOT_POOL';
  end if;
  if not (new.lane = any (v_race.lane_numbers)) then
    raise exception 'El carril % no está habilitado.', new.lane using hint = 'LANE_INVALID';
  end if;
  if not exists (
    select 1 from public.registrations where id = new.registration_id and race_id = new.race_id
  ) then
    raise exception 'El nadador es de otra distancia.' using hint = 'REGISTRATION_OTHER_RACE';
  end if;
  if exists (
    select 1 from public.lane_assignments
    where race_id = new.race_id and lane = new.lane and judge_id <> new.judge_id and id <> new.id
  ) then
    raise exception 'El carril % lo tiene otro juez.', new.lane using hint = 'LANE_TAKEN';
  end if;
  select count(*) into v_count from public.lane_assignments
  where race_id = new.race_id and lane = new.lane and id <> new.id;
  if v_count >= v_race.max_per_lane then
    raise exception 'El carril % ya tiene % nadadores.', new.lane, v_race.max_per_lane
      using hint = 'LANE_FULL';
  end if;
  return new;
end $$;

create trigger check_lane_assignment before insert or update on public.lane_assignments
  for each row execute function public.check_lane_assignment();

-- Registros de tiempo: distancia del evento y, al actualizar, solo se pueden anular.
create function public.check_timing_event() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.race_event(new.race_id) is distinct from new.event_id then
    raise exception 'La distancia es de otro evento.' using hint = 'RACE_OTHER_EVENT';
  end if;
  if tg_op = 'UPDATE' then
    if (new.event_id, new.race_id, new.attempt, new.registration_id, new.checkpoint_id, new.type,
        new.lap_number, new.captured_at, new.judge_id, new.device_id, new.meta)
       is distinct from
       (old.event_id, old.race_id, old.attempt, old.registration_id, old.checkpoint_id, old.type,
        old.lap_number, old.captured_at, old.judge_id, old.device_id, old.meta)
    then
      raise exception 'Un registro de tiempo no se modifica: se anula.'
        using errcode = '42501', hint = 'IMMUTABLE';
    end if;
    if old.voided and not new.voided then
      raise exception 'Un registro anulado no se puede reactivar.'
        using errcode = '42501', hint = 'IMMUTABLE';
    end if;
    new.received_at := old.received_at;
  end if;
  return new;
end $$;

create trigger check_timing_event before insert or update on public.timing_events
  for each row execute function public.check_timing_event();

-- ---------------------------------------------------------------------------
-- Alta de un evento completo en una sola transacción (lo usa "Crear evento de prueba").
-- security invoker: valen las políticas RLS de quien la llama (solo developer).
-- ---------------------------------------------------------------------------

create function public.create_event_bundle(bundle jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid;
begin
  insert into public.events (id, name, date, location, status, is_test, max_participants)
  select id, name, date, location, coalesce(status, 'scheduled'), coalesce(is_test, false),
         max_participants
  from jsonb_populate_record(null::public.events, bundle -> 'event')
  returning id into v_event_id;

  insert into public.races (
    id, event_id, name, modality, swim_distance, bike_distance, run_distance, swim_type,
    pool_length, lane_numbers, max_per_lane, open_water_laps, min_split_seconds,
    scheduled_start_at, countdown_seconds
  )
  select id, event_id, name, modality, swim_distance, bike_distance, run_distance, swim_type,
         pool_length, coalesce(lane_numbers, '{}'), coalesce(max_per_lane, 5), open_water_laps,
         coalesce(min_split_seconds, 20), scheduled_start_at, coalesce(countdown_seconds, 5)
  from jsonb_populate_recordset(null::public.races, coalesce(bundle -> 'races', '[]'));

  insert into public.categories (id, race_id, name, gender, age_min, age_max)
  select id, race_id, name, gender, age_min, age_max
  from jsonb_populate_recordset(null::public.categories, coalesce(bundle -> 'categories', '[]'));

  insert into public.participants (id, user_id, first_name, last_name, gender, birth_year, club, email)
  select id, user_id, first_name, coalesce(last_name, ''), gender, birth_year, club, email
  from jsonb_populate_recordset(null::public.participants, coalesce(bundle -> 'participants', '[]'));

  insert into public.registrations (id, event_id, race_id, category_id, participant_id, bib, cap_color, status)
  select id, event_id, race_id, category_id, participant_id, bib, cap_color,
         coalesce(status, 'registered')
  from jsonb_populate_recordset(null::public.registrations, coalesce(bundle -> 'registrations', '[]'));

  insert into public.event_staff (id, event_id, user_id, role)
  select coalesce(id, gen_random_uuid()), event_id, user_id, role
  from jsonb_populate_recordset(null::public.event_staff, coalesce(bundle -> 'staff', '[]'));

  return v_event_id;
end $$;

-- ---------------------------------------------------------------------------
-- Hora del servidor, para corregir el reloj de cada celular
-- ---------------------------------------------------------------------------

create function public.server_now() returns timestamptz
language sql stable as $$
  select now();
$$;

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.server_now() to anon;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.races enable row level security;
alter table public.swim_checkpoints enable row level security;
alter table public.categories enable row level security;
alter table public.event_staff enable row level security;
alter table public.participants enable row level security;
alter table public.registrations enable row level security;
alter table public.lane_assignments enable row level security;
alter table public.checkpoint_assignments enable row level security;
alter table public.timing_events enable row level security;

-- profiles: la propia, la de quienes comparten evento conmigo, o todas si soy developer.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_developer() or public.shares_event_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_developer())
  with check (id = auth.uid() or public.is_developer());

-- events y su configuración: leer según can_read_event; escribir solo developer.
create policy events_select on public.events for select to authenticated
  using (public.can_read_event(id));
create policy events_write on public.events for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

create policy races_select on public.races for select to authenticated
  using (public.can_read_event(event_id));
create policy races_write on public.races for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

create policy swim_checkpoints_select on public.swim_checkpoints for select to authenticated
  using (public.can_read_event(public.race_event(race_id)));
create policy swim_checkpoints_write on public.swim_checkpoints for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

create policy categories_select on public.categories for select to authenticated
  using (public.can_read_event(public.race_event(race_id)));
create policy categories_write on public.categories for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

-- event_staff: el developer, el propio jefe del registro y el staff del evento.
create policy event_staff_select on public.event_staff for select to authenticated
  using (public.is_developer() or user_id = auth.uid() or public.is_staff(event_id));
create policy event_staff_write on public.event_staff for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

-- participants: el developer, la persona vinculada y el staff de un evento donde compite.
create policy participants_select on public.participants for select to authenticated
  using (
    public.is_developer()
    or user_id = auth.uid()
    or exists (
      select 1 from public.registrations r
      where r.participant_id = participants.id and public.is_staff(r.event_id)
    )
  );
create policy participants_write on public.participants for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

-- registrations: leer staff, developer y el propio participante; el staff cambia gorro y
-- estado (el trigger limita las columnas); altas y bajas solo developer.
create policy registrations_select on public.registrations for select to authenticated
  using (
    public.is_developer()
    or public.is_staff(event_id)
    or exists (
      select 1 from public.participants p
      where p.id = registrations.participant_id and p.user_id = auth.uid()
    )
  );
create policy registrations_insert on public.registrations for insert to authenticated
  with check (public.is_developer());
create policy registrations_update on public.registrations for update to authenticated
  using (public.is_developer() or public.is_staff(event_id))
  with check (public.is_developer() or public.is_staff(event_id));
create policy registrations_delete on public.registrations for delete to authenticated
  using (public.is_developer());

-- lane_assignments: el staff lee; cada juez maneja solo sus propias asignaciones.
create policy lane_assignments_select on public.lane_assignments for select to authenticated
  using (public.is_developer() or public.is_staff(public.race_event(race_id)));
create policy lane_assignments_insert on public.lane_assignments for insert to authenticated
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_staff(public.race_event(race_id)))
  );
create policy lane_assignments_update on public.lane_assignments for update to authenticated
  using (public.is_developer() or judge_id = auth.uid())
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_staff(public.race_event(race_id)))
  );
create policy lane_assignments_delete on public.lane_assignments for delete to authenticated
  using (public.is_developer() or judge_id = auth.uid());

-- checkpoint_assignments: igual que los carriles, por boya.
create policy checkpoint_assignments_select on public.checkpoint_assignments for select
  to authenticated
  using (public.is_developer() or public.is_staff(public.checkpoint_event(checkpoint_id)));
create policy checkpoint_assignments_insert on public.checkpoint_assignments for insert
  to authenticated
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_staff(public.checkpoint_event(checkpoint_id)))
  );
create policy checkpoint_assignments_delete on public.checkpoint_assignments for delete
  to authenticated
  using (public.is_developer() or judge_id = auth.uid());

-- timing_events: leer staff, developer y el participante (sus propios tiempos); insertar
-- registros propios (los de largada y las correcciones, solo el juez principal); actualizar
-- solo para anular (el trigger lo garantiza). Nunca DELETE: no hay política.
create policy timing_events_select on public.timing_events for select to authenticated
  using (
    public.is_developer()
    or public.is_staff(event_id)
    or exists (
      select 1
      from public.registrations r join public.participants p on p.id = r.participant_id
      where r.id = timing_events.registration_id and p.user_id = auth.uid()
    )
  );
create policy timing_events_insert on public.timing_events for insert to authenticated
  with check (
    public.is_developer()
    or (
      judge_id = auth.uid()
      and public.is_staff(event_id)
      and (
        type not in (
          'WAVE_COUNTDOWN_STARTED', 'WAVE_COUNTDOWN_CANCELLED', 'WAVE_STARTED', 'WAVE_STOPPED',
          'WAVE_RESUMED', 'WAVE_RESTARTED', 'CORRECTION'
        )
        or public.is_head_judge(event_id)
      )
    )
  );
create policy timing_events_update on public.timing_events for update to authenticated
  using (public.is_developer() or judge_id = auth.uid() or public.is_head_judge(event_id))
  with check (public.is_developer() or public.is_staff(event_id));

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

-- replica identity full: los DELETE llegan con la fila completa.
alter table public.lane_assignments replica identity full;
alter table public.checkpoint_assignments replica identity full;
alter table public.registrations replica identity full;
alter table public.timing_events replica identity full;

alter publication supabase_realtime add table
  public.lane_assignments,
  public.checkpoint_assignments,
  public.timing_events,
  public.registrations;
