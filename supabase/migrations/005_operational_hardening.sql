-- Proteccion de periodos cerrados. No modifica datos existentes.
-- Debe aplicarse despues de las migraciones base y de 004_auth_hardening.sql.

begin;

create or replace function public.reject_closed_movement_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  old_business_id uuid;
  new_business_id uuid;
  old_movement_date date;
  new_movement_date date;
begin
  if TG_OP = 'DELETE' then
    old_business_id := OLD.business_id;
    old_movement_date := case TG_TABLE_NAME
      when 'sales' then OLD.sale_date
      when 'purchases' then OLD.purchase_date
      when 'expenses' then OLD.expense_date
    end;

    if exists (
      select 1
      from public.cuadres_caja c
      where c.business_id = old_business_id
        and c.estado = 'cerrado'
        and old_movement_date between c.fecha_inicial and c.fecha_final
    ) then
      raise exception using
        errcode = 'P0001',
        message = 'El movimiento pertenece a un cuadre cerrado y no puede modificarse.';
    end if;

    return OLD;
  end if;

  if TG_OP = 'UPDATE' then
    old_business_id := OLD.business_id;
    new_business_id := NEW.business_id;

    if old_business_id <> new_business_id then
      raise exception using
        errcode = 'P0001',
        message = 'No se puede cambiar el negocio de un movimiento existente.';
    end if;

    old_movement_date := case TG_TABLE_NAME
      when 'sales' then OLD.sale_date
      when 'purchases' then OLD.purchase_date
      when 'expenses' then OLD.expense_date
    end;
    new_movement_date := case TG_TABLE_NAME
      when 'sales' then NEW.sale_date
      when 'purchases' then NEW.purchase_date
      when 'expenses' then NEW.expense_date
    end;

    if exists (
      select 1
      from public.cuadres_caja c
      where c.business_id = old_business_id
        and c.estado = 'cerrado'
        and old_movement_date between c.fecha_inicial and c.fecha_final
    ) or exists (
      select 1
      from public.cuadres_caja c
      where c.business_id = new_business_id
        and c.estado = 'cerrado'
        and new_movement_date between c.fecha_inicial and c.fecha_final
    ) then
      raise exception using
        errcode = 'P0001',
        message = 'El movimiento pertenece a un cuadre cerrado y no puede modificarse.';
    end if;

    return NEW;
  end if;

  return NEW;
end;
$$;

drop trigger if exists sales_closed_period_guard on public.sales;
create trigger sales_closed_period_guard
before update or delete on public.sales
for each row execute function public.reject_closed_movement_mutation();

drop trigger if exists purchases_closed_period_guard on public.purchases;
create trigger purchases_closed_period_guard
before update or delete on public.purchases
for each row execute function public.reject_closed_movement_mutation();

drop trigger if exists expenses_closed_period_guard on public.expenses;
create trigger expenses_closed_period_guard
before update or delete on public.expenses
for each row execute function public.reject_closed_movement_mutation();

create or replace function public.reject_closed_inventory_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'DELETE' then
    if OLD.end_date is not null then
      raise exception using
        errcode = 'P0001',
        message = 'El inventario pertenece a un periodo cerrado y no puede modificarse.';
    end if;
    return OLD;
  end if;

  if TG_OP = 'UPDATE' then
    if OLD.business_id <> NEW.business_id then
      raise exception using
        errcode = 'P0001',
        message = 'No se puede cambiar el negocio de una sesion de inventario existente.';
    end if;

    -- Una sesion abierta puede cerrarse aqui; una ya cerrada no puede editarse.
    if OLD.end_date is not null then
      raise exception using
        errcode = 'P0001',
        message = 'El inventario pertenece a un periodo cerrado y no puede modificarse.';
    end if;
    return NEW;
  end if;

  return NEW;
end;
$$;

drop trigger if exists inventory_closed_period_guard on public.inventory_periods;
create trigger inventory_closed_period_guard
before update or delete on public.inventory_periods
for each row execute function public.reject_closed_inventory_mutation();

commit;
