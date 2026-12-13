# AGENTS.md

## Agent skills

### Issue tracker

Issues live as GitHub issues in `kromm-solutions/kromm-mino`, operated with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage labels, each label string equal to its role name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Base UI

For frontend work under `src/`, follow `.agents/skills/base-ui/SKILL.md`. This is the project guide for the installed `@base-ui/react` primitives, their shadcn wrappers, ReUI, and the design system. The separate `.agents/skills/ui-sdk/SKILL.md` covers `@ui-sdk/*` and does not apply to Base UI unless a task explicitly uses that library.

## AI software factory

Follow `docs/agents/software-factory.md` for issue readiness, isolated task work, verification, and human handoff. Run `pnpm factory:check` before handing off code changes. Agents may prepare branches and pull requests; a human owns merge and deployment decisions.

## Reglas de trabajo para Krommino

Estas reglas aplican al frontend en `src/`. No toques `server/modules/` salvo que un issue lo pida explícitamente. Usa siempre `pnpm`.

### 1. Flujo GitHub

#### Issue primero

- Antes de tocar código, busca si existe un issue (`gh issue list --search "..."`); si no, créalo con `gh issue create`.
- Debe tener: título claro, descripción, criterios de aceptación en checklist y labels.
- Usa los labels existentes: `bug`, `enhancement`, `documentation`, `architecture`, `ui-ux`, `testing`, `ci-cd`, `security`, `priority:high`, `priority:medium`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`. No crees labels que dupliquen estos.
- Crea un label `feature:<nombre>` por cada módulo (ver sección 3) y aplícalo a sus issues y PRs.

#### Ramas

- Parte siempre de la rama principal actualizada.
- Nombre: `<tipo>/<numero-issue>-<descripcion-corta>`, ej. `refactor/57-move-reservas-feature`.
- Nunca hagas commit directo en la rama principal.

#### Commits

- Conventional Commits con el módulo como scope: `feat(reservas): ...`, `refactor(miembros): ...`, `chore(ui): ...`.
- Commits pequeños y atómicos. Referencia el issue en el cuerpo: `Refs #57`.

#### Pull Request

- `gh pr create` hacia la rama principal. Título en Conventional Commit.
- Cuerpo: qué cambió y por qué, áreas tocadas, cómo probarlo y `Closes #<numero>`.
- Copia labels y milestone del issue.
- Un PR toca un solo módulo.

#### Verificación y merge

- Antes de abrir el PR corre `pnpm factory:check`; si falla, corrige antes de seguir.
- Espera a que pase el CI (`gh pr checks`).
- Pide confirmación al mantenedor antes de mergear. Luego `gh pr merge --squash --delete-branch` y verifica que el issue se cerró.

#### Metadata

- Si encuentras un problema fuera del alcance, no lo arregles: abre un issue con `needs-triage` y sigue.
- Si cambia el alcance, actualiza el issue. Comenta en el issue las decisiones relevantes.

### 2. Estructura (patrón shadcn)

La fuente de verdad son los aliases de `components.json`:

- `components` → `@/components`
- `ui` → `@/components/ui`
- `lib` → `@/lib`
- `utils` → `@/lib/utils`
- `hooks` → `@/hooks`

Importa siempre con `@/`, nunca con `../../../`.

#### Global (`src/`)

```text
src/
  components/
    ui/          solo primitivos instalados con el CLI de shadcn. No escribas componentes propios aquí.
    reui/        componentes del registry @reui. Se quedan aquí, no se mueven.
    app-shell/   shell global de la app. Se queda aquí.
    *.tsx        componentes compartidos (page-header, page-layout, detail-sheet, etc.)
  hooks/         hooks compartidos (use-*.ts)
  lib/           utils.ts y helpers compartidos
  services/      clientes HTTP y acceso a API compartido
  types/         tipos compartidos
  features/      un módulo por carpeta
  routes/        rutas de TanStack Router. No se mueven; solo componen features, sin lógica propia.
```

- No edites `routeTree.gen.ts` a mano.

#### Cada feature (espejo del global)

```text
src/features/<feature>/
  components/   componentes del feature, compuestos con @/components/ui y @/components/reui
  hooks/        use-*.ts del feature
  lib/          utils, constantes y lógica pura del feature
  services/     llamadas a API del feature (*-api.ts)
  types/        tipos del feature
  index.ts      API pública del feature
  README.md     qué hace y cómo se usa
```

- Crea solo las carpetas necesarias. Nada de carpetas vacías.

#### Nombres

- Archivos en `kebab-case`. Hooks con prefijo `use-`. Named exports, no default exports (excepto donde TanStack Router lo exija en `routes/`).
- Estilos con Tailwind, `cn()` de `@/lib/utils` y `cva` para variantes.

#### Límites

- Un feature solo importa de otro vía su `index.ts`.
- Si algo lo usan dos o más features, va a la carpeta global correspondiente, en su propio issue y PR.
- No modifiques `components/ui/` para un caso de un solo feature: envuélvelo dentro del feature. Cambios globales a `ui/` requieren issue con label `ui-ux`.
- Antes de crear un componente, revisa si ya existe en shadcn o en `@reui` e instálalo con `pnpm dlx shadcn add`. Instalar componentes va en su propio PR (`chore(ui): add <nombre>`).

### 3. Migración de la estructura actual

Módulos: `auth`, `checklists`, `comites`, `comunicados`, `dashboard`, `estacionamientos`, `filiales`, `mensajeria`, `miembros`, `plataforma`, `reservas`, `settings`, `solicitudes`.

- Crea un issue épico `"Migrar módulos a src/features"` con label `architecture` y un checklist con un sub-issue por módulo (labels `architecture` + `feature:<nombre>`).
- Migra un módulo por PR, empezando por el más pequeño. Espera confirmación de merge antes de empezar el siguiente.
- Mueve con `git mv` para conservar historial.
- Al mover, reparte los archivos así: `*.tsx` → `components/`, `use-*.ts` → `hooks/`, `*-api.ts` → `services/`, `*-model.ts` → `types/` si solo tiene tipos o `lib/` si tiene lógica.
- Elimina las carpetas vacías `components/reservas/dialogs/` y `components/reservas/forms/` en el PR de `reservas`.
- Es un refactor de ubicación: no cambies comportamiento, estilos ni lógica. Solo rutas e imports.

#### Casos sueltos (cada uno en su propio issue y PR)

- `src/api/` → mover a `src/services/`.
- `src/lib/members.hook.ts`, `members.service.ts`, `members.types.ts` → a `features/miembros/` (renombrando el hook a `use-members.ts`) si solo los usa `miembros`; si los usan otros módulos, a `hooks/`, `services/` y `types/` globales.
- `src/lib/highlighter.tsx` → a `src/components/` si renderiza JSX.

### 4. Reglas generales

- Haz solo lo que pide el issue: sin funciones extra ni refactors no pedidos.
- Trabaja sobre el código existente; no reescribas archivos desde cero.
- No unas ni separes componentes salvo que el issue lo pida.
- Si algo es ambiguo, pregunta al mantenedor antes de crear el issue.
