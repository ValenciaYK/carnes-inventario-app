import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import AppShell from './components/AppShell.jsx';
import RecordModal from './components/RecordModal.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ListsPage from './pages/ListsPage.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import CuadreCajaPage from './pages/CuadreCajaPage.tsx';
import { defaultLists } from './lib/constants.js';
function emptyLists() { return Object.fromEntries(Object.entries(defaultLists).map(([type, values]) => [type, values.map((valor) => ({ id: `default-${type}-${valor}`, valor }))])); }
function groupLists(rows) { const grouped = emptyLists(); rows.forEach((row) => { if (!grouped[row.tipo]) grouped[row.tipo] = []; if (!grouped[row.tipo].some((item) => item.valor === row.valor)) grouped[row.tipo].push(row); }); return grouped; }
const basePath = import.meta.env.BASE_URL || '/';
function currentView() { const pathname = window.location.pathname.startsWith(basePath) ? window.location.pathname.slice(basePath.length) : window.location.pathname.slice(1); return pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'; }
export default function App() {
  const [view, setView] = useState(currentView);
  const [data, setData] = useState({ ventas: [], compras: [], inventarios: [], gastos: [], cuadres: [], listas: emptyLists() });
  const [modal, setModal] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  async function refresh() { setLoading(true); try { const [ventas, compras, inventarios, gastos, listas, cuadres] = await Promise.all(['ventas', 'compras', 'inventarios', 'gastos'].map((resource) => api.list(resource)).concat(api.list('listas'), api.cuadreList())); setData({ ventas, compras, inventarios, gastos, cuadres, listas: groupLists(listas) }); setError(''); } catch (requestError) { setError(requestError.message); } finally { setLoading(false); } }
  useEffect(() => { refresh(); }, []); useEffect(() => { window.history.replaceState({}, '', `${basePath}${view === 'dashboard' ? '' : view}`); }, [view]);
  const closeModal = () => setModal(null); const onSaved = () => { closeModal(); refresh(); };
  const bulkDelete = async (ids) => { if (!ids.length || !window.confirm(`Eliminar ${ids.length} registros seleccionados?`)) return; try { await api.bulkRemove(view, ids); refresh(); } catch (requestError) { setError(requestError.message); } };
  const lastClosedDate = data.cuadres.filter((row) => row.estado === 'cerrado').sort((a, b) => String(b.fecha_final).localeCompare(String(a.fecha_final)))[0]?.fecha_final || '';
  const content = view === 'dashboard' ? <DashboardPage data={data} /> : view === 'listas' ? <ListsPage lists={data.listas} onRefresh={refresh} /> : view === 'cuadres-caja' ? <CuadreCajaPage onChanged={refresh} /> : <ResourcePage resource={view} rows={data[view] || []} onCreate={() => setModal({ resource: view })} onEdit={(record) => setModal({ resource: view, record })} onDelete={async (record) => { if (window.confirm('Eliminar este registro?')) { await api.remove(view, record.id); refresh(); } }} onBulkDelete={bulkDelete} />;
  return <><AppShell view={view} onViewChange={setView} loading={loading} error={error}>{content}</AppShell>{modal && <RecordModal resource={modal.resource} record={modal.record} lists={data.listas} inventoryRows={data.inventarios} lastClosedDate={lastClosedDate} onClose={closeModal} onSaved={onSaved} />}</>;
}
