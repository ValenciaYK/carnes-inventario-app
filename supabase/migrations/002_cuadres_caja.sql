create extension if not exists btree_gist;

create table if not exists public.cuadres_caja (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  fecha_inicial date not null,
  fecha_final date not null,
  periodo daterange generated always as (daterange(fecha_inicial, fecha_final, '[]')) stored,
  ventas_total numeric(14,0) not null default 0 check (ventas_total >= 0),
  compras_total numeric(14,0) not null default 0 check (compras_total >= 0),
  gastos_total numeric(14,0) not null default 0 check (gastos_total >= 0),
  utilidad_antes_gastos numeric(14,0) not null,
  utilidad_neta numeric(14,0) not null,
  margen_neto numeric(12,8) not null default 0,
  observacion text,
  estado text not null default 'cerrado' check (estado in ('cerrado','anulado')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  anulado_at timestamptz,
  anulado_por uuid references auth.users(id),
  motivo_anulacion text,
  check (fecha_final >= fecha_inicial),
  exclude using gist (business_id with =, periodo with &&) where (estado = 'cerrado')
);

create index if not exists cuadres_caja_business_final_idx on public.cuadres_caja (business_id, fecha_final desc);
create unique index if not exists cuadres_caja_business_final_active_uidx on public.cuadres_caja (business_id, fecha_final) where estado = 'cerrado';
alter table public.cuadres_caja enable row level security;
drop policy if exists cuadres_caja_member on public.cuadres_caja;
create policy cuadres_caja_member on public.cuadres_caja for select using (is_business_member(business_id));
drop policy if exists cuadres_caja_insert on public.cuadres_caja;
create policy cuadres_caja_insert on public.cuadres_caja for insert with check (is_business_member(business_id));
drop policy if exists cuadres_caja_update on public.cuadres_caja;
create policy cuadres_caja_update on public.cuadres_caja for update using (is_business_member(business_id));

create or replace function public.cuadre_totales(p_business_id uuid, p_fecha_inicial date, p_fecha_final date, p_incluye_inicial boolean)
returns table(ventas_total numeric, compras_total numeric, gastos_total numeric)
language sql stable security definer set search_path = public as $$
  with limites as (select case when $4 then $2 else $2 + 1 end as desde, $3 as hasta)
  select
    coalesce((select sum(s.total_amount) from sales s, limites l where s.business_id=$1 and s.sale_date >= l.desde and s.sale_date <= l.hasta),0),
    coalesce((select sum(p.amount) from purchases p, limites l where p.business_id=$1 and p.purchase_date >= l.desde and p.purchase_date <= l.hasta),0),
    coalesce((select sum(e.amount) from expenses e, limites l where e.business_id=$1 and e.expense_date >= l.desde and e.expense_date <= l.hasta),0);
$$;

create or replace function public.create_cuadre_caja(p_business_id uuid, p_fecha_final date, p_fecha_inicial date default null, p_observacion text default null, p_created_by uuid default null)
returns public.cuadres_caja
language plpgsql security definer set search_path = public as $$
declare last_final date; start_date date; totals record; created public.cuadres_caja;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));
  select max(fecha_final) into last_final from cuadres_caja where business_id=p_business_id and estado='cerrado';
  if p_fecha_final is null then raise exception using errcode='22007', message='La fecha final es obligatoria.'; end if;
  if last_final is null then
    if p_fecha_inicial is null then raise exception using errcode='22023', message='El primer cuadre requiere fecha inicial.'; end if;
    start_date := p_fecha_inicial;
  else
    if p_fecha_inicial is not null and p_fecha_inicial <> last_final then raise exception using errcode='22023', message='La fecha inicial debe corresponder al último cuadre.'; end if;
    start_date := last_final;
    if p_fecha_final <= last_final then raise exception using errcode='22023', message='La fecha final debe ser posterior al último cuadre.'; end if;
  end if;
  if p_fecha_final < start_date then raise exception using errcode='22023', message='El período es inválido.'; end if;
  select * into totals from cuadre_totales(p_business_id, start_date, p_fecha_final, last_final is null);
  insert into cuadres_caja (business_id,fecha_inicial,fecha_final,ventas_total,compras_total,gastos_total,utilidad_antes_gastos,utilidad_neta,margen_neto,observacion,created_by)
  values (p_business_id,start_date,p_fecha_final,totals.ventas_total,totals.compras_total,totals.gastos_total,totals.ventas_total-totals.compras_total,totals.ventas_total-totals.compras_total-totals.gastos_total,case when totals.ventas_total=0 then 0 else (totals.ventas_total-totals.compras_total-totals.gastos_total)/totals.ventas_total end,left(trim(p_observacion),500),p_created_by)
  returning * into created;
  return created;
