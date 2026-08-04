export function calculateCuadreTotals({ sales = [], purchases = [], expenses = [], inventory = null }) {
  const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field] || 0), 0);
  const ventasTotal = sum(sales, 'total_amount');
  const comprasTotal = sum(purchases, 'amount');
  const gastosTotal = sum(expenses, 'amount');
  const inventoryComplete = inventory?.initial_total != null && inventory?.final_total != null;
  const inventarioInicial = inventoryComplete ? Number(inventory.initial_total) : null;
  const inventarioFinal = inventoryComplete ? Number(inventory.final_total) : null;
  const costoVentas = inventoryComplete ? comprasTotal + inventarioInicial - inventarioFinal : comprasTotal;
  const utilidadAntesGastos = ventasTotal - costoVentas;
  const utilidadNeta = utilidadAntesGastos - gastosTotal;
  return { ventasTotal, comprasTotal, gastosTotal, inventarioInicial, inventarioFinal, costoVentas, utilidadAntesGastos, utilidadNeta, margenNeto: ventasTotal === 0 ? 0 : utilidadNeta / ventasTotal, inventoryComplete, cantidadVentas: sales.length, cantidadCompras: purchases.length, cantidadGastos: expenses.length };
}
