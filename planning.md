# Planning.md — Carnes El Porvenir · Control

## 1. Rol del agente de desarrollo

Actúa como desarrollador senior especializado en aplicaciones administrativas y financieras para pequeños negocios.

Debes construir una aplicación web llamada **“Carnes El Porvenir · Control”**, destinada a convertir en una aplicación web las funciones de un archivo Excel usado para administrar una carnicería.

El trabajo debe realizarse como una implementación completa, funcional, segura, mantenible y preparada para ejecutarse en computador y celular.

No entregues pseudocódigo, funciones incompletas, marcadores como `TODO`, comentarios de “implementar después” ni soluciones parciales que impidan ejecutar el proyecto.

---

## 2. Objetivo general

Construir una aplicación administrativa que permita:

1. Registrar, consultar, editar y eliminar ventas.
2. Registrar, consultar, editar y eliminar compras.
3. Registrar, consultar, editar y eliminar inventarios financieros por período.
4. Registrar, consultar, editar y eliminar gastos.
5. Administrar categorías, tipos de gasto y formas de pago.
6. Consultar información mediante filtros y búsquedas.
7. Calcular automáticamente ventas, compras, inventarios, costo de ventas, utilidades y márgenes.
8. Visualizar un Dashboard financiero por rango de fechas.
9. Comparar resultados mensuales.
10. Mostrar gráficas dinámicas.
11. Mantener los datos sincronizados y persistentes en Supabase.
12. Permitir exportar, importar y restaurar respaldos JSON.
13. Permitir acceso seguro mediante autenticación.
14. Mantener la identidad visual actual de la aplicación.

No deben existir valores financieros fijos en el Dashboard. Todos los resultados deben calcularse dinámicamente a partir de los registros almacenados.

---

## 3. Stack tecnológico obligatorio

### 3.1 Frontend

Utilizar:

- React.
- TypeScript.
- Vite.
- React Router para navegación.
- TanStack Query para consultas, caché, invalidación y sincronización de datos del servidor.
- React Hook Form para formularios.
- Zod para validación de formularios y respuestas de la API.
- Chart.js con `react-chartjs-2` para las gráficas.
- CSS existente del proyecto, ampliado únicamente cuando sea necesario.

No utilizar una librería visual que reemplace la identidad actual. No migrar el diseño a Bootstrap, Material UI, Tailwind ni otro sistema visual que modifique la apariencia existente.

### 3.2 Backend

Utilizar:

- Node.js.
- TypeScript.
- Express.
- Zod para validar parámetros, cuerpos y respuestas.
- Supabase JS para autenticación, consultas y almacenamiento.
- Conexión segura a PostgreSQL para operaciones transaccionales que lo requieran, especialmente importaciones, restauraciones y eliminaciones masivas.
- API REST versionada bajo `/api/v1`.

Toda regla financiera importante debe centralizarse en el backend. El frontend puede mostrar cálculos preliminares en formularios, pero el backend debe volver a calcular y validar los valores antes de guardarlos.

### 3.3 Supabase

Utilizar Supabase para:

- PostgreSQL como base de datos principal.
- Supabase Auth para inicio y cierre de sesión.
- Row Level Security para aislar los datos de cada negocio.
- Supabase Storage para respaldos privados.
- Realtime para actualizar información entre dispositivos cuando sea pertinente.
- Migraciones SQL, restricciones, índices, funciones y vistas.

La clave `service_role` nunca debe exponerse en el frontend.

El frontend solo debe conocer:

- URL pública de Supabase.
- Clave pública o `anon key`.
- URL pública del backend.

---

## 4. Arquitectura general

Implementar una arquitectura de tres capas:

```text
React Frontend
      ↓ HTTPS / JSON
Node.js REST API
      ↓
Supabase Auth + PostgreSQL + Storage + Realtime
```

### Responsabilidades del frontend

- Interfaz de usuario.
- Navegación.
- Formularios.
- Validación inmediata para mejorar la experiencia.
- Filtros y búsquedas.
- Estados de carga, error y vacío.
- Gráficas.
- Diálogos de confirmación.
- Descarga y selección de archivos de respaldo.

### Responsabilidades del backend

- Verificar el usuario autenticado.
- Verificar permisos y negocio activo.
- Validar todos los datos recibidos.
- Aplicar reglas de negocio.
- Recalcular totales financieros.
- Ejecutar consultas y transacciones.
- Generar agregados del Dashboard.
- Exportar e importar respaldos.
- Registrar auditoría de operaciones sensibles.

### Responsabilidades de Supabase

- Persistencia definitiva.
- Autenticación.
- Integridad referencial.
- Restricciones financieras y de fechas.
- Aislamiento de datos por negocio.
- Almacenamiento de respaldos.
- Sincronización en tiempo real.

---

## 5. Estructura sugerida del repositorio

Usar un monorepo sencillo:

```text
carnes-el-porvenir-control/
├─ apps/
│  ├─ web/
│  │  ├─ src/
│  │  │  ├─ app/
│  │  │  ├─ assets/
│  │  │  ├─ components/
│  │  │  ├─ features/
│  │  │  │  ├─ auth/
│  │  │  │  ├─ dashboard/
│  │  │  │  ├─ sales/
│  │  │  │  ├─ purchases/
│  │  │  │  ├─ inventories/
│  │  │  │  ├─ expenses/
│  │  │  │  ├─ lists/
│  │  │  │  └─ backups/
│  │  │  ├─ hooks/
│  │  │  ├─ layouts/
│  │  │  ├─ lib/
│  │  │  ├─ pages/
│  │  │  ├─ services/
│  │  │  ├─ styles/
│  │  │  ├─ types/
│  │  │  ├─ utils/
│  │  │  ├─ main.tsx
│  │  │  └─ router.tsx
│  │  ├─ index.html
│  │  └─ vite.config.ts
│  └─ api/
│     ├─ src/
│     │  ├─ config/
│     │  ├─ controllers/
│     │  ├─ middleware/
│     │  ├─ modules/
│     │  │  ├─ auth/
│     │  │  ├─ dashboard/
│     │  │  ├─ sales/
│     │  │  ├─ purchases/
│     │  │  ├─ inventories/
│     │  │  ├─ expenses/
│     │  │  ├─ lists/
│     │  │  ├─ backups/
│     │  │  └─ audit/
│     │  ├─ routes/
│     │  ├─ services/
│     │  ├─ types/
│     │  ├─ utils/
│     │  ├─ app.ts
│     │  └─ server.ts
│     └─ tsconfig.json
├─ packages/
│  └─ shared/
│     ├─ schemas/
│     ├─ constants/
│     ├─ types/
│     └─ utils/
├─ supabase/
│  ├─ migrations/
│  ├─ seed.sql
│  └─ config.toml
├─ .env.example
├─ package.json
├─ planning.md
└─ README.md
```

