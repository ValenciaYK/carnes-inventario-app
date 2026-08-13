import React, { useEffect, useRef, useState } from 'react';
import { api, describeApiError, setApiRequestContext } from './api.js';
import AppShell from './components/AppShell.jsx';
import RecordModal from './components/RecordModal.jsx';
import ProtectedInventoryModal from './components/ProtectedInventoryModal.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ListsPage from './pages/ListsPage.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import CuadreCajaPage from './pages/CuadreCajaPage.tsx';
import { defaultLists } from './lib/constants.js';
import LoginPage from './pages/LoginPage.jsx';
import { initializeAuth, supabase, supabaseConfigured, unsubscribeAuth } from './lib/supabase.js';
function emptyLists() { return Object.fromEntries(Object.entries(defaultLists).map(([type, values]) => [type, values.map((valor) => ({ id: `default-${type}-${valor}`, valor }))])); }
function groupLists(rows) { const grouped = emptyLists(); rows.forEach((row) => { if (!grouped[row.tipo]) grouped[row.tipo] = []; if (!grouped[row.tipo].some((item) => item.valor === row.valor)) grouped[row.tipo].push(row); }); return grouped; }
const basePath = import.meta.env.BASE_URL || '/';
function currentView() { const pathname = window.location.pathname.startsWith(basePath) ? window.location.pathname.slice(basePath.length) : window.location.pathname.slice(1); return pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'; }
export default function App() {
  const [session, setSession] = useState(null); const [authLoading, setAuthLoading] = useState(true);
  const [view, setView] = useState(currentView);
  const [data, setData] = useState({ ventas: [], compras: [], inventarios: [], gastos: [], cuadres: [], listas: emptyLists() });
  const [modal, setModal] = useState(null); const [protectedWarning, setProtectedWarning] = useState(null); const [recoveryError, setRecoveryError] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const refreshInFlight = useRef(null);
  const nextRefreshReason = useRef('initial-auth');
  async function refresh(reason = 'manual-refresh') {
    if (refreshInFlight.current) return refreshInFlight.current;
    const started = performance.now();
    const refreshRunId = crypto.randomUUID();
    setApiRequestContext({ refreshRunId, reason });
    if (import.meta.env.DEV) console.debug('[app-refresh]', { refreshRunId, reason, event: 'start', start: new Date().toISOString() });
    const run = (async () => {
    setLoading(true);
    const requests = [
      ['ventas', 'ventas', () => api.listAll('ventas')], ['compras', 'compras', () => api.listAll('compras')],
      ['inventarios', 'inventarios', () => api.listAll('inventarios')], ['gastos', 'gastos', () => api.listAll('gastos')],
      ['listas', 'listas', () => api.listAll('listas')], ['cuadres de caja', 'cuadres', () => api.cuadreListAll()],
    ];
    const results = await Promise.all(requests.map(async ([name, key, run]) => {
      try { return { name, key, value: await run() }; } catch (reason) { return { name, key, reason }; }
    }));
    setData((current) => {
      const next = { ...current };
      results.forEach((result) => { if ('value' in result) next[result.key] = result.key === 'listas' ? groupLists(result.value) : result.value; });
      return next;
    });
    const failures = results.filter((result) => 'reason' in result);
    setError(failures.length ? failures.map((failure) => describeApiError(failure.reason, `No se pudo cargar ${failure.name}`)).join(' · ') : '');
    setLoading(false);
    if (import.meta.env.DEV) console.debug('[app-refresh]', { refreshRunId, reason, event: 'end', end: new Date().toISOString(), durationMs: Math.round(performance.now() - started), requests: results.length, failures: failures.length });
    setApiRequestContext(null);
    })();
    refreshInFlight.current = run.finally(() => { refreshInFlight.current = null; });
    return refreshInFlight.current;
  }
  useEffect(() => {
    if (!supabaseConfigured || !supabase) { setAuthLoading(false); return undefined; }
    let active = true;
    initializeAuth((nextSession, event) => { if (active && ['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'TOKEN_REFRESHED'].includes(event)) setSession(nextSession); })
      .then((nextSession) => { if (active) { setSession(nextSession); setAuthLoading(false); } })
      .catch((authError) => { if (active) { console.error('[auth] initialization failed', authError); setSession(null); setAuthLoading(false); } });
    const onLocalClear = () => { if (active) setSession(null); };
    window.addEventListener('auth-local-cleared', onLocalClear);
    return () => { active = false; window.removeEventListener('auth-local-cleared', onLocalClear); unsubscribeAuth(); };
  }, []);
  useEffect(() => { if (!authLoading && session) { const reason = nextRefreshReason.current; nextRefreshReason.current = 'auth-state-change'; refresh(reason); } }, [authLoading, session]); useEffect(() => { window.history.replaceState({}, '', `${basePath}${view === 'dashboard' ? '' : view}`); }, [view]);
  const closeModal = () => setModal(null); const onSaved = () => { closeModal(); refresh('mutation'); };
  const handleLoggedOut = () => {
    setSession(null);
    setData({ ventas: [], compras: [], inventarios: [], gastos: [], cuadres: [], listas: emptyLists() });
    setError('');
    setLoading(false);
  };
  const isClosedInventory = (record) => view === 'inventarios' && record?.inventario_final_total != null;
  const isContinuationInventory = (record) => view === 'inventarios' && record?.fecha_final == null && data.cuadres.some((cuadre) => cuadre.estado === 'cerrado' && cuadre.fecha_final === record.fecha_inicial);
  const isProtectedInventory = (record) => isClosedInventory(record) || isContinuationInventory(record);
  const openEdit = (record) => { if (isClosedInventory(record)) { setProtectedWarning('edit'); return; } setModal({ resource: view, record }); };
  const deleteRecord = async (record) => { if (isContinuationInventory(record)) { setProtectedWarning('continuity'); return; } if (isClosedInventory(record)) { setProtectedWarning('delete'); return; } if (window.confirm('Eliminar este registro?')) { try { await api.remove(view, record.id); refresh('mutation'); } catch (requestError) { setError(requestError.message); } } };
  const bulkDelete = async (ids) => { if (!ids.length) return; if (view === 'inventarios') { const protectedRecord = data.inventarios.find((row) => ids.includes(row.id) && isProtectedInventory(row)); if (protectedRecord) { setProtectedWarning(isContinuationInventory(protectedRecord) ? 'continuity' : 'delete'); return; } } if (!window.confirm(`Eliminar ${ids.length} registros seleccionados?`)) return; try { await api.bulkRemove(view, ids); refresh('mutation'); } catch (requestError) { setError(requestError.message); } };
  const recoverInventory = async () => { setRecoveryError(''); try { await api.cuadreRecoverContinuity(); await refresh(); } catch (requestError) { setRecoveryError(requestError.code === 'RECOVERY_UNAVAILABLE' || requestError.status === 503 ? 'No fue posible recuperar el inventario actual. La función de recuperación aún no está disponible en la base de datos.' : requestError.message); } };
  const createInventory = () => setModal({ resource: 'inventarios' });
  const lastClosedDate = data.cuadres.filter((row) => row.estado === 'cerrado').sort((a, b) => String(b.fecha_final).localeCompare(String(a.fecha_final)))[0]?.fecha_final || '';
  const content = view === 'dashboard' ? <DashboardPage data={data} /> : view === 'listas' ? <ListsPage lists={data.listas} onRefresh={() => refresh('mutation')} /> : view === 'cuadres-caja' ? <CuadreCajaPage inventoryRows={data.inventarios} historyRows={data.cuadres} salesRows={data.ventas} purchaseRows={data.compras} expenseRows={data.gastos} globalError={error} onChanged={() => refresh('mutation')} onClearGlobalError={() => setError('')} onGoInventory={() => setView('inventarios')} /> : view === 'inventarios' ? <InventoryPage rows={data.inventarios} onCreate={createInventory} onRecover={recoverInventory} onEdit={openEdit} onDelete={deleteRecord} onBulkDelete={bulkDelete} isProtected={isProtectedInventory} recoveryError={recoveryError} /> : <ResourcePage resource={view} rows={data[view] || []} onCreate={() => setModal({ resource: view })} onEdit={openEdit} onDelete={deleteRecord} onBulkDelete={bulkDelete} isProtected={isProtectedInventory} />;
  if (authLoading) return <div className="loading"><span className="spinner" />Validando sesión...</div>;
  if (!session) return <LoginPage />;
  return <><AppShell view={view} onViewChange={setView} loading={loading} error={error} user={session.user} onLoggedOut={handleLoggedOut}>{content}</AppShell>{modal && <RecordModal resource={modal.resource} record={modal.record} lists={data.listas} inventoryRows={data.inventarios} lastClosedDate={lastClosedDate} onClose={closeModal} onSaved={onSaved} />}{protectedWarning && <ProtectedInventoryModal action={protectedWarning} onClose={() => setProtectedWarning(null)} />}</>;
}
