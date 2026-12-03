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

| Método  | Ruta                                          | Acceso              | Resultado                                                                                        |
| ------- | --------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------ |
| `GET`   | `/api/condominiums`                           | Cuenta autenticada  | Condominios de la cuenta y su rol                                                                |
| `POST`  | `/api/condominiums`                           | Cuenta autenticada  | Crea condominio y membership `owner`                                                             |
| `GET`   | `/api/condominiums/:id/members`               | `owner` o `manager` | Lista integrantes del condominio                                                                 |
| `POST`  | `/api/condominiums/:id/members`               | `owner` o `manager` | Agrega una cuenta existente como `manager` o `resident`; managers solo pueden agregar residentes |
| `GET`   | `/api/condominiums/:id/units`                 | Integrante          | `owner` y `manager` ven todas; residentes ven las asignadas                                      |
| `POST`  | `/api/condominiums/:id/units`                 | `owner` o `manager` | Crea una unidad                                                                                  |
| `GET`   | `/api/condominiums/:id/units/:unitId/members` | `owner` o `manager` | Lista integrantes de la unidad                                                                   |
| `POST`  | `/api/condominiums/:id/units/:unitId/members` | `owner` o `manager` | Asigna un miembro del condominio como propietario, residente o inquilino                         |
| `GET`   | `/api/condominiums/:id/requests`              | Integrante          | Solicitudes del condominio; residentes solo ven las propias                                      |
| `POST`  | `/api/condominiums/:id/requests`              | Integrante          | Crea una solicitud; residentes deben indicar una unidad asignada                                 |
| `PATCH` | `/api/condominiums/:id/requests/:requestId`   | `owner` o `manager` | Cambia el estado de una solicitud                                                                |

Las categorías admitidas son `maintenance`, `security`, `cleaning`, `common_area` y `other`. Los estados son `new`, `in_progress`, `resolved` y `closed`.

Las unidades se identifican por edificio y número. Si se omite el edificio, se usa `Principal`. La asignación de un miembro de unidad requiere que esa cuenta ya pertenezca al condominio. La asignación de membership busca una cuenta ya registrada por correo y no envía invitaciones por email todavía.

## Decisiones actuales

- PostgreSQL con Drizzle ORM; las migraciones versionadas viven en `drizzle/`.
- Better Auth guarda sesiones en PostgreSQL; su handler devuelve las cookies de sesión mediante el adaptador HTTP.
- Los accesos se filtran por membership del usuario. La creación de condominio y el rol de propietario se guardan en la misma transacción.
- La comprobación `/api/health` confirma que el servidor responde; no es una comprobación de PostgreSQL.