Los esquemas Zod, tipos compartidos y constantes financieras deben ubicarse en `packages/shared` cuando sean usados tanto por frontend como por backend.

---

## 6. Preservación del diseño actual

Antes de modificar la interfaz:

1. Analizar el `index.html` actual.
2. Analizar el `styles.css` actual.
3. Identificar la estructura del sidebar, encabezado, navegación, contenedor principal, modales y tarjetas.
4. Migrar visualmente esa estructura a componentes React.
5. Mantener nombres de clases existentes siempre que sea posible.
6. Agregar estilos nuevos sin eliminar reglas válidas.

Conservar especialmente estas clases:

- `hero`
- `metric-grid`
- `card`
- `metric`
- `dashboard-grid`
- `panel`
- `panel-head`
- `bars`
- `donut`
- `table-card`
- `table-wrap`
- `toolbar`
- `input`
- `select`
- `form-grid`
- `modal-backdrop`
- `modal`
- `badge`
- `badge warn`
- `toast`
- `list-grid`
- `list-card`
- `chips`
- `chip`

Mantener:

- Verde oscuro como color principal.
- Naranja como color de acción.
- Fondo crema.
- Tarjetas claras.
- Tipografía DM Sans.
- Títulos Space Grotesk.

La aplicación debe ser responsive y funcionar correctamente en escritorio y celular.

---

## 7. Autenticación y usuarios

Implementar autenticación con Supabase Auth.

### Flujo mínimo

- Inicio de sesión con correo y contraseña.
- Cierre de sesión.
- Recuperación de contraseña.
- Persistencia segura de sesión.
- Protección de rutas privadas.
- Redirección al login cuando la sesión no exista o expire.

### Roles iniciales

Implementar al menos:

- `admin`: acceso total, listas, respaldos, importación y eliminación masiva.
- `operator`: acceso operativo a ventas, compras, inventarios y gastos, sin restauración ni eliminación total de datos.

### Modelo multiusuario

Aunque inicialmente exista una sola carnicería, todos los registros deben incluir `business_id` para permitir varios usuarios en el mismo negocio y evitar mezclar información.

---

## 8. Modelo de datos en Supabase

Usar UUID como identificador principal con `gen_random_uuid()`.

Usar `numeric(14, 0)` o un rango superior apropiado para valores COP sin decimales.

Usar `date` para fechas de negocio y `timestamptz` para auditoría técnica.

### 8.1 Tabla `businesses`

Campos mínimos:

- `id uuid primary key`
- `name text not null`
- `currency_code text not null default 'COP'`
- `timezone text not null default 'America/Bogota'`
- `created_at timestamptz`
- `updated_at timestamptz`

### 8.2 Tabla `profiles`

Campos mínimos:

- `id uuid primary key references auth.users(id)`
- `full_name text`
- `created_at timestamptz`
- `updated_at timestamptz`

### 8.3 Tabla `business_members`

Campos mínimos:

- `business_id uuid references businesses(id)`
- `user_id uuid references profiles(id)`
- `role text check role in ('admin', 'operator')`
- `is_active boolean default true`
- Clave primaria compuesta por `business_id` y `user_id`.

### 8.4 Tabla `list_items`

Administrar en una sola tabla:

- Categorías de compras.
- Tipos de gasto.
- Formas de pago.
- Categorías principales de ventas.

Campos mínimos:

- `id uuid primary key`
- `business_id uuid not null`
- `item_type text not null`
- `name text not null`
- `normalized_name text not null`
- `is_system boolean default false`
- `is_active boolean default true`
- `sort_order integer default 0`
- `created_at timestamptz`
- `updated_at timestamptz`

Valores permitidos para `item_type`:

- `sale_category`
- `purchase_category`
- `expense_type`
- `payment_method`

Crear una restricción única por:

```text
business_id + item_type + normalized_name
```

Las categorías de ventas del sistema deben quedar bloqueadas:

- Cerdo
- Res
- Chorizos
- Ahumada
- Pollo
- Varios

No deben eliminarse ni renombrarse de forma que rompa los cálculos existentes.

### 8.5 Tabla `sales`

Campos mínimos:

- `id uuid primary key`
- `business_id uuid not null`
- `sale_date date not null`
- `pork_amount numeric not null default 0`
- `beef_amount numeric not null default 0`
- `sausages_amount numeric not null default 0`
- `smoked_amount numeric not null default 0`
- `chicken_amount numeric not null default 0`
- `other_amount numeric not null default 0`
- `total_amount numeric generated always as (...) stored`
- `observation text`
- `created_by uuid`
- `created_at timestamptz`
- `updated_at timestamptz`

Reglas de base de datos:

- Cada valor monetario debe ser mayor o igual a cero.
- `total_amount` debe generarse automáticamente como suma de las seis categorías.
- Crear índice por `business_id, sale_date desc`.
- El mes no debe duplicarse innecesariamente; debe derivarse de `sale_date` en consultas o vistas.

### 8.6 Tabla `purchases`

Campos mínimos:

- `id uuid primary key`
- `business_id uuid not null`
- `purchase_date date not null`
- `category_id uuid not null references list_items(id)`
- `supplier_or_invoice text`
- `detail text`
- `amount numeric not null`
- `payment_method_id uuid not null references list_items(id)`
- `created_by uuid`
- `created_at timestamptz`
- `updated_at timestamptz`

