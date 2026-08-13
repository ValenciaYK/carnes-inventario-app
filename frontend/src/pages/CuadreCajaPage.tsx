import React, { FormEvent, useEffect, useState } from 'react';
import { api, describeApiError } from '../api.js';
import { currency, date } from '../lib/formatters.js';
import { salesCategories, salesLabels } from '../lib/constants.js';

type Summary = { ventasTotal: number; comprasTotal: number; gastosTotal: number; costoVentas: number; inventarioInicial: number | null; inventarioFinal: number | null; utilidadAntesGastos: number; utilidadNeta: number; margenNeto: number; inventoryComplete: boolean };
type Cuadre = { id: string; fecha_inicial: string; fecha_final: string; ventas_total: number; compras_total: number; gastos_total: number; utilidad_neta: number; margen_neto: number; observacion?: string | null; estado: 'cerrado' | 'anulado' };
type Inventory = Record<string, any> & { id: string; fecha_inicial: string; fecha_final: string | null; inventario_final_total: number | null };
type NextData = { fechaInicial: string | null; fechaFinal: string | null; requiereFechaInicial: boolean; inventarioCerradoSinCuadre?: { id: string; start_date: string; end_date: string; period_label: string } | null };
const currentDate = (): string => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };

export default function CuadreCajaPage({ inventoryRows: globalInventoryRows, historyRows: globalHistoryRows, salesRows = [], purchaseRows = [], expenseRows = [], globalError, onChanged, onGoInventory, onClearGlobalError }: { inventoryRows: Inventory[]; historyRows: Cuadre[]; salesRows?: any[]; purchaseRows?: any[]; expenseRows?: any[]; globalError?: string; onChanged?: () => void; onGoInventory?: () => void; onClearGlobalError?: () => void }): JSX.Element {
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
  const [correction, setCorrection] = useState<any>(null);
  const [correctionStartOpen, setCorrectionStartOpen] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionValidation, setCorrectionValidation] = useState('');
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [correctionNow, setCorrectionNow] = useState(() => Date.now());
  const [correctionRecord, setCorrectionRecord] = useState<{ type: string; row: any } | null>(null);
  const [correctionDraft, setCorrectionDraft] = useState<Record<string, string>>({});
  const [correctionInventoryDraft, setCorrectionInventoryDraft] = useState<Record<string, string>>({});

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

  async function stageCorrection(entityType: string, entityId: string | null, operation: string, payload: Record<string, unknown>): Promise<void> {
    if (!correction) return;
    setWorking(true); setError('');
    try { await api.correctionStage(correction.id, { entityType, entityId, operation, payload }); setPendingCorrections((count) => count + 1); setError('Corrección pendiente registrada.'); }
    catch (err) { setError(describeApiError(err, 'No se pudo registrar la corrección')); }
    finally { setWorking(false); }
  }

  async function stageMovementCorrection(entityType: string, row: any): Promise<void> {
    const payload = entityType === 'sale'
      ? { sale_date: row.fecha, pork_amount: row.cerdo, beef_amount: row.res, sausages_amount: row.chorizos, smoked_amount: row.ahumada, chicken_amount: row.pollo, other_amount: row.varios, observation: row.observacion }
      : entityType === 'purchase'
        ? { purchase_date: row.fecha, amount: row.valor, supplier_or_invoice: row.proveedor, detail: row.observacion }
        : { expense_date: row.fecha, amount: row.valor, observation: row.observacion };
    await stageCorrection(entityType, row.id, 'update', payload);
  }

  function editCorrectionRecord(type: string, row: any): void {
    setCorrectionRecord({ type, row });
    setCorrectionDraft(type === 'sale'
      ? { fecha: row.fecha || '', cerdo: String(row.cerdo ?? 0), res: String(row.res ?? 0), chorizos: String(row.chorizos ?? 0), ahumada: String(row.ahumada ?? 0), pollo: String(row.pollo ?? 0), varios: String(row.varios ?? 0), observacion: row.observacion || '' }
      : { fecha: row.fecha || '', valor: String(row.valor ?? 0), proveedor: row.proveedor || '', observacion: row.observacion || '', ...(type === 'expense' ? { tipo: row.tipo || '' } : { categoria: row.categoria || '' }) });
  }

  async function saveCorrectionRecord(): Promise<void> {
    if (!correctionRecord) return;
    const { type, row } = correctionRecord;
    const payload = type === 'sale'
      ? { sale_date: correctionDraft.fecha, pork_amount: Number(correctionDraft.cerdo || 0), beef_amount: Number(correctionDraft.res || 0), sausages_amount: Number(correctionDraft.chorizos || 0), smoked_amount: Number(correctionDraft.ahumada || 0), chicken_amount: Number(correctionDraft.pollo || 0), other_amount: Number(correctionDraft.varios || 0), observation: correctionDraft.observacion }
      : type === 'purchase'
        ? { purchase_date: correctionDraft.fecha, amount: Number(correctionDraft.valor || 0), supplier_or_invoice: correctionDraft.proveedor, detail: correctionDraft.observacion }
        : { expense_date: correctionDraft.fecha, amount: Number(correctionDraft.valor || 0), observation: correctionDraft.observacion };
    await stageCorrection(type, row.id, 'update', payload);
    setCorrectionRecord(null);
  }

  async function deleteCorrectionRecord(type: string, row: any): Promise<void> {
    if (!window.confirm('Registrar la eliminación de este registro para la corrección?')) return;
    await stageCorrection(type, row.id, 'delete', {});
  }

  async function saveInventoryCorrection(): Promise<void> {
    if (!correction || !last) return;
    const row = globalInventoryRows.find((item) => item.fecha_inicial === last.fecha_inicial && item.fecha_final === last.fecha_final);
    if (!row) { setError('No se encontró el inventario cerrado del último cuadre.'); return; }
    const canonical = { cerdo: 'pork', res: 'beef', chorizos: 'sausages', ahumada: 'smoked', pollo: 'chicken', varios: 'other' };
    const payload = Object.fromEntries(salesCategories.map((key) => [`${canonical[key]}_final`, Number(correctionInventoryDraft[key] ?? row[`${key}_final`] ?? 0)]));
    await stageCorrection('inventory_period', row.id, 'update', payload);
  }

  async function startCorrection(): Promise<void> {
    const last = history.find((item) => item.estado === 'cerrado');
    const reason = correctionReason.trim();
    if (!last || reason.length < 10) { setCorrectionValidation('Describe el motivo con al menos 10 caracteres.'); return; }
    setWorking(true); setError('');
    try { const result = await api.correctionStart(reason); setCorrection(result.session || result); setCorrectionReason(''); setCorrectionValidation(''); setCorrectionStartOpen(false); setPendingCorrections(0); }
    catch (err) { setError(describeApiError(err, 'No se pudo iniciar la corrección')); }
    finally { setWorking(false); }
  }

  async function finalizeCorrection(): Promise<void> {
    if (!correction) return;
    setWorking(true); setError('');
    try { await api.correctionFinalize(correction.id); setCorrection(null); setPendingCorrections(0); onChanged?.(); await load(); }
    catch (err) { setError(describeApiError(err, 'No se pudo finalizar la corrección')); }
    finally { setWorking(false); }
  }

  async function cancelCorrection(): Promise<void> {
    if (!correction) return;
    setWorking(true);
    try { await api.correctionCancel(correction.id); setCorrection(null); setPendingCorrections(0); }
    catch (err) { setError(describeApiError(err, 'No se pudo cancelar la corrección')); }
    finally { setWorking(false); }
  }

  useEffect(() => {
    if (!correction) return undefined;
    const timer = window.setInterval(() => setCorrectionNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [correction]);

  function correctionTimeRemaining(): string {
    if (!correction?.expires_at) return 'Tiempo limitado';
    const seconds = Math.max(0, Math.floor((new Date(correction.expires_at).getTime() - correctionNow) / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} restantes`;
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
      <section className="card table-card">
        <div className="panel-head table-heading"><div><h3>Historial de cuadres</h3><p>{history.length} períodos registrados{selected ? ` · ${date(selected.fecha_final)} seleccionado` : ''}</p></div><div className="row-actions"><button className="icon-button" onClick={editSelected} disabled={working || !selected || selected.estado !== 'cerrado' || selected.id !== last?.id}>Editar seleccionado</button><button className="icon-button danger-text" onClick={deleteSelected} disabled={working || !selected}>Eliminar seleccionado</button></div></div>
        {last && !correction && <div className="correction-entry"><button className="primary" onClick={() => { setCorrectionValidation(''); setCorrectionStartOpen(true); }}>Corregir último cuadre</button></div>}
        {correction && <div className="alert"><p>Selecciona un registro del período para registrarlo como corrección pendiente:</p><div className="form-grid"><h3 style={{ gridColumn: "1 / -1" }}>Inventario final</h3>{salesCategories.map((key) => <div className="field" key={`inventory-${key}`}><label>{salesLabels[key]}</label><input className="input" type="number" min="0" value={correctionInventoryDraft[key] || ""} onChange={(event) => setCorrectionInventoryDraft((current) => ({ ...current, [key]: event.target.value }))} /></div>)}<button className="select" onClick={saveInventoryCorrection} disabled={working}>Registrar corrección de inventario</button></div><div className="row-actions">{salesRows.filter((row) => row.fecha >= last.fecha_inicial && row.fecha <= last.fecha_final).slice(0, 10).map((row) => <span key={`sale-${row.id}`}><button className="select" onClick={() => editCorrectionRecord('sale', row)} disabled={working}>Editar venta {date(row.fecha)}</button><button className="icon-button danger-text" onClick={() => deleteCorrectionRecord('sale', row)} disabled={working}>Eliminar</button></span>)}{purchaseRows.filter((row) => row.fecha >= last.fecha_inicial && row.fecha <= last.fecha_final).slice(0, 10).map((row) => <span key={`purchase-${row.id}`}><button className="select" onClick={() => editCorrectionRecord('purchase', row)} disabled={working}>Editar compra {date(row.fecha)}</button><button className="icon-button danger-text" onClick={() => deleteCorrectionRecord('purchase', row)} disabled={working}>Eliminar</button></span>)}{expenseRows.filter((row) => row.fecha >= last.fecha_inicial && row.fecha <= last.fecha_final).slice(0, 10).map((row) => <span key={`expense-${row.id}`}><button className="select" onClick={() => editCorrectionRecord('expense', row)} disabled={working}>Editar gasto {date(row.fecha)}</button><button className="icon-button danger-text" onClick={() => deleteCorrectionRecord('expense', row)} disabled={working}>Eliminar</button></span>)}</div>{correctionRecord && <div className="form-grid"><h3 style={{ gridColumn: '1 / -1' }}>Editar registro pendiente</h3><div className="field"><label>Fecha</label><input className="input" type="date" value={correctionDraft.fecha || ''} onChange={(event) => setCorrectionDraft((current) => ({ ...current, fecha: event.target.value }))} /></div>{correctionRecord.type === 'sale' ? salesCategories.map((key) => <div className="field" key={key}><label>{salesLabels[key]}</label><input className="input" type="number" min="0" value={correctionDraft[key] || '0'} onChange={(event) => setCorrectionDraft((current) => ({ ...current, [key]: event.target.value }))} /></div>) : <div className="field"><label>Valor</label><input className="input" type="number" min="0" value={correctionDraft.valor || '0'} onChange={(event) => setCorrectionDraft((current) => ({ ...current, valor: event.target.value }))} /></div>}<div className="field" style={{ gridColumn: '1 / -1' }}><label>Observación</label><input className="input" value={correctionDraft.observacion || ''} onChange={(event) => setCorrectionDraft((current) => ({ ...current, observacion: event.target.value }))} /></div><button className="primary" onClick={saveCorrectionRecord} disabled={working}>Guardar corrección pendiente</button></div>}</div>}
        {correction && <div className="correction-mode"><div><strong>MODO CORRECCIÓN — {date(last.fecha_inicial)} → {date(last.fecha_final)}</strong><p>Los cambios serán auditados y el período volverá a quedar protegido al finalizar.</p></div><div className="correction-meta"><span>{correctionTimeRemaining()}</span><span>{pendingCorrections} {pendingCorrections === 1 ? 'cambio pendiente' : 'cambios pendientes'}</span></div><div className="modal-actions"><button className="select" onClick={cancelCorrection} disabled={working}>Cancelar corrección</button><button className="primary" onClick={finalizeCorrection} disabled={working}>Finalizar corrección</button></div></div>}
        <div className="table-wrap"><table><thead><tr><th>Seleccionar</th><th>Período</th><th>Ventas</th><th>Compras</th><th>Gastos</th><th>Utilidad neta</th><th>Margen</th><th>Estado</th></tr></thead><tbody>{history.length ? history.map((item) => <tr key={item.id}><td><input type="checkbox" aria-label={`Seleccionar cuadre del ${date(item.fecha_final)}`} checked={selectedId === item.id} onChange={() => setSelectedId((current) => current === item.id ? '' : item.id)} /></td><td>{date(item.fecha_inicial)} — {date(item.fecha_final)}</td><td className="amount">{currency(item.ventas_total)}</td><td className="amount">{currency(item.compras_total)}</td><td className="amount">{currency(item.gastos_total)}</td><td className="amount">{currency(item.utilidad_neta)}</td><td>{(Number(item.margen_neto) * 100).toFixed(2)}%</td><td>{item.estado}</td></tr>) : <tr><td className="empty" colSpan={8}>No hay cuadres registrados.</td></tr>}</tbody></table></div>
      </section>
  return <>{correctionStartOpen && last && <div className="modal-backdrop" role="presentation"><div className="card modal correction-start-modal" role="dialog" aria-modal="true" aria-labelledby="correction-start-title"><div className="panel-head"><div><p className="eyebrow">OPERACIÓN ADMINISTRATIVA</p><h3 id="correction-start-title">Corregir último cuadre</h3></div><button className="close" type="button" aria-label="Cerrar" onClick={() => setCorrectionStartOpen(false)}>×</button></div><div className="correction-period">{date(last.fecha_inicial)} → {date(last.fecha_final)}</div><div className="correction-notice">Los cambios serán auditados y solo pueden aplicarse al último período cerrado.</div><div className="field"><label htmlFor="correction-reason">Motivo de la corrección *</label><textarea id="correction-reason" className="input correction-reason" value={correctionReason} onChange={(event) => { setCorrectionReason(event.target.value); setCorrectionValidation(''); }} placeholder="Ej.: corregir la venta registrada el 12 de agosto" maxLength={500} autoFocus /><small>El motivo quedará registrado en la auditoría.</small></div>{correctionValidation && <div className="form-error">{correctionValidation}</div>}<div className="modal-actions"><button type="button" className="select" onClick={() => setCorrectionStartOpen(false)} disabled={working}>Cancelar</button><button type="button" className="primary" onClick={startCorrection} disabled={working || correctionReason.trim().length < 10}>{working ? 'Iniciando…' : 'Iniciar corrección'}</button></div></div></div>}</>;
}
