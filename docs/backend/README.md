# Backend de Krommmino

El backend del monolito modular vive en la carpeta raíz `server/`. Los módulos y sus reglas están en `server/modules/<módulo>`; PostgreSQL y su esquema, en `server/db`. El backend no importa TanStack Start ni componentes de interfaz. Las rutas HTTP permanecen en `src/routes` como adaptadores; `src/api` aloja helpers pequeños que conocen HTTP.

## Preparar desarrollo local

1. Copia `.env.example` a `.env`.
2. Genera un secreto local de al menos 32 caracteres y reemplaza `BETTER_AUTH_SECRET`:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

3. Inicia PostgreSQL con `pnpm db:start`.
4. Genera una migración cuando cambie el esquema con `pnpm db:generate`.
5. Aplica migraciones con `pnpm db:migrate`.
6. Inicia la aplicación con `pnpm dev`.

La base local usa un volumen Docker para conservar los datos entre reinicios. `pnpm db:stop` detiene el contenedor y conserva ese volumen.

## Autenticación

Better Auth gestiona cuentas de correo y contraseña, sesiones y sus tablas auxiliares. Las contraseñas deben tener entre 12 y 128 caracteres. El registro permite crear una cuenta; después se crea un condominio y su creador obtiene el rol `owner` dentro de una transacción. La ruta HTTP de auth está bajo `/api/auth/*`.

## Endpoints de dominio

Todas las rutas de dominio requieren una sesión. Los errores usan `{ "error": "..." }`; los errores de validación incluyen `issues` de Zod.

| Método   | Ruta                                                   | Acceso              | Resultado                                                                |
| -------- | ------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------ |
| `GET`    | `/api/condominiums`                                    | Cuenta autenticada  | Condominios de la cuenta y su rol                                        |
| `POST`   | `/api/condominiums`                                    | Cuenta autenticada  | Crea condominio y membership `owner`                                     |
| `GET`    | `/api/condominiums/:id/members`                        | `owner` o `manager` | Lista integrantes del condominio                                         |
| `POST`   | `/api/condominiums/:id/members`                        | `owner` o `manager` | Agrega cuentas; solo owner puede asignar rol owner/manager               |
| `DELETE` | `/api/condominiums/:id/members/:membershipId`          | `owner` o `manager` | Revoca el acceso preservando el historial; protege al último propietario |
| `GET`    | `/api/condominiums/:id/units`                          | Integrante          | `owner` y `manager` ven todas; residentes ven las asignadas              |
| `POST`   | `/api/condominiums/:id/units`                          | `owner` o `manager` | Crea una unidad                                                          |
| `GET`    | `/api/condominiums/:id/units/:unitId/members`          | `owner` o `manager` | Lista integrantes de la unidad                                           |
| `POST`   | `/api/condominiums/:id/units/:unitId/members`          | `owner` o `manager` | Asigna un miembro del condominio como propietario, residente o inquilino |
| `PATCH`  | `/api/condominiums/:id/units/:unitId`                  | `owner` o `manager` | Actualiza código, edificio, número, piso, área, coeficiente o estado     |
| `GET`    | `/api/condominiums/:id/requests`                       | Integrante          | Solicitudes del condominio; residentes solo ven las propias              |
| `POST`   | `/api/condominiums/:id/requests`                       | Integrante          | Crea una solicitud; residentes deben indicar una unidad asignada         |
| `GET`    | `/api/condominiums/:id/request-categories`             | Integrante          | Devuelve categorías según rol y visibilidad interna                      |
| `POST`   | `/api/condominiums/:id/request-categories`             | `owner` o `manager` | Crea una categoría responsable                                           |
| `PATCH`  | `/api/condominiums/:id/request-categories/:categoryId` | `owner` o `manager` | Edita o archiva una categoría                                            |
| `GET`    | `/api/condominiums/:id/requests/:requestId`            | Integrante          | Obtiene una solicitud visible para ese miembro                           |
| `GET`    | `/api/condominiums/:id/requests/:requestId/activity`   | Integrante          | Consulta el historial visible de cambios                                 |
| `POST`   | `/api/condominiums/:id/requests/:requestId/comments`   | Autor residente     | Agrega un comentario visible a su propio caso                            |
| `PATCH`  | `/api/condominiums/:id/requests/:requestId`            | `owner` o `manager` | Cambia estado, responsable o agrega nota al historial                    |

