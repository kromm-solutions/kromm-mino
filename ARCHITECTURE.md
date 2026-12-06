# Arquitectura de Krommino

Krommino es una aplicación operativa multitenant para condominios construida como **monolito modular** sobre React, TanStack Start, TypeScript, Tailwind CSS v4 (shadcn/ui + ReUI) y PostgreSQL con Drizzle ORM.

## Capas y fronteras del sistema

1. **Presentación (`src/components/`, `src/routes/`)**
   - Rutas de aplicación bajo `src/routes/_layout/` con verificación de sesión, contexto de condominio y consola de plataforma (`/plataforma`).
   - Primitivos UI reutilizables en `src/components/ui/` (shadcn Base UI) y componentes compuestos en `src/components/reui/` (`frame`, `data-grid`, `gantt`, `kanban`, `filters`, `badge`, `icon-tile`).
   - Clientes HTTP tipados (`*-api.ts`) y controladores por módulo de dominio.

2. **Adaptadores HTTP (`src/routes/api/`)**
   - Endpoints delgados en TanStack Start que autentican sesión (`getSession`), validan parámetros (`UUID`) y cuerpo (`Zod`) y delegan reglas y transacciones a `server/modules/*`.
   - Ver detalles de rutas y permisos en [docs/backend/README.md](docs/backend/README.md).

3. **Monolito modular de backend (`server/modules/`)**
   - Independiente de React y de TanStack Start ([ADR-0001](docs/adr/0001-tanstack-start-server-boundary.md)).
   - Módulos activos: `announcements`, `checklists`, `committees`, `condominiums`, `filial-import`, `invitations`, `messaging`, `parking`, `plans`, `requests`, `reservations`, `system`, `units`.

4. **Persistencia y Workers (`server/db/`, `server/workers/`)**
   - Esquema PostgreSQL y migraciones versionadas en `drizzle/` (`0000`–`0006`).
   - Autenticación y sesiones en PostgreSQL mediante Better Auth ([ADR-0002](docs/adr/0002-postgresql-auth-and-domain-persistence.md)).
   - Procesos independientes de fondo para ciclo de vida de reservas (`worker:reservations`) y despacho de mensajería (`worker:messaging`).

## Decisiones arquitectónicas (ADR)

- [ADR-0001: Límites del backend en TanStack Start](docs/adr/0001-tanstack-start-server-boundary.md)
- [ADR-0002: PostgreSQL y persistencia del backend](docs/adr/0002-postgresql-auth-and-domain-persistence.md)
- [ADR-0003: Invitaciones de miembros](docs/adr/0003-member-invitations.md)
- Vocabulario de dominio compartido en [GLOSSARY.md](GLOSSARY.md).
