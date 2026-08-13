-- Fase 1: corrección controlada del último cuadre.
-- No modifica 004-007. Todos los cambios oficiales se aplican únicamente al finalizar.
begin;

create table if not exists public.cuadre_correction_sessions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  cuadre_id uuid not null references public.cuadres_caja(id) on delete restrict,
  user_id uuid not null references auth.users(id),
  reason text not null check (length(btrim(reason)) between 1 and 500),
  status text not null default 'open' check (status in ('open','finalizing','finalized','cancelled','expired','invalidated')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  closed_at timestamptz
);

create table if not exists public.cuadre_correction_operations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.cuadre_correction_sessions(id) on delete restrict,
  sequence_no integer generated always as identity,
  entity_type text not null check (entity_type in ('sale','purchase','expense','inventory_period')),
  entity_id uuid,
  operation text not null check (operation in ('insert','update','delete')),
  payload jsonb not null default '{}',
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists cuadre_correction_operations_session_idx
  on public.cuadre_correction_operations(session_id, sequence_no);
create unique index if not exists cuadre_correction_one_open_business_uidx
  on public.cuadre_correction_sessions(business_id) where status in ('open','finalizing');

alter table public.cuadre_correction_sessions enable row level security;
alter table public.cuadre_correction_operations enable row level security;

create or replace function public.correction_admin(p_business_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.business_members
    where business_id = $1 and user_id = $2 and is_active and role = 'admin');
$$;

