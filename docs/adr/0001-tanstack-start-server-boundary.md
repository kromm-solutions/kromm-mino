# ADR-0001: Límites del backend en TanStack Start

- Estado: Aceptado
- Fecha: 2026-12-02

## Contexto

Krommmino se organizará como un monolito modular en una sola aplicación TanStack Start. Las rutas HTTP del servidor forman parte del backend y deben poder crecer sin concentrar reglas de negocio en los archivos de rutas.

## Decisión

- Usar rutas de servidor de TanStack Start para endpoints HTTP consumidos fuera de la aplicación.
- Mantener cada endpoint como adaptador delgado que delega al módulo de negocio correspondiente bajo `src/modules/<módulo>/server/`.
- Reservar las funciones de servidor de TanStack para operaciones invocadas desde la propia aplicación.
- Elegir persistencia y autenticación al implementar el primer flujo de negocio que las necesite; esta base no asume una base de datos.

## Consecuencias

- Los endpoints pueden probarse y consumirse con HTTP estándar.
- La lógica del dominio permanece dentro de módulos y no depende del formato de una ruta concreta.
- La comprobación inicial de salud indica que el servidor responde; no verifica servicios externos ni la base de datos.
