# AGENTS.md

## Agent skills

### Issue tracker

Issues live as GitHub issues in `kromm-solutions/kromm-mino`, operated with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage labels, each label string equal to its role name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## AI software factory

Follow `docs/agents/software-factory.md` for issue readiness, isolated task work, verification, and human handoff. Run `pnpm factory:check` before handing off code changes. Agents may prepare branches and pull requests; a human owns merge and deployment decisions.
