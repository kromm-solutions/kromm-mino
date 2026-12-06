# Krommino AI software factory

## Goal

Move small, clearly specified work from a GitHub issue to a reviewable pull request with repeatable checks. Automate verification first; keep product decisions, merges, and deployments with a person.

This adopts the staged approach from [How to Build an AI Software Factory](https://www.agentastic.dev/blog/how-to-build-an-ai-software-factory): start with one manual, low-risk lane, make its finish line observable, then expand after the workflow is reliable.

## Current line

| Station | Krommino mechanism | Owner |
| --- | --- | --- |
| Intake | GitHub Issues using the Factory task form | Reporter and maintainer |
| Triage | Canonical labels from `docs/agents/triage-labels.md` | Maintainer |
| Plan | Acceptance criteria, scope, and verification written in the issue | Task driver |
| Build | One issue per branch and isolated checkout; concurrent work must not edit the same files | Coding agent |
| Check | `pnpm factory:check` locally and the GitHub Actions Quality gate on every pull request | Builder and CI |
| Review | Small pull request with issue link and evidence | A person who did not author the change |
| Ship | Human-approved merge and deployment process | Maintainer |
| Learn | Update instructions, checks, or domain docs when a failure exposes a repeatable gap | Maintainer |

## What can enter the agent lane

Start with low-risk tasks whose acceptance criteria can be checked in a short review:

- Documentation drift and focused code cleanup.
- Reproducible lint, formatting, or type errors.
- Small isolated behavior changes with an existing verification path.

Keep architecture decisions, authentication or authorization behavior, security-sensitive work, database migrations, broad UI redesigns, production incidents, and tasks with unclear acceptance criteria in the human lane until a maintainer narrows them. Do not mark a task `ready-for-agent` just to get an agent to discover its requirements.

## Operating procedure

1. Create an issue with the Factory task form and label it `needs-triage`.
2. A maintainer checks scope, risk, dependencies, acceptance criteria, and verification. Use `needs-info` for missing details, `ready-for-agent` for eligible work, or `ready-for-human` when implementation needs human judgment. The meaning of these labels is defined in `docs/agents/triage-labels.md`.
3. The driver claims one ready issue and works on its own branch. Use a separate worktree for concurrent tasks when isolation is needed. Do not copy `.env` files or production data into agent workspaces.
4. Keep the change focused on one issue. If independent outcomes appear, split them into separate issues before implementation.
5. Run `pnpm factory:check`. For UI changes, inspect the rendered result at the affected viewport sizes and include screenshots or Playwright evidence in the pull request.
6. Open a pull request with the issue link, acceptance criteria, verification results, risks, and any manual steps. CI must pass before review.
7. A person reviews the diff and decides whether to merge. Agents do not merge, deploy, or change repository protections.
8. If a task fails repeatedly for the same reason, fix the repository instructions or checks so the next run does not repeat it.

## Quality gate

`pnpm factory:check` runs, in order:

1. `pnpm check` — Prettier check.
2. `pnpm lint` — ESLint.
3. `pnpm typecheck` — TypeScript without emitting files.
4. `pnpm build` — production build.

GitHub Actions runs the same command with Node and pnpm versions pinned by `.nvmrc` and `package.json`. CI supplies a throwaway auth secret and database URL only to build the server bundle; it does not connect to PostgreSQL or use production credentials.

There is not yet a test suite or unattended agent intake in this repository. Add those only when a stable task category and a reliable test path exist. Do not have a workflow automatically assign issues, merge pull requests, or deploy.

## Measuring whether it helps

Review these at the end of the first ten agent-ready tasks, then monthly:

- Time from issue marked `ready-for-agent` to pull request.
- Share of pull requests that pass CI on their first run.
- Human review time and rework needed per pull request.
- Repeated failure causes that should become an instruction or automated check.

If review time or rework rises, narrow the eligible task types before adding more agent capacity. Track provider usage only when a reliable local report is available; do not add telemetry or external data sharing as part of the initial factory.