Reglas:

- `amount > 0`.
- La categoría debe corresponder a `purchase_category`.
- La forma de pago debe corresponder a `payment_method`.
- Crear índices por fecha, categoría, forma de pago y texto de proveedor cuando sea pertinente.

### 8.7 Tabla `inventory_periods`

Campos mínimos:

- `id uuid primary key`
- `business_id uuid not null`
- `start_date date not null`
- `end_date date not null`
- `period_label text not null`
- `pork_initial numeric not null default 0`
- `beef_initial numeric not null default 0`
- `sausages_initial numeric not null default 0`
- `smoked_initial numeric not null default 0`
- `chicken_initial numeric not null default 0`
- `other_initial numeric not null default 0`
- `initial_total numeric generated always as (...) stored`
- `pork_final numeric null`
- `beef_final numeric null`
- `sausages_final numeric null`
- `smoked_final numeric null`
- `chicken_final numeric null`
- `other_final numeric null`
- `final_total numeric generated always as (...) stored`
- `observation text`
- `created_by uuid`
- `created_at timestamptz`
- `updated_at timestamptz`

Reglas:

- `end_date >= start_date`.
- Los valores iniciales deben ser mayores o iguales a cero.
- El inventario final debe guardar todos sus valores como `null` mientras esté pendiente.
- Cuando el inventario final sea diligenciado, todos sus campos deben ser mayores o iguales a cero.
- Agregar una restricción para que los campos finales estén todos en `null` o todos diligenciados.
- `final_total` debe ser `null` cuando el inventario final esté pendiente.
- Diferenciar claramente un inventario final pendiente de un inventario final real cuyo valor sea cero.
- Crear índices por fecha inicial y fecha final.

### 8.8 Tabla `expenses`

Campos mínimos:

- `id uuid primary key`
- `business_id uuid not null`
- `expense_date date not null`
- `expense_type_id uuid not null references list_items(id)`
- `observation text`
- `amount numeric not null`
- `created_by uuid`
- `created_at timestamptz`
- `updated_at timestamptz`

Reglas:

- `amount > 0`.
- `expense_type_id` debe corresponder a un elemento `expense_type` activo.
- Crear índice por `business_id, expense_date desc`.

### 8.9 Tabla `user_preferences`

Campos mínimos:

- `user_id uuid`
- `business_id uuid`
- `dashboard_start_date date null`
- `dashboard_end_date date null`
- `updated_at timestamptz`

Permite conservar los filtros del Dashboard por usuario.

### 8.10 Tabla `audit_logs`

Registrar operaciones sensibles:

- Creación.
- Edición.
- Eliminación.
- Importación de respaldo.
- Restablecimiento de datos.
- Cambio de listas.

Campos mínimos:

- `id uuid`
- `business_id uuid`
- `user_id uuid`
- `action text`
- `entity_type text`
- `entity_id uuid null`
- `metadata jsonb`
- `created_at timestamptz`

---

## 9. Seguridad y Row Level Security

Activar RLS en todas las tablas que contengan información del negocio.

Regla general:

Un usuario autenticado solo puede consultar o modificar datos cuyo `business_id` corresponda a una membresía activa en `business_members`.

Además:

- Solo un `admin` puede importar respaldos.
- Solo un `admin` puede eliminar todos los datos.
- Solo un `admin` puede administrar usuarios y permisos.
- Los operadores pueden usar los módulos operativos.
- Las categorías del sistema no pueden eliminarse.
- No confiar en `business_id` enviado libremente por el frontend.
- El backend debe resolver y validar el negocio activo desde la sesión y la membresía.
- Aplicar rate limiting en login, importación y operaciones destructivas.
- Configurar CORS únicamente para los dominios autorizados.
- Usar encabezados de seguridad con Helmet.
- Limitar el tamaño de archivos JSON importados.
- Nunca registrar contraseñas, tokens ni claves privadas en logs.

---

## 10. Navegación del frontend

Crear rutas como mínimo:

```text
/login
/dashboard
/ventas
/compras
/inventarios
/gastos
/listas
/configuracion
```

El menú lateral debe:

- Indicar la vista activa.
- Actualizar el título de la página.
- Cerrarse al navegar en dispositivos móviles.
- Mantenerse accesible con teclado.
- Conservar la ruta al recargar.

El botón de menú debe abrir y cerrar el sidebar en celular.

Mostrar la fecha actual en español de Colombia.

---

## 11. Módulo de ventas

### Campos

- ID.
- Fecha.
- Cerdo.
- Res.
- Chorizos.
- Ahumada.
- Pollo.
- Varios.
- Total de ventas.
- Observación.
- Mes derivado de la fecha.

### Reglas

- Todos los valores deben ser mayores o iguales a cero.
- Los valores de categorías pueden quedar en cero.
- El total debe calcularse automáticamente:

```text
totalVentas =
  cerdo +
  res +
  chorizos +
  ahumada +
  pollo +
  varios
```

- El usuario no puede editar manualmente el total.
- No guardar una venta sin fecha.
- Mostrar el total en tiempo real dentro del formulario.
- El backend debe volver a calcular el total.
- Permitir crear, editar y eliminar con confirmación.
- Permitir buscar por observación.
- Filtrar por fecha inicial, fecha final y mes.
- Ordenar desde el registro más reciente.
- Mostrar el total de los registros filtrados.
- Las ventas son valores financieros globales; no descuentan cantidades físicas de inventario.

### Interfaz

- Tabla responsive en escritorio.
- Tarjetas o tabla adaptable en celular.
- Botón “Nueva venta”.
- Modal reutilizable para crear y editar.
- Estado vacío y estado de error.
- Paginación o carga progresiva si aumenta el número de registros.

---

## 12. Módulo de compras

### Campos

- ID.
- Fecha.
- Categoría.
- Factura o proveedor.
- Observación o detalle.
- Valor de factura.
- Forma de pago.
- Mes derivado.

### Reglas

