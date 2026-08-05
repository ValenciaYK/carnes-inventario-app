# Carnes El Porvenir — Construcción guiada del sistema desde cero

Vamos a construir un sistema administrativo para una carnicería.

No comenzaremos definiendo tecnologías de memoria. Primero entenderemos el negocio, después crearemos una pantalla, luego necesitaremos guardar una venta y construiremos las demás partes para resolver ese problema.

El recorrido será siempre:

~~~text
Necesidad
→ decisión
→ ubicación
→ acción
→ código
→ explicación
→ ejecución
→ comprobación
→ siguiente necesidad
~~~

Esta guía es para una persona que nunca ha programado. Cada palabra técnica aparece cuando necesitamos utilizarla. El proyecto real ya existe en esta carpeta; lo estudiaremos como referencia y comprobaremos los archivos reales.

# Parte 1. Entendemos qué necesita la carnicería

Vamos a crear un sistema administrativo para Carnes El Porvenir.

Antes de programar necesitamos observar el trabajo real:

- Se realizan ventas.
- Se compra mercancía.
- Se pagan gastos.
- Se cuenta el inventario.
- Se cierra un período.
- Se calcula la utilidad.
- Debe protegerse la información financiera.

Un requerimiento es una necesidad que el programa debe cumplir. En esta etapa basta con usar esa palabra:

~~~text
El sistema debe permitir registrar ventas.
El sistema debe permitir registrar compras y gastos.
El sistema debe controlar el inventario.
El sistema debe cerrar un período y calcular su resultado.
El sistema debe impedir modificar períodos cerrados.
~~~

## Qué vamos a hacer

Escribir una lista de necesidades antes de elegir herramientas.

## Dónde hacerlo

Abre Visual Studio Code y, en la carpeta del proyecto, abre `planning.md`. También puedes escribir estas necesidades en una hoja.

## Qué aprendemos

Programar comienza comprendiendo un problema. React, Node.js y Supabase aparecerán después, cuando los necesitemos.

## Ejercicio

Escribe qué información entra al sistema y qué resultado debe mostrar. Pregunta: ¿estás describiendo una necesidad o una tecnología?

# Parte 2. Planeamos cómo dividirlo

Ya conocemos la necesidad. Ahora debemos dividir el sistema para que cada parte tenga una responsabilidad.

~~~text
Pantallas para el usuario
        ↓
Control de las operaciones
        ↓
Lugar donde se conserva la información
~~~

Cuando construyamos esas partes usaremos estos nombres:

- Pantallas = frontend.
- Control = backend.
- Almacenamiento = base de datos.
- Comunicación entre partes = API.

No profundizaremos todavía. Solo necesitamos el mapa:

1. Crear la interfaz.
2. Crear un formulario de venta.
3. Crear un servidor.
4. Crear las tablas.
5. Conectar el formulario.
6. Repetir el patrón para compras, gastos e inventario.
7. Construir el cuadre.
8. Calcular resultados.
9. Proteger, probar y publicar.

Separar responsabilidades evita que una sola pantalla tenga que mostrar, guardar, validar y proteger todo.

# Parte 3. Preparamos el computador

## Instalar Visual Studio Code

Necesitamos un lugar donde crear y organizar archivos de código.

1. Abre Google Chrome.
2. Busca el sitio oficial de Visual Studio Code.
3. Descarga la versión para Windows.
4. Instálala.
5. Abre Visual Studio Code.

Visual Studio Code es el editor; no es todavía el sistema.

## Instalar Node.js y comprobar npm

Necesitamos ejecutar JavaScript fuera del navegador. Descarga Node.js desde su sitio oficial.

Abre PowerShell desde el menú Inicio y escribe:

~~~powershell
node --version
npm --version
~~~

`node --version` muestra la versión de Node.js. `npm --version` muestra la versión de npm. Un número indica que la instalación fue encontrada.

npm será necesario para instalar las dependencias y ejecutar los scripts de `package.json`.

Si PowerShell bloquea `npm.ps1`, usa `npm.cmd` con los mismos argumentos, por ejemplo `npm.cmd install`. El bloqueo pertenece a la política de Windows, no al código.

## Instalar Git

Necesitamos guardar puntos de control del código.

Instala Git y comprueba en PowerShell:

~~~powershell
git --version
~~~

Más adelante explicaremos Git cuando ya tengamos cambios que guardar.

# Parte 4. Creamos la carpeta principal

