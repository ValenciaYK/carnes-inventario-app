-- Datos imaginarios para probar Carnes El Porvenir durante julio de 2026.
-- Ejecutar después de 001_initial_schema.sql y seed.sql.
-- Puede ejecutarse varias veces sin duplicar registros.

begin;

do $$
begin
  if not exists (
    select 1 from public.businesses
    where id = '00000000-0000-0000-0000-000000000001'
  ) then
    raise exception 'No existe el negocio demo. Ejecuta primero seed.sql o cambia el BUSINESS_ID.';
  end if;
end $$;

-- Inventario financiero completo de julio.
insert into public.inventory_periods (
  id, business_id, start_date, end_date, period_label,
  pork_initial, beef_initial, sausages_initial, smoked_initial, chicken_initial, other_initial,
  pork_final, beef_final, sausages_final, smoked_final, chicken_final, other_final, observation
) values (
  '70000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  '2026-07-01', '2026-07-31', 'Julio 2026',
  7200000, 6800000, 420000, 580000, 2600000, 150000,
  6100000, 5900000, 350000, 460000, 2200000, 100000,
  'Datos imaginarios de prueba - julio 2026'
)
on conflict (id) do update set
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  period_label = excluded.period_label,
  pork_initial = excluded.pork_initial,
  beef_initial = excluded.beef_initial,
  sausages_initial = excluded.sausages_initial,
  smoked_initial = excluded.smoked_initial,
  chicken_initial = excluded.chicken_initial,
  other_initial = excluded.other_initial,
  pork_final = excluded.pork_final,
  beef_final = excluded.beef_final,
  sausages_final = excluded.sausages_final,
  smoked_final = excluded.smoked_final,
  chicken_final = excluded.chicken_final,
  other_final = excluded.other_final,
  observation = excluded.observation,
  updated_at = now();

-- Ventas ficticias: el total se calcula automáticamente en PostgreSQL.
insert into public.sales (
  id, business_id, sale_date, pork_amount, beef_amount, sausages_amount,
  smoked_amount, chicken_amount, other_amount, observation
) values
('71000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-07-01',2450000,3620000,58000,310000,720000,35000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','2026-07-04',2780000,3950000,72000,355000,805000,42000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','2026-07-08',2310000,3480000,64000,298000,690000,28000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','2026-07-12',2940000,4210000,78000,386000,845000,50000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','2026-07-16',2620000,3840000,69000,342000,778000,31000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001','2026-07-20',3180000,4520000,85000,410000,920000,61000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000001','2026-07-25',2860000,4070000,76000,365000,830000,45000,'Datos imaginarios - julio 2026'),
('71000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000001','2026-07-31',3350000,4680000,92000,428000,970000,68000,'Datos imaginarios - julio 2026')
on conflict (id) do update set
  sale_date = excluded.sale_date,
  pork_amount = excluded.pork_amount,
  beef_amount = excluded.beef_amount,
  sausages_amount = excluded.sausages_amount,
  smoked_amount = excluded.smoked_amount,
  chicken_amount = excluded.chicken_amount,
  other_amount = excluded.other_amount,
  observation = excluded.observation,
  updated_at = now();

-- Compras ficticias. Las referencias se buscan por tipo y nombre, no se fijan manualmente.
insert into public.purchases (
  id, business_id, purchase_date, category_id, supplier_or_invoice, detail, amount, payment_method_id
) values
('72000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-07-02',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='cerdo'),
 'Proveedor La Granja','Compra de cerdo para abastecimiento',1850000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='transferencia')),
('72000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','2026-07-06',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='res'),
 'Frigorífico Central','Compra de res',2480000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='crédito')),
('72000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','2026-07-10',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='chorizos'),
 'Embutidos El Sabor','Compra de chorizos',620000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='efectivo')),
('72000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','2026-07-14',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='pollo'),
 'Avícola San Martín','Compra de pollo',970000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='transferencia')),
('72000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','2026-07-18',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='ahumada'),
 'Ahumados del Valle','Compra de productos ahumados',730000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='tarjeta')),
('72000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001','2026-07-22',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='deshuesada'),
 'Carnes Premium','Compra de carne deshuesada',1250000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='crédito')),
('72000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000001','2026-07-27',
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='purchase_category'::public.list_item_type and normalized_name='res'),
 'Frigorífico Central','Reposición de res',2190000,
 (select id from public.list_items where business_id='00000000-0000-0000-0000-000000000001' and item_type='payment_method'::public.list_item_type and normalized_name='transferencia'))
on conflict (id) do update set
  purchase_date = excluded.purchase_date,
  category_id = excluded.category_id,
  supplier_or_invoice = excluded.supplier_or_invoice,
  detail = excluded.detail,
  amount = excluded.amount,
  payment_method_id = excluded.payment_method_id,
  updated_at = now();

commit;

-- Comprobación rápida opcional:
-- select count(*) as ventas_julio, sum(total_amount) as total_ventas
-- from public.sales where business_id='00000000-0000-0000-0000-000000000001' and sale_date between '2026-07-01' and '2026-07-31';
-- select count(*) as compras_julio, sum(amount) as total_compras
-- from public.purchases where business_id='00000000-0000-0000-0000-000000000001' and purchase_date between '2026-07-01' and '2026-07-31';