- Categoría tomada de las categorías de compra activas.
- Forma de pago tomada de las formas de pago activas.
- Valor mayor que cero.
- Fecha, categoría, valor y forma de pago obligatorios.
- Proveedor y observación opcionales.
- Permitir crear, editar y eliminar.
- Filtrar por rango de fechas, mes, categoría, proveedor y forma de pago.
- Mostrar total de compras filtradas.
- Ordenar desde la más reciente.

---

## 13. Módulo de inventarios

El inventario es financiero y se expresa en pesos por categoría.

### Campos

- ID.
- Período.
- Fecha inicial.
- Fecha final.
- Seis valores iniciales por categoría.
- Inventario inicial total.
- Seis valores finales por categoría.
- Inventario final total.
- Observación.

### Reglas

- Generar automáticamente el nombre del período a partir de la fecha inicial.
- Mostrar el período en el formulario.
- No permitir fecha final anterior a fecha inicial.
- Permitir que el inventario final permanezca pendiente.
- Guardar todos los valores finales como `null` cuando esté pendiente.
- No convertir valores pendientes en cero.
- Mostrar inventario inicial, inventario final y diferencia.
- Permitir crear, editar y eliminar.
- Permitir copiar el inventario final de un período como inventario inicial de uno nuevo.
- Pedir confirmación antes de copiar.
- Impedir la copia si el inventario final está pendiente.
- No descontar inventario automáticamente a partir de ventas generales.

### Copia de inventario final

Crear endpoint específico que:

1. Verifique que el período origen exista.
2. Verifique que el inventario final no esté pendiente.
3. Reciba las nuevas fechas.
4. Copie los valores finales como valores iniciales.
5. Deje el nuevo inventario final en `null`.
6. Registre auditoría.

---

## 14. Módulo de gastos

### Campos

- ID.
- Fecha.
- Tipo de gasto.
- Observación.
- Valor.
- Mes derivado.

### Reglas

- Tipo de gasto tomado de la lista activa.
- Valor mayor que cero.
- Fecha, tipo y valor obligatorios.
- Permitir crear, editar y eliminar.
- Filtrar por fecha inicial, fecha final, mes y tipo.
- Mostrar total filtrado.
- Ordenar desde el registro más reciente.

---

## 15. Módulo de listas

Administrar:

- Categorías de compras.
- Tipos de gasto.
- Formas de pago.
- Mostrar categorías de ventas del sistema.

### Funciones

- Agregar.
- Editar.
- Desactivar.
- Reactivar.
- Eliminar únicamente cuando no tenga referencias y no sea del sistema.
- Evitar nombres vacíos.
- Evitar duplicados ignorando mayúsculas, minúsculas, tildes redundantes y espacios laterales.
- Pedir confirmación antes de una acción destructiva.
- Actualizar inmediatamente todos los selectores.

Usar desactivación lógica con `is_active = false` cuando un elemento tenga historial. Los registros históricos deben seguir mostrando el nombre del elemento aunque ya no esté activo.

---

## 16. Dashboard

### Filtros

- Fecha inicial.
- Fecha final.

Al cambiar cualquier fecha:

- Validar el rango.
- Guardar la preferencia del usuario.
- Invalidar la consulta correspondiente.
- Recalcular indicadores, tablas, estados y gráficas.

### Indicadores principales

Mostrar:

1. Ventas del período.
2. Compras del período.
3. Inventario inicial.
4. Inventario final.
5. Costo de lo vendido.
6. Utilidad bruta.
7. Margen bruto.
8. Gastos del período.
9. Utilidad después de gastos.
10. Margen después de gastos.

### Fórmulas obligatorias

```text
ventasPeriodo =
  suma de total_amount de ventas dentro del rango inclusivo

comprasPeriodo =
  suma de amount de compras dentro del rango inclusivo

inventarioInicial =
  initial_total del período cuya start_date coincida con la fecha inicial

inventarioFinal =
  final_total del período cuya end_date coincida con la fecha final

costoVendido =
  comprasPeriodo + inventarioInicial - inventarioFinal

utilidadBruta =
  ventasPeriodo - costoVendido

margenBruto =
  utilidadBruta / ventasPeriodo

gastosPeriodo =
  suma de amount de gastos dentro del rango inclusivo

utilidadDespuesGastos =
  utilidadBruta - gastosPeriodo

margenDespuesGastos =
  utilidadDespuesGastos / ventasPeriodo
```

Cuando `ventasPeriodo` sea cero:

- No dividir por cero.
- Devolver margen `null` desde la API o un indicador explícito de ausencia de datos.
- Mostrar “Sin datos” o `0 %` según el contexto visual definido.

### Fuente única de verdad

Las fórmulas deben existir en una función o servicio central reutilizable y deben contar con pruebas automatizadas.

No duplicar fórmulas con implementaciones diferentes entre el Dashboard, exportaciones y comparación mensual.

---

## 17. Estados del Dashboard

Mostrar un badge, título y explicación para uno de estos estados:

- `SIN_FECHAS`
- `ERROR_DE_FECHAS`
- `SIN_INVENTARIO_INICIAL`
- `SIN_INVENTARIO_FINAL`
- `INVENTARIO_FINAL_PENDIENTE`
- `SIN_VENTAS`
- `PERDIDA`
- `GANANCIA`

### Prioridad de evaluación

Evaluar en este orden:

1. `SIN_FECHAS`: falta una fecha.
2. `ERROR_DE_FECHAS`: la fecha final es anterior.
3. `SIN_INVENTARIO_INICIAL`: no existe coincidencia exacta con la fecha inicial.
4. `SIN_INVENTARIO_FINAL`: no existe coincidencia exacta con la fecha final.
5. `INVENTARIO_FINAL_PENDIENTE`: existe el período, pero `final_total` es `null`.
6. `SIN_VENTAS`: fechas e inventarios válidos, pero ventas iguales a cero.
7. `PERDIDA`: utilidad bruta negativa.
8. `GANANCIA`: cálculo completo y utilidad bruta mayor o igual a cero.

No depender únicamente del color. Mostrar siempre texto explicativo e iconografía o etiqueta visible.

---

## 18. Datos rápidos