## Abrir el proyecto

En Visual Studio Code:

1. Selecciona `Archivo > Abrir carpeta`.
2. Busca `C:\Users\USUARIO\workspace\carnes-inventario-app`.
3. Presiona `Seleccionar carpeta`.
4. Selecciona `Terminal > Nueva terminal`.

La terminal ejecuta instrucciones. En este proyecto utilizaremos PowerShell.

## Conocer la ubicación

En PowerShell:

~~~powershell
Get-Location
~~~

Este comando muestra la carpeta actual. Para trabajar desde la raíz debe terminar en `carnes-inventario-app`.

Muestra archivos:

~~~powershell
Get-ChildItem -Force
~~~

`-Force` incluye archivos ocultos, como `.gitignore`.

Navega:

~~~powershell
cd frontend
cd ..
cd .
mkdir practica
code .
~~~

- `cd frontend` entra en frontend.
- `cd ..` vuelve a la carpeta padre.
- `cd .` significa permanecer aquí.
- `mkdir practica` crea una carpeta.
- `code .` abre la carpeta actual en Visual Studio Code.

`..` significa padre y `.` significa carpeta actual. Un comando puede fallar si estás en el lugar equivocado.

## Estructura real

~~~text
carnes-inventario-app/
├── frontend/
├── backend/
├── supabase/
├── .github/
├── .gitignore
├── planning.md
└── README.md
~~~

- `frontend` contendrá lo que el usuario ve.
- `backend` controlará solicitudes y reglas.
- `supabase` conservará migraciones SQL.
- `.github` automatizará la publicación.
- `README.md` contiene esta clase.

# Parte 5. Mostramos la primera pantalla

El empleado necesita ver el nombre de la carnicería. La parte visible de una aplicación se llama frontend.

## Dónde entrar

En Visual Studio Code abre `frontend/package.json`. Después utiliza una terminal situada dentro de `frontend`:

~~~powershell
cd C:\Users\USUARIO\workspace\carnes-inventario-app\frontend
npm install
npm run dev
~~~

`npm install` lee `package.json`, descarga dependencias y crea `node_modules`. `npm run dev` ejecuta el script real `vite`.

Abre Chrome en:

~~~text
http://localhost:5173
~~~

`localhost` es este computador. `5173` es el puerto de Vite.

## Archivos que participan

Abre:

~~~text
frontend/index.html
frontend/src/main.jsx
frontend/src/App.jsx
~~~

`main.jsx` conecta React con la página. `App.jsx` organiza la aplicación. React es la herramienta que usaremos para describir la interfaz mediante componentes.

Qué ocurrió:

1. Vite inició un servidor local.
2. Chrome pidió los archivos.
3. React se ejecutó en el navegador.
4. `App.jsx` produjo la pantalla.

## Comprobar

Chrome debe mostrar la aplicación. Si no aparece:

- Confirma que la terminal sigue activa.
- Revisa que estés en frontend.
- Comprueba `http://localhost:5173`.
- Lee el mensaje de Vite.

Ya tenemos pantalla, pero todavía no tenemos un formulario organizado.

# Parte 6. Dividimos la pantalla en piezas

La aplicación tendrá botones, tarjetas, tablas y modales. Si todo estuviera en un solo archivo, sería difícil modificarlo.

Un componente es una pieza reutilizable de la interfaz. JSX es la forma de escribir estructura parecida a HTML dentro de JavaScript.

## Archivos reales

Abre:

~~~text
frontend/src/components/AppShell.jsx
frontend/src/components/DataTable.jsx
frontend/src/components/MetricCard.jsx
frontend/src/components/RecordModal.jsx
frontend/src/pages/ResourcePage.jsx
~~~

- `AppShell` organiza la estructura.
- `DataTable` muestra registros.
- `MetricCard` muestra un indicador.
- `RecordModal` contiene un formulario modal.
- `ResourcePage` reutiliza el patrón de una página.

Una importación trae un componente. Una exportación permite que otro archivo lo use.

## Props

Una prop es un dato que un componente recibe:

~~~jsx
function Saludo({ nombre }) {
  return <p>Hola, {nombre}</p>;
}
~~~

El componente recibe `nombre` y muestra un texto. Una tarjeta puede recibir título y valor.

## Ejercicio

En `frontend/src/App.jsx` cambia temporalmente un título. Comprueba Chrome y restáuralo.

Pregunta: ¿este cambio necesita backend? No, porque solo cambia la pantalla.

