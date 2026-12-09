-- Prueba de las políticas RLS y los triggers (paso 6).
-- Cómo usarla: pégala entera en el SQL Editor de Supabase y ejecútala.
-- Crea cuentas y datos de prueba dentro de una transacción, se hace pasar por cada cuenta y
-- al final lo deshace todo (rollback): no deja nada en la base.
-- Si algo falla, se detiene con "FALLA: …". Si todo está bien, el último resultado dice
-- "RLS OK".

begin;

-- Cuentas: developer (d1), dos jueces (a1, a2), una cuenta sin rol (b1) y un participante (c1).
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000000d1', 'dev@rls.test', '{"full_name":"Dev"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a1', 'juez1@rls.test', '{"full_name":"Juez Uno"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'juez2@rls.test', '{"full_name":"Juez Dos"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'nadie@rls.test', '{"full_name":"Sin Rol"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'nadador@rls.test', '{"full_name":"Nadador"}', 'authenticated', 'authenticated');
update public.profiles set global_role = 'developer'
where id = '00000000-0000-0000-0000-0000000000d1';

-- Evento publicado (e1) y de prueba (e2), cada uno con una distancia de carriles 1 y 2, máx. 1.
insert into public.events (id, name, date, status, is_test) values
  ('00000000-0000-0000-0000-0000000000e1', 'Publicado', current_date, 'scheduled', false),
  ('00000000-0000-0000-0000-0000000000e2', 'De prueba', current_date, 'scheduled', true);
insert into public.races (id, event_id, name, swim_distance, pool_length, lane_numbers, max_per_lane) values
  ('00000000-0000-0000-0000-0000000001f1', '00000000-0000-0000-0000-0000000000e1', 'Sprint', 750, 50, '{1,2}', 1),
  ('00000000-0000-0000-0000-0000000001f2', '00000000-0000-0000-0000-0000000000e2', 'Sprint', 750, 50, '{1,2}', 1);
-- p1 se vincula solo con la cuenta c1 por el correo (en mayúsculas a propósito).
insert into public.participants (id, first_name, email) values
  ('00000000-0000-0000-0000-0000000002a1', 'Nadador', 'NADADOR@rls.test'),
  ('00000000-0000-0000-0000-0000000002a2', 'Otra', null),
  ('00000000-0000-0000-0000-0000000002a3', 'Otro', null);
insert into public.registrations (id, event_id, race_id, participant_id, bib) values
  ('00000000-0000-0000-0000-0000000003a1', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000001f2', '00000000-0000-0000-0000-0000000002a1', 1),
  ('00000000-0000-0000-0000-0000000003a2', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000001f2', '00000000-0000-0000-0000-0000000002a2', 2),
  ('00000000-0000-0000-0000-0000000003a3', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000001f2', '00000000-0000-0000-0000-0000000002a3', 3);
insert into public.event_staff (event_id, user_id, role) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a1', 'judge'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a2', 'head_judge');

do $$ begin
  if (select user_id from public.participants where id = '00000000-0000-0000-0000-0000000002a1')
     is distinct from '00000000-0000-0000-0000-0000000000c1' then
    raise exception 'FALLA: el participante no se vinculó a su cuenta por correo';
  end if;
end $$;

-- Helper: hacerse pasar por una cuenta (solo en esta transacción).
create function pg_temp.login(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

-- Lee todas las tablas con la cuenta actual: si alguna política tuviera un ciclo, salta aquí
-- con "infinite recursion detected" y el nombre de la tabla.
create function pg_temp.read_all(who text) returns void language plpgsql as $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'events', 'races', 'swim_checkpoints', 'categories', 'event_staff',
    'participants', 'registrations', 'lane_assignments', 'checkpoint_assignments', 'timing_events'
  ] loop
    begin
      execute format('select count(*) from public.%I', t);
    exception when others then
      raise exception 'FALLA: % no puede leer % (%)', who, t, sqlerrm;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Cuenta sin rol (b1)
-- ---------------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
set local role authenticated;
select pg_temp.read_all('la cuenta sin rol');
do $$ begin
  if (select count(*) from public.events) <> 1 then
    raise exception 'FALLA: sin rol debería ver solo el evento publicado';
  end if;
  if exists (select 1 from public.events where is_test) then
    raise exception 'FALLA: sin rol ve un evento de prueba';
  end if;
  if (select count(*) from public.registrations) <> 0 then
    raise exception 'FALLA: sin rol ve inscripciones';
  end if;
  if (select count(*) from public.profiles) <> 1 then
    raise exception 'FALLA: sin rol ve perfiles ajenos';
  end if;
  begin
    insert into public.events (name, date) values ('Intruso', current_date);
    raise exception 'FALLA: sin rol pudo crear un evento';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set global_role = 'developer'
    where id = '00000000-0000-0000-0000-0000000000b1';
    raise exception 'FALLA: una cuenta se hizo developer sola';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Juez (a1) del evento de prueba
-- ---------------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
set local role authenticated;
select pg_temp.read_all('el juez');
do $$ begin
  if not exists (select 1 from public.events where id = '00000000-0000-0000-0000-0000000000e2') then
    raise exception 'FALLA: el juez no ve su evento de prueba';
  end if;
  if (select count(*) from public.registrations) <> 3 then
    raise exception 'FALLA: el juez debería ver las 3 inscripciones de su evento';
  end if;
  if (select count(*) from public.profiles) <> 2 then
    raise exception 'FALLA: el juez debería ver su perfil y el del otro juez del evento';
  end if;

  -- Toma el carril 1 con un nadador.
  insert into public.lane_assignments (race_id, lane, registration_id, judge_id) values
    ('00000000-0000-0000-0000-0000000001f2', 1, '00000000-0000-0000-0000-0000000003a1',
     '00000000-0000-0000-0000-0000000000a1');

  begin
    insert into public.lane_assignments (race_id, lane, registration_id, judge_id) values
      ('00000000-0000-0000-0000-0000000001f2', 2, '00000000-0000-0000-0000-0000000003a2',
       '00000000-0000-0000-0000-0000000000a2');
    raise exception 'FALLA: el juez asignó un carril a nombre de otro juez';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.lane_assignments (race_id, lane, registration_id, judge_id) values
      ('00000000-0000-0000-0000-0000000001f2', 1, '00000000-0000-0000-0000-0000000003a2',
       '00000000-0000-0000-0000-0000000000a1');
    raise exception 'FALLA: el carril pasó del máximo';
  exception when others then
    if sqlerrm like 'FALLA%' then raise; end if;
  end;

  begin
    insert into public.lane_assignments (race_id, lane, registration_id, judge_id) values
      ('00000000-0000-0000-0000-0000000001f2', 3, '00000000-0000-0000-0000-0000000003a2',
       '00000000-0000-0000-0000-0000000000a1');
    raise exception 'FALLA: aceptó un carril que no está habilitado';
  exception when others then
    if sqlerrm like 'FALLA%' then raise; end if;
  end;

  -- Gorro sí; dorsal no.
  update public.registrations set cap_color = 'Verde'
  where id = '00000000-0000-0000-0000-0000000003a1';
  begin
    update public.registrations set bib = 99 where id = '00000000-0000-0000-0000-0000000003a1';
    raise exception 'FALLA: el juez cambió un dorsal';
  exception when insufficient_privilege then null;
  end;

  -- Un largo propio sí; una largada no (es del juez principal).
  insert into public.timing_events (id, event_id, race_id, registration_id, type, lap_number,
                                    captured_at, judge_id, device_id) values
    ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000000e2',
     '00000000-0000-0000-0000-0000000001f2', '00000000-0000-0000-0000-0000000003a1', 'LAP', 1,
     now(), '00000000-0000-0000-0000-0000000000a1', 'test');
  begin
    insert into public.timing_events (id, event_id, race_id, type, captured_at, judge_id, device_id)
    values (gen_random_uuid(), '00000000-0000-0000-0000-0000000000e2',
            '00000000-0000-0000-0000-0000000001f2', 'WAVE_STARTED', now(),
            '00000000-0000-0000-0000-0000000000a1', 'test');
    raise exception 'FALLA: un juez dio la largada';
  exception when insufficient_privilege then null;
  end;

  -- Un registro de tiempo no se modifica ni se borra: solo se anula.
  begin
    update public.timing_events set lap_number = 2 where id = '00000000-0000-0000-0000-0000000004a1';
    raise exception 'FALLA: se modificó un registro de tiempo';
  exception when insufficient_privilege then null;
  end;
  delete from public.timing_events where id = '00000000-0000-0000-0000-0000000004a1';
  if not exists (select 1 from public.timing_events where id = '00000000-0000-0000-0000-0000000004a1') then
    raise exception 'FALLA: se borró un registro de tiempo';
  end if;
  update public.timing_events set voided = true, voided_by = '00000000-0000-0000-0000-0000000000a1',
    voided_at = now(), void_reason = 'Prueba'
  where id = '00000000-0000-0000-0000-0000000004a1';
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Juez principal (a2): no puede tomar el carril de otro juez
-- ---------------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a2');
set local role authenticated;
select pg_temp.read_all('el juez principal');
do $$ begin
  begin
    insert into public.lane_assignments (race_id, lane, registration_id, judge_id) values
      ('00000000-0000-0000-0000-0000000001f2', 1, '00000000-0000-0000-0000-0000000003a2',
       '00000000-0000-0000-0000-0000000000a2');
    raise exception 'FALLA: dos jueces en el mismo carril';
  exception when others then
    if sqlerrm like 'FALLA%' then raise; end if;
  end;
  insert into public.timing_events (id, event_id, race_id, type, captured_at, judge_id, device_id)
  values (gen_random_uuid(), '00000000-0000-0000-0000-0000000000e2',
          '00000000-0000-0000-0000-0000000001f2', 'WAVE_STARTED', now(),
          '00000000-0000-0000-0000-0000000000a2', 'test');
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Participante (c1): ve su evento de prueba y solo su inscripción
-- ---------------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000c1');
set local role authenticated;
select pg_temp.read_all('el participante');
do $$ begin
  if (select count(*) from public.events) <> 2 then
    raise exception 'FALLA: el participante debería ver el evento publicado y el suyo de prueba';
  end if;
  if (select count(*) from public.registrations) <> 1 then
    raise exception 'FALLA: el participante ve inscripciones ajenas';
  end if;
  if (select count(*) from public.timing_events) <> 1 then
    raise exception 'FALLA: el participante debería ver solo sus registros de tiempo';
  end if;
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Developer (d1): ve y crea todo
-- ---------------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000d1');
set local role authenticated;
select pg_temp.read_all('el developer');
do $$ begin
  if (select count(*) from public.events) < 2 then
    raise exception 'FALLA: el developer no ve todos los eventos';
  end if;
  insert into public.events (name, date, is_test) values ('Del developer', current_date, true);
  if public.server_now() is null then
    raise exception 'FALLA: server_now no responde';
  end if;
end $$;
reset role;

select 'RLS OK: todas las pruebas pasaron' as resultado;

rollback;