Calcular dinámicamente:

- Producto con mayores ventas.
- Valor vendido del producto principal.
- Tipo de gasto con mayor valor.
- Valor del gasto principal.
- Mes con mayor utilidad bruta.
- Valor de la mayor utilidad.
- Mes con menor utilidad bruta.
- Valor de la menor utilidad.

Cuando no existan datos suficientes:

- No seleccionar arbitrariamente una categoría.
- No mostrar cero como si fuera un resultado real.
- Mostrar “Sin datos suficientes”.

---

## 19. Ventas por producto

Para el período seleccionado, calcular:

- Cerdo.
- Res.
- Chorizos.
- Ahumada.
- Pollo.
- Varios.

Para cada producto retornar:

- Nombre.
- Valor vendido.
- Porcentaje sobre ventas totales.

Crear una gráfica de dona o distribución.

Cuando las ventas totales sean cero, los porcentajes deben ser cero o `null` de forma explícita, sin inventar distribución.

---

## 20. Compras por categoría

Para el período seleccionado:

- Agrupar por categoría de compra.
- Calcular total por categoría.
- Calcular porcentaje sobre compras totales.
- Incluir categorías históricas desactivadas cuando tengan movimientos.
- Mostrar tabla y gráfica responsive.

Las categorías deben provenir de Supabase, no de valores escritos directamente en el componente.

---

## 21. Gastos por tipo

Para el período seleccionado:

- Agrupar por tipo de gasto.
- Calcular total por tipo.
- Calcular porcentaje sobre gastos totales.
- Incluir tipos históricos desactivados cuando tengan movimientos.
- Mostrar gráfica de dona o distribución.

---

## 22. Comparación mensual

Crear un resumen de los últimos 12 meses, tomando como referencia la fecha final seleccionada o el mes actual cuando no exista filtro.

Por cada mes calcular:

- Ventas.
- Compras.
- Inventario inicial mensual.
- Inventario final mensual.
- Utilidad bruta.
- Gastos.
- Margen bruto.
- Utilidad después de gastos.
- Estado de completitud del cálculo.

Fórmula:

```text
utilidadBrutaMensual =
  ventasMensuales -
  (
    comprasMensuales +
    inventarioInicialMensual -
    inventarioFinalMensual
  )
```

Si falta inventario inicial o final para un mes:

- No asumir cero silenciosamente.
- Marcar el mes como incompleto.
- Mostrar ventas, compras y gastos disponibles.
- Dejar utilidad y margen como `null` cuando no puedan calcularse correctamente.

La gráfica principal debe permitir comparar:

- Ventas.
- Compras.
- Utilidad bruta.
- Gastos.

No usar fechas falsas como `30/12/1899`.

---

## 23. Gráficas

Crear:

1. Gráfica mensual de ventas y compras.
2. Gráfica de distribución de ventas por producto.
3. Gráfica de compras por categoría.
4. Gráfica de gastos por tipo.

Requisitos:

- Usar Chart.js a través de componentes React.
- Registrar los elementos necesarios de Chart.js una sola vez.
- Destruir o desmontar correctamente las instancias al cambiar de vista.
- Actualizar las gráficas al cambiar filtros o datos.
- Usar colores compatibles con las variables CSS existentes.
- Mantener diseño responsive.
- Mostrar un estado vacío cuando no existan datos.
- No inventar porcentajes.
- Incluir textos y tablas accesibles como alternativa a la gráfica.

---

## 24. API REST

Usar respuestas consistentes:

```json
{
  "data": {},
  "error": null,
  "meta": {}
}
```

En caso de error:

```json
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Completa los campos obligatorios.",
    "details": []
  }
}
```

### Ventas

```text
GET    /api/v1/sales
POST   /api/v1/sales
GET    /api/v1/sales/:id
PATCH  /api/v1/sales/:id
DELETE /api/v1/sales/:id
```

Filtros de `GET /sales`:

- `dateFrom`
- `dateTo`
- `month`
- `search`
- `page`
- `pageSize`

### Compras

```text
GET    /api/v1/purchases
POST   /api/v1/purchases
GET    /api/v1/purchases/:id
PATCH  /api/v1/purchases/:id
DELETE /api/v1/purchases/:id
```

Filtros:

- `dateFrom`
- `dateTo`
- `month`
- `categoryId`
- `supplier`
- `paymentMethodId`
- `page`
- `pageSize`

### Inventarios

```text
GET    /api/v1/inventory-periods
POST   /api/v1/inventory-periods
GET    /api/v1/inventory-periods/:id
PATCH  /api/v1/inventory-periods/:id
DELETE /api/v1/inventory-periods/:id
POST   /api/v1/inventory-periods/:id/copy-final
```

### Gastos

```text
GET    /api/v1/expenses
POST   /api/v1/expenses
GET    /api/v1/expenses/:id
PATCH  /api/v1/expenses/:id
DELETE /api/v1/expenses/:id
```

### Listas

```text
GET    /api/v1/lists
POST   /api/v1/lists/:type
PATCH  /api/v1/lists/:type/:id
POST   /api/v1/lists/:type/:id/activate
POST   /api/v1/lists/:type/:id/deactivate
DELETE /api/v1/lists/:type/:id
```

### Dashboard

```text
GET /api/v1/dashboard/summary?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
GET /api/v1/dashboard/monthly?months=12&referenceDate=YYYY-MM-DD
```

`dashboard/summary` debe devolver en una sola respuesta:

- Estado general.
- Indicadores.
- Ventas por producto.
- Compras por categoría.
- Gastos por tipo.
- Datos rápidos aplicables al período.

### Preferencias

```text
GET   /api/v1/preferences
PATCH /api/v1/preferences/dashboard
```

### Respaldos

```text
GET  /api/v1/backups/export
POST /api/v1/backups/import
POST /api/v1/backups/reset
GET  /api/v1/backups/history
```

---

## 25. Validación

Crear esquemas Zod compartidos para:

- Venta.
- Compra.
- Inventario.
- Gasto.
- Elemento de lista.
- Filtros.
- Respaldo.
- Respuestas del Dashboard.

