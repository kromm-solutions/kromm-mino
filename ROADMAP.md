# Roadmap de Krommino

El seguimiento operativo de tareas vive en [GitHub Issues y Milestones](https://github.com/kromm-solutions/kromm-mino/milestones). Este documento resume los hitos de producto.

## Milestone 1 — `v0.1.0-alpha`: Estabilización, Quality Gate y Tests Core

- Consolidación de módulos de dominio, migraciones `0002`–`0006`, invitaciones (#1), planes/asientos y consola `/plataforma` (#5).
- Puerta de calidad completa (`pnpm factory:check`: Prettier, ESLint, TypeScript, Vitest y Build) sincronizada con CI (#3).
- Suite inicial de pruebas automatizadas con `vitest` cubriendo lógica crítica y esquemas (#4).

## Milestone 2 — `v0.2.0-beta`: Auditoría Técnica, Seguridad y Cohesión UI/UX

- Auditoría RBAC de endpoints API, mitigación de dependencias transitivas con cero vulnerabilidades en producción y [SECURITY.md](SECURITY.md) (#6).
- Auditoría estática de accesibilidad/layout responsive y validación en vivo pendiente con Chrome DevTools en escritorios `1280px` y móvil `390px` (#7).

## Milestone 3 — `v1.0.0-rc.1`: Preparación Open Source y Release Candidate

- Documentación completa de arquitectura, contribución, changelog, plantillas de issues y checklist OpenSSF (#8).
- Evaluación y aprobación humana de licencia pública antes de abrir visibilidad del repositorio.

## Horizonte Post-1.0

- Pruebas E2E en CI contra PostgreSQL efímero (Playwright + flujos completos de reserva, invitaciones y consola plataforma).
- Gestión documental y repositorio de actas de asamblea/comités.
- Estado de cuenta de cuotas de condominio y pasarelas/conciliación contable según prioridad comercial.
