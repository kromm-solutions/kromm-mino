# ADR-0002: PostgreSQL y persistencia del backend

- Estado: Aceptado
- Fecha: 2026-12-02

## Contexto

Krommmino necesita cuentas, sesiones y datos compartidos entre miembros de condominios. La persistencia debe soportar relaciones y límites entre condominios desde el primer flujo de negocio.

## Decisión

- Usar PostgreSQL para persistencia y Drizzle ORM para esquemas, consultas y migraciones.
- Usar Better Auth con adaptador Drizzle para cuentas y sesiones por correo y contraseña. Su handler HTTP se conecta desde la capa de rutas de la aplicación.
- Guardar reglas y consultas en módulos bajo `server/modules`; mantener las rutas TanStack Start como adaptadores HTTP fuera de `server/`.
- Exigir membership para acceder a recursos de un condominio. El rol `owner` se asigna al creador; `owner` y `manager` pueden cambiar estados de solicitudes.
- Separar membership de condominio y asignación a unidad. Los residentes consultan solo unidades asignadas y deben reportar solicitudes para una unidad asignada.
- Usar roles de membership `owner`, `manager`, `finance`, `security` y `resident`; las categorías de casos asignan grupos responsables y limitan los casos de cada perfil.
- Conservar membresías revocadas en el historial. Solo se evalúan memberships activas; no se permite revocar al último propietario del condominio.

## Consecuencias

- El desarrollo local requiere Docker con PostgreSQL y variables `DATABASE_URL`, `BETTER_AUTH_URL` y `BETTER_AUTH_SECRET`.
- El registro abierto permite crear una cuenta; la cuenta no obtiene acceso a un condominio hasta crearlo o recibir una membership.
- Los propietarios y administradores pueden agregar cuentas registradas; para cuentas nuevas se usa el ciclo de invitación definido en [ADR-0003](./0003-member-invitations.md). El proveedor de correo ya admite SMTP y APIs para campañas e invitaciones.
- Residentes solo consultan sus propias solicitudes; propietarios y administradores consultan las solicitudes del condominio.
- La unidad de una solicitud puede quedar vacía al eliminarse la unidad, conservando el historial del caso.
- Las migraciones deben generarse y aplicarse con los scripts de Drizzle antes de usar los endpoints de dominio.
