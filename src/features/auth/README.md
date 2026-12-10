# auth

Autenticación de cuentas y aceptación de invitaciones.

## Uso

- `AuthPage`: pantalla de inicio de sesión y registro (`/iniciar-sesion`).
- `InvitationAcceptPage`: flujo de invitación por enlace firmado (`/invitaciones/aceptar`).

Ambas se consumen desde `routes/` a través de este índice:

```ts
import { AuthPage } from "@/features/auth"
```
