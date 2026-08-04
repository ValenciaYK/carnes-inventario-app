import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import MetricCard from '../components/MetricCard.jsx';
import DataTable from '../components/DataTable.jsx';
import { salesCategories, salesLabels } from '../lib/constants.js';
import { currency, date, formatPercentage } from '../lib/formatters.js';

const recordDate = (row) => row.fecha || row.sale_date || row.purchase_date || row.expense_date;
const nextDate = (value) => { const [year, month, day] = value.split('-').map(Number); return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10); };
const periodLabel = (period) => `${date(period.fecha_inicial)} — ${date(period.fecha_final)}`;
const money = (value) => value == null ? 'Pendiente' : currency(value);

export default function DashboardPage({ data }) {
  const periods = useMemo(() => data.cuadres.filter((period) => period.estado === 'cerrado').sort((a, b) => String(b.fecha_final).localeCompare(String(a.fecha_final))), [data.cuadres]);
  const [selectedId, setSelectedId] = useState('');
  const selected = periods.find((period) => period.id === selectedId) || periods[0] || null;
  const chronologicalIndex = selected ? [...periods].reverse().findIndex((period) => period.id === selected.id) : -1;
  const start = selected && chronologicalIndex > 0 ? nextDate(selected.fecha_inicial) : selected?.fecha_inicial;
  const inPeriod = (row) => Boolean(selected) && recordDate(row) >= start && recordDate(row) <= selected.fecha_final;
  const periodData = useMemo(() => ({ ventas: data.ventas.filter(inPeriod), compras: data.compras.filter(inPeriod), gastos: data.gastos.filter(inPeriod) }), [data, selected]);
  const sales = periodData.ventas.reduce((sum, row) => sum + Number(row.total_ventas ?? salesCategories.reduce((total, key) => total + Number(row[key] || 0), 0)), 0);
  const purchases = periodData.compras.reduce((sum, row) => sum + Number(row.valor || 0), 0);
  const expenses = periodData.gastos.reduce((sum, row) => sum + Number(row.valor || 0), 0);
  const inventory = selected && data.inventarios.find((row) => row.fecha_inicial === selected.fecha_inicial && row.fecha_final === selected.fecha_final);
  const inventoryComplete = inventory?.inventario_inicial_total != null && inventory?.inventario_final_total != null;
  const initialInventory = inventoryComplete ? Number(inventory.inventario_inicial_total) : null;
  const finalInventory = inventoryComplete ? Number(inventory.inventario_final_total) : null;
  const costOfSales = inventoryComplete ? purchases + initialInventory - finalInventory : null;
  const grossProfit = costOfSales == null ? null : sales - costOfSales;
  const netProfit = grossProfit == null ? null : grossProfit - expenses;
  const categoryData = useMemo(() => salesCategories.map((key) => ({ name: salesLabels[key], value: periodData.ventas.reduce((sum, row) => sum + Number(row[key] || 0), 0) })).filter((item) => item.value > 0), [periodData.ventas]);
  const chartData = [{ label: selected ? periodLabel(selected) : 'Sin cuadre', ventas: sales, compras: purchases, gastos: expenses }];
  const hasChartData = sales > 0 || purchases > 0 || expenses > 0;
  return <>
    <div className="page-heading"><div><p className="eyebrow">RESUMEN FINANCIERO</p><h2>Visión general del negocio</h2><p className="page-description">Los datos se muestran según el período de cuadre seleccionado.</p></div><label className="date-chip" htmlFor="dashboard-period">Cuadre <select id="dashboard-period" className="select" value={selected?.id || ''} onChange={(event) => setSelectedId(event.target.value)} aria-label="Seleccionar período de cuadre"><option value="">Seleccionar cuadre</option>{periods.map((period) => <option key={period.id} value={period.id}>{periodLabel(period)}</option>)}</select></label></div>
    {!periods.length && <div className="alert">Aún no hay cuadres cerrados. Cierra el primer período para consultar el Dashboard por cuadre.</div>}
    {selected && !inventoryComplete && <div className="alert">El inventario inicial o final de este período está pendiente. La utilidad neta no se muestra hasta completar el inventario.</div>}
    <div className="metric-grid"><MetricCard label="Ventas del período" value={currency(sales)} tone="accent" /><MetricCard label="Costo de ventas" value={money(costOfSales)} note="Compras + inicial − final" /><MetricCard label="Utilidad bruta" value={money(grossProfit)} tone={grossProfit == null || grossProfit >= 0 ? 'positive' : 'negative'} /><MetricCard label="Utilidad neta" value={money(netProfit)} note={netProfit == null ? 'Inventario pendiente' : `Margen ${formatPercentage(sales === 0 ? null : netProfit / sales)}`} tone={netProfit == null || netProfit >= 0 ? 'positive' : 'negative'} /></div>
    {selected && <section className="card panel"><div className="panel-head"><div><h3>Cómo se calculó la utilidad</h3><p>{periodLabel(selected)}{inventory ? ` · ${inventory.periodo}` : ' · Sin inventario registrado'}</p></div></div><div className="metric-grid"><MetricCard label="Inventario inicial" value={money(initialInventory)} /><MetricCard label="Compras" value={currency(purchases)} /><MetricCard label="Inventario final" value={money(finalInventory)} /><MetricCard label="Gastos" value={currency(expenses)} /></div><p className="page-description">Costo de ventas = compras + inventario inicial − inventario final. Utilidad neta = ventas − costo de ventas − gastos.</p></section>}
    <div className="dashboard-grid"><section className="card panel chart-panel"><div className="panel-head"><div><h3>Ventas, compras y gastos</h3><p>{selected ? `Período ${periodLabel(selected)}` : 'Selecciona un cuadre'}</p></div><span className="panel-icon">↗</span></div>{hasChartData ? <ResponsiveContainer width="100%" height={260}><BarChart data={chartData}><CartesianGrid strokeDasharray="4 4" stroke="#e7e4da" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `${Math.round(value / 1000000)}M`} /><Tooltip formatter={currency} /><Legend /><Bar dataKey="ventas" name="Ventas" fill="#e87945" radius={[5, 5, 0, 0]} /><Bar dataKey="compras" name="Compras" fill="#bdd6ca" radius={[5, 5, 0, 0]} /><Bar dataKey="gastos" name="Gastos" fill="#c75e58" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer> : <div className="empty">No hay movimientos en el cuadre seleccionado.</div>}</section><section className="card panel chart-panel"><div className="panel-head"><div><h3>Ventas por categoría</h3><p>Distribución del cuadre seleccionado</p></div><span className="panel-icon">◌</span></div>{categoryData.length ? <ResponsiveContainer width="100%" height={260}><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={98} paddingAngle={3} fill="#e87945" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} /><Tooltip formatter={currency} /></PieChart></ResponsiveContainer> : <div className="empty">No hay ventas en este cuadre.</div>}</section></div>
    <section className="card table-card"><div className="panel-head table-heading"><div><h3>Últimas ventas del cuadre</h3><p>{periodData.ventas.length} registros encontrados</p></div></div><DataTable resource="ventas" rows={periodData.ventas.slice(0, 5)} /></section>
  </>;
}