# Parte 7. Creamos el formulario de ventas

Ya podemos mostrar elementos. Ahora necesitamos que el empleado escriba una venta.

## Diseñar los datos

Una venta tendrá:

- Fecha.
- Cerdo.
- Res.
- Chorizos.
- Ahumada.
- Pollo.
- Varios.
- Observación.
- Botón Guardar.

Abre:

~~~text
frontend/src/pages/ResourcePage.jsx
frontend/src/components/RecordModal.jsx
~~~

## Recordar lo que el usuario escribe

React necesita memoria temporal. Esa memoria se llama estado.

~~~jsx
const [ventas, setVentas] = useState([]);
~~~

- `ventas` es el valor.
- `setVentas` lo actualiza.
- `useState` crea el estado.
- `[]` indica una lista inicialmente vacía.

Un evento es algo que ocurre en la interfaz. `onChange` ocurre cuando cambia un campo; `onSubmit` cuando se envía el formulario.

~~~jsx
<input
  value={form.fecha}
  onChange={(event) => setForm({ ...form, fecha: event.target.value })}
/>
~~~

Mientras el usuario escribe, el evento actualiza el estado. Al presionar Guardar, el formulario puede validar campos básicos.

Todavía es memoria del navegador; no es almacenamiento permanente.

# Parte 8. Descubrimos por qué necesitamos backend

Ya tenemos un formulario, pero aún existe un problema:

- Si cerramos la página, podemos perder los datos.
- Otro computador no conoce ese estado.
- No existe historial compartido.
- El navegador no debe decidir solo las reglas financieras.

`localStorage` puede guardar preferencias locales, pero no debe ser el almacenamiento financiero principal.

Necesitamos una parte que reciba la venta, revise reglas y la guarde. Esa parte se llama backend.

# Parte 9. Creamos el servidor

El backend se ejecuta en un servidor. Node.js permite ejecutar JavaScript allí y Express ayuda a crear rutas.

Un puerto identifica un servicio:

- Frontend: `5173`.
- Backend: `3001`.

## Dónde entrar y qué ejecutar

Abre una segunda terminal:

~~~powershell
cd C:\Users\USUARIO\workspace\carnes-inventario-app\backend
npm install
npm run dev
~~~

El script real es:

~~~json
"dev": "node --watch src/server.js"
~~~

`npm install` instala dependencias del backend. `npm run dev` inicia Node y observa cambios. La terminal permanece ocupada porque el servidor está funcionando.

Detén el proceso con:

~~~text
Ctrl + C
~~~

## Comprobar el servidor

Abre Chrome en:

~~~text
http://localhost:3001/api/health
~~~

`backend/src/server.js` contiene `GET /api/health`. La respuesta esperada es parecida a:

~~~json
{ "ok": true, "service": "carnes-el-porvenir-api" }
~~~

Una ruta es una dirección del servidor. Una solicitud pide algo; una respuesta devuelve el resultado. JSON es el formato estructurado que viaja entre las partes.

# Parte 10. Enviamos la venta mediante la API

Tenemos pantalla y servidor, pero están separados. Necesitamos comunicación.

Una API es el conjunto de direcciones y reglas para que dos programas se comuniquen. HTTP organiza la solicitud y la respuesta.

## Dónde entrar

Abre:

~~~text
frontend/src/api.js
~~~

La dirección local utiliza:

~~~js
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
~~~

`fetch` envía solicitudes. `JSON.stringify` convierte datos de JavaScript en JSON.

Métodos:

- GET consulta.
- POST crea.
- PATCH modifica.
- DELETE elimina.

El frontend llama:

~~~text
POST /api/ventas
~~~

El recorrido es:

~~~text
Formulario
→ estado React
→ api.js
→ fetch
→ Express
→ validación
→ respuesta
→ React
→ tabla
~~~

## Comprobar en Chrome

1. Abre `http://localhost:5173`.
2. Haz clic derecho y elige `Inspeccionar`.
3. Abre `Network`.
4. Registra una venta de prueba.
5. Busca `/api/ventas`.
6. Observa método, estado, payload y respuesta.

Si aparece un error, revisa terminal del backend, URL de API y consola.

# Parte 11. Creamos las tablas en Supabase

El backend recibe la venta, pero necesitamos guardarla permanentemente. La base de datos conserva esa información.

Supabase ofrece un proyecto administrado que utiliza PostgreSQL.