### Reglas generales

- Recortar textos.
- Convertir cadenas vacías opcionales en `null`.
- No aceptar `NaN`, `Infinity` ni números negativos donde no corresponda.
- No confiar en totales enviados por el frontend.
- Limitar longitud de observaciones, proveedor, factura y nombres de listas.
- Validar formato `YYYY-MM-DD` sin convertirlo mediante `new Date('YYYY-MM-DD')`.
- Comparar fechas de negocio como cadenas ISO o mediante una utilidad local controlada.

---

## 26. Manejo correcto de fechas

Las fechas de negocio deben viajar entre frontend, backend y base de datos como:

```text
YYYY-MM-DD
```

Para mostrarlas al usuario usar:

```text
DD/MM/AAAA
```

No usar directamente:

```ts
new Date('2026-06-20')
```

Crear utilidades como:

- `formatDate()`
- `formatMonth()`
- `parseLocalDate()`
- `getMonthKey()`
- `isValidDateRange()`

Cuando sea necesario construir un objeto `Date`, separar año, mes y día y usar la zona local.

La zona horaria del negocio debe ser `America/Bogota`.

---

## 27. Utilidades compartidas

Crear como mínimo:

- `formatCurrency(value)`
- `formatDate(value)`
- `formatMonth(value)`
- `parseLocalDate(value)`
- `getMonthKey(value)`
- `formatPercentage(value)`
- `normalizeText(value)`
- `isValidDateRange(start, end)`
- `safeDivide(numerator, denominator)`

Formato monetario:

```ts
new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});
```

Ejemplo esperado:

```text
$ 6.884.261
```

React escapa texto por defecto. No usar `dangerouslySetInnerHTML` para datos introducidos por usuarios.

---

## 28. Formularios y modales

Crear componentes reutilizables para modales y formularios.

Cada modal debe incluir:

- Título dinámico.
- Etiquetas visibles.
- Campos correctamente asociados con `label`.
- Botón guardar.
- Botón cancelar.
- Botón cerrar con `aria-label`.
- Mensaje de error visible.
- Estado de envío.
- Cierre con Escape.
- Gestión del foco.
- Bloqueo de cierre accidental cuando existan cambios sin guardar.
- Confirmación antes de descartar cambios.

Los valores monetarios deben introducirse con `input type="number"`, `min="0"` y `step="1"`, pero mostrarse formateados fuera del campo.

---

## 29. Búsquedas, filtros y tablas

- Sincronizar filtros relevantes con la URL cuando mejore la navegación.
- Aplicar debounce a búsquedas textuales.
- Ejecutar filtros financieros en el servidor.
- Ordenar por fecha descendente por defecto.
- Mostrar total filtrado desde la respuesta del backend.
- Incluir paginación.
- Mantener filtros al crear, editar o eliminar.
- Mostrar skeleton o indicador de carga.
- Mostrar estado vacío específico.
- Mostrar opción de limpiar filtros.

---

## 30. Toasts y retroalimentación

Crear un sistema reutilizable de notificaciones.

Mensajes esperados:

- Venta guardada correctamente.
- Venta actualizada correctamente.
- Compra guardada correctamente.
- Inventario actualizado.
- Gasto eliminado.
- Registro eliminado.
- Respaldo exportado.
- Información importada.
- Completa los campos obligatorios.
- No se pudo procesar el archivo.
- Tu sesión expiró. Inicia sesión nuevamente.

Tipos:

- `success`
- `error`
- `warning`
- `info`

No mostrar detalles técnicos internos al usuario.

---

## 31. Respaldo de información

### Exportación