Las categorías son datos del condominio con grupo responsable (`administration`, `finance`, `security` o `all`), visibilidad interna y estado activo/archivado. Los estados de caso son `new`, `in_progress`, `resolved` y `closed`. Los perfiles de finanzas y seguridad solo consultan y gestionan casos de sus grupos; los residentes solo ven sus casos de categorías públicas.

Las transiciones de estado están controladas por el servicio. Se registran cambios, asignaciones, notas internas del personal y comentarios públicos del residente; las notas internas y los datos de asignación no aparecen en el historial visible para residentes. El responsable debe ser un miembro activo elegible según el grupo de la categoría.

Las unidades se identifican por edificio y número. Si se omite el edificio, se usa `Principal`. La asignación de un miembro de unidad requiere que esa cuenta ya pertenezca al condominio. La asignación de membership busca una cuenta ya registrada por correo y no envía invitaciones por email todavía.

## Módulos del backend

- **Comunicados** (`/api/condominiums/:id/announcements`): borradores y publicación, con visibilidad para miembros activos y archivado con historial.
- **Reservas** (`/api/condominiums/:id/reservable-spaces`, `/reservations`): espacios, políticas versionadas, horarios, bloques, feriados y flujo de aprobación/cancelación. Se validan cupos, horarios, límites por filial y solapamientos bajo transacción.
- **Estacionamientos** (`/api/condominiums/:id/parking-buildings`, `/parking-spaces`): edificios, espacios operativos, asignación histórica por período y registro de auditoría.
- **Importación de filiales** (`POST /api/condominiums/:id/filial-import/preview`, `/apply`): previsualiza archivos XLSX de hasta 10 MB, valida códigos y datos de unidades, y aplica cambios con token de previsualización firmado y transacción serializable. Solo actualiza unidades existentes; el archivo requiere el identificador estable del condominio.
- **Checklists** (`/api/condominiums/:id/checklists`): plantillas versionadas en borrador, activación de versiones con tareas, inicio de ejecuciones y registro de tareas completas o incidentes con motivo. Cada ejecución conserva una copia de la versión utilizada.
- **Comités** (`/api/condominiums/:id/committees`): vigencia y revocación de integrantes propietarios; permisos administrativos y financieros se conceden por separado.
- **Mensajería** (`/api/condominiums/:id/mail-settings`, `/mailing-lists`, `/message-templates`, `/messages`): configuración, versiones, vista previa de destinatarios, deduplicación, confirmación idempotente y reintento de fallidos.

La mensajería todavía no conecta con un proveedor, por lo que conserva campañas como `provider_unconfigured` y no afirma que un correo se haya enviado o entregado. Las reservas tampoco crean cargos ni envían recordatorios; su expiración y cierre se actualizan al consultar o modificar reservas, sin un proceso programado. Esas funciones requieren integrar proveedores y ejecutar tareas en segundo plano.

Las membresías del condominio y de las unidades conservan registros revocados y períodos de vigencia. Los permisos se vuelven a comprobar en cada operación; la lista de unidades y el acceso a reportes exigen asignaciones vigentes.

## Decisiones actuales

- PostgreSQL con Drizzle ORM; las migraciones versionadas viven en `drizzle/`.
- Better Auth guarda sesiones en PostgreSQL; su handler devuelve las cookies de sesión mediante el adaptador HTTP.
- Los accesos se filtran por membership del usuario. La creación de condominio y el rol de propietario se guardan en la misma transacción.
- La comprobación `/api/health` confirma que el servidor responde; no es una comprobación de PostgreSQL.
