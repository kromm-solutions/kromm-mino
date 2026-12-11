# Krommino — metadatos, arquitectura y operación

> Documento operativo de referencia. Actualizarlo solo cuando cambien la arquitectura, el flujo Git o la configuración base.

## Identidad y checkout

- Repositorio: `kromm-solutions/kromm-mino`
- Checkout principal: `C:\\Users\\velez\\projects\\kromm-solutions\\krommino`
- Rama de trabajo: `development`
- Rama estable: `master`
- No validar la UI desde worktrees alternos sin confirmar su ruta.

## Flujo de ramas

```text
master                         estable
  └── development              integración
        ├── feature/<issue>-<descripcion>
        ├── refactor/<issue>-<descripcion>
        └── fix/<issue>-<descripcion>
```

1. Partir de `development` para trabajo nuevo.
2. Un issue por cambio funcional o refactor.
3. Usar Conventional Commits con scope del módulo.
4. Abrir PR hacia `development`.
5. Integrar `development` en `master` mediante un PR de release.
6. El merge y el despliegue requieren confirmación del mantenedor.

## Comandos canónicos

```powershell
cd C:\\Users\\velez\\projects\\kromm-solutions\\krommino
git switch development
pnpm install --frozen-lockfile
pnpm dev
```

Preview: `http://localhost:3000`.

```powershell
pnpm factory:check
pnpm db:start
pnpm db:migrate
pnpm db:seed
pnpm db:stop
```

## Arquitectura frontend

```text
src/
  components/ui/          primitivos shadcn instalados por CLI
  components/reui/        componentes del registry ReUI
  components/app-shell/   shell global
  hooks/                  hooks compartidos
  lib/                    utilidades compartidas
  services/               servicios HTTP compartidos
  types/                  tipos compartidos
  features/<modulo>/      límite de cada módulo
  routes/                 composición de rutas TanStack
```

Cada feature debe conservar, cuando aplique: `components/`, `hooks/`, `lib/`, `services/`, `types/`, `index.ts` y `README.md`.

## Features migradas

`auth`, `checklists`, `comites`, `comunicados`, `dashboard`, `estacionamientos`, `filiales`, `mensajeria`, `miembros`, `plataforma`, `reservas`, `settings` y `solicitudes`.

Todas tienen `src/features/<modulo>/index.ts`.

## Aliases y UI

La fuente de verdad es `components.json`:

- `@/components` → `src/components`
- `@/components/ui` → `src/components/ui`
- `@/lib` → `src/lib`
- `@/hooks` → `src/hooks`
- `@/features` → `src/features`

No crear componentes propios en `components/ui/`; instalar primitivos con `pnpm dlx shadcn add`.

## Configuración fija

- Node: `.nvmrc` = `24`
- Package manager: `pnpm@12.26.0`
- Dev server: Vite en `localhost:3000`
- Base local: PostgreSQL `localhost:5432/krommino`
- Variables: `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` y `FIRST_USER_*`.
- Nunca guardar credenciales reales en `.env.example`, documentos o commits.

## Estado de GitHub

- PR consolidado: [#47](https://github.com/kromm-solutions/kromm-mino/pull/47)
- PR #47: draft, rama `refactor/25-features-migration`, Quality Gate #73 verde.
- Rama remota `development`: publicada y apuntando a `becb130`.
- Issue arquitectónico: [#62](https://github.com/kromm-solutions/kromm-mino/issues/62).
- Permiso comprobado para `scriptvg`: `admin`.

## Confirmaciones de GitHub

El conector de GitHub tiene permiso suficiente para leer y escribir el repositorio; el permiso comprobado es `admin`. Aun así, las acciones externas relevantes (push, PR, merge y cambios públicos) pueden requerir confirmación explícita por política del entorno.

El error `CONNECT tunnel 407` de `git push` era del proxy de red local, no de permisos de GitHub. Cuando el conector soporte la operación, se debe preferir al CLI. No se deben desactivar controles de seguridad ni compartir tokens para evitarlos.

## Checklist de entrega

- [ ] Checkout y puerto corresponden a esta ficha.
- [ ] No se tocaron cambios ajenos.
- [ ] `pnpm factory:check` pasa.
- [ ] Preview probado desde `localhost:3000`.
- [ ] PR apunta a la rama correcta y enlaza su issue.
- [ ] Revisión humana y merge confirmados.

## Pendientes conocidos

- Separar y cerrar los PRs de migración por módulo.
- Resolver [#62](https://github.com/kromm-solutions/kromm-mino/issues/62): mover infraestructura compartida de `src/api` a `src/services` sin tocar `server/modules/`.
- Modernizar la auditoría después de estabilizar `development`.