Crear un respaldo JSON con estructura versionada:

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-08-03T21:00:00.000Z",
  "business": {},
  "sales": [],
  "purchases": [],
  "inventoryPeriods": [],
  "expenses": [],
  "listItems": [],
  "preferences": {}
}
```

Nombre del archivo:

```text
carnes-el-porvenir-respaldo-AAAA-MM-DD.json
```

La exportación debe:

- Ser generada por el backend.
- Incluir únicamente el negocio activo.
- Excluir contraseñas, tokens y datos secretos.
- Descargar el JSON al dispositivo.
- Permitir opcionalmente guardar una copia privada en Supabase Storage.

### Importación

La importación debe:

1. Aceptar únicamente JSON.
2. Limitar tamaño del archivo.
3. Validar `schemaVersion`.
4. Validar toda la estructura con Zod.
5. Mostrar un resumen previo de cantidades de registros.
6. Pedir confirmación explícita.
7. Crear un respaldo automático previo a reemplazar datos.
8. Ejecutarse dentro de una transacción.
9. Reemplazar únicamente los datos del negocio activo.
10. Registrar auditoría.
11. Invalidar todas las consultas del frontend.

### Eliminación total

- Solo disponible para administradores.
- Requerir doble confirmación.
- Solicitar escribir una frase como `ELIMINAR DATOS`.
- Crear respaldo automático previo.
- Ejecutar la eliminación en una transacción.
- Conservar usuarios, negocio y auditoría salvo decisión explícita distinta.

---

## 32. Datos iniciales de prueba

Cargar los datos únicamente mediante `supabase/seed.sql` o un comando de seed controlado.

No insertar datos de prueba automáticamente en producción.

### Ventas

#### 20/06/2026

- Cerdo: 2.374.986
- Res: 3.481.782
- Chorizos: 48.800
- Ahumada: 298.278
- Pollo: 680.415
- Varios: 0
- Total esperado: 6.884.261

#### 21/06/2026

- Cerdo: 2.912.282
- Res: 4.236.422
- Chorizos: 32.400
- Ahumada: 362.662
- Pollo: 710.435
- Varios: 0
- Total esperado: 8.254.201

#### 22/06/2026

- Cerdo: 1.700.988
- Res: 3.795.193
- Chorizos: 45.000
- Ahumada: 242.710
- Pollo: 648.079
- Varios: 0
- Total esperado: 6.431.970

#### 23/06/2026

- Cerdo: 2.322.690
- Res: 4.794.834
- Chorizos: 52.200
- Ahumada: 187.226
- Pollo: 793.004
- Varios: 0
- Total esperado: 8.149.954

### Inventario

Período junio de 2026:

- Fecha inicial: 20/06/2026
- Fecha final: 26/07/2026

Inventario inicial:

- Cerdo: 6.415.340
- Res: 6.267.825
- Chorizos: 266.600
- Ahumada: 367.700
- Pollo: 2.222.645
- Varios: 0
- Total esperado: 15.540.110

Inventario final:

- Cerdo: 6.415.340
- Res: 6.267.825
- Chorizos: 266.600
- Ahumada: 367.700
- Pollo: 2.222.645
- Varios: 0
- Total esperado: 15.540.110

### Gasto

21/06/2026:

- Tipo: Deshuesada
- Valor: 150.000

### Listas iniciales

Categorías de ventas:

- Cerdo
- Res
- Chorizos
- Ahumada
- Pollo
- Varios

Categorías de compras:

- Cerdo
- Res
- Chorizos
- Ahumada
- Deshuesada
- Pollo
- Varios

Tipos de gasto:

- Nómina
- Gasolina
- Servicios
- Arriendo
- Deshuesada
- Transporte
- Empaques
- Aseo
- Mantenimiento
- Otros

Formas de pago:

- Efectivo
- Transferencia
- Tarjeta
- Crédito
- Otro

---

## 33. Verificación manual de los datos iniciales

La suma de las cuatro ventas debe ser:

```text
$ 29.720.386
```

Con compras de prueba iguales a cero e inventario inicial igual al inventario final:

```text
costoVendido = 0 + 15.540.110 - 15.540.110
costoVendido = 0
```

Por tanto:

```text
utilidadBruta = 29.720.386
margenBruto = 100 %
```

Después del gasto de $150.000:

```text
utilidadDespuesGastos = 29.570.386
margenDespuesGastos ≈ 99,50 %
```

Estas cifras deben comprobarse mediante pruebas automatizadas y validación manual.

---

## 34. Supabase Realtime

Implementar sincronización en tiempo real para los módulos operativos cuando varios usuarios tengan abierta la aplicación.

Al recibir un cambio de Supabase Realtime:

- Invalidar la consulta afectada en TanStack Query.
- No duplicar registros en caché.
- Actualizar el Dashboard si el registro pertenece al rango visible.
- Mostrar un aviso discreto cuando otro usuario modifique un registro que está siendo editado.

No usar Realtime como sustituto de la API ni de las validaciones del backend.

---

## 35. Accesibilidad

Cumplir como mínimo:

- Todos los campos con `label`.
- Botones iconográficos con `aria-label`.
- Modales con `role="dialog"`, `aria-modal="true"` y título asociado.
- Navegación con teclado.
- Foco visible.
- Orden lógico del tabulador.
- Mensajes de error vinculados al campo.
- No depender solo del color.
- Contraste suficiente.
- Tablas con encabezados semánticos.
- Alternativa textual para gráficas.

---

## 36. Rendimiento

- No descargar todos los registros para calcular el Dashboard.
- Realizar agregaciones en PostgreSQL o en servicios del backend.
- Paginar ventas, compras, inventarios y gastos.
- Crear índices adecuados.
- Evitar renders innecesarios.
- Cargar rutas de forma diferida cuando sea útil.
- Invalidar únicamente consultas afectadas.
- Cancelar solicitudes obsoletas.
- No recalcular gráficas cuando sus datos no hayan cambiado.

---

## 37. Manejo de errores

Implementar:

- Middleware global de errores en Express.
- Códigos internos consistentes.
- Logs estructurados.
- Identificador de solicitud.
- Mensajes amigables en español.
- Registro técnico sin datos sensibles.
- Manejo de pérdida de conexión.
- Manejo de sesión expirada.
- Reintentos controlados solo en consultas idempotentes.
- Error Boundary en React.

---

## 38. Pruebas

### Backend

Crear pruebas unitarias para:

- Total de ventas.
- Totales de inventario.
- Costo de lo vendido.
- Utilidad bruta.
- Margen bruto.
- Utilidad después de gastos.
- Margen después de gastos.
- Estados del Dashboard.
- Inventario final pendiente.
- Validación de fechas.
- Duplicados de listas.
- Importación de respaldos.

Crear pruebas de integración para:

- CRUD de cada módulo.
- Autorización por rol.
- Aislamiento por `business_id`.
- Filtros.
- Dashboard.
- Exportación e importación.

### Frontend

Crear pruebas para:

- Formularios.
- Validaciones visibles.
- Total de venta en tiempo real.
- Apertura y cierre de modales.
- Confirmaciones.
- Estados vacíos.
- Filtros.
- Renderizado del Dashboard.
- Protección de rutas.

### End-to-end

Probar al menos:

1. Iniciar sesión.
2. Crear una venta.
3. Editarla.
4. Filtrarla.
5. Eliminarla.
6. Crear inventario pendiente.
7. Completar inventario final.
8. Consultar Dashboard.
9. Exportar respaldo.
10. Importar respaldo.

---

## 39. Variables de entorno

Crear `.env.example` sin secretos reales.

### Frontend

```text
VITE_API_URL=
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

### Backend

```text
NODE_ENV=
PORT=
FRONTEND_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
BACKUP_BUCKET=backups
MAX_BACKUP_SIZE_MB=10
```

Validar variables de entorno al arrancar.

---

## 40. Migración desde localStorage

Si existe una versión anterior con datos en `localStorage` bajo la clave `carnesElPorvenirData`, implementar una herramienta de migración controlada.

Flujo:

1. Detectar datos locales.
2. Validar su estructura.
3. Mostrar cantidad de ventas, compras, inventarios y gastos encontrados.
4. Pedir confirmación.
5. Enviar los datos al endpoint de importación o migración.
6. Crear respaldo local previo.
7. Importar en una transacción.
8. Marcar la migración como completada.
9. No borrar el `localStorage` hasta confirmar éxito.
10. Permitir descargar el JSON original.

No mantener `localStorage` como fuente principal después de la migración. Solo puede usarse para preferencias no sensibles o caché temporal.

