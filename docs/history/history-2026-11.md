# Archivo histórico — Groasis (2026-11)

Registro consultable, fuera del flujo diario. Lo vigente vive en los documentos de
trabajo (lista canónica en `AGENTS.md`, sección Documentación); acá solo historia y
backlog rescatado.

---

## Reasignación de modelos por agente (v6) (2026-11-12, workflow-architect + usuario)

Investigación de ~4 sesiones sobre los modelos free disponibles (OpenCode Zen, 11 free
verificados en runtime + OpenRouter) y su reasignación a los 6 agentes, decidida con
el usuario. La propuesta final se aplicó a `.opencode/opencode.json` y los frontmatter
de `.opencode/agents/*.md`.

### La matriz aplicada

| Agente | Primario | Fallbacks |
|---|---|---|
| planner | `opencode/inkling-2-small-free` | GLM-5.3-Flash |
| architect | `opencode/deepseek-v4.1-flash-free` | GLM-5.3-Flash |
| developer | `opencode/deepseek-v4.1-flash-free` | GLM-5.3-Flash |
| frontend | `opencode/minimax-m3.1-flash-free` | GLM-5.3-Flash |
| reviewer | `opencode/deepseek-v4.1-flash-free` | GLM → Inkling (cadena de 2) |
| workflow-architect | `opencode/glm-5.3-flash-free` | DeepSeek |

Global: `model` = deepseek-v4.1-flash-free; `small_model` = nemotron-3.5-lightning-free
(deprecado en schema, funcional — deuda a revisar). Reviewer conserva
`temperature: 0.1`. El modelo vive SOLO en el JSON; los frontmatter ya no lo duplican.

### Criterios (en orden de decisión)

1. **Modo de falla del prompt de cada agente**, no benchmarks genéricos: planner no
   inventa hechos → mejor factualidad (Inkling 73.3% no-alucinación, AA-Omniscience
   +16.1, vs GLM 61.7%/+0.7, DeepSeek 35.9%/+0.9, MiniMax 6.3%/−6.4); developer/reviewer
   → mejor coding/juicio medido (DeepSeek: AA ~39.5, Nebius 100% pass@1); frontend →
   velocidad de iteración (MiniMax 146 tok/s vs GLM 46) + mejor UI en head-to-heads.
2. **Privacidad: fuera del criterio** (decisión del usuario: no le importa si entrenan
   con sus datos). Descartes quedaron entonces por calidad/evidencia.
3. **Modalidades verificadas** (models.dev): los tres líderes aceptan imágenes
   (DeepSeek/GLM/MiniMax: text+image[+video]); ningún rol depende de un modelo sin visión.
4. **Workflow-architect en GLM** por interactividad (sesiones de muchas vueltas cortas;
   Inkling ≈28 min/respuesta) y prosa en español.

### Descartes con motivo (no reintroducir sin evidencia nueva)

- **MiMo V2.6 Flash**: peor de los flash en uso real ("benchmaxxed", tool-flooding).
- **Inkling como developer/architect**: TB4.0 13.1% vs dominio de DeepSeek; su rol es
  profundidad de razonamiento, no ejecución agéntica.
- **Nemotron Super VL**: mejor lector visual 1M pero coding mediocre; única aplicación
  futura plausible: auditoría visual bajo demanda (manual).
- **Gemma 4 `:free` (OpenRouter)**: pool de Google AI Studio saturado desde ~jul-2026;
  consenso de comunidad y probes (0/6, 0/7); vía viable solo BYOK AI Studio.
- **Beam** (AA 18), **LongCat** (100 req/día), **Flint/ERNIE** (solo vendor), **Ultra
  550B** (29 tok/s, 429s), **big-pickle/Iceman** (stealth inestables: drift de tarea,
  identidad cambiante), **LFM/router `openrouter/free`**: sin carrera.
- **Pagados** (muse-spark, glm pagado): salieron del circuito free decidido; puerta de
  entrada futura si el usuario quiere probar más modelos sin violar su indiferencia de
  privacidad (OpenAI/Anthropic/Mistral por API retienen 30 días pero no entrenan).

### Defectos corregidos en el config (auditoría vs schema oficial)

1. Bloque `settings.model`/`settings.smallModel`: claves inexistentes en el schema →
   `model` y `small_model` top-level (el modelo global hoy era ignorado).
2. `reviewer.model = openrouter/thinkingmachines/inkling:free`: ID inexistente →
   el reviewer caía siempre a fallback.
3. `build`/`plan` con `"disabled": true`: el schema define `disable` (no desactivaba nada).

