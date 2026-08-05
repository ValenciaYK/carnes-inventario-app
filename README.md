# Carnes El Porvenir — Construcción guiada de una aplicación web desde cero

Vamos a construir, comprender, probar y publicar un sistema administrativo para una carnicería.

Esta no es solamente una documentación del sistema terminado. Es una clase acompañada: cada etapa nace de una necesidad del negocio y termina preparando la siguiente. El proyecto real ya existe en esta carpeta, así que aprenderemos reconstruyendo el proceso y comprobando cada explicación en sus archivos verdaderos.

No necesitas saber programar, usar React, Node.js, Supabase, Git o una terminal. Cuando aparezca una palabra técnica, la explicaremos dentro del problema que estamos resolviendo.

El hilo conductor será:

```text
Necesidad → explicación → ubicación → acción → código → comprobación → siguiente necesidad
```

> **Cómo estudiar:** antes de ejecutar algo, identifica qué problema resuelve, en qué carpeta estás y qué resultado esperas. Después comprueba lo ocurrido.

## Cómo trabajar cada proceso

En cada fase busca estas respuestas:

1. ¿Qué vamos a construir?
2. ¿Para qué lo necesita la carnicería?
3. ¿Estamos en Chrome, Visual Studio Code, PowerShell, Supabase, GitHub o Render?
4. ¿Qué carpeta y archivo participan?
5. ¿Qué comando o código vamos a ejecutar?
6. ¿Qué recibe y qué produce?
7. ¿Qué ocurrió internamente?
8. ¿Cómo comprobamos que funcionó?
9. ¿Qué necesidad aparece después?

## Ruta cronológica de construcción

```text
1. Comprender ventas, compras, gastos, inventario y cuadres.
2. Dividir pantallas, control, comunicación y almacenamiento.
3. Preparar Windows, Visual Studio Code, Node.js, npm y Git.
4. Crear la carpeta y revisar la estructura.
5. Crear la primera pantalla con React y Vite.
6. Dividir la interfaz en componentes.
7. Construir el formulario de ventas.
8. Descubrir por qué necesitamos servidor y base de datos.
9. Crear Express y probar /api/health.
10. Conectar frontend y backend mediante api.js.
11. Crear tablas en Supabase con migraciones.
12. Guardar una venta completa.
13. Repetir el patrón para compras y gastos.
14. Construir inventarios, sesiones y cuadres.
15. Calcular costo de ventas y utilidad.
16. Construir dashboard y reportes.
17. Continuar con login y seguridad pendiente.
18. Revisar responsive, pruebas, Git y publicación.
```

## Índice

