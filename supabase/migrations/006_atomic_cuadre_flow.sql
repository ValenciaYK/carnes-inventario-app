-- Cierre de cuadre e inventario en una única operación transaccional.
-- Aplicar después de 004_auth_hardening.sql y 005_operational_hardening.sql.

begin;

-- El flujo existente usa la fecha final anterior como inicio del siguiente
-- período y excluye esa fecha al calcular sus movimientos. La exclusión
-- semiabierta permite compartir esa fecha de transición; el trigger cubre
-- además períodos de un solo día, cuyo daterange sería vacío.
do $$
declare
  exclusion_count integer;
  constraint_name text;
begin
  select count(*)::integer, max(conname)
    into exclusion_count, constraint_name
  from pg_constraint
  where conrelid = 'public.cuadres_caja'::regclass
    and contype = 'x'
    and lower(pg_get_constraintdef(oid)) like '%business_id%with =%'
    and lower(pg_get_constraintdef(oid)) like '%periodo%with &&%'
    and lower(pg_get_constraintdef(oid)) like '%estado%cerrado%';

  if exclusion_count <> 1 then
    raise exception using
      errcode = 'P0001',
      message = 'No se encontró exactamente la constraint de períodos definida por 002; 006 se detiene para evitar modificar otra constraint.';
  end if;

  execute format('alter table public.cuadres_caja drop constraint %I', constraint_name);
end;
$$;

alter table public.cuadres_caja
  add constraint cuadres_caja_periodo_no_overlap
  exclude using gist (
    business_id with =,
    daterange(fecha_inicial, fecha_final, '[)') with &&
  ) where (estado = 'cerrado');

create or replace function public.prevent_cuadre_period_overlap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.estado = 'cerrado' and exists (
    select 1
    from public.cuadres_caja c
    where c.business_id = new.business_id
      and c.estado = 'cerrado'
      and c.id <> new.id
      and (
        (
          c.fecha_inicial < new.fecha_final
          and c.fecha_final > new.fecha_inicial
        )
        or (
          c.fecha_inicial = new.fecha_inicial
          and c.fecha_final = new.fecha_final
        )
      )
  ) then
    raise exception using
      errcode = '23P01',
      message = 'El período se superpone con otro cuadre.';
  end if;
  return new;
end;
$$;

drop trigger if exists cuadres_caja_period_overlap_guard on public.cuadres_caja;
create trigger cuadres_caja_period_overlap_guard
before insert or update on public.cuadres_caja
for each row execute function public.prevent_cuadre_period_overlap();

-- Garantiza una sola sesión abierta por negocio y fecha de inicio.
create unique index if not exists inventory_periods_one_open_start_uidx
  on public.inventory_periods (business_id, start_date)
  where end_date is null;

