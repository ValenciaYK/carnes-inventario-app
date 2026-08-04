-- Permite que una sesión de inventario permanezca abierta hasta el cuadre de caja.
alter table public.inventory_periods
  alter column end_date drop not null;

alter table public.inventory_periods
  drop constraint if exists inventory_periods_end_date_check;

alter table public.inventory_periods
  add constraint inventory_periods_end_date_check
  check (end_date is null or end_date >= start_date);
