import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFinance, salesTotal } from './financial.js';

test('calcula venta por categorías y utilidad con inventario completo', () => {
  const sales = [{ cerdo: 2374986, res: 3481782, chorizos: 48800, ahumada: 298278, pollo: 680415, varios: 0 }];
  assert.equal(salesTotal(sales[0]), 6884261);
  const result = calculateFinance({ sales, inventory: { inventario_inicial_total: 15540110, inventario_final_total: 15540110 }, expenses: [{ valor: 150000 }] });
  assert.equal(result.costOfSales, 0);
  assert.equal(result.grossProfit, 6884261);
  assert.equal(result.netProfit, 6734261);
});

test('no convierte inventario pendiente en cero', () => {
  const result = calculateFinance({ sales: [{ total_ventas: 100 }], inventory: { inventario_inicial_total: 0, inventario_final_total: null } });
  assert.equal(result.costOfSales, null);
  assert.equal(result.grossProfit, null);
  assert.equal(result.complete, false);
});
