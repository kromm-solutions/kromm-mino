# Cómo contribuir a Krommino

Gracias por colaborar en Krommino. El proyecto sigue la metodología documentada en [docs/agents/software-factory.md](docs/agents/software-factory.md) y mantiene términos consistentes según [GLOSSARY.md](GLOSSARY.md).

## Requisitos previos

- Node.js 24 (ver `.nvmrc`)
- `pnpm@12.26.0`
- PostgreSQL 19 local o contenedor mediante `pnpm db:start`

## Configuración local

```powershell
pnpm install --frozen-lockfile
cp .env.example .env
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Genera un `BETTER_AUTH_SECRET` local de al menos 32 caracteres antes de ejecutar migraciones o semillado. Nunca incluyas `.env` ni secretos reales en commits o issues.

## Flujo de trabajo

1. Verifica los [GitHub Issues](https://github.com/kromm-solutions/kromm-mino/issues) abiertos para evitar duplicados o abre un issue usando las plantillas disponibles.
2. Trabaja en una rama dedicada desde la rama base correspondiente (una tarea por rama).
3. Usa mensajes de commit siguiendo **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `security:`).
4. Asegúrate de respetar las fronteras entre `server/` (sin dependencias de UI) y `src/` ([ARCHITECTURE.md](ARCHITECTURE.md)).
5. Ejecuta todas las comprobaciones antes de abrir Pull Request:

```powershell
pnpm audit --prod --audit-level=moderate
pnpm factory:check
```

6. En cambios de interfaz, adjunta evidencia de vista desktop (`1280px`) y móvil (`390px`), verificando navegación por teclado y estados vacío/carga/error.

## Seguridad

Consulta [SECURITY.md](SECURITY.md) para reportar vulnerabilidades de manera responsable.
