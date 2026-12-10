# ADR-0004: Preparación Open Source, Licencia Recomendada y Release Candidate

- Estado: Propuesto (pendiente aprobación humana de licencia y publicación)
- Fecha: 2026-12-06

## Contexto

Krommino opera actualmente como repositorio privado en `kromm-solutions/kromm-mino`. Se requiere dejar el proyecto técnicamente preparado para colaboradores externos, evaluación OpenSSF y programas Open Source sin alterar ni exponer el repositorio antes de la autorización expresa del propietario.

## Recomendación de licencia

- **Licencia principal recomendada: Apache License 2.0 (`Apache-2.0`)**.
  - Concede derechos claros de uso, modificación y distribución comercial/SaaS compatible con la propiedad intelectual de Kromm Solutions.
  - Incluye concesión explícita de patentes y protección frente a litigios sobre contribuciones, además de exigir conservación de avisos (`NOTICE`) ante distribuciones derivadas.
  - Es 100% compatible con el ecosistema de dependencias de Krommino (React, TanStack, Vite, Tailwind, Drizzle, Zod, Better Auth: mayoritariamente MIT/Apache-2.0/ISC).
- **Alternativa simplificada**: `MIT`, si se prioriza máxima simplicidad sin cláusula explícita de patentes.
- **Acción pendiente de humano**: crear `LICENSE` en raíz tras elegir `Apache-2.0` o `MIT` y aprobar el cambio de visibilidad del repositorio.

## Criterios OpenSSF Baseline verificados

- **Secretos e historial**: escaneo estático sin credenciales embebidas; secretos de mensajería aislados en servidor con `secretref://` (`KROMMINO_SECRET_*`) y política en [SECURITY.md](../../SECURITY.md).
- **Cadena de suministro**: `pnpm-lock.yaml` con `--frozen-lockfile`, `pnpm-workspace.yaml` con `allowBuilds` explícito y `pnpm audit --prod --audit-level=moderate` ejecutándose en CI (0 vulnerabilidades conocidas).
- **Puerta de calidad**: `pnpm factory:check` obligatorio en Pull Requests (`prettier --check`, `eslint`, `tsc --noEmit`, `vitest run`, `vite build`).
- **Pendiente para publicación definitiva (`v1.0.0`)**: habilitar protecciones de rama en `master` (requiere repo público o plan GitHub Pro), revisión humana de PRs obligatoria y publicación de releases firmadas cuando se autorice `v1.0.0`.
