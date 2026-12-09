# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico.

## [1.0.0-rc.1] - 2026-12-06

### Added

- **Plataforma multitenant y asientos**: esquemas PostgreSQL (`0002`–`0006`), módulo `plans` con control transaccional de asientos (`activeMembers + activeInvitations`), consola administrativa `/plataforma` y barra de uso en configuración/miembros.
- **Navegación y centro de mando personalizable**: buscador global con `CommandDialog` (`Ctrl+K`), grupos colapsables y contadores operativos en vivo en `AppSidebar`, panel principal de ancho completo con gráficos interactivos Recharts, calendario/timeline de reservas y cajón lateral (`Sheet`) de personalización persistido por navegador.
- **Módulos operativos completos**: solicitudes (categorías, notas internas/públicas, cajón lateral de detalle y tablero Kanban con validación de transiciones), reservas (espacios, políticas, horarios, feriados, vista lista, cronograma Gantt y vista `EventCalendar` semanal/mensual en español), estacionamientos, checklists versionados, comités, comunicados, mensajería multicanal con `Stepper` guiado e importación masiva XLSX de filiales.
- **Invitaciones seguras** ([ADR-0003](docs/adr/0003-member-invitations.md)): ciclo con tokens hasheados SHA-256, expiración, reenvío/revocación y aceptación autenticada.
- **Componentes UI avanzados (`@reui` + Base UI)**: integración de `@reui/gantt`, `@reui/kanban`, `@reui/filters`, `@reui/frame`, `@reui/event-calendar`, `@reui/stepper` y `@reui/data-grid` en Filiales e Invitaciones con localización al español.
- **Testing y CI**: suite `vitest` con cobertura en todos los módulos (`announcements`, `checklists`, `committees`, `condominiums/access`, `filial-import`, `invitations`, `messaging`, `parking`, `plans`, `requests`, `reservations`, `system`, `units` y `reui-filters-es`), pruebas de integración contra PostgreSQL (`pnpm test:integration`), verificación E2E headless en navegador (`pnpm test:e2e`), puerta `pnpm factory:check` unificada, Dependabot y validación en GitHub Actions.
- **Operación y observabilidad**: endpoints de salud `GET /api/health` y readiness `GET /api/health?check=db`, `Dockerfile` reproducible y panel unificado con `<KpiStrip>` compartido y cabeceras limpias sin contenedores redundantes.
- **Gobernanza Open Source**: `ARCHITECTURE.md`, `ROADMAP.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md` y plantillas de issues.

### Security

- Overrides acotados en `pnpm-workspace.yaml` para eliminar vulnerabilidades transitivas en `exceljs` (`uuid >=11.1.1`, `glob >=14.0.7`, `unzipper >=0.12.4` / `GHSA-2756-j7rr-9464`), verificados con `pnpm audit --prod --audit-level=moderate` (0 hallazgos).
- Tests estáticos automatizados que garantizan sesión obligatoria, validación UUID por condominio y aislamiento del monolito `server/`.

### Fixed

- Corrección en esquemas Zod v4 para recortar y normalizar correos antes de validar formato (`z.string().trim().toLowerCase().pipe(z.email())`).
- Correcciones de layout responsive y accesibilidad (`flex`/`gap` en lugar de `space-y-*`, sustitución de `w-screen`/`100vw`, `overflow-x: clip` y `prefers-reduced-motion`).
