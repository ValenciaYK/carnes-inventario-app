import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCuadreTotals } from './cuadreFinance.js';

test('calcula cuadre y margen neto', () => {
  const result = calculateCuadreTotals({ sales: [{ total_amount: 1000000 }], purchases: [{ amount: 300000 }], expenses: [{ amount: 200000 }] });
  assert.equal(result.ventasTotal, 1000000);
  assert.equal(result.utilidadAntesGastos, 700000);
  assert.equal(result.utilidadNeta, 500000);
  assert.equal(result.margenNeto, 0.5);
});

test('margen cero cuando no hay ventas', () => {
  assert.equal(calculateCuadreTotals({ purchases: [{ amount: 100 }], expenses: [{ amount: 50 }] }).margenNeto, 0);
});

test('usa inventario para calcular costo de ventas y utilidad', () => {
  const result = calculateCuadreTotals({ sales: [{ total_amount: 5000000 }], purchases: [{ amount: 3000000 }], expenses: [{ amount: 500000 }], inventory: { initial_total: 1000000, final_total: 800000 } });
  assert.equal(result.costoVentas, 3200000);
  assert.equal(result.utilidadAntesGastos, 1800000);
  assert.equal(result.utilidadNeta, 1300000);
  assert.equal(result.inventoryComplete, true);
});
