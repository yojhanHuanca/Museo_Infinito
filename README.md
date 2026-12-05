# Museo Infinito · Antes de la historia

Museo digital dedicado exclusivamente a la **prehistoria**: de las primeras herramientas de piedra (3,3 millones de años) a Caral. Combina un sitio público inmersivo, tours 360° en escenas 3D originales, una taquilla con pasarela de pago simulada y una consola de administración para el equipo del museo.

- **Frontend:** Next.js 16 (App Router) + React 19, Three.js, GSAP + ScrollTrigger, Lenis, Recharts.
- **Backend:** Express 5 + Prisma 6 + PostgreSQL, validación con zod y autenticación JWT.

## Funciones para el público

El sitio completo es visible sin cuenta. Solo se pide registro al comprar entradas, y para guardar favoritos o dejar reseñas.

- **Portada animada:** preloader de la "mano en negativo" con una cuenta regresiva de 3,3 millones de años y transiciones de página tipo "estratigrafía" (capas de tierra que cubren y descubren la pantalla). Incluye además:
  - línea de tiempo horizontal anclada al scroll, en escala logarítmica, con contador de años;
  - una pared de cueva que se revela con una antorcha que sigue al cursor;
  - texto que se ilumina palabra por palabra.
- **9 salas** ordenadas como estratos, con sala andina incluida:
  - El primer gesto
  - Fuego y lenguaje
  - Los otros humanos
  - La gran cueva
  - Edad de hielo
  - Prehistoria andina
  - Revolución neolítica
  - Piedras que miran al cielo
  - Umbral de la ciudad
- **Tour 360°:** escenas 3D procedurales propias (sabana, hoguera, abrigo, cueva, glaciar, Andes, aldea, megalitos y Caral). Ofrece:
  - puntos interactivos de tipo pieza, nota y paso a otra sala;
  - audioguía con voz y subtítulos, y un recorrido automático;
  - modo antorcha, giroscopio, pantalla completa y plano de salas;
  - registro de visitas para las métricas del panel.
- **Colección de 30 piezas:** cada ficha tiene modelo 3D girable, número de inventario, material, dimensiones, estado de conservación y fuentes. La colección se puede buscar y filtrar por era y categoría.
- **Eventos:** noches en la cueva, talleres, conversatorios y actividades para familias, con aforo en tiempo real.
- **Entradas para el museo y para eventos:**
  - calendario de 60 días (lunes cerrado) y turnos de ingreso con aforo de 80 personas;
  - tarifas general, estudiante, adulto mayor y niño;
  - cupones de descuento;
  - reserva de cupos durante 15 minutos mientras se paga.
- **Pasarela de pago simulada** (no cobra dinero real):
  - **Tarjeta:** vista previa animada, detección de marca, validación Luhn y verificación **3-D Secure** en una ventana del "banco".
  - **Yape / Plin:** QR y código de aprobación.
  - **PagoEfectivo:** código CIP con fecha de vencimiento; se paga simulando el aviso del agente o con la conciliación desde el panel.
- **Mis entradas:** pases tipo boarding pass con un QR por persona, impresión y reembolso hasta 24 h antes de la visita.
- **Cuenta:** favoritos, reseñas moderadas, perfil y tema oscuro/claro.

## Consola del curador (`/admin`)

- **Resumen:**
  - KPI de ingresos, ocupación, tasa de aprobación de pagos, visitas al tour y valoración;
  - ingresos de los últimos 30 días, medios de pago y tipos de entrada;
  - ocupación por turno de los próximos 7 días y salas más visitadas por día de la semana;
  - alertas de CIP por conciliar, préstamos por vencer y reseñas pendientes.
- **Ventas y pedidos:** búsqueda y filtros por estado, detalle con intentos de pago, reembolso, conciliación de CIP y exportación CSV.
- **Control de acceso:** escaneo de QR con la cámara (BarcodeDetector o jsQR) o ingreso manual. Detecta entradas válidas, ya usadas, de otro día o reembolsadas, y muestra el contador de ingresos del día.
- **Eventos:** CRUD con aforo, vendidos, ingresos y asistencia.
- **Cupones:** porcentaje o monto fijo, límite de usos y vencimiento.
- **Salas y piezas:** CRUD con número de inventario, conservación, ubicación (sala, depósito o préstamo), modelo 3D e imágenes.
- **Editor de tours 360°:** se hace clic en la escena para colocar puntos y se elige la pieza, nota o sala de destino.
- **Préstamos entre museos:** salientes y entrantes, seguro, vencimientos y devolución.
- **Resto de módulos:** reseñas, catálogos, usuarios y bitácora de auditoría.

## Inicio local

Requisitos: Node.js 20.9 o posterior y PostgreSQL local.

1. Copien `backend/.env.example` a `backend/.env` y `frontend/.env.example` a `frontend/.env.local`, y ajusten `DATABASE_URL`.
2. Ejecuten `npm install` en `backend` y en `frontend`.
3. En `backend`, ejecuten `npm run prisma:generate`, `npm run prisma:deploy` y `npm run prisma:seed`.
4. Ejecuten `npm run dev` en `backend` (API en `http://localhost:4000/api`) y en `frontend` (sitio en `http://localhost:3000`).

