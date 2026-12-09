# Krommino

Condominium operations app built with React, TanStack Start, Vite, TypeScript, shadcn/ui, PostgreSQL, and a modular-monolith backend in `server/`.

## Local development

Prerequisites: Node.js 24, pnpm 12.26.0, and Docker (or local PostgreSQL) for the database.

1. Install dependencies with `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env` and set a local `BETTER_AUTH_SECRET` of at least 32 characters.
3. Start PostgreSQL with `pnpm db:start`, then apply migrations with `pnpm db:migrate`.
4. Optional: set `FIRST_USER_NAME`, `FIRST_USER_EMAIL` and `FIRST_USER_PASSWORD` in `.env` and run `pnpm db:seed` to create the first account. The seed does nothing once that email exists.
5. Start the app with `pnpm dev`.

Run `pnpm factory:check` before handing off a code change. It runs formatting (`pnpm check`), lint (`pnpm lint`), TypeScript (`pnpm typecheck`), automated domain tests (`pnpm test`), and the production build (`pnpm build`). Pull requests run the same gate in GitHub Actions alongside a PostgreSQL migration and seed verification job.

## Production checks and background workers

- Health checks: `GET /api/health` (liveness) and `GET /api/health?check=db` (PostgreSQL readiness).
- Background workers: `pnpm worker:reservations` and `pnpm worker:messaging`.
- Container build: see [Dockerfile](Dockerfile) for reproducible multi-stage builds.

## Project documentation

- Architecture & domain: [ARCHITECTURE.md](ARCHITECTURE.md), [GLOSSARY.md](GLOSSARY.md), and [docs/adr/](docs/adr/).
- Governance & release plan: [ROADMAP.md](ROADMAP.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [CHANGELOG.md](CHANGELOG.md).

## AI-assisted workflow

Use GitHub Issues for intake and follow `docs/agents/software-factory.md` for task readiness, isolation, review, and learning. Keep tasks small and verifiable; agents prepare changes for human review and do not merge or deploy them.

## UI components

Add shadcn/ui components with `pnpm dlx shadcn@latest add <component>`. Keep application UI in `src/components/` and reusable shadcn primitives in `src/components/ui/`.