create or replace function public.close_cuadre_atomic(
  p_business_id uuid,
  p_fecha_final date,
  p_fecha_inicial date default null,
  p_observacion text default null,
  p_created_by uuid default null,
  p_inventario_final jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  last_final date;
  period_start date;
  includes_initial boolean;
  inventory public.inventory_periods;
  next_inventory public.inventory_periods;
  created public.cuadres_caja;
  totals record;
  pork_final_value numeric(14,0);
  beef_final_value numeric(14,0);
  sausages_final_value numeric(14,0);
  smoked_final_value numeric(14,0);
  chicken_final_value numeric(14,0);
  other_final_value numeric(14,0);
  costo_ventas numeric(14,0);
  utilidad_antes numeric(14,0);
  utilidad_neta_value numeric(14,0);
  margen numeric(12,8);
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

  if p_fecha_final is null then
    raise exception using errcode = '22007', message = 'La fecha final es obligatoria.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));

  select max(fecha_final) into last_final
  from public.cuadres_caja
  where business_id = p_business_id and estado = 'cerrado';

  if last_final is null then
    if p_fecha_inicial is null then
      raise exception using errcode = '22023', message = 'El primer cuadre requiere fecha inicial.';
    end if;
    period_start := p_fecha_inicial;
    includes_initial := true;
  else
    if p_fecha_inicial is not null and p_fecha_inicial <> last_final then
      raise exception using errcode = '22023', message = 'La fecha inicial debe corresponder al último cuadre.';
    end if;
    period_start := last_final;
    includes_initial := false;
    if p_fecha_final <= last_final then
      raise exception using errcode = '22023', message = 'La fecha final debe ser posterior al último cuadre.';
    end if;
  end if;

  if p_fecha_final < period_start then
    raise exception using errcode = '22023', message = 'El período es inválido.';
  end if;

  select ip.* into inventory
  from public.inventory_periods ip
  where ip.business_id = p_business_id
    and ip.start_date = period_start
    and ip.end_date is null
  order by ip.created_at desc, ip.id desc
  limit 1
  for update;

  if inventory.id is null then
    raise exception using errcode = 'P0001', message = 'No existe una sesión de inventario abierta para este período.';
  end if;

  if p_inventario_final is null or jsonb_typeof(p_inventario_final) <> 'object' then
    raise exception using errcode = '22023', message = 'El inventario final es obligatorio.';
  end if;

  pork_final_value := nullif(coalesce(p_inventario_final->>'cerdo_final', p_inventario_final->>'pork_final'), '')::numeric;
  beef_final_value := nullif(coalesce(p_inventario_final->>'res_final', p_inventario_final->>'beef_final'), '')::numeric;
  sausages_final_value := nullif(coalesce(p_inventario_final->>'chorizos_final', p_inventario_final->>'sausages_final'), '')::numeric;
  smoked_final_value := nullif(coalesce(p_inventario_final->>'ahumada_final', p_inventario_final->>'smoked_final'), '')::numeric;
  chicken_final_value := nullif(coalesce(p_inventario_final->>'pollo_final', p_inventario_final->>'chicken_final'), '')::numeric;
  other_final_value := nullif(coalesce(p_inventario_final->>'varios_final', p_inventario_final->>'other_final'), '')::numeric;

  if pork_final_value is null or beef_final_value is null or sausages_final_value is null
     or smoked_final_value is null or chicken_final_value is null or other_final_value is null
     or pork_final_value < 0 or beef_final_value < 0 or sausages_final_value < 0
     or smoked_final_value < 0 or chicken_final_value < 0 or other_final_value < 0 then
    raise exception using errcode = '22023', message = 'Todas las categorías del inventario final son obligatorias y no negativas.';
  end if;

  select * into totals
  from public.cuadre_totales(p_business_id, period_start, p_fecha_final, includes_initial);

  costo_ventas := totals.compras_total + inventory.initial_total
    - (pork_final_value + beef_final_value + sausages_final_value + smoked_final_value + chicken_final_value + other_final_value);
  utilidad_antes := totals.ventas_total - costo_ventas;
  utilidad_neta_value := utilidad_antes - totals.gastos_total;
  margen := case when totals.ventas_total = 0 then 0 else utilidad_neta_value / totals.ventas_total end;

  update public.inventory_periods
  set end_date = p_fecha_final,
      pork_final = pork_final_value,
      beef_final = beef_final_value,
      sausages_final = sausages_final_value,
      smoked_final = smoked_final_value,
      chicken_final = chicken_final_value,
      other_final = other_final_value
  where id = inventory.id
  returning * into inventory;

  insert into public.cuadres_caja (
    business_id, fecha_inicial, fecha_final, ventas_total, compras_total,
    gastos_total, utilidad_antes_gastos, utilidad_neta, margen_neto,
    observacion, created_by
  ) values (
    p_business_id, period_start, p_fecha_final, totals.ventas_total,
    totals.compras_total, totals.gastos_total, utilidad_antes,
    utilidad_neta_value, margen, left(trim(p_observacion), 500), p_created_by
  ) returning * into created;

  select * into next_inventory
  from public.inventory_periods
  where business_id = p_business_id
    and start_date = p_fecha_final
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
      p_business_id, 'Sesión desde ' || p_fecha_final, p_fecha_final, null,
      inventory.pork_final, inventory.beef_final, inventory.sausages_final,
      inventory.smoked_final, inventory.chicken_final, inventory.other_final,
      'Creada automáticamente al cerrar la sesión anterior.', p_created_by
    ) returning * into next_inventory;
  elsif next_inventory.pork_initial is distinct from inventory.pork_final
     or next_inventory.beef_initial is distinct from inventory.beef_final
     or next_inventory.sausages_initial is distinct from inventory.sausages_final
     or next_inventory.smoked_initial is distinct from inventory.smoked_final
     or next_inventory.chicken_initial is distinct from inventory.chicken_final
     or next_inventory.other_initial is distinct from inventory.other_final then
    raise exception using errcode = 'P0001', message = 'La siguiente sesión abierta tiene un inventario inicial incompatible.';
  end if;

  return jsonb_build_object(
    'cuadre', to_jsonb(created),
    'inventario', to_jsonb(inventory),
    'siguiente_inventario', to_jsonb(next_inventory),
    'metricas', jsonb_build_object(
      'costo_ventas', costo_ventas,
      'utilidad_antes_gastos', utilidad_antes,
      'utilidad_neta', utilidad_neta_value,
      'margen_neto', margen
    )
  );
exception
  when exclusion_violation or unique_violation then
    raise exception using errcode = '23P01', message = 'El período o la sesión de inventario entra en conflicto con otro registro.';
end;
$$;