Ahora aparecen estos conceptos porque vamos a crear tablas:

- Tabla: conjunto de registros.
- Fila: un registro.
- Columna: una propiedad.
- ID: identificador.
- Relación: vínculo entre tablas.

## Migraciones reales

Una migración es un archivo SQL que prepara o cambia la base de datos.

En Visual Studio Code abre, en este orden:

~~~text
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_cuadres_caja.sql
supabase/migrations/003_open_inventory_sessions.sql
~~~

- La primera crea la estructura inicial.
- La segunda crea cuadres y funciones.
- La tercera permite sesiones de inventario abiertas.

También existen `supabase/seed.sql` y `supabase/demo_julio_2026.sql`. Revisa su contenido antes de ejecutarlos.

## Ejecutar la primera migración

1. Abre Google Chrome.
2. Entra a Supabase.
3. Inicia sesión.
4. Abre el proyecto correcto.
5. Entra a `SQL Editor`.
6. Presiona `New query`.
7. Regresa a Visual Studio Code.
8. Abre `supabase/migrations/001_initial_schema.sql`.
9. Copia el contenido.
10. Regresa a Supabase.
11. Pégalo en SQL Editor.
12. Comprueba el proyecto seleccionado.
13. Presiona `Run`.
14. Entra a `Table Editor`.
15. Comprueba que las tablas existan.

Repite con las migraciones 002 y 003, en ese orden. No ejecutes SQL sobre producción sin revisar qué modifica.

# Parte 12. Conectamos el backend con Supabase

El backend necesita la URL y una credencial. No debemos escribirlas en el código.

Una variable de entorno es un valor que el programa lee desde su configuración.

## Dónde entrar

Abre:

~~~text
backend/.env.example
~~~

Contiene nombres de ejemplo:

~~~text
PORT=3001
FRONTEND_URL=http://localhost:5173
SUPABASE_URL=https://TU_PROYECTO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=TU_SERVICE_ROLE_KEY
~~~

Crea localmente `backend/.env` con tus valores reales.

- `SUPABASE_URL` apunta al proyecto.
- `SUPABASE_SERVICE_ROLE_KEY` es privada y solo va en backend o Render.
- `FRONTEND_URL` permite CORS.
- `PORT` configura el puerto.

El frontend usa `VITE_API_URL` para encontrar la API. No pongas service role en frontend ni en una variable `VITE_`: todo lo enviado al navegador puede inspeccionarse.

Después de cambiar `.env` reinicia el backend con `Ctrl + C` y `npm run dev`.

# Parte 13. Guardamos una venta completa

Ahora conectaremos todo.

1. React muestra el formulario.
2. El usuario escribe.
3. El estado conserva los valores.
4. Presiona Guardar.
5. El frontend valida lo básico.
6. `api.js` prepara POST.
7. JSON viaja en el cuerpo.
8. Express recibe.
9. `validation.js` valida con Zod.
10. `server.js` transforma nombres.
11. Supabase consulta PostgreSQL.
12. PostgreSQL guarda la fila.
13. Express devuelve JSON.
14. React actualiza la tabla.

Archivos participantes:

- `frontend/src/pages/ResourcePage.jsx`.
- `frontend/src/components/RecordModal.jsx`.
- `frontend/src/api.js`.
- `backend/src/server.js`.
- `backend/src/validation.js`.
- `backend/src/supabase.js`.
- `supabase/migrations/001_initial_schema.sql`.

Puede fallar por backend apagado, CORS, variable faltante, JSON incorrecto, Zod, tabla inexistente o período cerrado.

Comprueba Network, el código HTTP, la terminal y Table Editor.

# Parte 14. Consultamos, editamos y eliminamos ventas

Ya podemos crear. Ahora necesitamos consultar:

~~~text
GET /api/v1/ventas
~~~

El backend consulta la tabla `sales` y React utiliza `map` para mostrar filas.

Para corregir:

~~~text
PATCH /api/ventas/:id
~~~

`:id` identifica la fila.

Para eliminar:

~~~text
DELETE /api/ventas/:id
~~~

La interfaz debe confirmar antes de eliminar. Practica con datos de prueba.

CRUD es el nombre del conjunto de crear, consultar, modificar y eliminar. Lo aprendemos después de construir las cuatro acciones.

# Parte 15. Reutilizamos el patrón para compras y gastos

Compras y gastos siguen el camino:

