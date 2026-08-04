# Carnes El Porvenir · Control

Aplicación administrativa responsive para ventas, compras, inventarios financieros, gastos y listas maestras.

## Arquitectura

- `frontend`: React + Vite, conserva la identidad visual verde/naranja y usa rutas SPA.
- `backend`: Express, validación Zod, Helmet, CORS restringido, rate limiting y API bajo `/api/v1`.
- `supabase`: migración SQL con PostgreSQL, UUID, restricciones financieras, índices y RLS.

Los cálculos financieros viven en `backend/src/financial.js`. Un inventario final pendiente nunca se interpreta como cero.

## Instalación

1. Copia `backend/.env.example` a `backend/.env` y completa las credenciales de Supabase. La clave `SUPABASE_SERVICE_ROLE_KEY` solo debe existir en el backend.
2. Ejecuta `supabase/migrations/001_initial_schema.sql` en el proyecto Supabase y, en desarrollo, `supabase/seed.sql`.
3. Instala dependencias y arranca cada aplicación:

```powershell
cd backend
npm install
npm test
npm start

cd ../frontend
npm install
npm run dev
```

El frontend usa `VITE_API_URL=http://localhost:3001/api` por defecto. Para producción configura `FRONTEND_URL`, CORS y un proxy HTTPS.

## Documentación Swagger

Con el backend ejecutándose, abre [http://localhost:3001/api/docs](http://localhost:3001/api/docs). El documento OpenAPI también está disponible en `http://localhost:3001/api/docs.json`.

## API

Los listados responden `{ data, error, meta }` y aceptan paginación (`page`, `pageSize`) y filtros (`start`, `end`, `mes`, `search`, `categoria`, `tipo`, `forma_pago`). Se mantienen rutas `/api/*` compatibles con la versión inicial, además de `/api/v1/*`.

Antes de usar autenticación en producción, configura Supabase Auth y reemplaza el contexto local por el middleware de sesión/membresía; la migración ya incluye las tablas `profiles`, `business_members`, funciones de membresía y políticas RLS.

## Respaldo

El formato de exportación es versionado con `schemaVersion: 1`. La importación valida el esquema de cada recurso antes de enviar los registros a Supabase. En producción debe ejecutarse como operación administrativa transaccional mediante una función SQL o conexión PostgreSQL.

## Migración desde localStorage

La versión anterior puede conservar sus datos bajo `carnesElPorvenirData`. Exporta ese objeto a JSON, valida sus cantidades y usa el endpoint de importación después de crear el negocio y sus listas. No borres el almacenamiento local hasta verificar el resultado.
