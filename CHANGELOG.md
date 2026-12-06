# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico.

## [1.0.0-rc.1] - 2026-12-06

### Added

- **Plataforma multitenant y asientos**: esquemas PostgreSQL (`0002`–`0006`), módulo `plans` con control transaccional de asientos (`activeMembers + activeInvitations`), consola administrativa `/plataforma` y barra de uso en configuración/miembros.
- **Módulos operativos completos**: solicitudes (categorías, notas internas/públicas y tablero Kanban con validación de transiciones), reservas (espacios, políticas, horarios, feriados y cronograma Gantt en español), estacionamientos, checklists versionados, comités, comunicados, mensajería multicanal e importación masiva XLSX de filiales.
- **Invitaciones seguras** ([ADR-0003](docs/adr/0003-member-invitations.md)): ciclo con tokens hasheados SHA-256, expiración, reenvío/revocación y aceptación autenticada.
- **Componentes UI avanzados (`@reui` + Base UI)**: integración de `@reui/gantt`, `@reui/kanban`, `@reui/filters`, `@reui/frame` y `@reui/data-grid` con localización al español.
- **Testing y CI**: suite `vitest` (`plans`, `reservations`, `filial-import`, `condominiums/access`, `reui-filters-es`, `security-audit`), puerta `pnpm factory:check` unificada y auditoría de dependencias en GitHub Actions.
- **Gobernanza Open Source**: `ARCHITECTURE.md`, `ROADMAP.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md` y plantillas de issues.

### Security

- Overrides acotados en `pnpm-workspace.yaml` para eliminar vulnerabilidades moderadas transitivas en `exceljs` (`uuid >=11.1.1`, `glob >=14.0.7`), verificados con `pnpm audit --prod --audit-level=moderate` (0 hallazgos).
- Tests estáticos automatizados que garantizan sesión obligatoria, validación UUID por condominio y aislamiento del monolito `server/`.

### Fixed

- Corrección en esquemas Zod v4 para recortar y normalizar correos antes de validar formato (`z.string().trim().toLowerCase().pipe(z.email())`).
- Correcciones de layout responsive y accesibilidad (`flex`/`gap` en lugar de `space-y-*`, sustitución de `w-screen`/`100vw`, `overflow-x: clip` y `prefers-reduced-motion`).
