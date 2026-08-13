import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const migration = fs.readFileSync(path.join(here, '../../supabase/migrations/006_atomic_cuadre_flow.sql'), 'utf8');
const backend = fs.readFileSync(path.join(here, 'cuadres.js'), 'utf8');
const correctionMigration = fs.readFileSync(path.join(here, '../../supabase/migrations/008_last_cuadre_correction.sql'), 'utf8');

test('008 corrección: unicidad, expiración, staging persistente y permisos backend-only', () => {
  assert.match(correctionMigration, /create table if not exists public\.cuadre_correction_sessions/);
  assert.match(correctionMigration, /create table if not exists public\.cuadre_correction_operations/);
  assert.match(correctionMigration, /create unique index if not exists cuadre_correction_one_open_business_uidx/);
  assert.match(correctionMigration, /where status in \('open','finalizing'\)/);
  assert.match(correctionMigration, /status='expired'/);
  assert.match(correctionMigration, /CORRECTION_EXPIRED/);
  assert.match(correctionMigration, /on delete restrict/);
  assert.match(correctionMigration, /grant execute on function public\.start_last_cuadre_correction/);
  assert.doesNotMatch(correctionMigration, /grant execute on function public\.correction_bypass_active/);
});

test('008 solo habilita el bypass dentro de la finalización y conserva rollback transaccional', () => {
  const finalize = correctionMigration.match(/create or replace function public\.finalize_last_cuadre_correction[\s\S]*?\$\$;/)?.[0] || '';
  assert.match(finalize, /set_config\('app\.last_cuadre_correction_session'/);
  assert.match(finalize, /status='finalizing'/);
  assert.match(finalize, /correction_admin\(p_business_id,p_user_id\)/);
  assert.match(finalize, /order by fecha_final desc,id desc/);
  assert.match(finalize, /cuadre_totales\(p_business_id,c\.fecha_inicial,c\.fecha_final,not prev_exists\)/);
  assert.match(finalize, /Primero recupera el inventario actual/);
  assert.match(finalize, /ya no coincide con el inventario final anterior/);
  assert.match(finalize, /ya tiene movimientos/);
  assert.match(correctionMigration.trim(), /^--[\s\S]*\nbegin;/i);
  assert.match(correctionMigration.trim(), /commit;\s*$/i);
  assert.doesNotMatch(finalize, /commit\s*;/i);
});

test('backend expone la corrección solo mediante endpoints administrativos separados', () => {
  assert.match(backend, /start_last_cuadre_correction/);
  assert.match(backend, /stage_last_cuadre_correction/);
  assert.match(backend, /finalize_last_cuadre_correction/);
  assert.match(backend, /cancel_last_cuadre_correction/);
  assert.match(backend, /requireCorrectionAdmin/);
});

test('006 define las dos funciones atómicas con search_path seguro y permisos backend-only', () => {
  for (const name of ['close_cuadre_atomic', 'reconcile_closed_inventory_atomic']) {
    assert.match(migration, new RegExp(`create or replace function public\\.${name}\\(`));
    assert.match(migration, new RegExp(`set search_path = public, pg_temp`));
    assert.match(migration, new RegExp(`revoke execute on function public\\.${name}`));
    assert.match(migration, new RegExp(`grant execute on function public\\.${name}.*to service_role`));
  }
});

test('006 protege sesiones abiertas y serializa por negocio', () => {
  assert.match(migration, /create unique index if not exists inventory_periods_one_open_start_uidx/);
  assert.match(migration, /pg_get_constraintdef\(oid\)/);
  assert.match(migration, /daterange\(fecha_inicial, fecha_final, '\[\)'\)/);
  assert.match(migration, /create or replace function public\.prevent_cuadre_period_overlap/);
  assert.match(migration, /revoke execute on function public\.prevent_cuadre_period_overlap\(\)/);
  assert.match(migration, /grant execute on function public\.prevent_cuadre_period_overlap\(\) to service_role/);
  assert.match(migration, /c\.fecha_inicial < new\.fecha_final/);
  assert.match(migration, /c\.fecha_inicial = new\.fecha_inicial/);
  assert.match(migration, /No se encontró exactamente la constraint de períodos definida por 002/);
  assert.match(migration, /pg_advisory_xact_lock\(hashtextextended\(p_business_id::text \|\| ':cuadre-caja'/g);
  assert.match(migration, /return jsonb_build_object\(/g);
  assert.match(migration, /p_business_id uuid/);
  assert.match(migration, /where business_id = p_business_id/);
});

test('006 incluye métricas, cierre de inventario y reutilización validada de la siguiente sesión', () => {
  assert.match(migration, /utilidad_antes_gastos/);
  assert.match(migration, /utilidad_neta/);
  assert.match(migration, /margen_neto/);
  assert.match(migration, /set end_date = p_fecha_final/);
  assert.match(migration, /if next_inventory\.id is null then/);
  assert.match(migration, /La siguiente sesión abierta tiene un inventario inicial incompatible/);
});

test('006 protege rollback y reconciliación repetida', () => {
  assert.match(migration, /exception\s+when exclusion_violation or unique_violation/i);
  assert.match(migration, /El inventario ya tiene un cuadre asociado/);
  assert.match(migration, /where id = p_inventory_id and business_id = p_business_id/);
  assert.match(migration, /target\.end_date is null or target\.final_total is null/);
});

test('cierre normal y reconciliación usan una sola RPC de escritura', () => {
  const closeRoute = backend.match(/router\.post\('\/cuadres-caja',[\s\S]*?\nrouter\.post\('\/cuadres-caja\/reconciliar-inventario'/)?.[0] || '';
  const reconcileRoute = backend.match(/router\.post\('\/cuadres-caja\/reconciliar-inventario',[\s\S]*?\nrouter\.get\('\/cuadres-caja'/)?.[0] || '';
  assert.match(closeRoute, /rpc\('close_cuadre_atomic'/);
  assert.match(closeRoute, /p_business_id: request\.businessId/);
  assert.match(closeRoute, /p_created_by: request\.user\.id/);
  assert.doesNotMatch(closeRoute, /rpc\('delete_cuadre_caja'/);
  assert.doesNotMatch(closeRoute, /\.from\('inventory_periods'\)\.update|\.from\('cuadres_caja'\)\.update|\.from\('inventory_periods'\)\.insert/);
  assert.match(reconcileRoute, /rpc\('reconcile_closed_inventory_atomic'/);
  assert.match(reconcileRoute, /p_business_id: request\.businessId/);
  assert.match(reconcileRoute, /p_created_by: request\.user\.id/);
  assert.doesNotMatch(reconcileRoute, /rpc\('create_cuadre_caja'/);
  assert.doesNotMatch(reconcileRoute, /\.from\('cuadres_caja'\)\.update|\.from\('inventory_periods'\)\.insert/);
});

test('la migración es transaccional y no modifica el inventario huérfano automáticamente', () => {
  assert.match(migration.trim(), /^--[\s\S]*\nbegin;/i);
  assert.match(migration.trim(), /commit;\s*$/i);
  assert.match(migration, /p_inventory_id uuid/);
  assert.match(migration, /where id = p_inventory_id and business_id = p_business_id/);
});

test('escenario de cierre completo: métricas, inventario cerrado y siguiente inventario', () => {
  assert.match(migration, /update public\.inventory_periods[\s\S]*set end_date = p_fecha_final/);
  assert.match(migration, /insert into public\.cuadres_caja/);
  assert.match(migration, /'metricas', jsonb_build_object/);
  assert.match(migration, /'siguiente_inventario', to_jsonb\(next_inventory\)/);
});

test('escenario de rollback completo ante error', () => {
  const closeBody = migration.match(/create or replace function public\.close_cuadre_atomic[\s\S]*?\$\$;/)?.[0] || '';
  const reconcileBody = migration.match(/create or replace function public\.reconcile_closed_inventory_atomic[\s\S]*?\$\$;/)?.[0] || '';
  assert.match(closeBody, /exception\s+when exclusion_violation or unique_violation/i);
  assert.match(reconcileBody, /exception\s+when exclusion_violation or unique_violation/i);
  assert.doesNotMatch(closeBody, /commit\s*;/i);
  assert.doesNotMatch(reconcileBody, /commit\s*;/i);
});

test('escenario de reconciliación duplicada y aislamiento por negocio', () => {
  assert.match(migration, /El inventario ya tiene un cuadre asociado/);
  assert.match(migration, /where id = p_inventory_id and business_id = p_business_id/);
  assert.match(migration, /where business_id = p_business_id and user_id = p_created_by and is_active/);
});

test('escenario de concurrencia y sesiones duplicadas', () => {
  assert.equal((migration.match(/pg_advisory_xact_lock/g) || []).length, 2);
  assert.match(migration, /inventory_periods_one_open_start_uidx/);
  assert.match(migration, /La siguiente sesión abierta tiene un inventario inicial incompatible/);
});

test('007 recupera continuidad sin hardcodear categorias y protege su eliminacion', () => {
  const continuity = fs.readFileSync(path.join(here, '../../supabase/migrations/007_inventory_continuity_recovery.sql'), 'utf8');
  assert.match(continuity, /create or replace function public\.recover_next_inventory_atomic\(/);
  assert.match(continuity, /start_date = last_cuadre\.fecha_final/);
  assert.match(continuity, /previous_inventory\.pork_final/);
  assert.match(continuity, /previous_inventory\.beef_final/);
  assert.match(continuity, /previous_inventory\.sausages_final/);
  assert.match(continuity, /previous_inventory\.smoked_final/);
  assert.match(continuity, /previous_inventory\.chicken_final/);
  assert.match(continuity, /previous_inventory\.other_final/);
  assert.match(continuity, /create trigger inventory_continuation_delete_guard/);
  assert.match(continuity, /c\.fecha_final = old\.start_date/);
  assert.match(continuity, /pg_advisory_xact_lock/);
  assert.match(continuity.trim(), /^--[\s\S]*\nbegin;/i);
  assert.match(continuity.trim(), /commit;\s*$/i);
});

test('backend expone recuperacion atomica y bloquea eliminacion de continuidades', () => {
  const backend = fs.readFileSync(path.join(here, 'server.js'), 'utf8');
  const cuadres = fs.readFileSync(path.join(here, 'cuadres.js'), 'utf8');
  assert.match(backend, /assertInventoryContinuityDeletable/);
  assert.match(backend, /INVENTORY_CONTINUITY_PROTECTED/);
  assert.match(backend, /for \(const row of existing\.data\) \{ await assertExistingEditable\(name, row, request\.businessId\); await assertInventoryContinuityDeletable/);
  assert.match(cuadres, /recover_next_inventory_atomic/);
});
