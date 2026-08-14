export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Carnes El Porvenir · Control API',
    version: '1.0.0',
    description: 'API REST para ventas, compras, inventarios financieros, gastos, listas y respaldos.',
  },
  servers: [{ url: '/api', description: 'Servidor actual' }],
  tags: [
    { name: 'Health', description: 'Estado del servicio' },
    { name: 'Recursos', description: 'Operaciones CRUD y filtros' },
    { name: 'Backups', description: 'Exportación e importación de respaldos' },
  ],
  components: {
    schemas: {
      ApiError: { type: 'object', properties: { code: { type: 'string', example: 'VALIDATION_ERROR' }, message: { type: 'string' }, details: { type: 'array', items: { type: 'object' } } } },
      ApiResponse: { type: 'object', properties: { data: {}, error: { nullable: true }, meta: { type: 'object' } } },
      Sale: { type: 'object', required: ['fecha'], properties: { id: { type: 'string', format: 'uuid', readOnly: true }, fecha: { type: 'string', format: 'date', example: '2026-08-03' }, cerdo: { type: 'number', minimum: 0 }, res: { type: 'number', minimum: 0 }, chorizos: { type: 'number', minimum: 0 }, ahumada: { type: 'number', minimum: 0 }, pollo: { type: 'number', minimum: 0 }, varios: { type: 'number', minimum: 0 }, total_ventas: { type: 'number', readOnly: true }, observacion: { type: 'string', nullable: true } } },
      Purchase: { type: 'object', required: ['fecha','categoria','valor','forma_pago'], properties: { id: { type: 'string', format: 'uuid', readOnly: true }, fecha: { type: 'string', format: 'date' }, categoria: { type: 'string' }, proveedor: { type: 'string', nullable: true }, observacion: { type: 'string', nullable: true }, valor: { type: 'number', exclusiveMinimum: 0 }, forma_pago: { type: 'string' } } },
      Expense: { type: 'object', required: ['fecha','tipo','valor'], properties: { id: { type: 'string', format: 'uuid', readOnly: true }, fecha: { type: 'string', format: 'date' }, tipo: { type: 'string' }, observacion: { type: 'string', nullable: true }, valor: { type: 'number', exclusiveMinimum: 0 } } },
      Inventory: { type: 'object', required: ['periodo','fecha_inicial','fecha_final'], properties: { id: { type: 'string', format: 'uuid', readOnly: true }, periodo: { type: 'string' }, fecha_inicial: { type: 'string', format: 'date' }, fecha_final: { type: 'string', format: 'date' }, inventario_inicial_total: { type: 'number', readOnly: true }, inventario_final_total: { type: 'number', nullable: true, readOnly: true }, observacion: { type: 'string', nullable: true } } },
      ListItem: { type: 'object', required: ['tipo','valor'], properties: { id: { type: 'string', format: 'uuid', readOnly: true }, tipo: { type: 'string' }, valor: { type: 'string', minLength: 1, maxLength: 100 } } },
    },
    parameters: {
      resource: { name: 'resource', in: 'path', required: true, schema: { type: 'string', enum: ['ventas','compras','inventarios','gastos','listas'] } },
      id: { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      pageSize: { name: 'pageSize', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 100 } },
      start: { name: 'start', in: 'query', description: 'Fecha inicial AAAA-MM-DD', schema: { type: 'string', format: 'date' } },
      end: { name: 'end', in: 'query', description: 'Fecha final AAAA-MM-DD', schema: { type: 'string', format: 'date' } },
      search: { name: 'search', in: 'query', schema: { type: 'string' } },
    },
  },
  paths: {
    '/health': { get: { tags: ['Health'], summary: 'Comprueba que el backend está activo', responses: { 200: { description: 'Servicio activo' } } } },
    '/v1/{resource}': { get: { tags: ['Recursos'], summary: 'Lista registros con filtros y paginación', parameters: [{ $ref: '#/components/parameters/resource' }, { $ref: '#/components/parameters/page' }, { $ref: '#/components/parameters/pageSize' }, { $ref: '#/components/parameters/start' }, { $ref: '#/components/parameters/end' }, { $ref: '#/components/parameters/search' }], responses: { 200: { description: 'Listado paginado' }, 400: { description: 'Solicitud inválida' } } }, post: { tags: ['Recursos'], summary: 'Crea un registro', parameters: [{ $ref: '#/components/parameters/resource' }], requestBody: { required: true, content: { 'application/json': { schema: { oneOf: [{ $ref: '#/components/schemas/Sale' }, { $ref: '#/components/schemas/Purchase' }, { $ref: '#/components/schemas/Expense' }, { $ref: '#/components/schemas/Inventory' }, { $ref: '#/components/schemas/ListItem' }] } } } }, responses: { 201: { description: 'Registro creado' }, 400: { description: 'Error de validación', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } } } } },
    '/v1/{resource}/{id}': { patch: { tags: ['Recursos'], summary: 'Actualiza un registro', parameters: [{ $ref: '#/components/parameters/resource' }, { $ref: '#/components/parameters/id' }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } }, responses: { 200: { description: 'Registro actualizado' }, 400: { description: 'Error de validación' }, 404: { description: 'No encontrado' } } }, delete: { tags: ['Recursos'], summary: 'Elimina un registro', parameters: [{ $ref: '#/components/parameters/resource' }, { $ref: '#/components/parameters/id' }], responses: { 204: { description: 'Registro eliminado' }, 404: { description: 'No encontrado' } } } },
    '/backup': { get: { tags: ['Backups'], summary: 'Exporta un respaldo JSON', responses: { 200: { description: 'Respaldo generado' } } } },
    '/backup/import': { post: { tags: ['Backups'], summary: 'Importa un respaldo versionado', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['schemaVersion'], properties: { schemaVersion: { type: 'integer', example: 1 }, ventas: { type: 'array', items: { $ref: '#/components/schemas/Sale' } }, compras: { type: 'array', items: { $ref: '#/components/schemas/Purchase' } }, inventarios: { type: 'array', items: { $ref: '#/components/schemas/Inventory' } }, gastos: { type: 'array', items: { $ref: '#/components/schemas/Expense' } }, listas: { type: 'array', items: { $ref: '#/components/schemas/ListItem' } } } } } } }, responses: { 200: { description: 'Importación completada' }, 400: { description: 'Respaldo inválido' } } } },
  },
};

