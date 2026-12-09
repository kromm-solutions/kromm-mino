# Política de Seguridad de Krommino

## Versiones soportadas

| Versión | Estado |
| --- | --- |
| `master` / `1.0.0-rc.x` | Soportada activamente |

## Reporte de vulnerabilidades

Por favor, **no abras un issue público** para reportar vulnerabilidades de seguridad.

Si detectas una vulnerabilidad en Krommino:

1. Utiliza **GitHub Private Vulnerability Reporting** en el repositorio `kromm-solutions/kromm-mino`, o contacta directamente al equipo mantenedor de **Kromm Solutions** a través de los canales privados de la organización.
2. Incluye pasos para reproducir, impacto estimado y versión/commit afectado.
3. Responderemos con acuse de recibo y evaluación inicial en un plazo máximo de **72 horas**.

## Controles de seguridad implementados

- **Autenticación y sesiones**: Better Auth con almacenamiento en PostgreSQL, contraseñas de `12` a `128` caracteres y `BETTER_AUTH_SECRET` mínimo de 32 caracteres.
- **Autorización y aislamiento multitenant**:
  - Todas las rutas bajo `/api/condominiums/:condominiumId/*` autentican sesión, validan `UUID`, exigen membresía activa (`revokedAt IS NULL`) y aplican control por rol (`owner`, `manager`, `finance`, `security`, `resident`).
  - Las operaciones administrativas globales bajo `/api/platform/*` verifican `isPlatformAdmin` e impiden la autodegradación o eliminación del último administrador de plataforma.
  - Los límites de asientos y las reservas se validan en transacciones serializadas / bloqueadas para evitar condiciones de carrera.
- **Invitaciones y secretos**:
  - Los tokens de invitación se generan con aleatoriedad criptográfica, se transmiten en el fragmento `#token` del enlace y únicamente se persiste su hash SHA-256 ([ADR-0003](docs/adr/0003-member-invitations.md)).
  - Las credenciales de mensajería emplean referencias `secretref://...` resueltas exclusivamente desde variables de entorno en servidor (`KROMMINO_SECRET_*`), sin guardarse en PostgreSQL ni devolverse por HTTP.
- **Cadena de suministro y dependencias**:
  - CI ejecuta `pnpm install --frozen-lockfile` y `pnpm audit --prod --audit-level=moderate` en cada Pull Request.
  - `pnpm-workspace.yaml` fija overrides acotados y lista explícita `allowBuilds`.

## Checklist previo a despliegue en producción

- Configurar `BETTER_AUTH_SECRET` único y de alta entropía (>= 32 bytes).
- Servir detrás de TLS (`HTTPS`) con cookies seguras y cabeceras HTTP en el proxy/edge (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`).
- Restringir acceso a PostgreSQL por red privada y credenciales dedicadas (nunca usar los valores de ejemplo de `.env.example`).
