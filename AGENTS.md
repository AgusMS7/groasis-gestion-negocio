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
- **Única excepción: una sesión con tarea asignada a un worktree.** Su raíz de sesión
  sigue siendo `Groasis/`, pero su *código* está en el worktree
  (`Groasis-wt-<slug>/groasis-gestion-negocio/`). El worktree replica solo el repo: no
  tiene `.opencode/` ni `Groasis/AGENTS.md`, por eso **no se hace `cd` al worktree**;
  la ubicación se inyecta al agente por `--prompt` y él opera con **rutas absolutas**
  hacia el worktree. Ver `docs/workflow.md`, sección «Trabajo en paralelo con worktrees».

## Git (regla absoluta)

- Ningún agente ejecuta operaciones Git (ramas, commits, push, merges, resets) sin
  autorización explícita del usuario en esa tarea. Nunca.
- Cuando el usuario lo autoriza, se sigue `groasis-gestion-negocio/docs/workflow.md`.
- El código se trabaja en una **rama creada desde `main` antes del primer cambio**; los
  commits se hacen en esa rama y `main` solo cambia por merge de PR. Un commit en la
  rama propia **no es el gate**: es una foto de trabajo. El gate es el merge, que va
  siempre después de la revisión y con autorización. Excepción: lo que toque
  únicamente `docs/` puede ir directo a `main` (ver `workflow.md`).
- La rama la **crea el agente que empieza la tarea de código** (developer o frontend),
  con el nombre que el planner propuso en la asignación; si la tarea no pasó por
  planner, la nombra él con la convención de `workflow.md`.
- Proponer un cambio Git en la respuesta y esperar confirmación no es opcional: es el default.
- Todo commit (humano o agente autorizado) debe cumplir **Conventional Commits**: lo
  valida el hook local `commit-msg` (husky + commitlint) y CI en cada PR.

## Trabajo en paralelo (worktrees)

- El modo por defecto es **una instancia, una rama**: una sola rama desde `main` en el
  clone principal (`Groasis/groasis-gestion-negocio/`).
- El trabajo en paralelo con worktrees se activa **solo cuando hay otra tarea de código
  en curso**. Mientras haya una tarea activa en el clone principal, **ninguna tarea nueva
  arranca ahí**: ese territorio queda ocupado.
- En modo paralelo, **el Planner crea la rama y el worktree** al despachar
  (`Groasis/groasis-wt.ps1 new <slug> <rama>`). Un worktree por rama; nunca dos.
- La **raíz de sesión sigue siendo `Groasis/`** en todo caso: los worktrees no tienen
  `.opencode/` ni `Groasis/AGENTS.md`. El agente del worktree trabaja con **rutas
  absolutas** hacia `Groasis-wt-<slug>/groasis-gestion-negocio/` y **no cambia de
  rama en el clone principal**.
- `.review/`, `showcase-port/`, `design-system/` y los artefactos de mesa viven **solo en
  `Groasis/`**, nunca en un worktree.
- Detalle operativo (ubicación, checklist de setup, puertos, ciclo de vida, herramientas):
  `groasis-gestion-negocio/docs/workflow.md`, sección «Trabajo en paralelo con worktrees».

## Revisiones

- Las correcciones de una revisión se coordinan en un archivo temporal
  `.review/<tema>.md` en la raíz del workspace (fuera del repo: no ensucia
  `git status` ni cuenta como documento del conjunto cerrado). Cuándo se abre, cómo
  se usa y cuándo se borra: ver `.opencode/agents/reviewer.md`.
- `.review/` está **siempre en la raíz original** (`Groasis/.review/`), incluso cuando la
  revisión se hace sobre un worktree: los worktrees no lo tienen y no lo crean.
- El reviewer audita también la documentación del proyecto (duplicación,
  información fuera de lugar, obsolescencia, referencias) y dice a dónde va cada
  cosa; lo de nivel workflow lo deriva a workflow-architect.
- **Mapa de dependencias obligatorio**: todo informe de review DEBE incluir una sección
  "Mapa de Dependencias y Paralelismo" que indique:
  1. Qué hallazgos bloquean a cuáles (dependencias duras).
  2. Qué hallazgos pueden ejecutarse en paralelo (independientes).
  3. Orden de ejecución recomendado por fases.
  4. Qué tareas puede avanzar cada agente mientras espera dependencias.
  Esto evita que un agente se quede bloqueado sin hacer nada cuando tiene trabajo
  independiente disponible.

## Calidad de código (exigible)

- Todo código que un agente toque debe respetar
  `groasis-gestion-negocio/docs/code-quality.md` (estructura, tipos, capas, Zod, Prisma/RLS).
- El reviewer verifica su cumplimiento; su incumplimiento es un hallazgo en sí mismo.

## Documentación (conjunto cerrado)

Lista única y canónica de los documentos de trabajo (agentes y documentos la
referencian; no crear documentos nuevos sin aprobación del usuario):

1. `groasis-gestion-negocio/docs/vision.md` — visión de producto y norte estratégico
2. `groasis-gestion-negocio/docs/planner_context.md` — razonamiento vivo del Planner
   (hipótesis, preguntas abiertas, riesgos)
3. `groasis-gestion-negocio/docs/requirements.md` — requisitos funcionales y no funcionales
4. `groasis-gestion-negocio/docs/decisions.md` — decisiones técnicas y de producto con rationale
5. `groasis-gestion-negocio/docs/drafts.md` — propuestas no aprobadas (borradores)
6. `groasis-gestion-negocio/docs/roadmap.md` — fases e hitos planificados
7. `groasis-gestion-negocio/docs/progress.md` — estado actual, métricas, qué sigue
8. `groasis-gestion-negocio/docs/architecture.md` — arquitectura técnica y stack
9. `groasis-gestion-negocio/docs/design.md` — puntero a la identidad visual vigente
10. `groasis-gestion-negocio/docs/screens.md` — composición UX, flujos y reglas visuales
11. `groasis-gestion-negocio/docs/data-layer.md` — contrato de la capa de datos
12. `groasis-gestion-negocio/docs/code-quality.md` — estándares de código exigibles
13. `groasis-gestion-negocio/docs/setup.md` — entorno, roles BD/RLS, comandos, troubleshooting
14. `groasis-gestion-negocio/docs/workflow.md` — flujo de trabajo con Git y agentes
15. `groasis-gestion-negocio/docs/dbml-reference.md` — referencia de sintaxis DBML

Registro histórico consultable (no son documentos de trabajo):
`groasis-gestion-negocio/docs/history-2026-09.md` y `history-2026-10.md`.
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
