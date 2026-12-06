# Evaluación OpenSSF y Programas Open Source Compatibles

Evaluación técnica de preparación para publicación y candidaturas Open Source dentro de **Kromm Solutions**, alineada con [ADR-0004](../adr/0004-licensing-and-open-source-readiness.md) y [SECURITY.md](../../SECURITY.md).

## 1. Matriz OpenSSF Best Practices (Baseline / Passing)

| Criterio | Estado | Evidencia en el repositorio |
| --- | --- | --- |
| Documentación de arquitectura y contribución | Cumple | [ARCHITECTURE.md](../../ARCHITECTURE.md), [CONTRIBUTING.md](../../CONTRIBUTING.md), [README.md](../../README.md) |
| Política de seguridad y canal privado de reporte | Cumple | [SECURITY.md](../../SECURITY.md) (SLA 72h + GitHub Private Vulnerability Reporting) |
| Puerta automatizada de calidad y build reproducible | Cumple | `pnpm factory:check`, [quality.yml](../../.github/workflows/quality.yml), [Dockerfile](../../Dockerfile) |
| Pruebas automatizadas unitarias e integración real en BD | Cumple | 16 archivos `*.test.ts` (41 tests) + `postgres-domain.integration.ts` ejecutados en CI |
| Escaneo de vulnerabilidades y dependencias fijadas | Cumple | `pnpm install --frozen-lockfile`, `pnpm audit --prod --audit-level=moderate` (0 hallazgos), [dependabot.yml](../../.github/dependabot.yml) |
| Cabeceras HTTP de seguridad en servidor | Cumple | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security` ([security-headers.ts](../../server/modules/system/security-headers.ts)) |
| Archivo `LICENSE` en raíz | Pendiente decisión humana | Recomendada `Apache-2.0` (o `MIT`) en ADR-0004; requiere autorización explícita antes de crear `LICENSE` |
| Repositorio público, branch protection y releases firmadas | Pendiente decisión humana | Requiere aprobación explícita de Kromm Solutions antes de abrir visibilidad y publicar `v1.0.0` |

## 2. Auditoría de licencias de producción

Inspección ejecutada con `pnpm licenses list --prod --json`:

- Ecosistema principal en licencias permisivas (`MIT`: 529, `ISC`: 33, `Apache-2.0`: 9, `BSD-3-Clause`: 9, `BlueOak-1.0.0`: 8, `BSD-2-Clause`: 4, `Unlicense`: 3).
- Paquete `lightningcss` bajo `MPL-2.0` (copyleft débil a nivel archivo, compatible con `Apache-2.0` y `MIT`).
- 1 paquete transitivo sin metadato SPDX (`buffers@0.1.1` vía `exceljs/unzipper`, código heredado permisivo de la era Node 0.x).
- **Cero** dependencias de producción exclusivas `GPL`/`AGPL` que contaminen una publicación bajo `Apache-2.0` o `MIT`.

## 3. Programas Open Source compatibles para Krommino

1. **GitHub Sponsors / GitHub Open Source Grants**: ideal una vez el repositorio pase a público bajo `Apache-2.0` para sostener el mantenimiento comunitario.
2. **Vercel Open Source Program / Cloudflare Project Alexandria**: compatibles al desplegar una aplicación web OSS moderna orientada a comunidades e infraestructura cívica/residencial.
3. **NLnet (NGI Zero Commons Fund)** y **Digital Public Goods / GovTech LATAM**: aplicables en caso de orientar un módulo cívico/cooperativo abierto para juntas vecinales y administraciones sin fines de lucro.
4. **Google Open Source Peer Bonus / OpenSSF Best Practices Badge**: registro directo tras publicar `LICENSE` y habilitar visibilidad pública para obtener insignia verificada de seguridad.