~~~text
Formulario
→ estado
→ api.js
→ backend
→ validación
→ base de datos
→ tabla
~~~

Compras utilizan fecha, categoría, valor, forma de pago, proveedor y observación.

Gastos utilizan fecha, tipo, valor y observación.

El backend usa `list_items` para referencias y transforma compras a `purchases` y gastos a `expenses`.

Reutilizar componentes reduce duplicación. No significa copiar sin comprender qué cambia.

# Parte 16. Creamos inventarios y sesiones

No toda mercancía comprada se vende en el mismo período. Necesitamos saber qué había al comenzar y qué quedó al finalizar.

Una sesión de inventario contiene:

- Fecha inicial.
- Fecha final nula mientras está abierta.
- Inventario inicial por categoría.
- Inventario final por categoría.
- Observación.

La API `inventarios` utiliza la tabla `inventory_periods`.

## Sesión siguiente

La regla es:

~~~text
Inventario final cerrado
→ inventario inicial de la nueva sesión pendiente
~~~

`backend/src/cuadres.js` crea la siguiente sesión después del cierre.

`003_open_inventory_sessions.sql` permite que la fecha final esté vacía mientras la sesión espera el cuadre.

Abre `frontend/src/pages/CuadreCajaPage.tsx` y localiza la consulta de `api.cuadreSiguiente()`.

# Parte 17. Cerramos un cuadre de caja

Ya tenemos ventas, compras, gastos e inventario. Ahora cerramos un período.

El flujo es:

1. Buscar el último cuadre.
2. Buscar la sesión de inventario abierta.
3. Obtener fecha inicial.
4. Registrar inventario final.
5. Consultar vista previa.
6. Calcular.
7. Registrar fecha final.
8. Cerrar.
9. Crear sesión siguiente.

Rutas reales:

~~~text
GET  /api/cuadres-caja/siguiente
POST /api/cuadres-caja/preview
POST /api/cuadres-caja
GET  /api/cuadres-caja
~~~

`preview` calcula sin cerrar. `POST /api/cuadres-caja` cierra.

El backend debe controlar fechas, períodos y sesiones duplicadas porque el navegador puede modificarse.

# Parte 18. Calculamos costo de ventas y utilidad

Ahora que existen ventas, compras, gastos e inventarios podemos calcular.

~~~text
Costo de ventas =
Compras + Inventario inicial - Inventario final

Utilidad bruta =
Ventas - Costo de ventas

Utilidad neta =
Utilidad bruta - Gastos
~~~

Ejemplo:

~~~text
Ventas:             10.000.000
Compras:             6.000.000
Inventario inicial:  2.000.000
Inventario final:    1.500.000
Gastos:                800.000

Costo = 6.000.000 + 2.000.000 - 1.500.000 = 6.500.000
Bruta = 10.000.000 - 6.500.000 = 3.500.000
Neta = 3.500.000 - 800.000 = 2.700.000
~~~

Compras no equivale a costo porque parte puede permanecer en inventario.

Revisa:

~~~text
backend/src/financial.js
backend/src/cuadreFinance.js
frontend/src/pages/DashboardPage.jsx
backend/src/financial.test.js
backend/src/cuadres.test.js
~~~

Si falta inventario final, no debe tratarse como cero.

# Parte 19. Mostramos los resultados

Abre:

~~~text
frontend/src/pages/DashboardPage.jsx
frontend/src/lib/formatters.js
~~~

El dashboard muestra tarjetas, filtros, gráficas y tablas.

La base guarda números. La interfaz los presenta en pesos colombianos:

~~~js
new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP'
}).format(valor)
~~~

Un total mostrado puede ser calculado y no una columna guardada. Por eso debemos saber si estamos leyendo un registro o construyendo un indicador.

# Parte 20. Protegemos el sistema

El sistema contiene ingresos, gastos y utilidades. No cualquier persona debería acceder.

Login, autenticación y autorización son temas de seguridad. En el proyecto actual esta parte está pendiente.

El recorrido futuro será:

~~~text
Correo y contraseña
→ Supabase Auth
→ sesión
→ frontend conserva estado
→ backend verifica token
→ base de datos permite o rechaza
~~~

Pendiente:

- Supabase Auth.
- Rutas protegidas.
- Verificación de tokens.
- Roles y permisos.
- RLS.
- Cierre de sesión.

No presentes login como terminado y nunca guardes contraseñas en el repositorio.

# Parte 21. Adaptamos el sistema a teléfonos

