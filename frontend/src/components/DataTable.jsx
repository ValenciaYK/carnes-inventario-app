import React, { useEffect, useMemo, useState } from 'react';
import { currency, date } from '../lib/formatters.js';
import { salesCategories, salesLabels } from '../lib/constants.js';

const columns = { compras: [['fecha', 'Fecha'], ['categoria', 'Categoría'], ['proveedor', 'Proveedor'], ['valor', 'Valor'], ['forma_pago', 'Pago']], inventarios: [['periodo', 'Período'], ['fecha_inicial', 'Inicio'], ['fecha_final', 'Final'], ['inventario_inicial_total', 'Inicial'], ['inventario_final_total', 'Final'], ['estado', 'Estado']], gastos: [['fecha', 'Fecha'], ['tipo', 'Tipo'], ['observacion', 'Observación'], ['valor', 'Valor']] };
function display(key, row) { if (key === 'estado') return row.inventario_final_total == null ? 'Abierta' : 'Cerrada'; if (key.includes('fecha')) return date(row[key]); if (['valor', 'total_ventas', 'inventario_inicial_total', 'inventario_final_total'].includes(key)) return row[key] === null ? 'Pendiente' : currency(row[key]); return row[key] || '—'; }
export default function DataTable({ resource, rows, onEdit, onDelete, onBulkDelete }) {
  const selectable = Boolean(onBulkDelete); const [selected, setSelected] = useState(new Set());
  const tableColumns = resource === 'ventas' ? [['fecha', 'Fecha'], ...salesCategories.map((key) => [key, salesLabels[key]]), ['total_ventas', 'Total'], ['observacion', 'Observación']] : columns[resource];
  const visibleIds = useMemo(() => rows.map((row) => row.id), [rows]);
  useEffect(() => { setSelected((current) => new Set([...current].filter((id) => visibleIds.includes(id)))); }, [visibleIds]);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const toggle = (id) => setSelected((current) => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next; });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visibleIds));
  const colspan = tableColumns.length + (selectable ? 1 : 0) + (onEdit ? 1 : 0);
  return <div>{selectable && selected.size > 0 && <div className="bulk-toolbar"><span>{selected.size} seleccionados</span><button className="icon-button danger-text" onClick={() => { onBulkDelete([...selected]); setSelected(new Set()); }}>Eliminar seleccionados</button></div>}<div className="table-wrap"><table><thead><tr>{selectable && <th><input type="checkbox" aria-label="Seleccionar todos los registros visibles" checked={allSelected} onChange={toggleAll} /></th>}{tableColumns.map(([, label]) => <th key={label}>{label}</th>)}{onEdit && <th>Acciones</th>}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr key={row.id}>{selectable && <td><input type="checkbox" aria-label={`Seleccionar registro ${row.id}`} checked={selected.has(row.id)} onChange={() => toggle(row.id)} /></td>}{tableColumns.map(([key]) => <td key={key} className={key.includes('total') || key === 'valor' ? 'amount' : ''}>{display(key, row)}</td>)}{onEdit && <td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(row)}>Editar</button><button className="icon-button danger-text" onClick={() => onDelete(row)}>Eliminar</button></div></td>}</tr>) : <tr><td className="empty" colSpan={colspan}>No hay registros.</td></tr>}</tbody></table></div></div>;
}
