-- Paso 7: admin mínimo y eventos de prueba.
-- Todas las funciones son SECURITY INVOKER: valen las políticas RLS de quien las llama
-- (en la práctica, solo un developer puede escribir configuración).

-- ---------------------------------------------------------------------------
-- Guardar la configuración de un evento (formulario A2) en una sola transacción:
-- el evento, su distancia, sus puntos de control y, al crearlo, sus categorías por defecto.
-- ---------------------------------------------------------------------------
create function public.save_event_config(config jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid := (config -> 'event' ->> 'id')::uuid;
  v_race_id uuid := (config -> 'race' ->> 'id')::uuid;
  v_keep uuid[];
begin
  insert into public.events (id, name, date, location, is_test, max_participants)
  select id, name, date, coalesce(location, ''), coalesce(is_test, false), max_participants
  from jsonb_populate_record(null::public.events, config -> 'event')
  on conflict (id) do update set
    name = excluded.name,
    date = excluded.date,
    location = excluded.location,
    is_test = excluded.is_test,
    max_participants = excluded.max_participants;

  insert into public.races (
    id, event_id, name, modality, swim_distance, bike_distance, run_distance, swim_type,
    pool_length, lane_numbers, max_per_lane, open_water_laps, min_split_seconds,
    scheduled_start_at, countdown_seconds
  )
  select id, v_event_id, name, modality, swim_distance, bike_distance, run_distance, swim_type,
         pool_length, coalesce(lane_numbers, '{}'), coalesce(max_per_lane, 5), open_water_laps,
         coalesce(min_split_seconds, 20), scheduled_start_at, coalesce(countdown_seconds, 5)
  from jsonb_populate_record(null::public.races, config -> 'race')
  on conflict (id) do update set
    name = excluded.name,
    modality = excluded.modality,
    swim_distance = excluded.swim_distance,
    bike_distance = excluded.bike_distance,
    run_distance = excluded.run_distance,
    swim_type = excluded.swim_type,
    pool_length = excluded.pool_length,
    lane_numbers = excluded.lane_numbers,
    max_per_lane = excluded.max_per_lane,
    open_water_laps = excluded.open_water_laps,
    min_split_seconds = excluded.min_split_seconds,
    scheduled_start_at = excluded.scheduled_start_at,
    countdown_seconds = excluded.countdown_seconds;

  -- Puntos de control: se borran los que ya no están; los que quedan se apartan (posición
  -- alta y sin salida) para poder reordenarlos sin chocar con los índices únicos.
  select coalesce(array_agg((c ->> 'id')::uuid), '{}')
  into v_keep
  from jsonb_array_elements(coalesce(config -> 'checkpoints', '[]')) c;

  delete from public.swim_checkpoints where race_id = v_race_id and id <> all (v_keep);
  update public.swim_checkpoints
  set position = position + 1000, is_exit = false
  where race_id = v_race_id;

  insert into public.swim_checkpoints (id, race_id, position, name, distance_from_start, is_exit)
  select id, v_race_id, position, name, distance_from_start, coalesce(is_exit, false)
  from jsonb_populate_recordset(null::public.swim_checkpoints, coalesce(config -> 'checkpoints', '[]'))
  on conflict (id) do update set
    position = excluded.position,
    name = excluded.name,
    distance_from_start = excluded.distance_from_start,
    is_exit = excluded.is_exit;

  -- Categorías por defecto: solo las manda la app al crear el evento.
  insert into public.categories (id, race_id, name, gender, age_min, age_max)
  select id, v_race_id, name, gender, age_min, age_max
  from jsonb_populate_recordset(null::public.categories, coalesce(config -> 'categories', '[]'))
  on conflict (id) do nothing;

  return v_event_id;
end $$;

-- ---------------------------------------------------------------------------
-- Alta manual de un participante con su inscripción, en una sola transacción.
-- Si trae correo y ya existe una cuenta con ese correo, el trigger link_participant lo vincula;
-- si la cuenta se crea después, se vincula al registrarse (handle_new_user).
-- ---------------------------------------------------------------------------
create function public.add_registration(payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.participants (id, first_name, last_name, gender, birth_year, club, email)
  select id, first_name, coalesce(last_name, ''), gender, birth_year, club, email
  from jsonb_populate_record(null::public.participants, payload -> 'participant');

  insert into public.registrations (id, event_id, race_id, category_id, participant_id, bib, status)
  select id, event_id, race_id, category_id, participant_id, bib, coalesce(status, 'registered')
  from jsonb_populate_record(null::public.registrations, payload -> 'registration')
  returning id into v_id;

  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Buscar una cuenta por correo (para asignar jueces). Con RLS, solo el developer ve perfiles
-- ajenos que no comparten evento con él.
-- ---------------------------------------------------------------------------
create function public.profile_by_email(p_email text)
returns table (id uuid, full_name text, email text)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.full_name, p.email
  from public.profiles p
  where lower(p.email) = lower(trim(p_email));
$$;

-- ---------------------------------------------------------------------------
-- "Reiniciar tiempos" de un evento de prueba: anula (nunca borra) todos sus registros de
-- tiempo, con motivo, quién y cuándo, y devuelve a "inscrito" a quienes ya habían largado.
-- Devuelve cuántos registros anuló.
-- ---------------------------------------------------------------------------
create function public.reset_event_times(p_event uuid) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_count int;
begin
  if not public.is_developer() then
    raise exception 'No tienes permiso para hacer esto.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.events where id = p_event and is_test) then
    raise exception 'Solo se reinician los tiempos de un evento de prueba.' using hint = 'NOT_TEST';
  end if;

  update public.timing_events
  set voided = true, voided_by = auth.uid(), voided_at = now(),
      void_reason = 'Reinicio del evento de prueba'
  where event_id = p_event and not voided;
  get diagnostics v_count = row_count;

  update public.registrations
  set status = 'registered', status_reason = null
  where event_id = p_event and status in ('swimming', 'out', 'dns', 'dnf', 'dsq');

  return v_count;
end $$;

-- ---------------------------------------------------------------------------
-- Nunca se borran tiempos de un evento real: no se puede borrar un evento (ni una
-- inscripción) que ya tiene registros de tiempo, salvo que sea de prueba.
-- ---------------------------------------------------------------------------
create function public.guard_event_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not old.is_test and exists (select 1 from public.timing_events where event_id = old.id) then
    raise exception 'Este evento ya tiene tiempos registrados: no se puede borrar.'
      using hint = 'EVENT_HAS_TIMES';
  end if;
  return old;
end $$;

create trigger guard_event_delete before delete on public.events
  for each row execute function public.guard_event_delete();

create function public.guard_registration_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Si el evento ya no existe, es un borrado en cascada de un evento permitido.
  if exists (select 1 from public.events where id = old.event_id and not is_test)
     and exists (select 1 from public.timing_events where registration_id = old.id) then
    raise exception 'Este participante ya tiene tiempos registrados: no se puede quitar.'
      using hint = 'REGISTRATION_HAS_TIMES';
  end if;
  return old;
end $$;

create trigger guard_registration_delete before delete on public.registrations
  for each row execute function public.guard_registration_delete();

revoke execute on function
  public.save_event_config(jsonb), public.add_registration(jsonb),
  public.profile_by_email(text), public.reset_event_times(uuid),
  public.guard_event_delete(), public.guard_registration_delete()
from public, anon;
grant execute on function
  public.save_event_config(jsonb), public.add_registration(jsonb),
  public.profile_by_email(text), public.reset_event_times(uuid)
to authenticated;