En un teléfono una tabla puede desbordarse aunque los datos sean correctos.

Abre Chrome:

1. Clic derecho.
2. `Inspeccionar`.
3. Icono de teléfono y tableta.
4. Selecciona diferentes tamaños.

Trabaja en:

~~~text
frontend/src/styles.css
frontend/src/styles.bulk.css
frontend/src/components/
frontend/src/pages/
~~~

Responsive, viewport, media query, desbordamiento, tabla desplazable y tarjeta móvil aparecen aquí porque necesitamos resolver el problema visual.

Si los datos son incorrectos en todos los tamaños, revisa API. Si solo se cortan en móvil, revisa CSS.

# Parte 22. Aplicamos la identidad visual

Colores, logo, fotografías, contraste, fondo y variables CSS pertenecen principalmente al frontend.

Antes de cambiar estilos:

1. Abre Visual Studio Code.
2. Entra a `frontend`.
3. Revisa `src/styles.css`.
4. Identifica estilos existentes.
5. Cambia una parte pequeña.
6. Guarda.
7. Comprueba Chrome.
8. Deshaz si era un ejercicio.

# Parte 23. Probamos antes de publicar

Una prueba manual imita al usuario. Una automática se ejecuta con código. Una regresión ocurre cuando una modificación rompe algo que funcionaba.

En PowerShell, dentro de `backend`:

~~~powershell
npm test
~~~

El script real ejecuta `node --test src/*.test.js`.

En PowerShell, dentro de `frontend`:

~~~powershell
npm run build
~~~

`build` prepara archivos de producción con Vite.

Prueba manualmente:

- Crear, consultar, editar y eliminar una venta.
- Registrar compra y gasto.
- Completar inventario.
- Ver vista previa.
- Cerrar cuadre.
- Confirmar sesión siguiente.
- Probar fecha bloqueada.
- Revisar dashboard.
- Revisar teléfono.

Usa datos de prueba.

# Parte 24. Investigamos errores

## Carpeta incorrecta

~~~powershell
Get-Location
Get-ChildItem
~~~

Frontend y backend tienen package.json separados.

## Puerto ocupado

`EADDRINUSE` significa que otro proceso usa el puerto. Revisa terminales y detén con `Ctrl + C`.

## CORS

`FRONTEND_URL` debe coincidir con el origen. En local normalmente es `http://localhost:5173`. En producción debe ser GitHub Pages.

## Método de investigación

~~~text
Síntoma
→ lugar donde aparece
→ archivo o solicitud participante
→ hipótesis
→ cambio pequeño
→ comprobación
~~~

Mira consola, Network, terminal, código HTTP y respuesta JSON.

# Parte 25. Guardamos versiones con Git y GitHub

Ya hicimos cambios. Ahora necesitamos un punto de control.

En PowerShell, desde la raíz:

~~~powershell
git status
git diff
~~~

`git status` muestra archivos pendientes. `git diff` muestra el contenido cambiado.

Para guardar este README:

~~~powershell
git add README.md
git commit -m "docs: enseñar la construcción del sistema"
git push origin main
~~~

`add` prepara; `commit` guarda localmente; `push` publica en GitHub.

Para una mejora aislada:

~~~powershell
git switch -c practica
git status
git switch main
~~~

En Chrome, abre GitHub, entra al repositorio y comprueba el commit.

Nunca subas `backend/.env` ni claves.

# Parte 26. Publicamos el frontend

Hasta aquí usamos localhost. Ahora queremos abrir el frontend desde otros dispositivos.

El workflow real es:

~~~text
.github/workflows/deploy-pages.yml
~~~

Pasos en GitHub:

1. Abre el repositorio.
2. Entra a `Settings`.
3. Entra a `Pages`.
4. Selecciona GitHub Actions si corresponde.
5. En `Settings > Secrets and variables > Actions > Variables` crea `VITE_API_URL`.
6. Usa la URL pública del backend terminada en `/api`.
7. Abre `Actions`.
8. Espera el workflow.
9. Abre la URL publicada.

El workflow utiliza `VITE_BASE_PATH` para el nombre del repositorio.

# Parte 27. Publicamos el backend en Render

