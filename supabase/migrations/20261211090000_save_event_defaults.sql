-- Arregla "null value in column modality of relation races" en save_event_config.
--
-- Causa: jsonb_populate_record deja en NULL lo que el JSON no trae, y un NULL explícito no
-- usa el DEFAULT de la columna. save_event_config ya completaba algunos campos con coalesce,
-- pero no modality ni swim_type (ni el nombre de la distancia).
--
-- Columnas NOT NULL que escribe esta función y cómo quedan:
--   events.name, events.date        → obligatorios: error claro (EVENT_INVALID) si faltan
--   events.location / is_test       → '' / false
--   races.name                      → 'Distancia'
--   races.modality                  → 'custom'
--   races.swim_type                 → 'pool'
--   races.lane_numbers              → '{}'
--   races.max_per_lane              → 5
--   races.min_split_seconds         → 20
--   races.countdown_seconds         → 5
--   swim_checkpoints.position       → su orden en la lista (1, 2, 3…)
--   swim_checkpoints.name           → 'Punto N'
--   swim_checkpoints.distance_from_start → obligatorio (no hay un valor sensato)
--   swim_checkpoints.is_exit        → el último de la lista
--   categories.name                 → obligatorio (la app siempre lo manda)
-- events.status no se escribe aquí: al crear usa su DEFAULT ('scheduled').

create or replace function public.save_event_config(config jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_event_id uuid := (config -> 'event' ->> 'id')::uuid;
  v_race_id uuid := (config -> 'race' ->> 'id')::uuid;
  v_checkpoints jsonb := coalesce(config -> 'checkpoints', '[]');
  v_count int := jsonb_array_length(coalesce(config -> 'checkpoints', '[]'));
  v_keep uuid[];
begin
  if v_event_id is null or v_race_id is null then
    raise exception 'Faltan los ids del evento o de la distancia.' using hint = 'EVENT_INVALID';
  end if;
  if nullif(trim(config -> 'event' ->> 'name'), '') is null
     or nullif(config -> 'event' ->> 'date', '') is null then
    raise exception 'Falta el nombre o la fecha del evento.' using hint = 'EVENT_INVALID';
  end if;

  insert into public.events (id, name, date, location, is_test, max_participants)
  select id, trim(name), date, coalesce(location, ''), coalesce(is_test, false), max_participants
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
  select id, v_event_id, coalesce(nullif(trim(name), ''), 'Distancia'),
         coalesce(modality, 'custom'), swim_distance, bike_distance, run_distance,
         coalesce(swim_type, 'pool'), pool_length, coalesce(lane_numbers, '{}'),
         coalesce(max_per_lane, 5), open_water_laps, coalesce(min_split_seconds, 20),
         scheduled_start_at, coalesce(countdown_seconds, 5)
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
  select coalesce(array_agg((c ->> 'id')::uuid) filter (where c ->> 'id' is not null), '{}')
  into v_keep
  from jsonb_array_elements(v_checkpoints) c;

  delete from public.swim_checkpoints where race_id = v_race_id and id <> all (v_keep);
  update public.swim_checkpoints
  set position = position + 1000, is_exit = false
  where race_id = v_race_id;

  insert into public.swim_checkpoints (id, race_id, position, name, distance_from_start, is_exit)
  select coalesce(c.id, gen_random_uuid()), v_race_id,
         coalesce(c.position, e.ord::int),
         coalesce(nullif(trim(c.name), ''), 'Punto ' || e.ord),
         c.distance_from_start,
         coalesce(c.is_exit, e.ord = v_count)
  from jsonb_array_elements(v_checkpoints) with ordinality as e(item, ord)
  cross join lateral jsonb_populate_record(null::public.swim_checkpoints, e.item) as c
  on conflict (id) do update set
    position = excluded.position,
    name = excluded.name,
    distance_from_start = excluded.distance_from_start,
    is_exit = excluded.is_exit;

  -- Categorías por defecto: solo las manda la app al crear el evento.
  insert into public.categories (id, race_id, name, gender, age_min, age_max)
  select coalesce(id, gen_random_uuid()), v_race_id, name, gender, age_min, age_max
  from jsonb_populate_recordset(null::public.categories, coalesce(config -> 'categories', '[]'))
  on conflict (id) do nothing;

  return v_event_id;
end $$;

revoke execute on function public.save_event_config(jsonb) from public, anon;
grant execute on function public.save_event_config(jsonb) to authenticated;