Object.assign(swaggerSpec.paths, {
  '/cuadres-caja/siguiente': { get: { tags: ['Cuadres de caja'], summary: 'Obtiene la fecha inicial del siguiente cuadre', responses: { 200: { description: 'Siguiente período' } } } },
  '/cuadres-caja/preview': { post: { tags: ['Cuadres de caja'], summary: 'Calcula un cuadre sin guardarlo', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['fechaFinal'], properties: { fechaInicial: { type: 'string', format: 'date' }, fechaFinal: { type: 'string', format: 'date' }, inventarioFinal: { type: 'object', additionalProperties: { type: 'number' } } } } } } }, responses: { 200: { description: 'Vista previa calculada' }, 400: { description: 'Período inválido' } } } },
  '/cuadres-caja/reconciliar-inventario': { post: { tags: ['Cuadres de caja'], summary: 'Crea el cuadre faltante de un inventario ya cerrado', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['inventoryId'], properties: { inventoryId: { type: 'string', format: 'uuid' }, observacion: { type: 'string' } } } } } }, responses: { 201: { description: 'Cuadre reconciliado' }, 409: { description: 'Inventario incompleto o ya reconciliado' } } } },
  '/cuadres-caja': { get: { tags: ['Cuadres de caja'], summary: 'Historial de cuadres', responses: { 200: { description: 'Historial' } } }, post: { tags: ['Cuadres de caja'], summary: 'Cierra un nuevo período', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['fechaFinal'], properties: { fechaInicial: { type: 'string', format: 'date' }, fechaFinal: { type: 'string', format: 'date' }, observacion: { type: 'string' } } } } } }, responses: { 201: { description: 'Cuadre creado' }, 409: { description: 'Período superpuesto' } } } },
  '/cuadres-caja/{id}': { get: { tags: ['Cuadres de caja'], summary: 'Detalle de cuadre', parameters: [{ $ref: '#/components/parameters/id' }], responses: { 200: { description: 'Detalle' } } } },
  '/cuadres-caja/{id}/anular': { patch: { tags: ['Cuadres de caja'], summary: 'Anula el último cuadre permitido', parameters: [{ $ref: '#/components/parameters/id' }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['motivo'], properties: { motivo: { type: 'string' } } } } } }, responses: { 200: { description: 'Cuadre anulado' }, 409: { description: 'Tiene cuadres posteriores' } } } },
});
swaggerSpec.paths['/cuadres-caja/{id}'].patch = { tags: ['Cuadres de caja'], summary: 'Edita el último cuadre', parameters: [{ $ref: '#/components/parameters/id' }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['fechaFinal'], properties: { fechaFinal: { type: 'string', format: 'date' }, observacion: { type: 'string' } } } } } }, responses: { 200: { description: 'Cuadre actualizado' }, 409: { description: 'Solo puede editarse el último cuadre' } } };
swaggerSpec.paths['/cuadres-caja/{id}'].delete = { tags: ['Cuadres de caja'], summary: 'Elimina el último cuadre', parameters: [{ $ref: '#/components/parameters/id' }], responses: { 204: { description: 'Cuadre eliminado' }, 409: { description: 'Solo puede eliminarse el último cuadre' } } };
