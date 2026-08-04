-- Ejecutar solo en desarrollo. Requiere crear el usuario admin en Supabase Auth.
insert into public.businesses (id,name) values ('00000000-0000-0000-0000-000000000001','Carnes El Porvenir') on conflict do nothing;
insert into public.list_items (business_id,item_type,name,normalized_name,is_system,sort_order)
select '00000000-0000-0000-0000-000000000001', v.type::public.list_item_type, v.name, lower(trim(v.name)), true, v.sort_order
from (values
 ('sale_category','Cerdo',1),('sale_category','Res',2),('sale_category','Chorizos',3),('sale_category','Ahumada',4),('sale_category','Pollo',5),('sale_category','Varios',6),
 ('purchase_category','Cerdo',1),('purchase_category','Res',2),('purchase_category','Chorizos',3),('purchase_category','Ahumada',4),('purchase_category','Deshuesada',5),('purchase_category','Pollo',6),('purchase_category','Varios',7),
 ('expense_type','Nómina',1),('expense_type','Gasolina',2),('expense_type','Servicios',3),('expense_type','Arriendo',4),('expense_type','Deshuesada',5),('expense_type','Transporte',6),('expense_type','Empaques',7),('expense_type','Aseo',8),('expense_type','Mantenimiento',9),('expense_type','Otros',10),
 ('payment_method','Efectivo',1),('payment_method','Transferencia',2),('payment_method','Tarjeta',3),('payment_method','Crédito',4),('payment_method','Otro',5)
) v(type,name,sort_order) on conflict (business_id,item_type,normalized_name) do nothing;