> La migración `20261205200000_prehistory_tickets_tours` reemplaza el contenido anterior (colección del Perú) y elimina las tablas de membresías y pagos antiguas. Vuelvan a ejecutar el seed después de aplicarla.

### Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Curador (admin) | `curador@museoperu.local` | `Museo123!` |
| Visitante | `visitante@museoperu.local` | `Museo123!` |

### Datos de prueba de la pasarela

| Medio | Dato | Resultado |
| --- | --- | --- |
| Tarjeta | `4111 1111 1111 1111` (cualquier fecha futura, CVC 123) | Pide 3-D Secure; código **123456** |
| Tarjeta | `5555 5555 5555 4444` / `3782 822463 10005` (CVV de 4 dígitos) | Aprobadas tras 3-D Secure |
| Tarjeta | `4000 0000 0000 0002` | Rechazada por el emisor |
| Tarjeta | `4000 0000 0000 9995` | Fondos insuficientes |
| Tarjeta | `4000 0000 0000 0127` | CVV incorrecto |
| Yape / Plin | Celular `9XXXXXXXX` + cualquier código de 6 dígitos | Aprobado (`000000` simula un código vencido) |
| PagoEfectivo | Generar CIP | Pendiente hasta que se simule el pago o el admin lo concilie |
| Cupones | `MUSEO10`, `HIELO20`, `AMIGOS5` | Descuentos de ejemplo |

## Rutas principales de la API

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/galleries`, `/api/galleries/:slug` | Público |
| POST | `/api/galleries/:slug/visit` | Público (métrica del tour) |
| GET | `/api/exhibits`, `/api/exhibits/:slug`, `/api/exhibits/:slug/reviews` | Público |
| GET | `/api/events`, `/api/events/:slug` | Público |
| GET | `/api/tickets/config`, `/api/availability?date=YYYY-MM-DD` | Público |
| POST | `/api/auth/register`, `/api/auth/login` | Público |
| POST | `/api/orders/quote`, `/api/orders` | Sesión |
| POST | `/api/orders/:code/pay`, `/:code/3ds`, `/:code/pagoefectivo/simulate`, `/:code/refund` | Sesión (dueño del pedido) |
| GET | `/api/orders/me`, `/api/orders/:code` | Sesión |
| GET | `/api/admin/overview`, `/api/admin/occupancy` | Administrador |
| GET / POST | `/api/admin/orders`, `/api/admin/orders/:id/refund`, `/api/admin/orders/:id/conciliate` | Administrador |
| POST | `/api/admin/tickets/validate` · GET `/api/admin/checkins` | Administrador |
| CRUD | `/api/admin/events`, `/coupons`, `/loans`, `/galleries`, `/exhibits`, `/hotspots`, `/users`, `/catalog-terms` | Administrador |

## Créditos

Las escenas 3D, los modelos de las piezas, sus renders y las figuras rupestres de la interfaz son **interpretaciones originales** del museo, generadas por código. No son escaneos ni réplicas arqueológicas exactas. Los textos de las fichas citan sus fuentes en cada pieza. Detalle en [`frontend/public/images/CREDITOS.md`](frontend/public/images/CREDITOS.md).

## Despliegue en Railway

El proyecto se despliega como **tres servicios** en un mismo proyecto de Railway. Cada carpeta trae su `railway.json` con los comandos de build, arranque y healthcheck.

1. **PostgreSQL:** agreguen una base con *New → Database → PostgreSQL*.
2. **API (`backend`):** *New → GitHub Repo*, con **Root Directory** `backend`. Variables:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `JWT_SECRET` = una cadena aleatoria de 32 caracteres o más
   - `FRONTEND_URL` = la URL pública del frontend (por ejemplo `https://museo-infinito.up.railway.app`; admite varias separadas por coma)
   - `NODE_ENV` = `production`

   En *Settings → Networking* generen un dominio público. Al arrancar, `npm start` aplica las migraciones (`prisma migrate deploy`), carga el seed **solo si la base está vacía** y levanta la API. El healthcheck es `/api/health`.
3. **Sitio (`frontend`):** *New → GitHub Repo*, con **Root Directory** `frontend`. Variable:
   - `NEXT_PUBLIC_API_URL` = `https://<dominio-de-la-api>/api`

   Esta variable se usa al compilar: si la cambian, vuelvan a desplegar. Generen también un dominio público y copien esa URL en `FRONTEND_URL` de la API.

Notas:

- Para recargar los datos de demostración en una base que ya tiene contenido, definan `FORCE_SEED=true` en la API durante un despliegue y luego quítenla. El seed reemplaza salas, piezas y pedidos demo.
- Las imágenes subidas desde el panel se guardan en `uploads/`. En Railway, monten un **Volume** en `/app/uploads` del servicio API para conservarlas entre despliegues.

## Despliegue en otros proveedores

Definan `NEXT_PUBLIC_API_URL` en el frontend; `DATABASE_URL`, `JWT_SECRET` (fuerte) y `FRONTEND_URL` en el backend. Apliquen las migraciones con `npm run prisma:deploy`. Las imágenes subidas desde el panel se guardan en `backend/uploads`, que debe estar en un volumen persistente.
