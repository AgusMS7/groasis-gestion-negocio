# Guía de Trabajo con Git y Agentes de IA

Este documento describe la metodología de trabajo recomendada para el proyecto **Groasis**, adaptada al uso colaborativo de desarrolladores humanos y agentes de IA (como OpenCode, Planner, Architect, Developer, Frontend, etc.). El objetivo es mantener un flujo de trabajo claro, reproducible y de alta calidad, aprovechando la automatización donde sea posible y reservando la intervención humana para decisiones que requieran juicio.

---

## 🎯 Principios Rectores

1. **Un solo flujo de verdad**: `main` es la rama estable que siempre refleja la última versión lista para producción.
2. **Trabajo en ramas aisladas**: Cada tarea de código (funcionalidad, corrección, refactor, experimento) se desarrolla en su propia rama temporal y entra a `main` por Pull Request. La documentación puede ir directo a `main` si no acompaña código (ver "Camino a `main`").
3. **Commits significativos**: Los commits siguen la convención de [Conventional Commits](https://www.conventionalcommits.org/) para generar changelogs automáticos y facilitar la revisión.
4. **Revisión obligatoria**: Todo cambio que ingrese a `main` debe pasar por un Pull Request (PR) aprobado por al menos un revisor (humano o agente designado).
5. **Automatización primero**: Las pruebas, linting, builds y demás chequeos deben ejecutarse en CI antes de permitir el merge.
6. **Documentación viva**: Cada cambio significativo debe reflejarse en la documentación correspondiente (`docs/`, `README.md`, etc.).
7. **Los agentes son miembros del equipo**: Los agentes proponen cambios de código, documentación o configuración y participan en revisiones, pero siguen las mismas reglas que los humanos. Solo ejecutan operaciones Git (ramas, commits, PRs) con autorización explícita del usuario en esa tarea (ver `Groasis/AGENTS.md`).

---

## 📋 Gestión de Tareas (Issues)

- **Crear un Issue** para cada unidad de trabajo (funcionalidad, bug, mejora, investigación, tarea de documentación, etc.).
- Usar plantillas de Issue cuando existan (por ejemplo: `Bug Report`, `Feature Request`, `Technical Spike`).
- El Issue debe contener:
  - Un título claro y conciso.
  - Una descripción que explique el **porqué** y el **qué** (no el cómo, salvo que sea necesario para acotar alcance).
  - Criterios de aceptación (lista de condiciones que deben cumplirse para considerar el Issue resuelto).
  - Etiquetas apropiadas (`type:feature`, `type:bug`, `area:frontend`, `area:backend`, `priority:high`, etc.).
  - Si corresponde, vincular al Issue con un Epic o un objetivo del roadmap (`roadmap:phase-1`).

> **Nota:** Los agentes pueden crear Issues automáticamente cuando detecten una necesidad (por ejemplo, al encontrar una inconsistencia en el código). Sin embargo, un humano debe validar y priorizar el Issue antes de que se programe su desarrollo.

---

## 🛣️ Camino a `main` (regla operativa)

No todo cambio merece el mismo proceso. La regla diferencia **documentación** de **código**:

| Cambio toca... | Camino | Por qué |
|---|---|---|
| `docs/`, `README.md`, comentarios | **Push directo a `main`** | No afecta runtime, CI ni deploy; el overhead de PR es desperdicio. |
| `src/`, `prisma/`, `package.json`, `.github/` | **Rama + PR obligatorio** | CI puede romperse (lint/test/build/BD preview); el PR es la red de seguridad. |
| Doc que *describe* código de un PR en curso | Viaja **dentro de ese PR** | `main` no documenta el futuro antes de tiempo. |

Excepción: los agentes nunca operan Git sin autorización explícita del usuario en esa tarea (regla de `Groasis/AGENTS.md`), aunque el cambio sea solo de documentación.

---

## 🌳 Estrategia de Ramas

Se sigue una variante de **GitHub Flow** adaptada para trabajo con agentes.

| Rama          | Propósito                                                                                                                               |
|---------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| `main`        | Rama de producción. Siempre estable, pasa todas las pruebas y está lista para desplegar.                                                |
| `feature/<issue-id>-<descripción-en-español>` | Nueva funcionalidad o mejora. Ej: `feature/42-buscar-clientes`.                                                                      |
| `bugfix/<issue-id>-<descripción-en-español>` | Corrección de error. Ej: `bugfix/108-corregir-zona-horaria-calendario`.                                                                        |
| `refactor/<issue-id>-<descripción-en-español>` | Refactorización que no cambia comportamiento. Ej: `refactor/55-simplificar-queries-prisma`.                                              |
| `docs/<issue-id>-<descripción-en-español>` | Cambios exclusivamente de documentación. Ej: `docs/30-actualizar-referencia-api`.                                                           |
| `chore/<issue-id>-<descripción-en-español>` | Tareas de mantenimiento, actualización de dependencias, configuración de CI, etc. Ej: `chore/12-actualizar-nextjs`.                    |
| `experiment/<issue-id>-<descripción-en-español>` | Trabajo exploratorio que puede o no llevarse a `main`. Se elimina tras concluirse.                                                    |

**GitHub Flow puro**: no existe `develop`. Todo lo que entra a `main` está listo para producción; la integración previa ocurre en la propia rama de feature.

- **Nombre de rama**: debe comenzar con el tipo (en inglés), seguido del número de Issue (si existe) y una descripción corta en español en kebab-case, sin espacios. Sin Issue, se omite el número (`feature/nuevo-buscador`).
- Las ramas se crean siempre desde `main` actualizado (`git pull --rebase`).
- **No se hace push al remoto hasta que la revisión apruebe el trabajo** (ver
  «Proceso de Pull Request»): el respaldo del trabajo en curso es la rama local,
  y una rama sin revisar no tiene por qué estar en el remoto. El orden es
  **commits → revisión → push + PR → CI → merge**.
- Ningún agente crea ramas por su cuenta: solo con autorización explícita del usuario en esa tarea (ver `Groasis/AGENTS.md`).

---

## 🔀 Trabajo en paralelo con worktrees (excepción, no norma)

**Filosofía del proyecto: trabajo secuencial.** Una sola tarea de código a la vez, en el
clone principal (`Groasis/groasis-gestion-negocio/`), sobre una rama propia. El paralelismo
que ya ofrece el flujo de ramas (`feature/...` + PR a `main`) es suficiente: varias ramas
pueden existir a la vez sin que dos agentes trabajen sobre el mismo disco.

**Los worktrees son un mecanismo de excepción**, disponible pero **no usado por defecto**.
Solo se activan si el usuario lo pide explícitamente y hay una razón concreta (por
ejemplo: una corrección urgente que no puede esperar al merge de otra rama). Esta sección
documenta cómo se usa **cuando haga falta**, no un flujo a seguir.

> **Por qué no es la norma:** el worktree replica solo el repositorio
> `groasis-gestion-negocio/` — no hereda `.opencode/` (agentes, Skills, modelos) ni
> `Groasis/AGENTS.md`. Un agente trabajando ahí queda sin su grounding y con que operar
> por rutas absolutas fuera de su cwd, modelo frágil que ya generó contradicciones
> entre agentes. Además, dos ramas que tocan Prisma/schema a la vez colisionan en la BD
> de desarrollo, problema que el modo secuencial elimina por completo.

### Reglas del modo paralelo (si se activa)

- **Decisión explícita del usuario.** El Planner no lo propone por inercia: lo propone
  cuando hay una razón concreta, y el usuario lo aprueba.
- **Un worktree por rama.** Nunca dos worktrees sobre la misma rama.
- **El Planner crea la rama y el worktree** al despachar (`groasis-wt.ps1 new`).
- **La raíz de la sesión sigue siendo `Groasis/`**, aunque el agente trabaje en un
  worktree: los worktrees no tienen `.opencode/` ni `Groasis/AGENTS.md`. Por eso
  `open-agent.ps1` **no hace `cd` al worktree**: lanza opencode desde `Groasis/` e
  inyecta la ubicación con `--prompt`. El agente opera con **rutas absolutas** hacia su
  worktree y cumple su verificación de ubicación en cada inicio de sesión.
- **Artefactos fuera del repo (siempre en la raíz original):** `sesion-planner-*.md`,
  mockups, `.review/<tema>.md`, `showcase-port/`, `design-system/` viven **únicamente en
  `Groasis/`**. Nunca dentro de `Groasis-wt-*/`.

### Ubicación y nombres

- Worktrees como **hermanos** de `Groasis/`: `Groasis-wt-<slug>/`.
- Dentro de cada worktree, el checkout del repo queda en
  `Groasis-wt-<slug>/groasis-gestion-negocio/`.
- El slug es kebab-case, corto y único entre worktrees vivos (p. ej. `onboarding-v2`).
- La rama asociada sigue la convención de «Estrategia de Ramas». El worktree se adjunta a
  esa rama, o la crea desde `origin/main` si todavía no existe.

### Checklist de setup por worktree

Al crear un worktree (`groasis-wt.ps1 new <slug> <rama>`), hay que garantizar:

1. `npm install` (dependencias aisladas del clone principal).
2. Copiar `.env` desde `Groasis/groasis-gestion-negocio/.env` (no versionado). Si falta,
   alertar y no continuar.
3. `npm run db:generate` (Prisma Client).
4. Asignar **puerto propio** para `npm run dev`: el principal usa `3000`; los worktrees
   usan `3001`-`3010` libres. El puerto queda registrado.
5. Verificar que el puerto esté libre antes de lanzar `run-groasis.ps1`.
6. Confirmar que el agente sabe su **worktree de trabajo** (se inyecta por `--prompt`),
   que trabaja con rutas absolutas y que **no cambia el cwd** de la sesión.

### Registro (fuera del repo)

- `Groasis/.groasis-wt.json` (fuera del repo): `{ slug, branch, path, port, createdAt }`.
- `groasis-wt.ps1 list` es el mapa de despacho. Muestra solo slug, rama y puerto; nunca
  rutas completas innecesarias.

### Herramientas (PowerShell)

| Script | Uso |
|---|---|
| `Groasis/groasis-wt.ps1 new <slug> <rama>` | Crea la rama (o se adjunta a una existente) y el worktree, registra y corre el checklist. |
| `Groasis/groasis-wt.ps1 list` | Mapa de despacho: worktrees vivos y registrados. |
| `Groasis/groasis-wt.ps1 remove <slug> [--force]` | Limpia el worktree y borra el registro, con red de seguridad (dirty, sin pushear, merge vía `gh`, puerto en uso). |
| `Groasis/open-agent.ps1 -Agent <id> [-Root <slug>] [-Mode direct\|proxy]` | Lanza el agente **desde `Groasis/`** (raíz de sesión). Con `-Root <slug>` inyecta la ubicación del worktree por `--prompt`; **no** hace `cd` al worktree. |
| `Groasis/run-groasis.ps1 [-Root <slug>] [-Port <n>]` | Levanta `npm run dev` para el worktree elegido, en el puerto registrado. |

Los menús de estas herramientas son **condicionales**: sin worktrees vivos, no aparece
ningún menú extra y el flujo normal queda intacto. Con el modo secuencial (lo habitual),
`open-agent.ps1` y `run-groasis.ps1` se usan sin `-Root` y se comportan como siempre.

### Ciclo de vida

1. El Planner detecta la necesidad, propone el modo paralelo y el usuario lo aprueba.
2. El Planner crea la rama y el worktree (`groasis-wt.ps1 new`).
3. Se lanza el agente con `open-agent.ps1 -Root <slug> ...` (la sesión sigue en `Groasis/`;
   la ubicación llega por `--prompt`).
4. Desarrollo aislado, con dependencias y puerto propios. Los artefactos de revisión y de
   mesa quedan siempre en `Groasis/`.
5. Al cerrar la tarea (PR mergeado o cancelada), el Planner comprueba los worktrees vivos
   (`groasis-wt.ps1 list`) y limpia los que ya no correspondan
   (`groasis-wt.ps1 remove <slug>`). No deben quedar worktrees sin tarea viva: el
   territorio vuelve al clone principal.

### Errores típicos

- **Worktree apuntando a la rama equivocada:** verificar el par slug↔rama con `list`.
- **Puerto en uso:** `run-groasis.ps1` valida antes de lanzar.
- **`.env` ausente:** el checklist lo bloquea; hay que copiarlo desde el principal.
- **Rama que ya tiene worktree:** `groasis-wt.ps1 new` la adjunta (caso previsto). Nunca
  duplicar.
- **Confundir el cwd con el worktree:** la regla es explícita — la sesión vive en
  `Groasis/` y el trabajo ocurre en el worktree, con rutas absolutas inyectadas por
  `--prompt`. Así se preserva el grounding de `.opencode/` y de `Groasis/AGENTS.md`, que
  un worktree no tiene.

## 📝 Convenciones de Commits

Utilizamos **Conventional Commits**. Cada mensaje de commit debe tener el siguiente formato:

```
<type>(<scope>): <descripción en español>

[ cuerpo opcional en español ]

[ footer opcional ]
```

- **type**: Tipo de cambio (se mantiene en inglés por convención técnica):
  - `feat`: Nueva funcionalidad para el usuario.
  - `fix`: Corrección de bug.
  - `docs`: Cambios únicamente en documentación.
  - `style`: Cambios de formato, lint, espacios, etc. (no afectan lógica).
  - `refactor`: Refactorización que no corrige bug ni agrega funcionalidad.
  - `perf`: Mejora de rendimiento.
  - `test`: Adición o corrección de pruebas.
  - `build`: Cambios que afectan al sistema de construcción o dependencias.
  - `ci`: Cambios en archivos de CI/CD.
  - `chore`: Tareas de mantenimiento.
- **scope** (opcional): Área del código afectada en inglés técnico (ej: `api`, `ui`, `prisma`, `auth`).
- **descripción corta**: En español, máximo 72 caracteres. Ejemplo: "agregar login con Google"
- **cuerpo**: En español, explicación detallada del *por qué* y del *qué* se cambió (opcional, pero recomendado para commits no triviales).
- **footer**: Puede incluir referencias a Issues (`Closes #42`) o notas de rompimiento (`BREAKING CHANGE: ...`).

Ejemplo:

```
feat(auth): agregar login con Google

- Implementa el flujo de autorización con Google mediante NextAuth.
- Añade variables de entorno AUTH_SECRET, AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET.
- Actualiza la página de login para mostrar el botón de Google.

Closes #57
```

Cuando el usuario autoriza a un agente a generar commits, este debe seguir esta convención al hacerlo. En caso de duda, puede usar `fix` o `feat` y dejar el cuerpo vacío; un humano puede enmendar posteriormente mediante `git commit --amend` si es necesario.

**El formato es obligatorio, no opcional**: el hook local `commit-msg` (husky + commitlint) rechaza cualquier mensaje que no cumpla la convención, y CI lo exige en cada PR (job `commitlint`). Un commit con formato inválido no puede existir ni en local ni en el remoto.

---

## 🔁 Proceso de Pull Request

1. **Crear la rama** desde `main` (siempre), **antes de escribir la primera línea de
   código**. Commits en la rama propia no son el gate: el gate es el merge.
2. **Desarrollar** el cambio, haciendo commits frecuentes y significativos.
3. **Revisión**: el trabajo se revisa **con la rama en local** (nada de push antes).
   - Al menos **un aprobador** (humano o agente de confianza, como Architect o Planner) debe revisar el código.
   - La revisión debe verificar:
     - Cumplimiento de convenciones (commits, estilo, tipos).
     - Ausencia de errores obvios.
     - Cobertura de pruebas (si aplica).
     - Impacto en documentación.
     - Que no se introduzcan dependencias innecesarias.
     - Los agentes pueden participar como revisores automatizados (ejecutando linters, pruebas, revisando estilo) pero la aprobación final debe ser humana para cambios que afecten arquitectura o lógica de negocio críticos.
     - Las correcciones se coordinan en un archivo temporal `.review/<tema>.md` en la raíz del workspace (protocolo completo en `.opencode/agents/reviewer.md`): un responsable por hallazgo, un estado por hallazgo, y nadie commitea su corrección hasta que el reviewer la marque verificada. El archivo se borra al cerrar la revisión.
4. **Push** la rama al remoto — **sólo cuando la revisión aprobó el trabajo y el
   usuario lo autorizó** (regla del usuario, 2026-11-16: *el push es la última
   puerta, no la primera*). Hasta acá, el trabajo vivía en la rama local.
5. **Abrir un Pull Request** dirigido a `main`.
6. El PR debe contener:
   - Título que siga la misma convención que los commits (tipo(scope): descripción en español).
   - Descripción que incluya:
     - Resumen del cambio en español.
     - Referencia al Issue relacionado (`Closes #XX` o `Related to #XX`).
     - Lista de cambios realizados (puede generarse automáticamente con git diff).
     - Instrucciones de prueba (si no son obvias).
     - Capturas de pantalla o gif si afecta la UI.
   - Checklist de tareas (opcional pero útil).
7. **CI obligatorio**: El PR no podrá fusionarse hasta que todas las verificaciones de CI pasen (tests, lint, build, type-check, commitlint, y en PRs la validación de BD sobre branch preview de Neon).
8. **Merge**:
   - **El merge los ejecuta el usuario personalmente.** Los agentes llevan el trabajo
     hasta la puerta (rama pusheada, PR abierto, revisión aprobada, CI en verde) y ahí
     frenan: el merge nunca es de ellos. Regla registrada por el usuario (2026-10-19).
   - Se prefiere **Squash and merge** para mantener un historial lineal en `main`.
   - El mensaje del merge será el título del PR (que ya sigue la convención de commit).
   - Después del merge, la rama se elimina en ambos lados: localmente (`git branch -d <rama>`)
     y en el remoto (`git push origin --delete <rama>`). **No confiar en el auto-delete
     de GitHub: verificado que no la borra por sí solo** (registro 2026-10-19). Tras el
     merge: `git checkout main && git pull --rebase && git branch -d <rama>` para no
     dejar ramas muertas.
9. **Despliegue** (si aplica): Tras el merge a `main`, el pipeline de CD despliega automáticamente a staging o producción según la configuración.

---

## 🤖 Directrices de Uso de Agentes

### Roles de los agentes (según el agente asignado)

| Agente   | Responsabilidades típicas                                                                 |
|----------|-------------------------------------------------------------------------------------------|
| **Planner** | Define qué se debe hacer, desglosa Issues, establece prioridades, crea roadmap.          |
| **Architect** | Decide cómo se debe construir técnicamente: estructura, componentes, contratos, APIs, decisiones de diseño. |
| **Developer** | Implementa lógica de backend, servicios, integraciones, APIs, validaciones, manejo de errores. |
| **Frontend** | Construye interfaces, componentes de UI, experiencia de usuario, integración con APIs (usa las Skills `groasis-design` y `groasis-assets`).   |
| **Reviewer** | Evalúa código, verifica cumplimiento de convenciones (exige `code-quality.md`), sugiere mejoras y propone correcciones de fondo ante hallazgos recurrentes.                  |

### Flujo típico de un agente (solo ejecuta pasos Git con autorización explícita)

1. **Asignación**: Un Issue se asigna a un agente (o a un equipo de agentes) basado en su rol y carga de trabajo.
2. **Preparación**: El agente lee el Issue, revisa la documentación relacionada (`docs/`, `architecture.md`) y comprende los requisitos.
3. **Rama**: Solo con autorización explícita del usuario, crea una rama siguiendo la convención (`feature/XX-descripción-en-español`). Sin autorización, propone los cambios sin operar Git.
4. **Desarrollo**: Escribe código, ejecuta pruebas locales (`npm test`, `npm run lint`, etc.) y hace commits frecuentes siguiendo Conventional Commits (type en inglés, descripción en español) — los commits reales solo con autorización.
5. **Revisión**: El trabajo se revisa **en local** (nada de push antes): el agente entrega la rama lista para el reviewer y contesta los hallazgos.
6. **Push y PR**: **Sólo después de que la revisión aprobó el trabajo** y con autorización explícita del usuario en esa tarea: sube la rama y abre el PR con la plantilla adecuada. Sin autorización, deja los commits en local, indica qué rama/PR habría que crear y espera.
7. **Cierre**: Tras el merge, elimina la rama local y marca el Issue como completado.

### Límites de los agentes

- No ejecutan operaciones Git (ramas, commits, push, merges, PRs) sin autorización explícita del usuario en esa tarea. Nunca (ver `Groasis/AGENTS.md`).
- **El `push` es la última puerta.** El orden es commits → revisión → push + PR → CI → merge. Un agente que preparó los commits **frena ahí**: no pushea "para respaldar" ni "para adelantar el PR", ni abre PR sin que la revisión haya aprobado. Si el usuario pidió sólo "preparar los commits", el push queda pendiente y se avisa (regla del usuario, 2026-11-16).
- No pueden decidir cambios de **arquitectura mayor** sin consulta previa con el Architect (humano o agente senior).
- No deben introducir **dependencias nuevas** sin justificación y revisión.
- No deben romper **APIs públicas** o **contratos** establecidos sin un plan de migración y aprobación explícita.
- Los cambios que afecten la **experiencia del usuario final** deben ser revisados por un agente Frontend o un humano con sentido de producto.

### Buenas prácticas para agentes

- Siempre ejecutar `npm run lint` y `npm test` antes de hacer push.
- Si el agente no sabe cómo proceder, debe **preguntar** (abrir un comentario en el Issue o crear un nuevo Issue de tipo `question`).
- Documentar decisiones no obvias en el cuerpo del commit o en un comentario del PR.
- No sobrecargar los commits: cada commit debe representar un cambio lógico único.

---

## ✅ Definición de Hecho (Definition of Done)

Una tarea (Issue) se considera **completa** cuando se cumplen todos los siguientes criterios:

- [ ] El código está en una rama que ha sido fusionada a `main` mediante PR aprobado.
- [ ] Todos los tests pasan (unitarios, de integración, E2E si existen).
- [ ] El linting no muestra errores.
- [ ] La tipificación de TypeScript está limpia (`npm run type-check` sin errores).
- [ ] Se ha actualizado la documentación relevante (`docs/`, `README.md`, comentarios en código si aplica).
- [ ] Se han añadido o actualizado pruebas unitarias/integración para cubrir el nuevo código o la corrección.
- [ ] Se ha considerado el impacto en performance y se han realizado pruebas básicas si corresponde.
- [ ] Se ha actualizado el changelog (si se utiliza una herramienta automática basada en convenciones de commits, esto ocurre al hacer el squash merge).
- [ ] El Issue tiene sus criterios de aceptación cumplidos.
- [ ] Se ha notificado al stakeholder pertinente (si aplica) mediante comentario en el Issue o medio acordado.

---

## 📦 Gestión de Versiones y Lanzamientos

- El versionado es **manual** (sin tooling de changelog automático). SemVer para versiones públicas: `MAJOR.MINOR.PATCH`.
- Los cambios que incluyan **BREAKING CHANGE** en el footer de los commits incrementan `MAJOR`; funcionalidad backward-compatible, `MINOR`; fixes o documentación, `PATCH`.
- Cuando se acumule un conjunto listo para release, se crea el tag `vMAJOR.MINOR.PATCH` desde `main` y una GitHub Release con las notas derivadas de los Conventional Commits acumulados. No hay releases por cada PR.

---

## 📚 Buenas prácticas adicionales

- **Mantener `main` siempre desplegable**: evitar trabajar directamente en `main`.
- **Hacer `pull --rebase`** antes de iniciar una nueva tarea para mantener la rama actualizada.
- **Usar `git fetch --prune`** regularmente para eliminar ramas locales obsoletas.
- **Evitar commits masivos**: si un cambio es muy grande, dividirlo en múltiples PRs lógicos.
- **Comentarios en código**: escribir comentarios que expliquen el *por qué*, no el *qué* (el código ya dice qué hace).
- **No dejar código comentado** en el repositorio; eliminarlo o moverlo a una rama experimental si se quiere preservar.
- **Security**: nunca commit secrets, tokens o claves reales; usar variables de entorno y archivos `.example`.

---

## 🗂️ Registro histórico (`docs/history/`)

El registro histórico vive en `docs/history/`, **un archivo por mes** (`history-<AAAA-MM>.md`),
fuera del conjunto cerrado de documentos de trabajo. La regla estable y la lista canónica
viven en `Groasis/AGENTS.md` (sección Documentación → Registro histórico); acá, el
procedimiento:

1. **Creación**: el archivo del mes se crea con la **primera entrada** de ese mes, nunca por
   adelantado. Nombre exacto: `history-<AAAA-MM>.md` (ej.: `history-2026-11.md`).
2. **Solo se amplía**: se agregan secciones fechadas con dueño; lo escrito no se reescribe
   (el historial describe el pasado). La corrección de un hecho va como nota fechada al pie
   de la entrada, no como reescritura.
3. **Qué entra**: cierres de intervención de workflow, sesiones resueltas, decisiones de
   workflow con su rationale, backlog rescatado. Lo vigente vive en los documentos de
   trabajo; el registro es consultable, no normativo.
4. **Cómo viaja al repo**: por **commit de manejo de docs** (Conventional Commits, tipo
   `docs(history)`), nunca mezclado en commits de código. Puede ir directo a `main`, como
   todo lo que toca únicamente `docs/`.
5. **Referencias**: los documentos de trabajo lo citan por ruta completa
   (`docs/history/history-<AAAA-MM>.md`); el registro entre meses se referencia por nombre
   corto.

> Decisión del usuario (2026-11-16): el registro se reúne en subcarpeta propia (antes los
> archivos vivían mezclados en `docs/`). Detalle en `docs/history/history-2026-11.md`.

---

## 📖 Conclusión

Esta metodología busca combinar lo mejor del desarrollo profesional basado en Git y GitHub con la eficiencia y consistencia que pueden aportar los agentes de IA. Al adherirnos a estas pautas, garantizamos:

- Un historial limpio y comprensible.
- Integración continua confiable.
- Calidad de código alta mediante revisión y pruebas automatizadas.
- Transparencia en el progreso, accesible tanto para humanos como para agentes.
- Una base sólida para escalar el proyecto a medida que crece en funcionalidad y equipo.

¡A codificar y a crear valor con Groasis! 🚀