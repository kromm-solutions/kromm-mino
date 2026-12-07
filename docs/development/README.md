# Guía de desarrollo

Consulta [README.md](../../README.md) para los pasos de arranque inicial y [CONTRIBUTING.md](../../CONTRIBUTING.md) para el flujo de Pull Requests.

## Flujos diarios de verificación

| Comando | Alcance | Cuándo ejecutarlo |
| --- | --- | --- |
| `pnpm dev` | Servidor de desarrollo en `localhost:3000` | Desarrollo interactivo |
| `pnpm db:migrate` | Aplica migraciones Drizzle en PostgreSQL | Al clonar o agregar esquemas |
| `pnpm db:seed` | Crea usuario base y datos iniciales idempotentes | Entorno limpio local / CI |
| `pnpm test` | Suite unitaria y de seguridad estática (`vitest`) | Después de cada cambio |
| `pnpm test:integration` | Suite real contra PostgreSQL (`vitest.integration.config.ts`) | Cambios en `server/modules/*` o `drizzle/` |
| `pnpm test:e2e` | Verificación E2E headless (Chrome CDP, rutas, responsive, salud DB) | Cambios de interfaz, navegación o autenticación |
| `pnpm factory:check` | Prettier + ESLint + TypeScript + tests + build SSR/cliente | Obligatorio antes de entregar cambios |

## Workers en segundo plano

- `pnpm worker:reservations`: transiciones programadas de estado en reservas.
- `pnpm worker:messaging`: despacho periódico de campañas de correo confirmadas usando `secretref://` resueltos vía `KROMMINO_SECRET_*`.
