-- Preparada para revisión manual. No ejecutar automáticamente en producción.
-- La aplicación valida el JWT en el backend y resuelve el negocio desde
-- business_members. Esta migración endurece el acceso directo desde Supabase.

begin;

alter table public.cuadres_caja enable row level security;

drop policy if exists cuadres_caja_member on public.cuadres_caja;
create policy cuadres_caja_member on public.cuadres_caja
  for select using (public.is_business_member(business_id));

drop policy if exists cuadres_caja_delete on public.cuadres_caja;
drop policy if exists cuadres_caja_insert on public.cuadres_caja;
drop policy if exists cuadres_caja_update on public.cuadres_caja;

-- Las escrituras se realizan exclusivamente desde el backend con service_role.
revoke insert, update, delete on table public.cuadres_caja from public, anon, authenticated;
grant select on table public.cuadres_caja to authenticated;
grant select, insert, update, delete on table public.cuadres_caja to service_role;

-- Evita que un usuario invoque directamente las funciones operativas con un
-- business_id arbitrario. El backend las ejecuta con service_role después de
-- autenticar al usuario y comprobar su membresía.
revoke execute on function public.create_cuadre_caja(uuid,date,date,text,uuid) from public, anon, authenticated;
revoke execute on function public.update_cuadre_caja(uuid,uuid,date,text) from public, anon, authenticated;
revoke execute on function public.delete_cuadre_caja(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.anular_cuadre_caja(uuid,uuid,uuid,text) from public, anon, authenticated;
revoke execute on function public.assert_movimiento_editable(uuid,date) from public, anon, authenticated;
grant execute on function public.create_cuadre_caja(uuid,date,date,text,uuid) to service_role;
grant execute on function public.update_cuadre_caja(uuid,uuid,date,text) to service_role;
grant execute on function public.delete_cuadre_caja(uuid,uuid) to service_role;
grant execute on function public.anular_cuadre_caja(uuid,uuid,uuid,text) to service_role;
grant execute on function public.assert_movimiento_editable(uuid,date) to service_role;

commit;

-- Verificación manual recomendada después de aplicar:
-- 1. Confirmar que todos los usuarios operativos existen en auth.users.
-- 2. Confirmar que cada usuario tiene una fila activa en business_members.
-- 3. Probar acceso con anon/authenticated y con service_role desde un entorno seguro.
