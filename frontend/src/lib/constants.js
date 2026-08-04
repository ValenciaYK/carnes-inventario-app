export const navigation = [
  { key: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { key: 'ventas', label: 'Ventas', icon: '↗' },
  { key: 'compras', label: 'Compras', icon: '↙' },
  { key: 'inventarios', label: 'Inventario', icon: '▦' },
  { key: 'gastos', label: 'Gastos', icon: '◌' },
  { key: 'cuadres-caja', label: 'Cuadre de caja', icon: '$' },
  { key: 'listas', label: 'Listas', icon: '≡' },
];
export const salesCategories = ['cerdo', 'res', 'chorizos', 'ahumada', 'pollo', 'varios'];
export const salesLabels = { cerdo: 'Cerdo', res: 'Res', chorizos: 'Chorizos', ahumada: 'Ahumada', pollo: 'Pollo', varios: 'Varios' };
export const defaultLists = { categoriasCompras: ['Cerdo', 'Res', 'Chorizos', 'Ahumada', 'Deshuesada', 'Pollo', 'Varios'], tiposGasto: ['Nómina', 'Gasolina', 'Servicios', 'Arriendo', 'Transporte', 'Empaques', 'Aseo', 'Mantenimiento', 'Otros'], formasPago: ['Efectivo', 'Transferencia', 'Tarjeta', 'Crédito', 'Otro'] };
export const resourceConfig = {
  ventas: { title: 'Ventas', description: 'Registra las ventas generales del negocio.', action: 'Nueva venta' },
  compras: { title: 'Compras', description: 'Controla facturas, proveedores y formas de pago.', action: 'Nueva compra' },
  inventarios: { title: 'Inventario', description: 'Registra el inventario inicial y final por período.', action: 'Nuevo inventario' },
  gastos: { title: 'Gastos', description: 'Registra y controla los egresos de la operación.', action: 'Nuevo gasto' },
};
