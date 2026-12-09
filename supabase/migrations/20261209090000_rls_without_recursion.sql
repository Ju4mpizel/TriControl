-- Arregla "infinite recursion detected in policy for relation registrations".
--
-- Causa: tres políticas consultaban otras tablas con RLS en vez de usar funciones:
--   participants_select  → registrations
--   registrations_select → participants   (ciclo con la anterior)
--   timing_events_select → registrations + participants (entraba en el mismo ciclo)
--
-- Regla desde aquí: ninguna política consulta otra tabla directamente. Toda consulta cruzada
-- pasa por una función SECURITY DEFINER (lee sin RLS, así no hay ciclos posibles).
-- Esta migración reemplaza las funciones de permisos y vuelve a crear todas las políticas.

-- ---------------------------------------------------------------------------
-- Funciones de permisos
-- ---------------------------------------------------------------------------

create or replace function public.is_developer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and global_role = 'developer'
  );
$$;

create or replace function public.is_event_staff(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.event_staff where event_id = p_event and user_id = auth.uid()
  );
$$;

create or replace function public.is_head_judge(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.event_staff
    where event_id = p_event and user_id = auth.uid() and role = 'head_judge'
  );
$$;

-- Participantes vinculados a la cuenta actual.
create or replace function public.my_participant_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from public.participants where user_id = auth.uid();
$$;

-- Inscripciones de la cuenta actual como participante.
create or replace function public.my_registration_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select r.id
  from public.registrations r
  join public.participants p on p.id = r.participant_id
  where p.user_id = auth.uid();
$$;

-- ¿La cuenta actual compite en ese evento?
create or replace function public.participates(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.registrations r
    join public.participants p on p.id = r.participant_id
    where r.event_id = p_event and p.user_id = auth.uid()
  );
$$;