exception when exclusion_violation or unique_violation then raise exception using errcode='23P01', message='El período se superpone con otro cuadre o la fecha final ya existe.';
end $$;

create or replace function public.anular_cuadre_caja(p_business_id uuid, p_id uuid, p_usuario uuid, p_motivo text)
returns public.cuadres_caja
language plpgsql security definer set search_path = public as $$
declare target public.cuadres_caja; later_exists boolean; updated public.cuadres_caja;
begin
  select * into target from cuadres_caja where id=p_id and business_id=p_business_id for update;
  if target.id is null then raise exception using errcode='P0002', message='Cuadre no encontrado.'; end if;
  if target.estado = 'anulado' then raise exception using errcode='P0001', message='El cuadre ya está anulado.'; end if;
  select exists(select 1 from cuadres_caja where business_id=p_business_id and estado='cerrado' and fecha_final > target.fecha_final) into later_exists;
  if later_exists then raise exception using errcode='P0001', message='No se puede anular un cuadre con períodos posteriores.'; end if;
  update cuadres_caja set estado='anulado', anulado_at=now(), anulado_por=p_usuario, motivo_anulacion=left(trim(p_motivo),500) where id=p_id returning * into updated;
  return updated;
end $$;

create or replace function public.assert_movimiento_editable(p_business_id uuid, p_fecha date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists(select 1 from cuadres_caja where business_id=p_business_id and estado='cerrado' and p_fecha >= fecha_inicial and p_fecha <= fecha_final) then
    raise exception using errcode='P0001', message='El movimiento pertenece a un cuadre cerrado y no puede modificarse.';
  end if;
end $$;

create or replace function public.delete_cuadre_caja(p_business_id uuid, p_id uuid)
returns public.cuadres_caja
language plpgsql security definer set search_path = public as $$
declare target public.cuadres_caja; latest_id uuid; deleted public.cuadres_caja;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));
  select * into target from cuadres_caja where id=p_id and business_id=p_business_id for update;
  if target.id is null then raise exception using errcode='P0002', message='Cuadre no encontrado.'; end if;
  select id into latest_id from cuadres_caja where business_id=p_business_id and estado='cerrado' order by fecha_final desc limit 1;
  if target.estado <> 'anulado' and latest_id <> target.id then raise exception using errcode='P0001', message='Solo se puede eliminar el último cuadre cerrado.'; end if;
  delete from cuadres_caja where id=target.id returning * into deleted;
  return deleted;
end $$;

create or replace function public.update_cuadre_caja(p_business_id uuid, p_id uuid, p_fecha_final date, p_observacion text)
returns public.cuadres_caja
language plpgsql security definer set search_path = public as $$
declare target public.cuadres_caja; latest_id uuid; previous_exists boolean; totals record; updated public.cuadres_caja;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':cuadre-caja', 0));
  select * into target from cuadres_caja where id=p_id and business_id=p_business_id for update;
  if target.id is null then raise exception using errcode='P0002', message='Cuadre no encontrado.'; end if;
  select id into latest_id from cuadres_caja where business_id=p_business_id and estado='cerrado' order by fecha_final desc limit 1;
  if latest_id <> target.id then raise exception using errcode='P0001', message='Solo se puede editar el último cuadre.'; end if;
  if p_fecha_final < target.fecha_inicial then raise exception using errcode='22023', message='La fecha final es inválida.'; end if;
  select exists(select 1 from cuadres_caja where business_id=p_business_id and estado='cerrado' and id <> target.id) into previous_exists;
  select * into totals from cuadre_totales(p_business_id, target.fecha_inicial, p_fecha_final, not previous_exists);
  update cuadres_caja set fecha_final=p_fecha_final, ventas_total=totals.ventas_total, compras_total=totals.compras_total, gastos_total=totals.gastos_total, utilidad_antes_gastos=totals.ventas_total-totals.compras_total, utilidad_neta=totals.ventas_total-totals.compras_total-totals.gastos_total, margen_neto=case when totals.ventas_total=0 then 0 else (totals.ventas_total-totals.compras_total-totals.gastos_total)/totals.ventas_total end, observacion=left(trim(p_observacion),500) where id=target.id returning * into updated;
  return updated;
exception when exclusion_violation or unique_violation then raise exception using errcode='23P01', message='El período se superpone con otro cuadre o la fecha final ya existe.';
end $$;
