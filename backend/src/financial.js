export const SALES_FIELDS = ['cerdo','res','chorizos','ahumada','pollo','varios'];
const n = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
export const salesTotal = (sale) => SALES_FIELDS.reduce((sum, field) => sum + n(sale[field] ?? sale[`${field}_amount`]), 0);
export const inventoryTotal = (inventory, suffix) => SALES_FIELDS.reduce((sum, field) => sum + n(inventory[`${field}_${suffix}`]), 0);
export const safeDivide = (numerator, denominator) => Number(denominator) === 0 ? null : Number(numerator) / Number(denominator);
export function calculateFinance({ sales = [], purchases = [], expenses = [], inventory }) {
  const totalSales = sales.reduce((sum, row) => sum + n(row.total_ventas ?? row.total_amount) || salesTotal(row), 0);
  const totalPurchases = purchases.reduce((sum, row) => sum + n(row.valor ?? row.amount), 0);
  const totalExpenses = expenses.reduce((sum, row) => sum + n(row.valor ?? row.amount), 0);
  const hasInventory = inventory && inventory.inventario_inicial_total != null && inventory.inventario_final_total != null;
  const initial = hasInventory ? n(inventory.inventario_inicial_total) : null;
  const ending = hasInventory ? n(inventory.inventario_final_total) : null;
  const cost = hasInventory ? totalPurchases + initial - ending : null;
  const grossProfit = cost == null ? null : totalSales - cost;
  const netProfit = grossProfit == null ? null : grossProfit - totalExpenses;
  return { totalSales, totalPurchases, totalExpenses, inventoryInitial: initial, inventoryFinal: ending, costOfSales: cost, grossProfit, grossMargin: grossProfit == null ? null : safeDivide(grossProfit, totalSales), netProfit, netMargin: netProfit == null ? null : safeDivide(netProfit, totalSales), complete: hasInventory };
}