-- Developer, staff, participante, o evento publicado que no es de prueba.
create or replace function public.can_read_event(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_developer()
      or public.is_event_staff(p_event)
      or public.participates(p_event)
      or exists (
        select 1 from public.events
        where id = p_event and not is_test and status <> 'draft'
      );
$$;

-- ¿Puede la cuenta actual ver a ese participante? Developer, la persona misma, o el staff de
-- algún evento donde está inscrito.
create or replace function public.can_read_participant(p_participant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_developer()
      or exists (
        select 1 from public.participants where id = p_participant and user_id = auth.uid()
      )
      or exists (
        select 1
        from public.registrations r
        join public.event_staff s on s.event_id = r.event_id and s.user_id = auth.uid()
        where r.participant_id = p_participant
      );
$$;

-- Las que siguen ya eran SECURITY DEFINER; se recrean con el mismo search_path.
create or replace function public.race_event(p_race uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select event_id from public.races where id = p_race;
$$;

create or replace function public.checkpoint_event(p_checkpoint uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select r.event_id
  from public.swim_checkpoints c join public.races r on r.id = c.race_id
  where c.id = p_checkpoint;
$$;

create or replace function public.shares_event_with(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.event_staff mine
    join public.event_staff theirs on theirs.event_id = mine.event_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user
  );
$$;

-- is_staff y staff_role quedan por compatibilidad con los triggers; las políticas usan
-- is_event_staff.
create or replace function public.is_staff(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_event_staff(p_event);
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.server_now() to anon;

-- ---------------------------------------------------------------------------
-- Políticas: se borran todas y se vuelven a crear solo con funciones
-- ---------------------------------------------------------------------------

do $$
declare p record;
begin
  for p in
    select schemaname, tablename, policyname from pg_policies where schemaname = 'public'
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- profiles: la propia, la de quienes comparten evento conmigo, o todas si soy developer.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_developer() or public.shares_event_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_developer())
  with check (id = auth.uid() or public.is_developer());

-- events y su configuración: leer según can_read_event; escribir solo developer.
create policy events_select on public.events for select to authenticated
  using (public.can_read_event(id));
create policy events_insert on public.events for insert to authenticated
  with check (public.is_developer());
create policy events_update on public.events for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy events_delete on public.events for delete to authenticated
  using (public.is_developer());

create policy races_select on public.races for select to authenticated
  using (public.can_read_event(event_id));
create policy races_insert on public.races for insert to authenticated
  with check (public.is_developer());
create policy races_update on public.races for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy races_delete on public.races for delete to authenticated
  using (public.is_developer());

create policy swim_checkpoints_select on public.swim_checkpoints for select to authenticated
  using (public.can_read_event(public.race_event(race_id)));
create policy swim_checkpoints_insert on public.swim_checkpoints for insert to authenticated
  with check (public.is_developer());
create policy swim_checkpoints_update on public.swim_checkpoints for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy swim_checkpoints_delete on public.swim_checkpoints for delete to authenticated
  using (public.is_developer());

create policy categories_select on public.categories for select to authenticated
  using (public.can_read_event(public.race_event(race_id)));
create policy categories_insert on public.categories for insert to authenticated
  with check (public.is_developer());
create policy categories_update on public.categories for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy categories_delete on public.categories for delete to authenticated
  using (public.is_developer());

-- event_staff: el developer, la propia asignación y el staff del evento.
create policy event_staff_select on public.event_staff for select to authenticated
  using (public.is_developer() or user_id = auth.uid() or public.is_event_staff(event_id));
create policy event_staff_insert on public.event_staff for insert to authenticated
  with check (public.is_developer());
create policy event_staff_update on public.event_staff for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy event_staff_delete on public.event_staff for delete to authenticated
  using (public.is_developer());

-- participants: ver según can_read_participant; escribir solo developer.
create policy participants_select on public.participants for select to authenticated
  using (public.can_read_participant(id));
create policy participants_insert on public.participants for insert to authenticated
  with check (public.is_developer());
create policy participants_update on public.participants for update to authenticated
  using (public.is_developer()) with check (public.is_developer());
create policy participants_delete on public.participants for delete to authenticated
  using (public.is_developer());

-- registrations: leer developer, staff y el propio participante; el staff cambia gorro y
-- estado (el trigger limita las columnas); altas y bajas solo developer.
create policy registrations_select on public.registrations for select to authenticated
  using (
    public.is_developer()
    or public.is_event_staff(event_id)
    or id in (select public.my_registration_ids())
  );
create policy registrations_insert on public.registrations for insert to authenticated
  with check (public.is_developer());
create policy registrations_update on public.registrations for update to authenticated
  using (public.is_developer() or public.is_event_staff(event_id))
  with check (public.is_developer() or public.is_event_staff(event_id));
create policy registrations_delete on public.registrations for delete to authenticated
  using (public.is_developer());

-- lane_assignments: el staff lee; cada juez maneja solo sus propias asignaciones.
create policy lane_assignments_select on public.lane_assignments for select to authenticated
  using (public.is_developer() or public.is_event_staff(public.race_event(race_id)));
create policy lane_assignments_insert on public.lane_assignments for insert to authenticated
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_event_staff(public.race_event(race_id)))
  );
create policy lane_assignments_update on public.lane_assignments for update to authenticated
  using (public.is_developer() or judge_id = auth.uid())
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_event_staff(public.race_event(race_id)))
  );
create policy lane_assignments_delete on public.lane_assignments for delete to authenticated
  using (public.is_developer() or judge_id = auth.uid());

-- checkpoint_assignments: igual que los carriles, por boya.
create policy checkpoint_assignments_select on public.checkpoint_assignments for select
  to authenticated
  using (public.is_developer() or public.is_event_staff(public.checkpoint_event(checkpoint_id)));
create policy checkpoint_assignments_insert on public.checkpoint_assignments for insert
  to authenticated
  with check (
    public.is_developer()
    or (judge_id = auth.uid() and public.is_event_staff(public.checkpoint_event(checkpoint_id)))
  );
create policy checkpoint_assignments_delete on public.checkpoint_assignments for delete
  to authenticated
  using (public.is_developer() or judge_id = auth.uid());

-- timing_events: leer staff, developer y el participante (sus propios tiempos); insertar
-- registros propios (los de largada y las correcciones, solo el juez principal); actualizar
-- solo para anular (lo garantiza el trigger). Nunca DELETE: no hay política.
create policy timing_events_select on public.timing_events for select to authenticated
  using (
    public.is_developer()
    or public.is_event_staff(event_id)
    or registration_id in (select public.my_registration_ids())
  );
create policy timing_events_insert on public.timing_events for insert to authenticated
  with check (
    public.is_developer()
    or (
      judge_id = auth.uid()
      and public.is_event_staff(event_id)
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
  with check (public.is_developer() or public.is_event_staff(event_id));
