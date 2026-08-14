import React, { FormEvent, useEffect, useState } from 'react';
import { api, describeApiError } from '../api.js';
import { currency, date } from '../lib/formatters.js';
import { salesCategories, salesLabels } from '../lib/constants.js';

type Summary = { ventasTotal: number; comprasTotal: number; gastosTotal: number; costoVentas: number; inventarioInicial: number | null; inventarioFinal: number | null; utilidadAntesGastos: number; utilidadNeta: number; margenNeto: number; inventoryComplete: boolean };
type Cuadre = { id: string; fecha_inicial: string; fecha_final: string; ventas_total: number; compras_total: number; gastos_total: number; utilidad_neta: number; margen_neto: number; observacion?: string | null; estado: 'cerrado' | 'anulado' };
type Inventory = Record<string, any> & { id: string; fecha_inicial: string; fecha_final: string | null; inventario_final_total: number | null };
type NextData = { fechaInicial: string | null; fechaFinal: string | null; requiereFechaInicial: boolean; inventarioCerradoSinCuadre?: { id: string; start_date: string; end_date: string; period_label: string } | null };
const currentDate = (): string => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };

export default function CuadreCajaPage({ inventoryRows: globalInventoryRows, historyRows: globalHistoryRows, globalError, onChanged, onGoInventory, onClearGlobalError }: { inventoryRows: Inventory[]; historyRows: Cuadre[]; globalError?: string; onChanged?: () => void; onGoInventory?: () => void; onClearGlobalError?: () => void }): JSX.Element {
  const [next, setNext] = useState<NextData | null>(null);
  const [history, setHistory] = useState<Cuadre[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [editing, setEditing] = useState<Cuadre | null>(null);
  const [initial, setInitial] = useState('');
  const [finalDate, setFinalDate] = useState('');
  const [observation, setObservation] = useState('');
  const [preview, setPreview] = useState<Summary | null>(null);
  const [finalValues, setFinalValues] = useState<Record<string, string>>({});
  const [openingPeriod, setOpeningPeriod] = useState('');
  const [openingDate, setOpeningDate] = useState(currentDate());
  const [openingValues, setOpeningValues] = useState<Record<string, string>>({});
  const [openingObservation, setOpeningObservation] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function load(): Promise<void> {
    setLoading(true);
    try {
      const nextData = await api.cuadreSiguiente();
      setNext(nextData); setInitial(nextData.fechaInicial || ''); setFinalDate(nextData.fechaFinal || currentDate());
      setHistory(globalHistoryRows); setError(''); onClearGlobalError?.();
    } catch (reason) { setError(describeApiError(reason, 'No se pudo cargar el período actual')); }
    finally { setLoading(false); }
    return;
    /* legacy parallel loading removed: global App state is authoritative.
    const requests = [
      { name: 'período actual', run: () => api.cuadreSiguiente() },
      { name: 'historial de cuadres', run: () => api.cuadreListAll() },
      { name: 'inventarios', run: () => api.inventoryListAll() },
    ];
    const results = await Promise.all(requests.map(async (request) => {
      try { return { ...request, value: await request.run() }; }
      catch (reason) { return { ...request, reason }; }
    }));
    const nextResult = results[0];
    const historyResult = results[1];
    const inventoryResult = results[2];
    if ('value' in nextResult) {
      const nextData = nextResult.value as NextData;
      setNext(nextData); setInitial(nextData.fechaInicial || ''); setFinalDate(nextData.fechaFinal || currentDate());
    }
    if ('value' in historyResult) {
      const rows = historyResult.value as Cuadre[];
      setHistory(rows); setSelectedId((current) => rows.some((row) => row.id === current) ? current : '');
    }
    const failures = results.filter((result): result is typeof result & { reason: unknown } => 'reason' in result);
    if (failures.length) {
      setError(failures.map((failure) => describeApiError(failure.reason, `No se pudo cargar ${failure.name}`)).join(' · '));
    } else {
      setError(''); onClearGlobalError?.();
    }
    setLoading(false);
    */
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { setHistory(globalHistoryRows); }, [globalHistoryRows]);
  const inventoryRows = globalInventoryRows;

  const inventory = inventoryRows.find((row) => editing ? row.fecha_inicial === initial && row.fecha_final === finalDate : row.fecha_inicial === initial && row.inventario_final_total == null);
  const inconsistency = next?.inventarioCerradoSinCuadre || null;
  const firstSession = !editing && !inconsistency && !next?.fechaInicial && !inventory;

  useEffect(() => {
    if (!inventory) { setFinalValues({}); return; }
    setFinalValues(Object.fromEntries(salesCategories.map((key) => [`${key}_final`, inventory[`${key}_final`] ?? ''])));
  }, [inventory?.id, initial, finalDate]);

  function setFinal(key: string, value: string): void { setFinalValues((current) => ({ ...current, [`${key}_final`]: value })); }
  function setOpening(key: string, value: string): void { setOpeningValues((current) => ({ ...current, [`${key}_inicial`]: value })); }

  async function createOpeningSession(): Promise<void> {
    setWorking(true); setError('');
    try {
      if (!openingPeriod.trim() || !openingDate) throw new Error('Completa el período y la fecha inicial.');
      const incomplete = salesCategories.some((key) => openingValues[`${key}_inicial`] === '' || openingValues[`${key}_inicial`] == null);
      if (incomplete) throw new Error('Completa el inventario inicial de todas las categorías.');
      await api.create('inventarios', { periodo: openingPeriod.trim(), fecha_inicial: openingDate, fecha_final: null, observacion: openingObservation, ...Object.fromEntries(salesCategories.map((key) => [`${key}_inicial`, Number(openingValues[`${key}_inicial`])])) });
      await load(); onChanged?.();
    } catch (err) {
      setError(describeApiError(err, 'No se pudo crear el inventario inicial'));
    } finally {
      setWorking(false);
    }
  }

  async function calculate(event: FormEvent): Promise<void> {
    event.preventDefault(); setWorking(true); setError('');
    try {
      if (!inventory) throw new Error('Crea primero una sesión de inventario abierta con esta fecha inicial.');
      const incomplete = salesCategories.some((key) => finalValues[`${key}_final`] === '' || finalValues[`${key}_final`] == null);
      if (incomplete) throw new Error('Completa el inventario final de todas las categorías antes de calcular.');
      setPreview(await api.cuadrePreview({ id: editing?.id, fechaInicial: initial || undefined, fechaFinal: finalDate, inventarioFinal: editing ? null : finalValues }));
    } catch (err) {
      setPreview(null); setError(describeApiError(err, 'No se pudo calcular el cuadre'));
    } finally {
      setWorking(false);
    }
  }

  async function save(): Promise<void> {
    if (!preview || !window.confirm(editing ? 'Guardar los cambios de este cuadre?' : 'Cerrar este período?')) return;
    setWorking(true);
    try {
      if (editing) await api.cuadreUpdate(editing.id, { fechaFinal: finalDate, observacion: observation });
      else await api.cuadreCreate({ fechaInicial: initial || undefined, fechaFinal: finalDate, observacion: observation, inventarioFinal: finalValues });
      await load(); onChanged?.(); setPreview(null); setEditing(null); setObservation('');
    } catch (err) { setError(describeApiError(err, editing ? 'No se pudo actualizar el cuadre' : 'No se pudo cerrar el período')); } finally { setWorking(false); }
  }

  function editSelected(): void {
    const item = history.find((row) => row.id === selectedId);
    if (!item || item.estado !== 'cerrado') return;
    setEditing(item); setInitial(item.fecha_inicial); setFinalDate(item.fecha_final); setObservation(item.observacion || ''); setPreview(null);
  }

  async function deleteSelected(): Promise<void> {
    const item = history.find((row) => row.id === selectedId);
    if (!item || !window.confirm(`Eliminar el cuadre terminado el ${date(item.fecha_final)}?`)) return;
    setWorking(true);
    try { await api.cuadreDelete(item.id); await load(); onChanged?.(); setEditing(null); setPreview(null); } catch (err) { setError(describeApiError(err, 'No se pudo eliminar el cuadre')); } finally { setWorking(false); }
  }

  if (loading) return <div className="loading"><span className="spinner" />Cargando cuadres...</div>;
  const selected = history.find((row) => row.id === selectedId); const last = history.find((item) => item.estado === 'cerrado');

  return <>
    <div className="page-heading"><div><p className="eyebrow">CIERRE OPERATIVO</p><h2>Cuadre de caja</h2><p className="page-description">Completa el inventario final y calcula la utilidad real del período.</p></div></div>
    {error && <div className="alert danger">{error}</div>}
    <section className="card panel">
      {inconsistency || !next?.fechaInicial ? <>
        <div className="panel-head"><div><p className="eyebrow">PERÍODO ACTUAL</p><h3>Falta el inventario actual</h3><p>Ve a Inventario para crear el primer período o recuperar la continuidad del último cierre.</p></div></div>
        <div className="alert danger">Cuadre de caja necesita un período de inventario abierto antes de registrar el inventario final.</div>
        <div className="modal-actions"><button type="button" className="primary" onClick={onGoInventory}>Ir a Inventario</button></div>
      </> : firstSession ? <>
        <div className="panel-head"><div><h3>Iniciar primera sesión</h3><p>Registra el inventario inicial real. Al cerrar el cuadre, estos valores continuarán en la siguiente sesión como inventario inicial.</p></div></div>
        <div className="form-grid">
          <div className="field"><label htmlFor="opening-period">Período</label><input className="input" id="opening-period" value={openingPeriod} onChange={(event) => setOpeningPeriod(event.target.value)} required /></div>
          <div className="field"><label htmlFor="opening-date">Fecha inicial</label><input className="input" id="opening-date" type="date" value={openingDate} onChange={(event) => setOpeningDate(event.target.value)} required /></div>
          {salesCategories.map((key) => <div className="field" key={key}><label htmlFor={`opening-${key}`}>{salesLabels[key]} inicial</label><input className="input" id={`opening-${key}`} type="number" min="0" value={openingValues[`${key}_inicial`] ?? ''} onChange={(event) => setOpening(key, event.target.value)} required /></div>)}
          <div className="field" style={{ gridColumn: '1 / -1' }}><label htmlFor="opening-observation">Observación</label><input className="input" id="opening-observation" value={openingObservation} onChange={(event) => setOpeningObservation(event.target.value)} maxLength={500} /></div>
          <div className="modal-actions"><button type="button" className="primary" onClick={createOpeningSession} disabled={working}>{working ? 'Guardando...' : 'Abrir sesión de inventario'}</button></div>
        </div>
      </> : <>
        <div className="panel-head"><div><h3>{editing ? 'Editar cuadre' : 'Nuevo cuadre'}</h3><p>El inventario inicial se toma de la sesión abierta; la fecha final es la fecha actual.</p></div></div>
        <form className="form-grid" onSubmit={calculate}>
          <div className="field"><label htmlFor="cuadre-inicial">Fecha inicial</label><input className="input" id="cuadre-inicial" type="date" value={initial} onChange={(event) => setInitial(event.target.value)} readOnly={Boolean(next?.fechaInicial) || Boolean(editing)} required /></div>
          <div className="field"><label htmlFor="cuadre-final">Fecha final</label><input className="input" id="cuadre-final" type="date" value={finalDate} min={initial || undefined} readOnly required /></div>
          {inventory ? <><div style={{ gridColumn: '1 / -1' }}><h3>Inventario final de la sesión</h3><p className="page-description">Estos valores se convertirán en el inventario inicial de la próxima sesión.</p></div>{salesCategories.map((key) => <div className="field" key={key}><label htmlFor={`final-${key}`}>{salesLabels[key]} final</label><input className="input" id={`final-${key}`} type="number" min="0" value={finalValues[`${key}_final`] ?? ''} onChange={(event) => setFinal(key, event.target.value)} required /></div>)}</> : <div className="alert" style={{ gridColumn: '1 / -1' }}>No existe una sesión de inventario abierta para esta fecha inicial. Créala desde el módulo Inventario antes de cerrar el cuadre.</div>}
          <div className="field" style={{ gridColumn: '1 / -1' }}><label htmlFor="cuadre-observacion">Observación</label><input className="input" id="cuadre-observacion" value={observation} onChange={(event) => setObservation(event.target.value)} maxLength={500} /></div>
          <div className="modal-actions"><button className="primary" disabled={working || !inventory}>{working ? 'Calculando...' : 'Calcular cuadre'}</button>{editing && <button type="button" className="select" onClick={() => { setEditing(null); setPreview(null); load(); }}>Cancelar edición</button>}</div>
        </form>
      </>}
    </section>
    {preview && <section className="card panel" style={{ marginTop: 20 }}><div className="panel-head"><div><h3>Resultado del período</h3><p>{date(initial)} a {date(finalDate)}</p></div></div><div className="metric-grid">{[['Ventas', preview.ventasTotal], ['Costo de ventas', preview.costoVentas], ['Utilidad bruta', preview.utilidadAntesGastos], ['Gastos', preview.gastosTotal], ['Utilidad neta', preview.utilidadNeta], ['Margen neto', `${(preview.margenNeto * 100).toFixed(2)}%`]].map(([label, value]) => <div className="card metric-card" key={label as string}><span className="metric-label">{label}</span><strong className="metric-value">{typeof value === 'number' ? currency(value) : value}</strong></div>)}</div><div className="modal-actions"><button className="primary" onClick={save} disabled={working}>{editing ? 'Guardar cambios' : 'Cerrar período'}</button></div></section>}
    <section className="card table-card"><div className="panel-head table-heading"><div><h3>Historial de cuadres</h3><p>{history.length} períodos registrados{selected ? ` · ${date(selected.fecha_final)} seleccionado` : ''}</p></div><div className="row-actions"><button className="icon-button" onClick={editSelected} disabled={working || !selected || selected.estado !== 'cerrado' || selected.id !== last?.id}>Editar seleccionado</button><button className="icon-button danger-text" onClick={deleteSelected} disabled={working || !selected}>Eliminar seleccionado</button></div></div><div className="table-wrap"><table><thead><tr><th>Seleccionar</th><th>Período</th><th>Ventas</th><th>Compras</th><th>Gastos</th><th>Utilidad neta</th><th>Margen</th><th>Estado</th></tr></thead><tbody>{history.length ? history.map((item) => <tr key={item.id}><td><input type="checkbox" aria-label={`Seleccionar cuadre del ${date(item.fecha_final)}`} checked={selectedId === item.id} onChange={() => setSelectedId((current) => current === item.id ? '' : item.id)} /></td><td>{date(item.fecha_inicial)} — {date(item.fecha_final)}</td><td className="amount">{currency(item.ventas_total)}</td><td className="amount">{currency(item.compras_total)}</td><td className="amount">{currency(item.gastos_total)}</td><td className="amount">{currency(item.utilidad_neta)}</td><td>{(Number(item.margen_neto) * 100).toFixed(2)}%</td><td>{item.estado}</td></tr>) : <tr><td className="empty" colSpan={8}>No hay cuadres registrados.</td></tr>}</tbody></table></div></section>
  </>;
}
