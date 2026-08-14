import React from 'react';
import DataTable from '../components/DataTable.jsx';
import { salesCategories, salesLabels } from '../lib/constants.js';
import { currency, date } from '../lib/formatters.js';

const value = (row, key) => row[`${key}_inicial`] ?? 0;

export default function InventoryPage({ rows, onCreate, onRecover, onEdit, onDelete, onBulkDelete, isProtected, recoveryError }) {
  const current = rows.find((row) => row.inventario_final_total == null) || null;
  const history = rows.filter((row) => row.inventario_final_total != null);
  const hasHistory = rows.length > 0;
  return <>
    <div className="page-heading"><div><p className="eyebrow">CONTROL DE INVENTARIO</p><h2>Inventario</h2><p className="page-description">Consulta el inventario actual y el historial de períodos cerrados.</p></div></div>
    {recoveryError && <div className="alert danger">{recoveryError}</div>}
    <section className="card panel inventory-current-card">
      {current ? <>
        <div className="panel-head"><div><p className="eyebrow">INVENTARIO ACTUAL</p><h3>Período abierto desde {date(current.fecha_inicial)}</h3><p className="page-description">Estado: <strong>Abierto</strong></p></div><span className="status-badge open">Abierto</span></div>
        <p className="inventory-guide">Este inventario inicial fue heredado automáticamente del período anterior. Durante este período registra normalmente ventas, compras y gastos. Cuando quieras cerrarlo, realiza el conteo físico y registra el inventario final desde Cuadre de caja.</p>
        <div className="metric-grid"><div className="card metric-card"><span className="metric-label">Total inicial</span><strong className="metric-value">{currency(current.inventario_inicial_total)}</strong></div>{salesCategories.map((key) => <div className="card metric-card" key={key}><span className="metric-label">{salesLabels[key]}</span><strong className="metric-value">{currency(value(current, key))}</strong></div>)}</div>
      </> : hasHistory ? <>
        <div className="panel-head"><div><p className="eyebrow">CONTINUIDAD PENDIENTE</p><h3>Falta el inventario actual</h3><p className="page-description">El sistema puede recuperarlo automáticamente usando el inventario final del último período cerrado.</p></div></div>
        <div className="alert danger">No se creará un inventario alternativo. La recuperación utilizará los valores reales del cierre anterior.</div>
        <div className="modal-actions"><button type="button" className="primary" onClick={onRecover}>Recuperar inventario actual</button></div>
      </> : <>
        <div className="panel-head"><div><p className="eyebrow">CONFIGURACIÓN INICIAL</p><h3>Comienza tu primer inventario</h3><p className="page-description">Crea el primer período de inventario del negocio. Después de cada cuadre, el siguiente inventario se creará automáticamente.</p></div></div>
        <div className="modal-actions"><button type="button" className="primary" onClick={onCreate}>Crear primer inventario</button></div>
      </>}
    </section>
    {history.length > 0 && <section className="card table-card inventory-history"><div className="panel-head table-heading"><div><p className="eyebrow">HISTORIAL</p><h3>Períodos cerrados</h3><p className="page-description">Estos inventarios están protegidos y forman parte de la información histórica.</p></div></div><DataTable resource="inventarios" rows={history} onEdit={onEdit} onDelete={onDelete} onBulkDelete={onBulkDelete} isProtected={isProtected} /></section>}
  </>;
}
