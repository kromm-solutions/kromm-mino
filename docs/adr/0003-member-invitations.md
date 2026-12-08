# ADR-0003: Invitaciones de miembros

- Estado: Aceptado
- Fecha: 2026-12-03

## Contexto

Los propietarios y administradores solo pueden agregar cuentas ya registradas.
Las personas sin cuenta necesitan un flujo de invitación que no cree una
membresía hasta que la persona demuestre acceso al correo invitado.

## Decisión

- Los propietarios pueden invitar a cualquiera de los roles existentes.
- Los administradores pueden invitar a finanzas, seguridad y residentes. No
  pueden otorgar los roles `owner` o `manager`, igual que en la asignación
  directa de cuentas existentes.
- Una invitación vence siete días después de enviarse. Reenviarla genera un
  token nuevo e invalida el anterior; propietarios y administradores pueden
  revocarla dentro de sus límites de rol.
- El enlace es de un solo uso y queda ligado al correo normalizado invitado. La
  aceptación requiere una sesión cuya cuenta tenga exactamente ese correo.
  Abrir el enlace demuestra acceso al buzón para esta invitación, pero no cambia
  `user.emailVerified` de Better Auth.
- Una cuenta que ya pertenece al condominio no puede aceptar otra invitación.
  Si la membresía anterior fue revocada, se permite crear una invitación nueva.
- Los tokens se generan con aleatoriedad criptográfica y se conserva solo su
  hash. El token se envía en el fragmento URL para evitar que aparezca en las
  solicitudes HTTP, nunca se guarda en la base ni se devuelve en respuestas.
- Una invitación sin proveedor de correo configurado o con entrega fallida no
  concede acceso. El intento y su resultado permanecen auditables y se puede
  reintentar desde Miembros.
- Se conserva el registro de invitación y sus eventos de creación, reenvío,
  aceptación, revocación, vencimiento y entrega fallida.

## Consecuencias

- La aceptación es una operación autenticada y transaccional. Solo esa
  operación crea la membresía activa.
- El correo se entrega mediante el proveedor configurado para el condominio.
- El registro abierto de Better Auth continúa sin otorgar acceso a condominios;
  una cuenta nueva solo recibe la membresía indicada por un token válido.