1. [Bienvenida y objetivo](#1-bienvenida-y-objetivo)
2. [El problema del negocio](#2-el-problema-del-negocio)
3. [Qué es una aplicación web](#3-qué-es-una-aplicación-web)
4. [Frontend, backend, API y base de datos](#4-frontend-backend-api-y-base-de-datos)
5. [Cuándo se necesita un backend](#5-cuándo-se-necesita-un-backend)
6. [Herramientas del proyecto](#6-herramientas-del-proyecto)
7. [Aprender PowerShell](#7-aprender-powershell)
8. [Estructura real del proyecto](#8-estructura-real-del-proyecto)
9. [Ejecutar frontend y backend](#9-ejecutar-frontend-y-backend)
10. [Entender React](#10-entender-react)
11. [Entender Node.js y Express](#11-entender-nodejs-y-express)
12. [Entender la API](#12-entender-la-api)
13. [Supabase y PostgreSQL](#13-supabase-y-postgresql)
14. [Variables de entorno y secretos](#14-variables-de-entorno-y-secretos)
15. [Recorrido de una venta](#15-recorrido-de-una-venta)
16. [Dashboard y reportes](#16-dashboard-y-reportes)
17. [Cuadre e inventario](#17-cuadre-e-inventario)
18. [Módulos del sistema](#18-módulos-del-sistema)
19. [Cálculos financieros](#19-cálculos-financieros)
20. [Validaciones](#20-validaciones)
21. [Login y seguridad futura](#21-login-y-seguridad-futura)
22. [Diseño responsive](#22-diseño-responsive)
23. [Pruebas y calidad](#23-pruebas-y-calidad)
24. [Investigar errores](#24-investigar-errores)
25. [Git y GitHub](#25-git-y-github)
26. [Publicar la aplicación](#26-publicar-la-aplicación)
27. [Cómo hacer una mejora](#27-cómo-hacer-una-mejora)
28. [Ruta de aprendizaje](#28-ruta-de-aprendizaje)
29. [Ejercicios seguros](#29-ejercicios-seguros)
30. [Preguntas para comprobar la construcción](#30-preguntas-para-comprobar-la-construcción)
31. [Mapa mental y competencias](#31-mapa-mental-y-competencias)
32. [Ya no estás empezando desde cero](#32-ya-no-estás-empezando-desde-cero)

---

## 1. Bienvenida y objetivo

Desarrollar software significa transformar una necesidad en una solución que una computadora pueda ejecutar. En este proyecto la necesidad es administrativa: la carnicería necesita registrar movimientos, conservarlos y conocer sus resultados financieros.

Al terminar esta guía deberías poder explicar:

- Qué es una aplicación web.
- Qué hacen el frontend, el backend, la API y la base de datos.
- Cómo viaja una venta desde el formulario hasta Supabase.
- Cómo se calcula la utilidad con inventario.
- Cómo se prueban y publican los cambios.
- Qué hacer cuando aparece un error.

No necesitas conocer React, JavaScript, Node.js, Express, PostgreSQL, Git o GitHub. Cada concepto aparecerá cuando lo necesitemos para entender una parte real.

> **Cómo recordarlo:** el frontend muestra, el backend controla y la base de datos conserva.

---

## 2. El problema del negocio

En un día la carnicería puede comprar carne, vender productos, pagar gastos y hacer un conteo de inventario. Si todo queda en papeles, pueden perderse facturas, confundirse fechas o calcularse mal la utilidad.

La aplicación organiza estas operaciones:

```text
Venta → Compra → Gasto → Inventario → Cuadre → Resultado financiero
```

Antes de programar, un desarrollador pregunta:

```text
¿Qué datos necesitamos guardar?
¿Qué campos son obligatorios?
¿Qué puede salir mal?
¿Quién puede cambiar un dato?
¿Cómo comprobaremos que funcionó?
```

### Ejercicio de observación

Escribe en una hoja los campos que debería tener una venta y los campos de una compra. Después compáralos con los formularios del sistema.

---

## 3. Qué es una aplicación web

Una aplicación web es un programa al que accedemos mediante un navegador. Parte del código se ejecuta en el navegador y otra parte en un servidor.

```text
Navegador
   ↓ solicita archivos
Frontend publicado
   ↓ ejecuta React
Backend/API
   ↓ consulta datos
Supabase/PostgreSQL
```

En desarrollo usamos:

```text
http://localhost:5173  frontend
http://localhost:3001  backend
```

`localhost` significa “este computador”. Que algo funcione ahí no significa que ya esté disponible en internet.

---

## 4. Frontend, backend, API y base de datos

Usaremos una analogía de la carnicería y después el nombre técnico:

| Analogía | Nombre técnico | Función |
| --- | --- | --- |
| Mostrador | Frontend | Interfaz que ve el usuario |
| Oficina administrativa | Backend | Reglas y procesamiento |
| Mensajero | API | Lleva solicitudes y respuestas |
| Archivo contable | Base de datos | Conserva registros |
| Cerradura | Autenticación | Comprueba quién entra |
| Historial | Git | Guarda versiones del código |

### Frontend

Está en `frontend/`. Muestra páginas, formularios, tablas y gráficos. Utiliza React y Vite.

### Backend

Está en `backend/`. Valida datos, consulta Supabase y aplica reglas como impedir movimientos de períodos cerrados.

### API

Es el conjunto de direcciones que permite que frontend y backend se comuniquen.

### Base de datos

Conserva la información para que no dependa de una sola pestaña o computador.

```text
Usuario → Formulario React → api.js → Express → Supabase
       ← Pantalla actualizada ← JSON ← Respuesta ← PostgreSQL
```

---

## 5. Cuándo se necesita un backend

Una calculadora puede funcionar solo con frontend porque el resultado es temporal. `localStorage` puede recordar preferencias en un navegador, pero no es una buena solución para datos financieros compartidos.

Este sistema necesita backend porque debe:

- Compartir datos entre dispositivos.
- Conservar historial.
- Aplicar reglas financieras.
- Proteger claves privadas.
- Bloquear períodos cerrados.
- Controlar acceso en el servidor.

| Necesidad | Solo frontend | Backend y base de datos |
| --- | ---: | ---: |
| Cambiar colores | Sí | No es necesario |
| Sumar temporalmente | Sí | No es necesario |
| Guardar ventas empresariales | No recomendado | Sí |
| Compartir información | No | Sí |
| Proteger claves privadas | No | Sí |
| Bloquear cuadres cerrados | No es suficiente | Sí |

---

---

## 6. Herramientas del proyecto

### Visual Studio Code

Es el editor donde leemos y modificamos archivos. La terminal se utiliza junto con el editor para ejecutar procesos.

### Node.js

Permite ejecutar JavaScript fuera del navegador. El backend funciona con Node.js.

```powershell
node --version
```

### npm

Es el administrador de paquetes de Node.js. Lee `package.json` y descarga dependencias.

```powershell
npm --version
```

### Git y GitHub

Git guarda versiones localmente. GitHub aloja una copia remota del repositorio.

```powershell
git --version
```

### Supabase

Proporciona PostgreSQL y otros servicios, incluida autenticación futura.

### Render

Puede ejecutar el backend Express en internet con `npm start`.

> **Consejo:** instalar una herramienta no basta. Ejecuta su comando de versión para comprobar que el terminal la encuentra.

---

## 7. Aprender PowerShell

PowerShell permite controlar el computador escribiendo comandos.

### Ubicación y archivos

```powershell
Get-Location
Get-ChildItem -Force
```

`Get-Location` muestra la carpeta actual. `Get-ChildItem` lista archivos; `-Force` incluye archivos ocultos como `.env`.

### Cambiar de carpeta

```powershell
cd frontend
cd ..
cd .
```

`cd` significa *change directory*. `..` es la carpeta padre y `.` es la carpeta actual, por lo que `cd .` no cambia de ubicación.

### Crear una carpeta de práctica

Desde un lugar seguro:

```powershell
mkdir practica-terminal
cd practica-terminal
Get-Location
cd ..
```

`mkdir` significa *make directory*.

### Abrir VS Code

Si el comando está instalado:

```powershell
code .
```

El punto indica que se abrirá la carpeta actual.

### Detener un proceso

Cuando Vite o Node.js ocupen la terminal, presiona `Ctrl + C`.

> **Hábito profesional:** antes de ejecutar un comando, comprueba la carpeta con `Get-Location`.

---

## 8. Estructura real del proyecto

```text
carnes-inventario-app/
├── .github/workflows/deploy-pages.yml
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── src/
│       ├── server.js
│       ├── validation.js
│       ├── cuadres.js
│       ├── cuadreFinance.js
│       ├── financial.js
│       ├── supabase.js
│       ├── swagger.js
│       └── *.test.js
├── frontend/
│   ├── .env
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       ├── components/
│       ├── lib/
│       └── pages/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── demo_julio_2026.sql
├── .gitignore
├── planning.md
└── README.md
```

### Cómo leer un archivo desconocido

En `App.jsx` busca:

1. Importaciones.
2. Componente principal.
3. Estado.
4. Efectos.
5. Funciones internas.
6. Condiciones.
7. Componentes hijos.
8. Exportación.

En `server.js` busca:

1. Importaciones.
2. Configuración.
3. Variables de entorno.
4. Middleware.
5. Rutas.
6. Validación.
7. Consulta.
8. Respuesta.
9. Manejo de errores.

Separar responsabilidades hace más sencillo probar y modificar el proyecto.

---

## 9. Ejecutar frontend y backend

### Frontend

Desde `frontend/`:

```powershell
npm install
npm run dev
```

`npm install` lee `package.json` y crea `node_modules/`. `npm run dev` ejecuta Vite, normalmente en `http://localhost:5173`.

### Backend

En otra terminal, desde `backend/`:

```powershell
npm install
npm run dev
```

El script real ejecuta `node --watch src/server.js`, normalmente en `http://localhost:3001`.

### Dos terminales

```text
Terminal 1: backend, puerto 3001
Terminal 2: frontend, puerto 5173
```

Si solo ejecutas frontend, las solicitudes a la API fallarán. Si solo ejecutas backend, la API puede responder pero no tendrás la interfaz.

### Comprobaciones

Abre:

```text
http://localhost:5173
http://localhost:3001/api/health
```

Desde `backend/` ejecuta:

```powershell
npm test
```

Desde `frontend/` ejecuta:

```powershell
npm run build
```

`npm test` verifica cálculos. `npm run build` comprueba que Vite pueda preparar producción.

### Errores frecuentes

- `npm` no se reconoce: Node.js no está instalado o no está en el PATH.
- `ERR_CONNECTION_REFUSED`: el servidor está apagado o usa otro puerto.
- El frontend abre pero no carga datos: revisa `VITE_API_URL`.
- CORS: revisa `FRONTEND_URL` del backend.

---

---

## 10. Entender React

React es una biblioteca de JavaScript para construir interfaces a partir de componentes.

### Componente

Un componente es una pieza reutilizable de la pantalla. Por ejemplo, `MetricCard.jsx` representa una tarjeta de indicador.

```jsx
function Saludo() {
  return <h1>Bienvenido a Carnes El Porvenir</h1>;
}
```

### JSX

JSX permite escribir una sintaxis parecida a HTML dentro de JavaScript. Vite la transforma para que el navegador pueda ejecutarla.

### Props

Las props son datos que un componente recibe:

```jsx
<MetricCard label="Ventas" value="$500.000" />
```

`label` y `value` son props.

### Estado

El estado es información que el componente recuerda:

```jsx
const [query, setQuery] = useState('');
```

`query` contiene el valor y `setQuery` permite cambiarlo. Cuando cambia, React puede actualizar la pantalla.

### Eventos y formularios

```jsx
onChange={(event) => setQuery(event.target.value)}
```

Este evento toma lo que el usuario escribe y lo guarda en el estado. Un formulario controlado recibe su valor desde ese estado.

### Efectos

`useEffect` permite realizar acciones relacionadas con el ciclo de vida, como cargar datos al abrir la aplicación.

### Ejercicio seguro

Crea en una rama un componente que muestre una frase. No lo conectes a la base de datos. El objetivo es practicar componentes, props y JSX.

---

## 11. Entender Node.js y Express

Node.js permite ejecutar JavaScript fuera del navegador. Express ayuda a construir el servidor HTTP.

Un servidor espera solicitudes y devuelve respuestas:

```text
Solicitud: “dame las ventas”
Respuesta: datos de ventas en JSON
```

En `backend/src/server.js` se configura Express, CORS, seguridad, límite de solicitudes y rutas.

### Una ruta

```js
app.get('/api/health', (_request, response) => {
  response.json({ ok: true });
});
```

La ruta recibe una solicitud y responde JSON.

### JSON

JSON es un formato de texto para intercambiar datos:

```json
{
  "fecha": "2026-08-04",
  "valor": 350000
}
```

### Códigos HTTP

- `200`: operación correcta.
- `201`: registro creado.
- `204`: operación correcta sin contenido.
- `400`: datos inválidos.
- `401`: falta autenticación.
- `403`: no hay permiso.
- `404`: recurso no encontrado.
- `409`: conflicto, por ejemplo período cerrado.
- `500`: error inesperado.

### Ejercicio seguro

Abre `/api/health`, observa la respuesta y busca la ruta en `server.js`.

---

## 12. Entender la API

Los métodos HTTP expresan una intención:

```text
GET    consultar
POST   crear
PATCH  modificar parcialmente
DELETE eliminar
```

Para ventas existen rutas genéricas:

```text
GET    /api/v1/ventas
POST   /api/ventas
PATCH  /api/ventas/:id
DELETE /api/ventas/:id
```

`:id` es el identificador de un registro.

`frontend/src/api.js` centraliza las solicitudes. Así no es necesario repetir en cada página la URL, los encabezados y el manejo de errores.

Una solicitud puede tener URL, método, encabezados y cuerpo JSON. La respuesta puede tener datos, error y metadatos.

### API real del proyecto

```text
GET /api/health
GET /api/v1/:resource
GET /api/:resource
POST /api/:resource
PATCH /api/:resource/:id
DELETE /api/:resource/:id
GET /api/cuadres-caja
GET /api/cuadres-caja/siguiente
POST /api/cuadres-caja/preview
POST /api/cuadres-caja
PATCH /api/cuadres-caja/:id
DELETE /api/cuadres-caja/:id
```

### CORS

CORS controla qué origen puede llamar al backend. En producción, `FRONTEND_URL` debe coincidir con el origen de GitHub Pages. Una ruta correcta también puede fallar si CORS está configurado con otro origen.

### Ejercicio

Abre las herramientas de Chrome, pestaña `Network`, recarga y observa una solicitud a `/api/v1/ventas`: método, URL, estado y respuesta.

---

## 13. Supabase y PostgreSQL

Una base de datos organiza información en tablas.

- Tabla: conjunto de registros.
- Fila: un registro, como una venta.
- Columna: una propiedad, como fecha.
- ID: identificador único.
- Relación: vínculo entre tablas.

PostgreSQL es el sistema de base de datos. Supabase administra un proyecto que incluye PostgreSQL y servicios relacionados.

### Tablas reales

Las migraciones crean `businesses`, `profiles`, `business_members`, `list_items`, `sales`, `purchases`, `inventory_periods`, `expenses`, `cuadres_caja`, `user_preferences` y `audit_logs`.

### Migraciones

`001_initial_schema.sql` crea tablas, restricciones, índices y políticas iniciales.

`002_cuadres_caja.sql` crea cuadres, funciones SQL y reglas de períodos.

`003_open_inventory_sessions.sql` permite que una sesión de inventario permanezca abierta hasta el cuadre.

Una migración debe aplicarse en orden y probarse antes de producción. No se debe ejecutar `seed.sql` sobre datos reales sin revisarlo.

### ¿Por qué backend propio si existe Supabase?

El backend propio centraliza cálculos, validaciones, CORS, límites de solicitudes y la clave `service_role`. Supabase conserva los datos y puede ofrecer autenticación, pero no reemplaza automáticamente todas las reglas del negocio.

---

---

## 14. Variables de entorno y secretos

Una variable de entorno es una configuración entregada al proceso sin escribirla directamente en el código.

Frontend local:

```env
VITE_API_URL=http://localhost:3001/api
```

Backend local:

```env
PORT=3001
FRONTEND_URL=http://localhost:5173
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
BUSINESS_ID=00000000-0000-0000-0000-000000000001
```

`.env.example` es una plantilla sin secretos reales. `.gitignore` evita subir `.env`, `node_modules`, `dist` y logs.

Todo lo que llega al frontend puede ser inspeccionado por el usuario. Por eso `SUPABASE_SERVICE_ROLE_KEY` solo debe estar en el backend o en Render.

> **Error común:** ocultar un botón no protege la API. Las reglas importantes deben existir en backend y base de datos.

---

## 15. Recorrido de una venta

```text
Formulario React
→ estado del componente
→ api.js
→ solicitud HTTP
→ Express
→ validación Zod
→ Supabase
→ PostgreSQL
→ respuesta JSON
→ actualización de la tabla
```

### 1. Formulario

`App.jsx` abre `RecordModal.jsx` con el recurso `ventas`. React muestra fecha, categorías y observación.

### 2. Estado

Mientras el usuario escribe, los valores están temporalmente en el estado del componente. Todavía no están guardados en Supabase.

### 3. Guardar

El formulario ejecuta `submit`, convierte cantidades a números y llama a `api.create('ventas', payload)`.

### 4. Solicitud

`api.js` usa `fetch` y envía JSON a `POST /api/ventas`.

### 5. Backend

`server.js` reconoce el recurso, ejecuta `validation.js` y convierte nombres de interfaz como `cerdo` en columnas de base de datos como `pork_amount`.

### 6. Reglas

El backend comprueba la fecha, valores y restricciones de períodos cerrados.

### 7. Base de datos

Supabase inserta el registro en `sales`. PostgreSQL calcula el total generado.

### 8. Respuesta

Express devuelve el registro. El frontend cierra el modal, vuelve a cargar datos y React muestra la nueva fila.

### Qué puede fallar

- Backend detenido.
- URL de API incorrecta.
- CORS mal configurado.
- Fecha dentro de un período cerrado.
- Validación rechazada.
- Relación de Supabase inexistente.

### Cómo comprobarlo

Revisa `Network` en Chrome, la respuesta HTTP y la terminal del backend.

---

## 16. Dashboard y reportes

El Dashboard actual no utiliza un endpoint separado llamado “reportes”. `App.jsx` carga los recursos y `DashboardPage.jsx` filtra y calcula el resumen.

El proceso es:

1. `App.jsx` solicita ventas, compras, inventarios, gastos, listas y cuadres.
2. `api.js` realiza las solicitudes.
3. El backend consulta recursos.
4. El estado de React conserva las respuestas.
5. `DashboardPage.jsx` selecciona un cuadre.
6. Filtra movimientos del período.
7. Busca inventario inicial y final.
8. Calcula costo y utilidades.
9. `formatters.js` muestra pesos colombianos.
10. Recharts dibuja gráficos.

Si falta inventario final, la utilidad completa queda pendiente para evitar presentar una cifra falsa.

### Cómo comprobarlo

Selecciona un cuadre, revisa las tarjetas y compara manualmente los resultados.

---

## 17. Cuadre e inventario

El cuadre reúne movimientos y cierra un período.

### Inicio

`CuadreCajaPage.tsx` consulta `/api/cuadres-caja/siguiente`. El backend busca la sesión de inventario abierta más reciente.

### Inventario final

El usuario escribe valores finales por categoría. El frontend actualiza la sesión con `PATCH /api/inventarios/:id`.

### Vista previa

`POST /api/cuadres-caja/preview` consulta ventas, compras, gastos e inventario y calcula el resultado antes de cerrar.

### Cierre

`POST /api/cuadres-caja` utiliza la función SQL de Supabase, actualiza los cálculos y crea automáticamente la próxima sesión pendiente.

### Bloqueo

Las funciones de Supabase impiden modificar libremente movimientos de un período cerrado. El backend también rechaza ventas y compras anteriores al último cuadre.

### Por qué debe controlarlo el backend

Una persona podría enviar una solicitud sin utilizar la interfaz. Por eso no basta con deshabilitar un botón.

---

---

## 18. Módulos del sistema

### Ventas

Registra valores por cerdo, res, chorizos, ahumada, pollo y varios. Usa `saleSchema` y la tabla `sales`.

### Compras

Registra fecha, categoría, proveedor, valor y forma de pago. Usa listas maestras y la tabla `purchases`.

### Gastos

Registra egresos como nómina, servicios, transporte o mantenimiento en `expenses`.

### Inventarios

Registra el inventario inicial y muestra si el final está pendiente o cerrado.

### Sesiones de inventario

Una sesión abierta espera el cuadre. Al cerrar, sus valores finales se copian a una nueva sesión pendiente.

### Cuadres

Definen períodos cerrados y bloquean modificaciones posteriores.

### Dashboard

Resume el período seleccionado, muestra métricas, gráficos y últimas ventas.

### Listas maestras

Contienen categorías de compras, tipos de gastos y formas de pago para evitar nombres inconsistentes.

---

## 19. Cálculos financieros

Ejemplo:

```text
Ventas:              $50.000.000
Compras:             $30.000.000
Inventario inicial:  $10.000.000
Inventario final:     $8.000.000
Gastos:               $7.000.000
```

```text
Costo de ventas = Compras + Inventario inicial - Inventario final
Costo de ventas = 30.000.000 + 10.000.000 - 8.000.000
Costo de ventas = 32.000.000
```

```text
Utilidad bruta = Ventas - Costo de ventas
Utilidad bruta = 50.000.000 - 32.000.000
Utilidad bruta = 18.000.000

Utilidad neta = Utilidad bruta - Gastos
Utilidad neta = 18.000.000 - 7.000.000
Utilidad neta = 11.000.000
```

No toda compra se vende en el mismo período. Por eso compras y costo de ventas no son necesariamente iguales.

Si falta inventario final, no se puede conocer correctamente el costo de ventas. El sistema debe mostrar pendiente, no confundirlo con cero.

El frontend puede mostrar el cálculo, pero el backend debe aplicar las reglas confiables del cierre.

---

## 20. Validaciones

Una validación comprueba que los datos cumplen una regla.

### Frontend

Ayuda al usuario con campos obligatorios, tipos y mensajes rápidos.

### Backend

`validation.js` usa Zod para repetir las reglas aunque alguien envíe una solicitud manual.

### Base de datos

Las tablas tienen tipos, restricciones, relaciones y políticas que protegen la consistencia final.

### Reglas reales

- Una compra tiene valor positivo.
- Una fecha final no es anterior a la inicial.
- Un inventario final está completo o pendiente.
- Una venta o compra no puede ser anterior al último cuadre cerrado.
- Un movimiento cerrado no puede modificarse libremente.

> **Cómo recordarlo:** frontend ayuda, backend controla y base de datos protege.

---

## 21. Login y seguridad futura

### Estado actual

El login con Supabase Auth todavía está pendiente. No se debe presentar como una funcionalidad terminada.

### Autenticación

Responde: “¿Quién eres?”. Por ejemplo, correo y contraseña.

### Autorización

Responde: “¿Qué puedes hacer?”. Por ejemplo, administrador o empleado.

### Sesión y token

Después de iniciar sesión, el sistema conserva una sesión. Un token es una credencial temporal que permite al backend verificar la solicitud.

### Protección futura por capas

```text
Frontend: controla qué pantallas se muestran.
Backend: verifica sesión y permisos.
Base de datos: aplica RLS y restringe registros.
```

Ocultar un botón no es una medida de seguridad suficiente.

### Recorrido futuro

```text
Correo y contraseña
→ Supabase Auth verifica
→ se crea sesión
→ frontend conserva estado
→ backend verifica token
→ RLS permite o rechaza datos
```

---

---

## 22. Diseño responsive

Responsive significa que la interfaz se adapta a diferentes tamaños.

Prueba computador, tableta, teléfono vertical y teléfono horizontal.

### Problemas habituales

- Tabla más ancha que la pantalla.
- Botones demasiado pequeños.
- Texto cortado.
- Modal más alto que la pantalla.
- Columnas desalineadas.

### Proceso de investigación

1. Comprueba si falla también en computador.
2. Abre herramientas de desarrollador.
3. Activa vista de dispositivo móvil.
4. Revisa si el JSON está correcto en `Network`.
5. Revisa HTML y CSS.
6. Decide entre desplazamiento horizontal o tarjetas.

Si el JSON está bien pero la pantalla está mal, probablemente es CSS. Si el JSON está mal, el problema está antes de la presentación.

---

## 23. Pruebas y calidad

Una prueba comprueba que el sistema hace lo esperado y que maneja casos inválidos.

### Prueba manual

1. Abrir formulario.
2. Escribir datos.
3. Guardar.
4. Revisar tabla.

### Prueba automática

Desde `backend/`:

```powershell
npm test
```

El proyecto tiene pruebas de cálculos de cuadres y utilidades con inventario.

Desde `frontend/`:

```powershell
npm run build
```

Esto comprueba que Vite pueda compilar producción.

### Casos importantes

- Crear una venta válida.
- Rechazar una compra sin valor.
- Rechazar fechas inválidas.
- Completar inventario final.
- Calcular utilidad.
- Intentar modificar un período cerrado.
- Crear la siguiente sesión.
- Probar teléfono.
- Ejecutar pruebas y build.

Una prueba que pasa no significa que todo sea perfecto; cubre un caso específico.

---

## 24. Investigar errores

No empieces copiando todo el error sin analizarlo. Sigue este proceso:

1. Lee el mensaje completo.
2. Identifica navegador o terminal.
3. Busca archivo y línea.
4. Identifica qué acción causó el error.
5. Revisa el cambio más reciente.
6. Comprueba URL, puertos y variables.
7. Reproduce el caso pequeño.
8. Consulta documentación oficial.
9. Haz un cambio pequeño.
10. Prueba otra vez.

### Tipos de error

- Visual: el dato existe, pero se ve mal.
- Lógica: el cálculo o decisión es incorrecto.
- Datos: el valor guardado es incorrecto.
- Red: no se puede contactar un servidor.
- `401`: falta autenticación.
- `403`: no hay permiso.
- `404`: ruta inexistente.
- `409`: conflicto de negocio.
- `500`: error inesperado.
- CORS: el navegador bloqueó un origen.
- Supabase/SQL: consulta, relación o credencial incorrecta.
- Git/despliegue: remoto, build o inicio fallido.

### Ejemplo de razonamiento

Problema: una tabla se desordena en teléfono.

```text
¿El JSON está correcto?
¿El encabezado tiene la misma cantidad de columnas?
¿Hay anchos fijos?
¿Existe una media query?
¿Conviene usar tarjetas?
```

---

## 25. Git y GitHub

Git es el historial local de versiones. GitHub es el repositorio remoto.

```powershell
git status
```

Muestra cambios pendientes.

```powershell
git add .
```

Prepara cambios.

```powershell
git commit -m "Describe el cambio"
```

Guarda un punto de control.

```powershell
git push origin main
```

Sube commits a GitHub.

```powershell
git pull
```

Descarga cambios.

```powershell
git switch -c mejoras-responsive
```

Crea una rama sin afectar `main`.

### Flujo profesional

```text
entender problema → crear rama → cambiar poco → probar
→ commit → push → revisar → integrar
```

> **Buena práctica:** realiza un cambio pequeño, pruébalo y después guarda un commit.

---

## 26. Publicar la aplicación

Publicar significa hacer que el sistema sea accesible desde internet.

### GitHub Pages

`.github/workflows/deploy-pages.yml` compila `frontend/` y publica `frontend/dist/`.

La variable de Actions debe ser:

```text
VITE_API_URL=https://TU-BACKEND.onrender.com/api
```

Nunca uses `http://localhost:3001/api` en producción.

### Render

Configuración del Web Service:

```text
Root Directory: backend
Build Command: npm ci
Start Command: npm start
Health Check: /api/health
```

Variables principales:

```env
NODE_ENV=production
FRONTEND_URL=https://valenciayk.github.io
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
BUSINESS_ID=00000000-0000-0000-0000-000000000001
```

El backend está preparado para escuchar el puerto `PORT` y la dirección `0.0.0.0`.

### Comprobar producción

1. Abrir `/api/health` del backend.
2. Confirmar respuesta JSON.
3. Confirmar que CORS usa el origen de GitHub Pages.
4. Confirmar que el frontend solicita Render y no `localhost`.
5. Revisar `Network` en Chrome.

Antes de utilizar sesiones abiertas, aplica `003_open_inventory_sessions.sql` en Supabase. No ejecutes datos de demostración sobre producción sin revisarlos.

---

---

## 27. Cómo hacer una mejora

### Ejemplo: formato de moneda

Problema: cada pantalla muestra números de manera distinta.

Proceso profesional:

1. Buscar dónde se muestran valores.
2. Identificar código repetido.
3. Crear una función reutilizable en `formatters.js`.
4. Aplicarla a tablas y tarjetas.
5. Probar valores normales, cero y pendientes.
6. Ejecutar build.
7. Guardar commit.

### Ejemplo: tabla en teléfono

1. Reproducir el problema.
2. Comprobar la respuesta del backend.
3. Revisar `DataTable.jsx`.
4. Revisar `styles.css`.
5. Decidir entre tabla desplazable o tarjetas.
6. Cambiar una parte.
7. Probar computador y teléfono.

### Preguntas profesionales

```text
¿Qué problema exacto resuelvo?
¿Qué archivo tiene esa responsabilidad?
¿Qué otras partes dependen de él?
¿Qué datos entran y salen?
¿Qué caso inválido debo probar?
¿Cómo puedo deshacer el cambio?
```

---

## 28. Ruta de aprendizaje

### Nivel 1: fundamentos

Terminal, archivos, HTML, CSS, JavaScript básico y Git básico.

Mejora relacionada: cambiar textos y estilos.

### Nivel 2: React

Componentes, props, estado, eventos, formularios y consumo de API.

Mejora relacionada: crear una tarjeta de resumen.

### Nivel 3: backend

Node.js, Express, rutas, JSON, validaciones y manejo de errores.

Mejora relacionada: crear un endpoint de prueba.

### Nivel 4: datos

SQL, PostgreSQL, relaciones, Supabase y migraciones.

Mejora relacionada: agregar un tipo de gasto.

### Nivel 5: profesionalización

Autenticación, autorización, RLS, pruebas, CI/CD, despliegue y mantenimiento.

Mejora relacionada: agregar login y roles.

---

## 29. Ejercicios seguros

Estos ejercicios no deben modificar datos financieros reales.

### Cambiar un título

Modifica temporalmente un texto en `AppShell.jsx`, observa el navegador y restaura el cambio.

### Crear un componente visual

Este archivo todavía no existe. En una rama de práctica puedes crear `frontend/src/components/PracticeMessage.jsx`:

```jsx
export default function PracticeMessage() {
  return <p>Estoy aprendiendo desarrollo web.</p>;
}
```

### Formatear un número

Busca la función `currency` y comprueba que `27500` se muestre como `$27.500`.

### Consultar salud de la API

Abre `/api/health` y describe la respuesta.

### Crear una rama

```powershell
git switch -c ejercicio-componentes
```

### Diagnosticar un puerto

Detén el backend, recarga el frontend, observa el error y vuelve a iniciar el backend.

### Leer sin modificar

Abre `backend/src/validation.js` y enumera los campos requeridos para una venta.

Cada ejercicio debe responder: ¿este cambio ocurrió únicamente en frontend o necesitó backend? ¿Por qué?

---

## 30. Preguntas para comprobar la construcción

Intenta responder antes de leer la solución.

<details>
<summary>¿Qué parte muestra la pantalla?</summary>

El frontend, construido con React y Vite.
</details>

<details>
<summary>¿Qué parte controla reglas financieras?</summary>

Principalmente el backend y las funciones de la base de datos.
</details>

<details>
<summary>¿Por qué se necesitan dos terminales?</summary>

Porque frontend y backend son procesos separados y escuchan en puertos diferentes.
</details>

<details>
<summary>¿Qué ocurre después de un POST?</summary>

Express recibe y valida, Supabase guarda y el frontend recibe la respuesta.
</details>

<details>
<summary>¿Dónde debe estar service role?</summary>

Únicamente en el backend o en el entorno seguro de producción.
</details>

<details>
<summary>¿Qué diferencia hay entre localStorage y Supabase?</summary>

localStorage pertenece a un navegador; Supabase conserva datos en una base de datos compartida y controlada.
</details>

---

---

## 31. Mapa mental y competencias

```text
Problema del negocio
        ↓
Diseño de la solución
        ↓
Frontend React
        ↓
API HTTP
        ↓
Backend Express
        ↓
Validaciones y reglas
        ↓
Supabase/PostgreSQL
        ↓
Pruebas
        ↓
Git y GitHub
        ↓
GitHub Pages + Render
        ↓
Mantenimiento
```

### Lista de competencias

- [ ] Puedo explicar qué es una aplicación web.
- [ ] Puedo diferenciar frontend y backend.
- [ ] Puedo explicar una API usando ventas.
- [ ] Puedo usar `Get-Location` y `Get-ChildItem`.
- [ ] Puedo usar `cd`, `cd ..` y `mkdir`.
- [ ] Puedo identificar ambas terminales.
- [ ] Puedo ejecutar `npm run dev` en la carpeta correcta.
- [ ] Puedo explicar `package.json` y `node_modules`.
- [ ] Puedo leer un componente React.
- [ ] Puedo identificar un estado y un evento.
- [ ] Puedo leer una ruta de Express.
- [ ] Puedo interpretar JSON y códigos HTTP.
- [ ] Puedo explicar una tabla, fila, columna e ID.
- [ ] Puedo explicar una migración.
- [ ] Puedo proteger archivos `.env`.
- [ ] Puedo seguir una venta hasta Supabase.
- [ ] Puedo explicar costo de ventas y utilidad.
- [ ] Puedo interpretar errores 404, 409 y 500.
- [ ] Puedo ejecutar `npm test` y `npm run build`.
- [ ] Puedo crear una rama, commit y push.
- [ ] Puedo diferenciar desarrollo y producción.
- [ ] Puedo explicar que el login sigue pendiente.
- [ ] Puedo investigar sin modificar datos reales.

---

## 32. Ya no estás empezando desde cero

Si llegaste hasta aquí, ya conoces el recorrido principal de una aplicación web:

```text
problema → interfaz → solicitud → API → backend → validación
→ base de datos → respuesta → pruebas → publicación
```

Ya puedes abrir un archivo, identificar su responsabilidad, buscar quién lo utiliza y comprobar qué ocurre después de un cambio.

### Siguientes proyectos recomendados

1. Implementar login con Supabase Auth.
2. Crear roles de administrador y empleado.
3. Agregar un reporte mensual exportable.
4. Convertir tablas móviles en tarjetas.
5. Agregar auditoría visible de cambios.
6. Crear pruebas de API.
7. Separar ambientes de prueba y producción.
8. Automatizar migraciones.
9. Crear una aplicación pequeña de proveedores.
10. Construir un inventario físico por cantidades y pesos.

El objetivo no es memorizar comandos. Es aprender a entender un problema, dividirlo, cambiar poco, comprobarlo y conservar un historial confiable.

---

## Comandos rápidos de referencia

Desde la raíz:

```powershell
cd C:\Users\USUARIO\workspace\carnes-inventario-app
Get-Location
Get-ChildItem -Force
```

Backend:

```powershell
cd backend
npm install
npm test
npm run dev
```

Frontend, en otra terminal:

```powershell
cd frontend
npm install
npm run dev
npm run build
```

Git:

```powershell
cd ..
git status
git add .
git commit -m "Describe el cambio"
git push origin main
```

Nunca publiques contraseñas, tokens, claves privadas ni archivos `.env`.