Además: normalizado el cierre de frontmatter en 5 archivos (línea de guiones largos
en vez de `---`; parser lo toleraba pero era frágil). Respaldo previo del JSON:
`%TEMP%\opencode\opencode.json.bak`.

### Verificación aplicada

`opencode models opencode` parsea sin errores; los 6 IDs listados;
`opencode debug agent <name>` confirma el modelID efectivo de los 6 agentes
(planner=inkling-2-small-free, architect/developer/reviewer=deepseek-v4.1-flash-free,
frontend=minimax-m3.1-flash-free, workflow-architect=glm-5.3-flash-free).

### Vigías / triggers de re-auditoría

- Todos los free son "for a limited time": re-chequear `/models` antes de depender de
  un agente (MiniMax ya rotó una vez: salió ~31-oct, volvió 10-nov).
- Inkling (planner) es débil en ejecución agéntica (TB4.0 13.1%): si tropieza con
  herramientas o su latencia (~28 min/respuesta) molesta, plan B = GLM vuelve a
  planner (un solo cambio).
- Los fallbacks cubren rotación de modelo, no agotamiento de cupo (bucket free
  compartido por cuenta, ~200 req/día dinámicos).
- Knob disponible no usado: `steps` (techo de iteraciones agénticas) como seguro
  anti-loops si MiniMax se obsesiona.
- Artefacto de investigación pendiente de hogar definitivo:
  `.opencode/research/free-models.md` (fuera del mapa de AGENTS.md).

---

## Cierre de la intervención de workflow — D-5 + F-14 del review explorer-cards-m3 (2026-11-16, workflow-architect)

Invocado sobre el tablero `.review/explorer-cards-m3.md` (Tanda A; nada de la Tanda B,
sin implementar el guardrail):

- **D-5 resuelta:** escala de breakpoints única para el producto (768/1024, mobile-first,
  excepciones registradas — primera: 1280 del quick-bar del header) + reglas de frontera
  port/producto para `port.css` (bloques `PORT — hoja` que miden lo que mide su hoja,
  bloque `PRODUCTO` único al final, índice, tokens en producto, política de clases
  muertas, `data-*` para estado nuevo). Fundamento medido: 11 valores de ancho
  conviviendo, pares off-by-one (767/768, 1023/1024) y el borde 600 en las dos
  direcciones. El texto completo vive como anexo D-5 en el tablero; F-26 lo transcribirá
  a `code-quality.md` cuando cierre F-05. El guardrail de F-27 NO se implementó (es tarea
  aparte de Developer y quedó fuera del alcance pedido).
- **F-14 en curso:** `progress.md` actualizado — fila M3 (16 commits verificados sobre
  `main` sin pushear, árbol limpio, 239/239 tests re-corridos), "Buscar local" alineado a
  D-2 (localizador), métrica de tests 231→239, Tanda B registrada como tarea en "Qué
  sigue". El conteo "17 commits" del encabezado del review no reproduce hoy
  (`3f539de..e3f66e1` = 15; `main..HEAD` = 16) — documentado en el hilo de F-14.
- **Pendiente del usuario:** si este archivo entra al registro histórico y a la lista de
  `AGENTS.md` (recomendación: sí). La decisión quedó planteada en el hilo de F-14.

---

## Cierre de la intervención de workflow — F-14 verificado en tablero + registro en `docs/history/` (2026-11-16, workflow-architect)

Segunda invocación sobre el tablero `.review/explorer-cards-m3.md`, misma jornada:

- **F-14 quedó `corregido`**: (1) `progress.md` re-escrito con lo medido al momento — tests
  **292/292 (23 archivos)**, sin "árbol limpio" (la Tanda A quedó corregida y verificada por
  el reviewer con el working tree sucio a propósito, 28 modificados + 10 nuevos sin
  commitear); el estado real de la rama: "Tanda A corregida y verificada por el reviewer;
  pendiente commit + PR". (2) El usuario decidió **«Entra, como siempre»**: este archivo
  entra al registro histórico y a la lista de `AGENTS.md`.
- **Decisión nueva del usuario: subcarpeta `docs/history/`** para el registro histórico
  (antes mezclado en `docs/`). Regla estable en `Groasis/AGENTS.md` (raíz del workspace,
  fuera del repo); procedimiento operativo nuevo en `docs/workflow.md` (sección «Registro
  histórico»): un archivo por mes creado con la primera entrada, solo se amplía, viaja por
  commit de manejo de docs. Este archivo se movió acá en esa pasada.
