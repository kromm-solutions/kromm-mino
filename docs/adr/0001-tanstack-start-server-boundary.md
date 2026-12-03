# ADR-0001: Límites del backend en TanStack Start

- Estado: Aceptado
- Fecha: 2026-12-02

## Contexto

Krommmino se organizará como un monolito modular en una sola aplicación TanStack Start. La lógica de negocio y persistencia debe ejecutarse sin depender de la interfaz ni del framework web.

## Decisión

- Mantener el backend dentro de `server/`, con módulos de negocio en `server/modules/<módulo>/` e infraestructura compartida en `server/db/`.
- Mantener las rutas TanStack Start bajo `src/routes/` como adaptadores HTTP delgados; traducen solicitudes y respuestas y delegan reglas y persistencia al backend.
- Mantener el código en `server/` libre de dependencias de TanStack Start y de componentes de interfaz.
- La primera implementación de persistencia y autenticación se define en ADR-0002.

## Consecuencias

- Los módulos de dominio pueden invocarse desde más de un transporte sin duplicar reglas.
- Las rutas web pueden cambiar sin mover la lógica de negocio.
- La comprobación inicial de salud indica que el servidor responde; no verifica servicios externos ni la base de datos.