create or replace function public.reconcile_closed_inventory_atomic(
  p_business_id uuid,
  p_inventory_id uuid,
  p_observacion text default null,
  p_created_by uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target public.inventory_periods;
  next_inventory public.inventory_periods;
  created public.cuadres_caja;
  totals record;
  last_final date;
  includes_initial boolean;
  costo_ventas numeric(14,0);
  utilidad_antes numeric(14,0);
  utilidad_neta_value numeric(14,0);
  margen numeric(12,8);
begin
  if p_business_id is null or p_inventory_id is null or p_created_by is null then
    raise exception using errcode = '22023', message = 'El negocio, inventario y usuario son obligatorios.';
  end if;

  if not exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = p_created_by and is_active
  ) then
    raise exception using errcode = '42501', message = 'El usuario no pertenece al negocio activo.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));

  select * into target
  from public.inventory_periods
  where id = p_inventory_id and business_id = p_business_id
  for update;

  if target.id is null then
    raise exception using errcode = 'P0002', message = 'Inventario no encontrado.';
  end if;
  if target.end_date is null or target.final_total is null then
    raise exception using errcode = 'P0001', message = 'La sesión de inventario todavía no está cerrada.';
  end if;
  if exists (
    select 1 from public.cuadres_caja
    where business_id = p_business_id and estado = 'cerrado'
      and fecha_inicial = target.start_date and fecha_final = target.end_date
  ) then
    raise exception using errcode = 'P0001', message = 'El inventario ya tiene un cuadre asociado.';
  end if;

  select max(fecha_final) into last_final
  from public.cuadres_caja
  where business_id = p_business_id and estado = 'cerrado';
  if last_final is not null and last_final <> target.start_date then
    raise exception using errcode = 'P0001', message = 'El inventario no corresponde al siguiente período pendiente.';
  end if;
  includes_initial := last_final is null;

  select * into totals
  from public.cuadre_totales(p_business_id, target.start_date, target.end_date, includes_initial);
  costo_ventas := totals.compras_total + target.initial_total - target.final_total;
  utilidad_antes := totals.ventas_total - costo_ventas;
  utilidad_neta_value := utilidad_antes - totals.gastos_total;
  margen := case when totals.ventas_total = 0 then 0 else utilidad_neta_value / totals.ventas_total end;

  insert into public.cuadres_caja (
    business_id, fecha_inicial, fecha_final, ventas_total, compras_total,
    gastos_total, utilidad_antes_gastos, utilidad_neta, margen_neto,
    observacion, created_by
  ) values (
    p_business_id, target.start_date, target.end_date, totals.ventas_total,
    totals.compras_total, totals.gastos_total, utilidad_antes,
    utilidad_neta_value, margen,
    left(trim(coalesce(p_observacion, 'Cuadre reconciliado desde una sesión de inventario cerrada.')), 500),
    p_created_by
  ) returning * into created;

  select * into next_inventory
  from public.inventory_periods
  where business_id = p_business_id
    and start_date = target.end_date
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
      p_business_id, 'Sesión desde ' || target.end_date, target.end_date, null,
      target.pork_final, target.beef_final, target.sausages_final,
      target.smoked_final, target.chicken_final, target.other_final,
      'Creada automáticamente al reconciliar la sesión anterior.', p_created_by
    ) returning * into next_inventory;
  elsif next_inventory.pork_initial is distinct from target.pork_final
     or next_inventory.beef_initial is distinct from target.beef_final
     or next_inventory.sausages_initial is distinct from target.sausages_final
     or next_inventory.smoked_initial is distinct from target.smoked_final
     or next_inventory.chicken_initial is distinct from target.chicken_final
     or next_inventory.other_initial is distinct from target.other_final then
    raise exception using errcode = 'P0001', message = 'La siguiente sesión abierta tiene un inventario inicial incompatible.';
  end if;

  return jsonb_build_object(
    'cuadre', to_jsonb(created),
    'inventario', to_jsonb(target),
    'siguiente_inventario', to_jsonb(next_inventory),
    'metricas', jsonb_build_object(
      'costo_ventas', costo_ventas,
      'utilidad_antes_gastos', utilidad_antes,
      'utilidad_neta', utilidad_neta_value,
      'margen_neto', margen
    )
  );
exception
  when exclusion_violation or unique_violation then
    raise exception using errcode = '23P01', message = 'El período o la sesión de inventario entra en conflicto con otro registro.';
end;
$$;

revoke execute on function public.prevent_cuadre_period_overlap() from public, anon, authenticated;
grant execute on function public.prevent_cuadre_period_overlap() to service_role;
revoke execute on function public.close_cuadre_atomic(uuid,date,date,text,uuid,jsonb) from public, anon, authenticated;
revoke execute on function public.reconcile_closed_inventory_atomic(uuid,uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.close_cuadre_atomic(uuid,date,date,text,uuid,jsonb) to service_role;
grant execute on function public.reconcile_closed_inventory_atomic(uuid,uuid,text,uuid) to service_role;

commit;