---

## 41. Fases de implementación

### Fase 0 — Inspección y definición

- Revisar archivos actuales.
- Documentar componentes visuales reutilizables.
- Confirmar rutas y estructura.
- Crear `.env.example`.
- Configurar monorepo.

### Fase 1 — Infraestructura y Supabase

- Crear proyecto Supabase.
- Crear migraciones.
- Crear seed.
- Configurar Auth.
- Configurar RLS.
- Crear Storage privado.
- Probar políticas con usuarios distintos.

### Fase 2 — Backend base

- Configurar Express y TypeScript.
- Middleware de autenticación.
- Contexto de negocio activo.
- Validación Zod.
- Manejo global de errores.
- Logs y seguridad.

### Fase 3 — CRUD operativo

Implementar en este orden:

1. Listas.
2. Ventas.
3. Compras.
4. Gastos.
5. Inventarios.

Cada módulo debe incluir API, pruebas, hooks, formularios, tabla, filtros y confirmaciones antes de pasar al siguiente.

### Fase 4 — Dashboard financiero

- Servicio financiero central.
- Endpoint de resumen.
- Estados del Dashboard.
- Comparación mensual.
- Datos rápidos.
- Gráficas.
- Pruebas con datos seed.

### Fase 5 — Respaldos y migración

- Exportación JSON.
- Storage privado.
- Importación transaccional.
- Restablecimiento.
- Migración desde `localStorage`.
- Auditoría.

### Fase 6 — Realtime, accesibilidad y optimización

- Suscripciones Realtime.
- Revisión móvil.
- Accesibilidad.
- Rendimiento.
- Manejo offline básico y recuperación de red.

### Fase 7 — Validación final

- Ejecutar pruebas.
- Verificar consola del navegador.
- Verificar logs del backend.
- Comprobar fórmulas manualmente.
- Probar en computador y celular.
- Probar con rol admin y operator.
- Probar respaldo, restauración y aislamiento de datos.

---

## 42. Criterios de aceptación

La aplicación se considera terminada cuando:

- Existe autenticación funcional.
- Los datos están almacenados en Supabase.
- RLS impide acceder a datos de otros negocios.
- Se pueden crear, editar y eliminar ventas.
- Se pueden crear, editar y eliminar compras.
- Se pueden crear, editar y eliminar inventarios.
- Se pueden crear, editar y eliminar gastos.
- Los filtros funcionan desde el backend.
- Los registros persisten al cerrar sesión y cambiar de dispositivo.
- El Dashboard cambia al modificar las fechas.
- Las cifras coinciden con las fórmulas definidas.
- El inventario pendiente no se confunde con cero.
- Las gráficas son dinámicas.
- Las listas activas aparecen en los formularios.
- Los registros históricos conservan sus referencias.
- Se puede exportar un respaldo.
- Se puede importar un respaldo válido.
- Una importación inválida no altera datos existentes.
- La eliminación total requiere doble confirmación y rol admin.
- La interfaz conserva la identidad visual existente.
- Funciona correctamente en computador y celular.
- No existen errores en la consola del navegador.
- No existen errores no controlados en el backend.
- Las pruebas automatizadas principales pasan.
- No hay secretos expuestos en el frontend ni en el repositorio.

---

## 43. Reglas de entrega

Antes de escribir código definitivo:

1. Analizar los archivos actuales.
2. Presentar un resumen breve de la arquitectura detectada.
3. Identificar los elementos visuales que se conservarán.
4. Crear las migraciones antes de desarrollar los módulos dependientes.

La entrega debe incluir:

- Frontend React completo.
- Backend Node.js completo.
- Migraciones de Supabase.
- Seed de desarrollo.
- Políticas RLS.
- Configuración de Storage.
- `.env.example`.
- Scripts de ejecución.
- Pruebas.
- README con instalación y despliegue.
- Guía de migración desde la versión con `localStorage`.

No entregar:

- Pseudocódigo.
- Funciones vacías.
- Dependencias sin configurar.
- Claves privadas.
- Datos financieros escritos directamente en componentes.
- Consultas sin aislamiento por negocio.
- Cálculos financieros diferentes entre frontend y backend.
- Código que dependa de fechas falsas o conversiones inseguras de zona horaria.

---

## 43A. Decisión de alcance — Dashboard sin inventario

El Dashboard no debe mostrar ni utilizar inventarios financieros. El inventario continúa disponible como módulo operativo independiente, pero no forma parte de los indicadores, filtros ni gráficas del Dashboard.

El Dashboard debe mostrar únicamente ventas, compras, gastos y resultado operativo (`ventas - compras - gastos`), filtrados por mes y año derivados de las fechas de los registros. No debe mostrar alertas, totales ni cálculos de inventario.

## 43B. Retiro del módulo de inventario

El módulo de Inventario se retira de la interfaz de la aplicación: no debe aparecer en la navegación, rutas, cargas de datos ni acciones del frontend. Las tablas y endpoints existentes pueden conservarse para no eliminar información histórica de Supabase, pero no forman parte de la experiencia operativa visible.

## 43C. Módulo Cuadre de caja

El módulo Cuadre de caja utiliza el último `fecha_final` registrado para evitar duplicar movimientos, calcula ventas, compras, gastos, utilidad y margen en el backend, y protege períodos cerrados mediante validación en PostgreSQL. Los usuarios pueden previsualizar, cerrar, consultar el historial, editar el último cuadre o eliminarlo físicamente. La eliminación del último cuadre libera nuevamente sus movimientos para un nuevo cierre.

## 44. Resultado esperado

El resultado final debe ser una aplicación administrativa moderna, segura y responsive que conserve el diseño visual de Carnes El Porvenir, pero reemplace la persistencia local por una arquitectura profesional compuesta por:

- React para la experiencia de usuario.
- Node.js para reglas de negocio y API.
- Supabase para autenticación, PostgreSQL, seguridad, respaldos y sincronización.

La aplicación debe quedar lista para instalar, configurar, probar y desplegar sin requerir completar funciones pendientes.
