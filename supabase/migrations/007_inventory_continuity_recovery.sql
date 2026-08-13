-- Recuperacion idempotente de la sesion posterior y proteccion de continuidad.
-- Aplicar despues de 006_atomic_cuadre_flow.sql.

begin;

create or replace function public.prevent_continuation_inventory_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (
    select 1
    from public.cuadres_caja c
    where c.business_id = old.business_id
      and c.estado = 'cerrado'
      and c.fecha_final = old.start_date
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'No se puede eliminar este inventario porque es la continuacion automatica del ultimo periodo cerrado.';
  end if;
  return old;
end;
$$;

drop trigger if exists inventory_continuation_delete_guard on public.inventory_periods;
create trigger inventory_continuation_delete_guard
before delete on public.inventory_periods
for each row execute function public.prevent_continuation_inventory_delete();

create or replace function public.recover_next_inventory_atomic(
  p_business_id uuid,
  p_created_by uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  last_cuadre public.cuadres_caja;
  previous_inventory public.inventory_periods;
  next_inventory public.inventory_periods;
begin
  if p_business_id is null or p_created_by is null then
    raise exception using errcode = '22023', message = 'El negocio y el usuario son obligatorios.';
  end if;

  if not exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = p_created_by and is_active
  ) then
    raise exception using errcode = '42501', message = 'El usuario no pertenece al negocio activo.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));

  select * into last_cuadre
  from public.cuadres_caja
  where business_id = p_business_id and estado = 'cerrado'
  order by fecha_final desc, id desc
  limit 1
  for update;

  if last_cuadre.id is null then
    raise exception using errcode = 'P0001', message = 'No existe un cuadre cerrado para recuperar la continuidad.';
  end if;

  select * into previous_inventory
  from public.inventory_periods
  where business_id = p_business_id
    and start_date = last_cuadre.fecha_inicial
    and end_date = last_cuadre.fecha_final
    and final_total is not null
  order by updated_at desc, id desc
  limit 1
  for update;

  if previous_inventory.id is null then
    raise exception using errcode = 'P0001', message = 'No existe el inventario cerrado correspondiente al ultimo cuadre.';
  end if;

  select * into next_inventory
  from public.inventory_periods
  where business_id = p_business_id
    and start_date = last_cuadre.fecha_final
    and end_date is null
  order by created_at, id
  limit 1
  for update;

  if next_inventory.id is null then
    insert into public.inventory_periods (
      business_id, period_label, start_date, end_date,
      pork_initial, beef_initial, sausages_initial, smoked_initial,
      chicken_initial, other_initial, observation, created_by
    ) values (
      p_business_id, 'Sesion desde ' || last_cuadre.fecha_final,
      last_cuadre.fecha_final, null,
      previous_inventory.pork_final, previous_inventory.beef_final,
      previous_inventory.sausages_final, previous_inventory.smoked_final,
      previous_inventory.chicken_final, previous_inventory.other_final,
      'Creada automaticamente para recuperar la continuidad del ultimo cuadre.',
      p_created_by
    ) returning * into next_inventory;
  elsif next_inventory.pork_initial is distinct from previous_inventory.pork_final
     or next_inventory.beef_initial is distinct from previous_inventory.beef_final
     or next_inventory.sausages_initial is distinct from previous_inventory.sausages_final
     or next_inventory.smoked_initial is distinct from previous_inventory.smoked_final
     or next_inventory.chicken_initial is distinct from previous_inventory.chicken_final
     or next_inventory.other_initial is distinct from previous_inventory.other_final then
    raise exception using errcode = 'P0001', message = 'La siguiente sesion abierta tiene un inventario inicial incompatible.';
  end if;

  return jsonb_build_object(
    'recuperado', true,
    'inventario_anterior', to_jsonb(previous_inventory),
    'siguiente_inventario', to_jsonb(next_inventory)
  );
exception
  when unique_violation then
    raise exception using errcode = '23P01', message = 'La siguiente sesion de inventario ya existe o entra en conflicto.';
end;
$$;

revoke execute on function public.prevent_continuation_inventory_delete() from public, anon, authenticated;
grant execute on function public.prevent_continuation_inventory_delete() to service_role;
revoke execute on function public.recover_next_inventory_atomic(uuid, uuid) from public, anon, authenticated;
grant execute on function public.recover_next_inventory_atomic(uuid, uuid) to service_role;

commit;
