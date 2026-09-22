<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Groasis — reglas globales para agentes

Reglas estables que aplican a todo agente que trabaje en este proyecto. Los agentes
individuales (`.opencode/agents/`) las referencian; no las copian. Ante contradicción
entre un agente y este archivo, manda este archivo.

## Dónde estás parado

- OpenCode se opera siempre desde la raíz del workspace (`Groasis/`). El producto vive en
  `groasis-gestion-negocio/` y la plantilla de componentes en `showcase-port/`.
- Nunca asumas rutas relativas tipo `docs/`: usá siempre rutas explícitas desde la raíz
  (`groasis-gestion-negocio/docs/...`, `showcase-port/...`).

## Git (regla absoluta)

- Ningún agente ejecuta operaciones Git (ramas, commits, push, merges, resets) sin
  autorización explícita del usuario en esa tarea. Nunca.
- Cuando el usuario lo autoriza, se sigue `groasis-gestion-negocio/docs/workflow.md`.
- Proponer un cambio Git en la respuesta y esperar confirmación no es opcional: es el default.
- Todo commit (humano o agente autorizado) debe cumplir **Conventional Commits**: lo
  valida el hook local `commit-msg` (husky + commitlint) y CI en cada PR.

## Calidad de código (exigible)

- Todo código que un agente toque debe respetar
  `groasis-gestion-negocio/docs/code-quality.md` (estructura, tipos, capas, Zod, Prisma/RLS).
- El reviewer verifica su cumplimiento; su incumplimiento es un hallazgo en sí mismo.

## Documentación (conjunto cerrado)

- Los documentos de trabajo son 12 y están listados en el planner; no crear nuevos sin
  aprobación del usuario.
- Cada información tiene un hogar único: referenciar, no copiar. La copia literal de reglas
  entre archivos se considera defecto (el reviewer la marca).
- Hechos visuales: `design-system/groasis/` (raíz del workspace: `DESIGN.md` prosa,
  `tokens.css` valores, `USAGE.md` reglas). Composición UX:
  `groasis-gestion-negocio/docs/screens.md`. Propuestas no aprobadas:
  `groasis-gestion-negocio/docs/drafts.md`.

## Skills

- `groasis-design`: cómo diseñar e implementar UI (identidad, flujo plantilla → producto,
  disciplina de fonts, criterio puntual vs persistente).
- `groasis-assets`: cómo reutilizar componentes de `showcase-port` antes de crearlos.
- Las Skills contienen procedimientos, no hechos del proyecto.

## Clasificación del conocimiento (regla estable)

- **Agent** → quién hace el trabajo.
- **Skill / SKILL.md** → cómo realizar una clase reutilizable de trabajo: propósito, cuándo
  usarla, principios, procedimiento general, reglas siempre vigentes, y cómo/cuándo consultar
  material adicional. Conciso y operativo; nunca monolítico.
- **Skill / references/** → solo conocimiento detallado necesario para aplicar esa Skill
  (tablas, ejemplos, patrones, especificaciones extensas). Nunca depósito arbitrario ni
  hechos del proyecto: lo propio de Groasis vive en `docs/` y la Skill lo referencia.
- **docs/** → qué sabe el proyecto. **AGENTS.md** → reglas generales estables.
- **prompts/** → instrucciones de una tarea puntual.
- Regla para crear/evolucionar Skills: primero determinar si el conocimiento pertenece a la
  Skill o al proyecto; después si va en `SKILL.md` o en `references/`. Las carpetas
  `references/` son parte de su Skill (no cuentan como documentos nuevos del conjunto cerrado).

## Fuentes de verdad (código)

- Diseño de datos: `groasis-gestion-negocio/docs/schema.dbml` → código: `prisma/schema.prisma`.
- Tipos: generados por Prisma, importados desde `src/lib/domain.ts` (nunca tipos manuales
  para datos que ya existen). Entrada validada con Zod en `src/lib/validators/`.
- `showcase-port/` es plantilla de lectura y exportación: no se edita como parte de tareas
  del producto. La identidad Forest + Terracota está obsoleta y no se reintroduce.

## UI vs UX

- Todo lo visual anterior del producto está obsoleto; el UX (`screens.md`) sigue vigente.
- Una iteración visual puntual nunca modifica el sistema de diseño por sí sola: solo se
  vuelve persistente lo reutilizable o explícitamente decidido, con confirmación.