create or replace function public.correction_bypass_active(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select current_setting('app.last_cuadre_correction_session', true) is not null
    and exists (select 1 from public.cuadre_correction_sessions s
      where s.id = current_setting('app.last_cuadre_correction_session', true)::uuid
        and s.business_id = $1 and s.status = 'finalizing'
        and s.expires_at > now());
$$;

create or replace function public.reject_closed_movement_mutation()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare old_business uuid; new_business uuid; old_date date; new_date date;
begin
  old_business := old.business_id;
  if public.correction_bypass_active(old_business) then
    if tg_op = 'UPDATE' and old.business_id <> new.business_id then
      raise exception using errcode = 'P0001', message = 'No se puede cambiar el negocio de un movimiento existente.';
    end if;
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  old_date := case tg_table_name when 'sales' then old.sale_date when 'purchases' then old.purchase_date when 'expenses' then old.expense_date end;
  if tg_op = 'UPDATE' then
    new_business := new.business_id;
    new_date := case tg_table_name when 'sales' then new.sale_date when 'purchases' then new.purchase_date when 'expenses' then new.expense_date end;
    if old_business <> new_business then raise exception using errcode='P0001', message='No se puede cambiar el negocio de un movimiento existente.'; end if;
  end if;
  if exists (select 1 from public.cuadres_caja c where c.business_id=old_business and c.estado='cerrado' and old_date >= c.fecha_inicial and old_date <= c.fecha_final)
     or (tg_op='UPDATE' and exists (select 1 from public.cuadres_caja c where c.business_id=new_business and c.estado='cerrado' and new_date >= c.fecha_inicial and new_date <= c.fecha_final)) then
    raise exception using errcode='P0001', message='El movimiento pertenece a un cuadre cerrado y no puede modificarse.';
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end $$;

create or replace function public.reject_closed_inventory_mutation()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.correction_bypass_active(old.business_id) then
    if tg_op='UPDATE' and old.business_id <> new.business_id then raise exception using errcode='P0001', message='No se puede cambiar el negocio de una sesion de inventario existente.'; end if;
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if tg_op='DELETE' and old.end_date is not null then raise exception using errcode='P0001', message='El inventario pertenece a un periodo cerrado y no puede modificarse.'; end if;
  if tg_op='UPDATE' and (old.business_id <> new.business_id or old.end_date is not null) then raise exception using errcode='P0001', message='El inventario pertenece a un periodo cerrado y no puede modificarse.'; end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;

create or replace function public.prevent_continuation_inventory_delete()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.correction_bypass_active(old.business_id) then return old; end if;
  if exists (select 1 from public.cuadres_caja c where c.business_id=old.business_id and c.estado='cerrado' and c.fecha_final=old.start_date) then
    raise exception using errcode='P0001', message='No se puede eliminar este inventario porque es la continuacion automatica del ultimo periodo cerrado.';
  end if;
  return old;
end $$;

create or replace function public.start_last_cuadre_correction(p_business_id uuid, p_user_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.cuadre_correction_sessions; expired_session public.cuadre_correction_sessions; last_id uuid;
begin
  if not public.correction_admin(p_business_id,p_user_id) then raise exception using errcode='42501', message='Solo un administrador activo puede corregir un cuadre.'; end if;
  for expired_session in select * from public.cuadre_correction_sessions where business_id=p_business_id and status='open' and expires_at <= now() for update loop
    update public.cuadre_correction_sessions set status='expired', closed_at=now() where id=expired_session.id;
    insert into public.audit_logs(business_id,user_id,action,entity_type,entity_id,metadata)
      values(p_business_id,p_user_id,'CORRECTION_EXPIRED','correction_session',expired_session.id,jsonb_build_object('cuadre_id',expired_session.cuadre_id,'reason',expired_session.reason));
  end loop;
  select id into last_id from public.cuadres_caja where business_id=p_business_id and estado='cerrado' order by fecha_final desc,id desc limit 1;
  if last_id is null then raise exception using errcode='P0001', message='No existe un cuadre cerrado para corregir.'; end if;
  insert into public.cuadre_correction_sessions(business_id,cuadre_id,user_id,reason)
    values(p_business_id,last_id,left(btrim(p_reason),500),p_user_id) returning * into s;
  insert into public.audit_logs(business_id,user_id,action,entity_type,entity_id,metadata)
    values(p_business_id,p_user_id,'CORRECTION_STARTED','correction_session',s.id,jsonb_build_object('cuadre_id',last_id,'reason',s.reason,'expires_at',s.expires_at));
  return jsonb_build_object('session',to_jsonb(s),'operations',jsonb_build_array());
exception when unique_violation then raise exception using errcode='23505', message='Ya existe una correccion abierta para este negocio.';
end $$;

create or replace function public.stage_last_cuadre_correction(p_session_id uuid,p_business_id uuid,p_user_id uuid,p_entity_type text,p_entity_id uuid,p_operation text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.cuadre_correction_sessions; c public.cuadres_caja; op public.cuadre_correction_operations; entity_exists boolean; includes_initial boolean; existing_date date;
begin
  select * into s from public.cuadre_correction_sessions where id=p_session_id and business_id=p_business_id for update;
  if s.id is null or s.status <> 'open' or s.expires_at <= now() then raise exception using errcode='P0001', message='La sesión de corrección no está vigente.'; end if;
  if not public.correction_admin(p_business_id,p_user_id) then raise exception using errcode='42501', message='El usuario ya no tiene permisos de administrador.'; end if;
  if p_entity_type not in ('sale','purchase','expense','inventory_period') or p_operation not in ('insert','update','delete') then raise exception using errcode='22023', message='La entidad u operación de corrección no es válida.'; end if;
  if p_entity_type='inventory_period' and p_operation <> 'update' then raise exception using errcode='22023', message='El inventario final solo puede modificarse.'; end if;
  select c.* into c from public.cuadres_caja c where c.id=s.cuadre_id;
  if p_entity_type='inventory_period' then
    if not exists(select 1 from public.inventory_periods i where i.id=p_entity_id and i.business_id=p_business_id and i.start_date=c.fecha_inicial and i.end_date=c.fecha_final and i.final_total is not null) then raise exception using errcode='P0002', message='El inventario no corresponde al cuadre en corrección.'; end if;
  elsif p_operation <> 'insert' then
    select not exists(select 1 from public.cuadres_caja x where x.business_id=p_business_id and x.estado='cerrado' and x.id <> c.id) into includes_initial;
    if p_entity_type='sale' then select x.sale_date into existing_date from public.sales x where x.id=p_entity_id and x.business_id=p_business_id;
    elsif p_entity_type='purchase' then select x.purchase_date into existing_date from public.purchases x where x.id=p_entity_id and x.business_id=p_business_id;
    else select x.expense_date into existing_date from public.expenses x where x.id=p_entity_id and x.business_id=p_business_id; end if;
    entity_exists := existing_date >= c.fecha_inicial + case when includes_initial then 0 else 1 end and existing_date <= c.fecha_final;
    if not entity_exists then raise exception using errcode='P0002', message='El registro no pertenece al período en corrección.'; end if;
  elsif (p_entity_type='sale' and not ((p_payload->>'sale_date')::date >= c.fecha_inicial and (p_payload->>'sale_date')::date <= c.fecha_final))
     or (p_entity_type='purchase' and not ((p_payload->>'purchase_date')::date >= c.fecha_inicial and (p_payload->>'purchase_date')::date <= c.fecha_final))
     or (p_entity_type='expense' and not ((p_payload->>'expense_date')::date >= c.fecha_inicial and (p_payload->>'expense_date')::date <= c.fecha_final)) then
    raise exception using errcode='22023', message='La fecha del registro no pertenece al período en corrección.';
  end if;
  insert into public.cuadre_correction_operations(session_id,entity_type,entity_id,operation,payload) values(p_session_id,p_entity_type,p_entity_id,p_operation,coalesce(p_payload,'{}')) returning * into op;
  return to_jsonb(op);
end $$;

create or replace function public.cancel_last_cuadre_correction(p_session_id uuid,p_business_id uuid,p_user_id uuid,p_status text default 'cancelled')
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.cuadre_correction_sessions;
begin
  select * into s from public.cuadre_correction_sessions where id=p_session_id and business_id=p_business_id for update;
  if s.id is null or s.status not in ('open','expired') then raise exception using errcode='P0001', message='La sesión de corrección no está abierta.'; end if;
  if not public.correction_admin(p_business_id,p_user_id) then raise exception using errcode='42501', message='El usuario ya no tiene permisos de administrador.'; end if;
  update public.cuadre_correction_sessions set status=case when p_status='expired' then 'expired' else 'cancelled' end, closed_at=now() where id=s.id returning * into s;
  insert into public.audit_logs(business_id,user_id,action,entity_type,entity_id,metadata) values(p_business_id,p_user_id,upper('CORRECTION_'||s.status),'correction_session',s.id,jsonb_build_object('cuadre_id',s.cuadre_id,'reason',s.reason));
  return to_jsonb(s);
end $$;

create or replace function public.finalize_last_cuadre_correction(p_session_id uuid,p_business_id uuid,p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.cuadre_correction_sessions; c public.cuadres_caja; op record; r record; prev_exists boolean; inv public.inventory_periods; next_inv public.inventory_periods; totals record; old_json jsonb; new_json jsonb; has_inv_change boolean := false; old_pork numeric; old_beef numeric; old_sausages numeric; old_smoked numeric; old_chicken numeric; old_other numeric;
begin
  if not public.correction_admin(p_business_id,p_user_id) then raise exception using errcode='42501', message='Solo un administrador activo puede finalizar la corrección.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text||':cuadre-caja-correction',0));
  select * into s from public.cuadre_correction_sessions where id=p_session_id and business_id=p_business_id for update;
  if s.id is null or s.status <> 'open' or s.expires_at <= now() then raise exception using errcode='P0001', message='La sesión de corrección no está vigente.'; end if;
  select * into c from public.cuadres_caja where id=s.cuadre_id and business_id=p_business_id and estado='cerrado' for update;
  if c.id is null or c.id <> (select id from public.cuadres_caja where business_id=p_business_id and estado='cerrado' order by fecha_final desc,id desc limit 1) then update public.cuadre_correction_sessions set status='invalidated',closed_at=now() where id=s.id; raise exception using errcode='P0001', message='El cuadre ya no es el último cuadre cerrado.'; end if;
  update public.cuadre_correction_sessions set status='finalizing' where id=s.id;
  perform set_config('app.last_cuadre_correction_session',s.id::text,true);

  for op in select * from public.cuadre_correction_operations where session_id=s.id order by sequence_no loop
    old_json := null; new_json := null;
    if op.entity_type='sale' then
      if op.operation='delete' then select to_jsonb(x) into old_json from public.sales x where x.id=op.entity_id and x.business_id=p_business_id; delete from public.sales where id=op.entity_id and business_id=p_business_id;
      elsif op.operation='update' then select to_jsonb(x) into old_json from public.sales x where x.id=op.entity_id and x.business_id=p_business_id; update public.sales set sale_date=case when op.payload?'sale_date' then (op.payload->>'sale_date')::date else sale_date end,pork_amount=case when op.payload?'pork_amount' then (op.payload->>'pork_amount')::numeric else pork_amount end,beef_amount=case when op.payload?'beef_amount' then (op.payload->>'beef_amount')::numeric else beef_amount end,sausages_amount=case when op.payload?'sausages_amount' then (op.payload->>'sausages_amount')::numeric else sausages_amount end,smoked_amount=case when op.payload?'smoked_amount' then (op.payload->>'smoked_amount')::numeric else smoked_amount end,chicken_amount=case when op.payload?'chicken_amount' then (op.payload->>'chicken_amount')::numeric else chicken_amount end,other_amount=case when op.payload?'other_amount' then (op.payload->>'other_amount')::numeric else other_amount end,observation=case when op.payload?'observation' then op.payload->>'observation' else observation end where id=op.entity_id and business_id=p_business_id;
      else insert into public.sales(business_id,sale_date,pork_amount,beef_amount,sausages_amount,smoked_amount,chicken_amount,other_amount,observation,created_by) values(p_business_id,(op.payload->>'sale_date')::date,coalesce((op.payload->>'pork_amount')::numeric,0),coalesce((op.payload->>'beef_amount')::numeric,0),coalesce((op.payload->>'sausages_amount')::numeric,0),coalesce((op.payload->>'smoked_amount')::numeric,0),coalesce((op.payload->>'chicken_amount')::numeric,0),coalesce((op.payload->>'other_amount')::numeric,0),op.payload->>'observation',p_user_id) returning to_jsonb(sales) into new_json; end if;
    elsif op.entity_type='purchase' then
      select to_jsonb(x) into old_json from public.purchases x where x.id=op.entity_id and x.business_id=p_business_id;
      if op.operation='delete' then delete from public.purchases where id=op.entity_id and business_id=p_business_id; elsif op.operation='update' then update public.purchases set purchase_date=case when op.payload?'purchase_date' then (op.payload->>'purchase_date')::date else purchase_date end,category_id=case when op.payload?'category_id' then (op.payload->>'category_id')::uuid else category_id end,amount=case when op.payload?'amount' then (op.payload->>'amount')::numeric else amount end,supplier_or_invoice=case when op.payload?'supplier_or_invoice' then op.payload->>'supplier_or_invoice' else supplier_or_invoice end,detail=case when op.payload?'detail' then op.payload->>'detail' else detail end where id=op.entity_id and business_id=p_business_id; else insert into public.purchases(business_id,purchase_date,category_id,amount,payment_method_id,supplier_or_invoice,detail,created_by) values(p_business_id,(op.payload->>'purchase_date')::date,(op.payload->>'category_id')::uuid,(op.payload->>'amount')::numeric,(op.payload->>'payment_method_id')::uuid,op.payload->>'supplier_or_invoice',op.payload->>'detail',p_user_id) returning to_jsonb(purchases) into new_json; end if;
    elsif op.entity_type='expense' then
      select to_jsonb(x) into old_json from public.expenses x where x.id=op.entity_id and x.business_id=p_business_id;
      if op.operation='delete' then delete from public.expenses where id=op.entity_id and business_id=p_business_id; elsif op.operation='update' then update public.expenses set expense_date=case when op.payload?'expense_date' then (op.payload->>'expense_date')::date else expense_date end,expense_type_id=case when op.payload?'expense_type_id' then (op.payload->>'expense_type_id')::uuid else expense_type_id end,amount=case when op.payload?'amount' then (op.payload->>'amount')::numeric else amount end,observation=case when op.payload?'observation' then op.payload->>'observation' else observation end where id=op.entity_id and business_id=p_business_id; else insert into public.expenses(business_id,expense_date,expense_type_id,amount,observation,created_by) values(p_business_id,(op.payload->>'expense_date')::date,(op.payload->>'expense_type_id')::uuid,(op.payload->>'amount')::numeric,op.payload->>'observation',p_user_id) returning to_jsonb(expenses) into new_json; end if;
    else
      has_inv_change := true; select * into inv from public.inventory_periods where id=op.entity_id and business_id=p_business_id and start_date=c.fecha_inicial and end_date=c.fecha_final for update; if inv.id is null then raise exception using errcode='P0001',message='No existe el inventario cerrado del cuadre.'; end if;
      if old_pork is null and old_beef is null and old_sausages is null and old_smoked is null and old_chicken is null and old_other is null then old_pork:=inv.pork_final; old_beef:=inv.beef_final; old_sausages:=inv.sausages_final; old_smoked:=inv.smoked_final; old_chicken:=inv.chicken_final; old_other:=inv.other_final; end if; old_json:=to_jsonb(inv); update public.inventory_periods set pork_final=case when op.payload?'pork_final' then (op.payload->>'pork_final')::numeric else pork_final end,beef_final=case when op.payload?'beef_final' then (op.payload->>'beef_final')::numeric else beef_final end,sausages_final=case when op.payload?'sausages_final' then (op.payload->>'sausages_final')::numeric else sausages_final end,smoked_final=case when op.payload?'smoked_final' then (op.payload->>'smoked_final')::numeric else smoked_final end,chicken_final=case when op.payload?'chicken_final' then (op.payload->>'chicken_final')::numeric else chicken_final end,other_final=case when op.payload?'other_final' then (op.payload->>'other_final')::numeric else other_final end,observation=case when op.payload?'observation' then op.payload->>'observation' else observation end where id=inv.id returning * into inv; new_json:=to_jsonb(inv);
    end if;
    if new_json is null and op.operation <> 'delete' then
      if op.entity_type='sale' then select to_jsonb(x) into new_json from public.sales x where x.id=op.entity_id and x.business_id=p_business_id;
      elsif op.entity_type='purchase' then select to_jsonb(x) into new_json from public.purchases x where x.id=op.entity_id and x.business_id=p_business_id;
      elsif op.entity_type='expense' then select to_jsonb(x) into new_json from public.expenses x where x.id=op.entity_id and x.business_id=p_business_id;
      end if;
    end if;
    update public.cuadre_correction_operations set before_data=old_json,after_data=new_json where id=op.id;
    insert into public.audit_logs(business_id,user_id,action,entity_type,entity_id,metadata) values(p_business_id,p_user_id,'CORRECTION_APPLIED',op.entity_type,op.entity_id,jsonb_build_object('session_id',s.id,'cuadre_id',c.id,'operation',op.operation,'before',old_json,'after',new_json,'reason',s.reason));
  end loop;
  if has_inv_change then
    select * into next_inv from public.inventory_periods where business_id=p_business_id and start_date=c.fecha_final and end_date is null order by created_at,id limit 1 for update;
    if next_inv.id is null then raise exception using errcode='P0001',message='Primero recupera el inventario actual antes de modificar el inventario final del período anterior.'; end if;
    if exists(select 1 from public.sales where business_id=p_business_id and sale_date>next_inv.start_date) or exists(select 1 from public.purchases where business_id=p_business_id and purchase_date>next_inv.start_date) or exists(select 1 from public.expenses where business_id=p_business_id and expense_date>next_inv.start_date) then raise exception using errcode='P0001',message='No se puede modificar el inventario final porque el siguiente período ya tiene movimientos.'; end if;
    if next_inv.pork_initial is distinct from old_pork or next_inv.beef_initial is distinct from old_beef or next_inv.sausages_initial is distinct from old_sausages or next_inv.smoked_initial is distinct from old_smoked or next_inv.chicken_initial is distinct from old_chicken or next_inv.other_initial is distinct from old_other then raise exception using errcode='P0001',message='El inventario inicial siguiente ya no coincide con el inventario final anterior.'; end if;
    update public.inventory_periods set pork_initial=inv.pork_final,beef_initial=inv.beef_final,sausages_initial=inv.sausages_final,smoked_initial=inv.smoked_final,chicken_initial=inv.chicken_final,other_initial=inv.other_final where id=next_inv.id;
  end if;
  select exists(select 1 from public.cuadres_caja where business_id=p_business_id and estado='cerrado' and id<>c.id) into prev_exists;
  select * into totals from public.cuadre_totales(p_business_id,c.fecha_inicial,c.fecha_final,not prev_exists);
  update public.cuadres_caja set ventas_total=totals.ventas_total,compras_total=totals.compras_total,gastos_total=totals.gastos_total,utilidad_antes_gastos=totals.ventas_total-totals.compras_total,utilidad_neta=totals.ventas_total-totals.compras_total-totals.gastos_total,margen_neto=case when totals.ventas_total=0 then 0 else (totals.ventas_total-totals.compras_total-totals.gastos_total)/totals.ventas_total end where id=c.id;
  update public.cuadre_correction_sessions set status='finalized',closed_at=now() where id=s.id;
  insert into public.audit_logs(business_id,user_id,action,entity_type,entity_id,metadata) values(p_business_id,p_user_id,'CORRECTION_FINALIZED','cuadre_caja',c.id,jsonb_build_object('session_id',s.id,'reason',s.reason));
  return jsonb_build_object('session_id',s.id,'cuadre_id',c.id,'status','finalized');
end $$;

revoke all on public.cuadre_correction_sessions, public.cuadre_correction_operations from public, anon, authenticated;
revoke execute on function public.correction_admin(uuid,uuid), public.correction_bypass_active(uuid), public.start_last_cuadre_correction(uuid,uuid,text), public.stage_last_cuadre_correction(uuid,uuid,uuid,text,uuid,text,jsonb), public.cancel_last_cuadre_correction(uuid,uuid,uuid,text), public.finalize_last_cuadre_correction(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function public.start_last_cuadre_correction(uuid,uuid,text), public.stage_last_cuadre_correction(uuid,uuid,uuid,text,uuid,text,jsonb), public.cancel_last_cuadre_correction(uuid,uuid,uuid,text), public.finalize_last_cuadre_correction(uuid,uuid,uuid) to service_role;
grant select on public.cuadre_correction_sessions, public.cuadre_correction_operations to service_role;
commit;
