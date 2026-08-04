import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato AAAA-MM-DD');
const money = z.coerce.number().finite().min(0);
const positiveMoney = z.coerce.number().finite().gt(0);
const text = (max) => z.string().trim().max(max).optional().nullable();
export const saleSchema = z.object({ fecha: date, cerdo: money.default(0), res: money.default(0), chorizos: money.default(0), ahumada: money.default(0), pollo: money.default(0), varios: money.default(0), observacion: text(500) });
export const purchaseSchema = z.object({ fecha: date, categoria: z.string().trim().min(1).max(100), proveedor: text(160), observacion: text(500), valor: positiveMoney, forma_pago: z.string().trim().min(1).max(80) });
export const expenseSchema = z.object({ fecha: date, tipo: z.string().trim().min(1).max(100), observacion: text(500), valor: positiveMoney });
export const inventorySchema = z.object({ periodo: z.string().trim().min(1).max(100), fecha_inicial: date, fecha_final: date.nullish(), observacion: text(500), ...Object.fromEntries(['cerdo','res','chorizos','ahumada','pollo','varios'].flatMap((field) => [[`${field}_inicial`, money.default(0)], [`${field}_final`, money.nullish()]])) }).refine((row) => !row.fecha_final || row.fecha_final >= row.fecha_inicial, { message: 'La fecha final no puede ser anterior a la inicial', path: ['fecha_final'] }).refine((row) => { const values = ['cerdo','res','chorizos','ahumada','pollo','varios'].map((field) => row[`${field}_final`]); return values.every((v) => v == null) || values.every((v) => v != null); }, { message: 'El inventario final debe estar completo o pendiente', path: ['cerdo_final'] });
export const listSchema = z.object({ tipo: z.string().trim().min(1), valor: z.string().trim().min(1).max(100) });
export const schemas = { ventas: saleSchema, compras: purchaseSchema, gastos: expenseSchema, inventarios: inventorySchema, listas: listSchema };