- **Commit de manejo de docs en la rama** (`docs(history)`): movidas de
  `history-2026-09/10.md` + este archivo + la sección nueva de `workflow.md`. El resto de
  las correcciones de la rama (propias de cada hallazgo) sigue sin commitear hasta su
  verificación (regla 4 del tablero); `progress.md` queda sin commitear hasta que el
  reviewer verifique F-14.

---

## Cierre de la intervención de workflow — F-26 (code-quality.md §8.4) en review explorer-cards-m3 (2026-11-17, workflow-architect)

Invocado sobre el tablero `.review/explorer-cards-m3.md` (hallazgo F-26, estado `en curso`; rama `feature/explorer-cards-m3`):

- **§8.4.1 — Placeholder `var(--…)` → `var(--<token>)`**: en la tabla de bloques (l. 610), regla `PRODUCTO | Consume tokens`. El placeholder con elipsis Unicode era el único remanente; `grep 'var(--.)'` = 0 tras la corrección.
- **§8.4.2 — Definición de N precisa**: reemplazada "(del marcador de apertura al cierre)" por "contadas desde la línea del marcador de apertura hasta la línea anterior al marcador de cierre (lo que mide el conteo: `línea de cierre − línea de apertura`)" — alineada con el script de medición (`lineaDeCierre - lineaDeApertura`).
- **§8.4.3 — Frase de excepciones verificada**: "Registradas: `1280` (quick-bar del header)" queda **válida sin condicionar** porque F-38 (Architect) ya registró D-5 en `decisions.md` (punto 4, tabla l. 2626) con la excepción `1280` extendida a quick-bar y grilla de facetas (`.filter-panel__facets`). La nota del architect en F-38: "la frase «Registradas» de §8.4 queda coherente sin tocarla; es sólo la glosa". Pendiente de verificación final del reviewer tras F-38.

Archivos tocados: solo `groasis-gestion-negocio/docs/code-quality.md` (§8.4). Sin código, sin Git, sin tablero. Estado F-26: `corregido` (verificación final del reviewer queda tras F-38).

---

## Cierre de la Tanda B del review explorer-cards-m3 — deuda CSS y guardrail (2026-11-17, Frontend + Developer + Architect + workflow-architect + reviewer)

Segunda tanda del tablero `.review/explorer-cards-m3.md` (rama `feature/explorer-cards-m3`),
verificada completa el 2026-11-17: ocho hallazgos más F-39, todos `verificado`.

- **F-25/F-29/F-37 (`port.css`):** re-armado en bloques `SHIM` / `PORT — <hoja>` / `PRODUCTO`
  con índice al inicio (19 bloques, 19 cierres, 16 `SOURCE`); reglas muertas y andamiaje de
  demo fuera de `PRODUCTO`; `PRODUCTO` a la escala única 768/1024 mobile-first con los `#hex`
  a tokens. Equivalencia verificada por cascada en 390/768/1023/1024/1440: la única diferencia
  son cuatro bandas deliberadas (gender del auth en una columna 421-767, sin wordmark 481-767,
  day-range apilado 561-767 y orden apilado 641-767), consecuencia de la escala única y
  coherentes con las tres franjas de `screens.md`.
- **F-26/F-36/F-28:** §8.4 en `code-quality.md` (frontera PORT/PRODUCTO, `SOURCE` con
  N = líneas del bloque, índice, escala, clases muertas, `data-*`, constantes CSS↔JS) y reglas
  de export en la Skill `groasis-assets` (la piel va a `PRODUCTO`; el conteo de la hoja, al
  `MANIFEST` a mano).
- **F-27 (Developer):** guardrail `lint:css` — `scripts/check-css.mjs` con los chequeos (a)-(e),
  `npm run lint:css` y paso en CI; modo `error` por defecto (`--warn` local), 0 hallazgos sobre
  `port.css` al cierre.
- **F-38 (Architect):** D-5 registrada en `decisions.md`, con la excepción `1280` para
  `.site-header__quick` y `.filter-panel__facets`.
- **F-39:** registros de la tanda alineados en `drafts.md` y `progress.md`; la tarea de
  `drafts.md` se consume con este registro.
- **Verificación (reviewer, 2026-11-17):** gates verdes — `lint` (1 warning pre-existente),
  `type-check`, **291/291** tests (23 archivos), `build` y `lint:css` con 0 hallazgos. F-14,
  F-35 y las dos frases finales de F-39 las corrigió y verificó el reviewer (**auto-revisión**
  declarada).
- **Pendiente:** push + PR de la rama; el merge lo hace el usuario.
