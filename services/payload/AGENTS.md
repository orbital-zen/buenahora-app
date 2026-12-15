<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Backend de BuenaHora

Lee primero `../../AGENTS.md`, `../../docs/CONTEXT.md` y `../../docs/ai/CONTEXT.md`. Las colecciones se organizan en `src/collections`, las reglas de negocio en `src/features` y la autorización en `src/access`.

Mantén `push:false`; utiliza migraciones explícitas revisadas. No elimines migraciones ni tablas archivadas. Toda consulta por Local API debe conservar el usuario y permisos o filtros internos explícitos por empresa. Conserva los contratos e idempotencia de reservas y la trazabilidad fiscal. Las pruebas usan PostgreSQL local terminado en `_test`, sin emisiones ni mensajes reales.
