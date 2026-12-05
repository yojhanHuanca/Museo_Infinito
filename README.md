# Museo Infinito · Museo virtual del Perú

Proyecto académico para explorar galerías digitales, piezas patrimoniales y paisajes del Perú. La aplicación incluye un frontend Next.js, una API REST Express y una base de datos PostgreSQL administrada con Prisma.

## Funciones

- Landing público con identidad visual del museo; las galerías, fichas, favoritos y el recorrido se abren al iniciar sesión.
- Colección peruana organizada por cultura: Chavín, Paracas, Nasca, Mochica, Chimú e Inca, además de salas de patrimonio natural.
- Fichas de piezas y sitios con galería de fotografías, descripciones, créditos, fuentes y cultura de origen.
- Recorrido tridimensional con sala navegable en primera persona (WASD), piezas interpretativas seleccionables y cámara orbital para girarlas y acercarlas.
- Búsqueda por título, ubicación, categoría o cultura y filtros por región.
- Registro e inicio de sesión con roles de visitante y administrador.
- Favoritos asociados a la cuenta del visitante.
- Membresías de apoyo mensual y anual, historial de cobros simulados y cancelación desde la cuenta. No solicita datos bancarios ni procesa dinero real.
- Reseñas con valoración de una a cinco estrellas; quedan pendientes hasta que un administrador las aprueba.
- Panel administrativo con KPI y gráficos basados en usuarios, membresías y pagos de prueba, distribución de planes, promedio de reseñas y piezas mejor valoradas.
- Administración comercial con búsqueda y filtros de membresías, cancelación por curaduría, historial de hasta 250 pagos y exportación CSV. El libro de operaciones se conserva para auditoría.
- Panel de curaduría con contadores, búsqueda, filtros por estado/sala/categoría/cultura, orden alfabético, exportación CSV y operaciones para crear, editar, publicar, ocultar y eliminar salas y fichas. Las fichas administran varias fotos con pie de foto y seleccionan el modelo 3D educativo.
- Administración de cuentas con búsqueda, creación, edición de roles, restablecimiento de contraseña y activación/desactivación. Las cuentas se desactivan en vez de borrarse para conservar reseñas, favoritos y membresías.
- Catálogos editables para culturas y categorías; al renombrar un término, las fichas existentes se actualizan y los términos en uso no se pueden eliminar.
- Carga de fotografías JPG, PNG y WebP de hasta 5 MB desde el panel, además de rutas y enlaces. Los cambios de cuentas, salas, atractivos, catálogos, reseñas, membresías e imágenes quedan registrados en una bitácora con responsable y fecha, exportable a CSV.
- Diseño adaptable a móvil y escritorio.

Las fotografías están identificadas en el pie del sitio y en [`frontend/public/images/PHOTO_CREDITS.md`](frontend/public/images/PHOTO_CREDITS.md), junto con sus autores y licencias Creative Commons. Las escenas tridimensionales son interpretaciones visuales para el recorrido, no reconstrucciones arqueológicas exactas.

## Requisitos

- Node.js 20.9 o posterior.
- PostgreSQL local activo y credenciales para crear la base de datos `museo_peru`.
- Dos terminales para levantar frontend y backend.

## Inicio local

Desde la carpeta raíz del proyecto. Este flujo usa PostgreSQL instalado en el equipo, sin Docker.

1. Copien `backend/.env.example` a `backend/.env` y `frontend/.env.example` a `frontend/.env.local`; configuren `DATABASE_URL` (cadena pooled de Neon) y `DIRECT_URL` (cadena directa de Neon, usada por las migraciones). Con PostgreSQL local usen la misma URL en ambas.
2. Instalen dependencias en las carpetas `backend` y `frontend` con `npm install`.
3. Desde `backend`, ejecuten `npm run prisma:generate` y `npm run prisma:migrate` para aplicar las migraciones del museo, pagos y reseñas.
4. Desde `backend`, ejecuten `npm run prisma:seed` para crear la colección, cuentas de demostración, seis meses de operaciones de prueba y reseñas publicadas.
5. En una terminal, desde `backend`, ejecuten `npm run dev`.
6. En otra terminal, desde `frontend`, ejecuten `npm run dev`.
7. Abran `http://localhost:3000`. La API Express queda disponible en `http://localhost:4000/api`.

Cuenta local para el panel:

- Correo: `curador@museoperu.local`
- Contraseña: `Museo123!`

Cuenta local de visitante para probar la membresía:

- Correo: `visitante@museoperu.local`
- Contraseña: `Museo123!`

La cuenta solo es para demostración local. Cámbienla y creen un secreto JWT fuerte antes de desplegar.

## Rutas principales de la API

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/health` | Público |
| GET | `/api/galleries` | Público |
| GET | `/api/galleries/:slug` | Público |
| GET | `/api/exhibits` | Público; acepta `search`, `region` y `category` |
| GET | `/api/exhibits/:slug` | Público |
| GET | `/api/exhibits/:slug/reviews` | Público; muestra solo reseñas aprobadas |
| POST | `/api/auth/register` | Público |
| POST | `/api/auth/login` | Público |
| GET | `/api/favorites` | Visitante autenticado |
| POST / DELETE | `/api/favorites/:exhibitId` | Visitante autenticado |
| GET | `/api/subscriptions/me` | Visitante autenticado |
| POST | `/api/subscriptions/checkout` | Visitante autenticado; registra un pago de prueba aprobado o rechazado |
| PATCH | `/api/subscriptions/me/cancel` | Visitante autenticado |
| POST | `/api/reviews` | Visitante autenticado; crea o actualiza una reseña pendiente |
| GET | `/api/admin/dashboard` | Administrador |
| GET | `/api/admin/analytics` y `/api/admin/reviews` | Administrador |
| GET | `/api/admin/commerce` | Administrador; membresías y últimos 250 pagos |
| GET / POST | `/api/admin/users` | Administrador; consulta y crea cuentas |
| PUT / DELETE | `/api/admin/users/:id` | Administrador; edita o desactiva una cuenta, conservando su actividad |
| GET / POST | `/api/admin/catalog-terms` | Administrador; consulta y agrega culturas y categorías |
| PUT / DELETE | `/api/admin/catalog-terms/:id` | Administrador; edita o elimina términos que no estén en uso |
| GET | `/api/admin/audit` | Administrador; bitácora de cambios recientes |
| POST | `/api/admin/media` | Administrador; carga JPG, PNG o WebP de hasta 5 MB |
| GET | `/uploads/:filename` | Público; muestra imágenes cargadas para las fichas del museo |
| PATCH | `/api/admin/subscriptions/:id/cancel` | Administrador |
| PATCH / DELETE | `/api/admin/reviews/:id` | Administrador; moderación y eliminación de reseñas |
| POST / PUT / DELETE | `/api/admin/galleries` y `/api/admin/exhibits` | Administrador |
| PATCH | `/api/admin/galleries/:id/publication` y `/api/admin/exhibits/:id/publication` | Administrador; cuerpo `{ "published": true/false }` |

## Despliegue

El frontend, la API y PostgreSQL pueden desplegarse en proveedores distintos. Definan `NEXT_PUBLIC_API_URL` con la URL pública de Express; en el backend definan `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` y `FRONTEND_URL` con el origen público del frontend. Luego apliquen las migraciones con `npm run prisma:deploy` y carguen contenido desde el panel o con el seed si corresponde. Las imágenes subidas se guardan en `backend/uploads`; el servidor de producción debe conservar esa carpeta en un volumen persistente o reemplazar el guardado local por almacenamiento de objetos.