1. Abre Render en Chrome.
2. Inicia sesión con GitHub.
3. Presiona `New > Web Service`.
4. Selecciona el repositorio.
5. Indica `backend` como raíz si Render lo pide.
6. Comando de instalación: `npm install`.
7. Comando de inicio: `npm start`.
8. Agrega variables:
   - `FRONTEND_URL`: URL de GitHub Pages.
   - `SUPABASE_URL`.
   - `SUPABASE_SERVICE_ROLE_KEY`.
   - `BUSINESS_ID` si aplica.
9. Crea el servicio.
10. Espera el despliegue.
11. Prueba `/api/health`.

El backend real escucha en `0.0.0.0`. No pongas la clave privada en GitHub.

Si CORS permite localhost pero la página viene de GitHub Pages, corrige `FRONTEND_URL` en Render y despliega de nuevo.

# Parte 28. Modificamos una función existente

Una modificación profesional sigue:

~~~text
Necesidad
→ archivos afectados
→ cambio pequeño
→ prueba
→ revisión
→ commit
→ publicación
~~~

## Formato de moneda

Busca valores en `DashboardPage.jsx` y la función reutilizable en `formatters.js`. Es principalmente un cambio visual.

## Tabla móvil

Primero revisa Network. Si los datos están bien, cambia CSS o el componente. No arregles CSS si el backend entrega datos incorrectos.

## Campo nuevo

Un campo puede recorrer:

~~~text
Formulario
→ estado
→ validación
→ api.js
→ backend
→ SQL
→ respuesta
→ tabla
~~~

Antes de editar, enumera los archivos. Si no existe una columna, la interfaz no puede guardar el dato permanentemente.

# Estado real del proyecto

Implementado:

- Ventas.
- Compras.
- Gastos.
- Inventario por sesiones.
- Inventario inicial y final.
- Creación automática de la siguiente sesión.
- Cuadre y vista previa.
- Costo de ventas.
- Utilidad bruta y neta.
- Formato COP.
- Restricción de fechas anteriores al último cuadre.
- Validaciones Zod.
- Pruebas backend.
- Build de producción.
- Preparación para Pages y Render.

Pendiente o parcial:

- Login con Supabase Auth.
- Protección real de rutas.
- Verificación de tokens.
- Roles y permisos.
- Revisión responsive completa.
- Tarjetas móviles.
- Pruebas físicas.
- Configuración final de producción.

# Archivos reales para volver a consultar

~~~text
frontend/src/App.jsx
frontend/src/api.js
frontend/src/components/
frontend/src/pages/
frontend/src/lib/formatters.js
backend/src/server.js
backend/src/validation.js
backend/src/cuadres.js
backend/src/cuadreFinance.js
backend/src/financial.js
backend/src/supabase.js
backend/src/*.test.js
supabase/migrations/
.github/workflows/deploy-pages.yml
~~~

# Ejercicios finales

## Cambiar un título

Modifica `frontend/src/App.jsx`, comprueba Chrome y restaura el texto. Pregunta: ¿qué parte del sistema cambiaste?

## Leer una respuesta

Abre `http://localhost:3001/api/health`. Describe el JSON. Pregunta: ¿qué archivo produjo la respuesta?

## Crear una rama

En la raíz:

~~~powershell
git switch -c ejercicio
git status
git switch main
~~~

Pregunta: ¿qué diferencia hay entre guardar un archivo y crear un commit?

# Comprobación final

Antes de considerar terminada una fase, responde:

1. ¿Qué necesidad resolvimos?
2. ¿Dónde trabajamos?
3. ¿Qué archivo participó?
4. ¿Qué comando o código utilizamos?
5. ¿Qué recibe?
6. ¿Qué produce?
7. ¿Qué ocurrió internamente?
8. ¿Cómo comprobamos?
9. ¿Qué problema queda?

# Ya no estás empezando desde cero

Ahora puedes seguir una venta:

~~~text
Necesidad
→ formulario React
→ estado
→ api.js
→ HTTP y JSON
→ Express
→ validación
→ Supabase
→ PostgreSQL
→ respuesta
→ tabla
→ cuadre
→ utilidad
→ Git
→ publicación
~~~

Cuando llegue una modificación nueva, no empieces preguntando únicamente “¿en qué archivo escribo?”. Pregunta:

- ¿Qué problema del negocio resolvemos?
- ¿Qué información entra?
- ¿Qué resultado esperamos?
- ¿Qué capa debe controlar la regla?
- ¿Dónde se guarda?
- ¿Cómo comprobamos?
- ¿Qué puede romperse?
- ¿Cómo guardamos el cambio?

Ese es el comienzo de pensar como desarrollador.
