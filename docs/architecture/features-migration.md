# Migración a `src/features`

La aplicación organiza cada módulo funcional como un feature independiente. Las rutas solo importan la API pública de cada feature desde su `index.ts`.

## Módulos migrados

| Feature | Componentes | Hooks | Servicios | Tipos/lib |
| --- | --- | --- | --- | --- |
| auth | ✓ | — | ✓ | ✓ |
| dashboard | ✓ | — | — | — |
| checklists | ✓ | ✓ | ✓ | ✓ |
| comites | ✓ | — | ✓ | ✓ |
| comunicados | ✓ | — | ✓ | ✓ |
| estacionamientos | ✓ | — | ✓ | — |
| filiales | ✓ | — | ✓ | — |
| mensajeria | ✓ | ✓ | ✓ | ✓ |
| miembros | ✓ | ✓ | ✓ | ✓ |
| plataforma | ✓ | — | ✓ | — |
| reservas | ✓ | ✓ | ✓ | ✓ |
| settings | ✓ | — | — | — |
| solicitudes | ✓ | ✓ | ✓ | ✓ |

## Verificación

- Las rutas consumen la API pública del feature.
- No quedan imports `@/components/<feature>` para los módulos migrados.
- `pnpm factory:check` pasa Prettier, ESLint, TypeScript, tests y build.
- Los cambios de comportamiento deben mantenerse fuera de esta migración de ubicación.
