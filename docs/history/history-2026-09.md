# Archivo histórico — Groasis (hasta 2026-09-20)

Registro consultable, fuera del flujo diario. Lo vigente vive en los documentos de
trabajo (lista canónica en `AGENTS.md`, sección Documentación); acá solo historia y
backlog rescatado.

---

## Hitos Fase 0 (2026-09-02 → 2026-09-05)

- **2026-09-02:** baseline Prisma Migrate `init` (tabla `User` existente incorporada sin
  pérdida); migración a Prisma 7 estable (descartado Prisma 8 RC y coexistencia de 2 clientes);
  roles por tenant decididos (Developer plataforma; admin/professional por tenant; sin OWNER);
  diseño de schema en DBML por entidad (3FN + `tenant_id` denormalizado intencional por RLS).
- **2026-09-03:** traducción DBML → Prisma + migraciones `dominio_completo` y
  `auth_estandar_authjs` aplicadas (`User.id` cuid String; canales propios eliminados;
  `whatsapp_contact` como contacto); Auth.js v5 end-to-end (registro/login/OAuth/proxy);
  tenant resolution + RLS validado en producción (rol `app_user` NOBYPASSRLS, fail-closed con
  `NULLIF`); Zod 4 como patrón único + errores tipados + 45 tests; `data-layer.md` +
  `src/lib/domain.ts`; docs movidas al repo; OWNER eliminado en todos los docs.
- **2026-09-04:** CI/CD A1+B2 (branch preview Neon en PRs, push a main solo calidad), run
  verde + smoke test PR #1 con cleanup; `AUTH_SECRET` sincronizado; revisión del Auditor
  (aprobado con observaciones, M2/M1/B3/B1/B6 aplicadas; B4/B5 pendientes no bloqueantes);
  `setup.md` creado; mocks `src/lib/mock/` + decisión "barbero sin rating".
- **2026-09-05:** rediseño portal con Forest + Terracota (tokens, 12 componentes, `page.tsx`,
  `ux-prompt-stitch.md`), compilación limpia 60/60 tests. **Supersedido el 2026-09-20:**
  todo lo visual de este hito está obsoleto (ver `design.md` vigente).

## Migración del workflow (2026-09-20, workflow-architect)

- 8 → 5 agentes (`fast-dev` y `porter` retirados; `workflow-architect` supervisor por sesión — chequeo por invocación, derivación planner/reviewer cableada).
- 2 Skills creadas (`groasis-design`, `groasis-assets`); 0 Skills Groasis antes.
- `design.md` reescrito (Salvia/Ámbar desde `paleta y tipografias groasis.md`, archivo suelto
  de raíz eliminado como fuente); `screens.md` depurado (UX vigente, UI afuera).
- Borradores consolidados en `drafts.md` (venían duplicados en `architecture.md` §8.5 y
  `data-layer.md` §6); `AGENTS.md` con reglas globales; regla Git unificada
  (nunca sin autorización explícita).
- Limpieza: prompts Stitch, `backup opencode/`, `agent-notification.md` eliminados
  (verificación de preservación previa en cada caso).
- Integración `references/` (mismo día): principio de SKILL.md operativo + clasificación del
  conocimiento en `AGENTS.md`; sin carpetas `references/` por ahora (Skills lean a propósito,
  criterio futuro establecido); sección "Material adicional" en ambas Skills.

## Backlog técnico rescatado (pendiente, no perdido)

Venía de `code-quality.md` §10.2/10.3. No es estándar exigible todavía; va a roadmap o
issues cuando corresponda: extraer lógica compleja a hooks/utils; optimizar queries Prisma;
logging estructurado; más componentes reutilizables; caching estratégico; rate limiting;
feature flags; accesibilidad más allá de `@base-ui/react`.

## Cierre de sesión 2026-09-20 (retomar mañana)

- Rol ampliado a supervisor por sesión + derivación planner/reviewer → supervisor cableada.
- Prompt raíz "Integrar references en el workflow.md" eliminado (contenido integrado).
- Investigación OpenDesign completa: folder import (trabajo en el lugar, sin copias),
  `od-code-migration` (repo + marca → diff-review), `od-nextjs-export` (handoff Next.js),
  MCP (`od mcp install opencode`), preview = artefactos OD (no `npm run dev`).
  Propuestas A (Studio sobre repo) / B (prototipo aislado) / C (MCP pegamento);
  recomendación A+B+C. Pendientes 3 decisiones del usuario (ver `planner_context.md`).
- Cola para developer/reviewer: verificar CI y destino de `minimal ui/`.

## Instalación MCP OpenDesign (2026-09-21, workflow-architect)

- `od` CLI habilitado en Windows vía shim `C:\nvm4w\nodejs\od.cmd` (1 línea: `node` al
  `daemon-cli.mjs` de la app instalada en `%LOCALAPPDATA%\Programs\Open Design`, v0.21.1).
  Motivo: la app de escritorio no pone `od` en el PATH; sin el shim el comando de la
  config MCP no resolvía. Reversible: borrar `od.cmd`.
- MCP registrado en `C:\Users\agust\.config\opencode\opencode.json` (config global de
  usuario, fuera del repo): servidor `open-design` tipo `local`, comando
  `od mcp --daemon-url http://127.0.0.1:7456`. Nota: Settings → MCP de la app no lista
  `opencode`, pero el CLI sí lo soporta (`od mcp install opencode`). Verificado:
  `initialize` + `tools/list` responden (servidor `open-design` 0.2.0).
- El daemon de la app usa puerto efímero (no el 7456 fijo); el propio servidor MCP lo
  redescubre al arrancar. Las llamadas en vivo (`list_projects`, etc.) requieren la app
  abierta y sesión MCP persistente (OpenCode); pendientes de probar en uso.
- No se tocó código del producto, Skills ni documentos vigentes. Siguen pendientes las
  3 decisiones del usuario (piloto A/B, contrato de marca, motor) para el piloto pin/badge.

## Design system Groasis para OD (2026-09-21, workflow-architect)

- Paquete fuente en `groasis-gestion-negocio/design-system/groasis/` (`manifest.json` +
  `DESIGN.md` + `tokens.css` + `USAGE.md`), formato v1 verificado contra la app OD
  (paquete `claude` como referencia: manifest + DESIGN ≥7 H2 + tokens + USAGE).
- `DESIGN.md`/`tokens.css` migrados 1:1 de `docs/design.md` (mismos valores, mismos
  nombres `--sage-*`/`--amber-*`); pérdida ≈ cero. `USAGE.md` con orden de lectura +
  Do/Avoid (port-primero/solo-piel, una ámbar por vista, anti-patrones, sin
  auto-consagración). Sin skill ni plugin custom (alcanzan skills OD + oficiales
  `od-code-migration` / `od-nextjs-export`).
- Importado al daemon (`user:groasis`, título "Groasis", editable/draft): el daemon
  lee `tokens.css` propio y referencia la carpeta fuente. Daemon empaquetado en puerto
  efímero (hallado 59293; el 7456 fijo no aplica) → CLI con `OD_DAEMON_URL`.
- Conviven 2 archivos (aprobado por el usuario): paquete canónico para OD;
  `docs/design.md` intacto para los agentes hasta el re-entrenamiento.
- Pendiente siguiente: re-entrenar agentes a leer el paquete + instrucciones de
  proyecto OD (port-primero, calidad, Git) + piloto pin/badge.

## Re-entrenamiento al paquete + piloto pin/badge (2026-09-21, workflow-architect)

- Skill `groasis-design` ahora lee el paquete (`DESIGN.md` + `tokens.css` + `USAGE.md`);
  `AGENTS.md` ("Hechos visuales") igual. `docs/design.md` adelgazado a puntero
  (conjunto sigue en 12; contenido anterior en git). Agentes no editados: el puntero
  los redirige.
- Piloto A ejecutado sobre el repo (5 archivos, sin Git): `globals.css` suma escalas
  Salvia/Ámbar/Neutros + mapeo salvia a Tailwind (ámbar/neutro por `var()` para no pisar
  paletas default; `.dark` y forest intactos — transicional declarado); `fit-glyph.tsx`
  re-teñido a paquete (pin ámbar + halo, full salvia, parcial salvia suave, exploring
  neutro); átomo nuevo `top-pick-badge.tsx` (estructura del port chip id 524 + piel
  amber-100/800/200, icono `star` probado); `tenant-card.tsx` muestra el badge si
  recomendada; `map-panel.tsx` halos/leyenda/placeholder a tokens. Port-primero cumplido
  (badge desde chip del port; glifo custom justificado: diferenciador decidido en
  `decisions.md`, sin equivalente en el port).
- Verificación: `type-check` limpio, `lint` limpio, 60/60 tests. Resto de identidad
  obsoleta (hero, site-closing, buttons, filter-bar…) intacto a propósito: es la
  reescritura UI completa, fuera del piloto.

## Cierre de sesión: pantalla con agentes, OD en pausa (2026-09-21, workflow-architect)

- Decisión del usuario: descartado el DS nativo de OD (costo > beneficio). Opciones
  presentadas (A generativo, B solo-tokens, C solo-repo, D prototipo→repo, E paquete
  por MCP); pendiente elección. Paquete del repo intacto como fuente de agentes.
- OD investigado a fondo (SKILLs oficiales leídas de la instalación): `od-code-migration`
  (import → tokens → plan → patch-edit↔build-test hasta 8 iters → diff-review → handoff),
  `od-nextjs-export` (artefacto → route/layout/componente, server-first, Tailwind si hay),
  `od-design-refine` (parche mínimo, una dirección por vez). Entrada futura de OD por acá.
- Agentes listos para construir la pantalla: `groasis-assets` re-apuntada al paquete
  (tokens directos, sin pasar por el puntero); `workflow-architect` dice 6 agentes.
  `frontend`/`reviewer`/`planner` leen `docs/design.md` que redirige al paquete: válido.
- Parado: ui-curator sesión 1 (Buttons) propuesta sin aprobar; `user:groasis` legacy y
  `AgusUI - Groasis` visibles en OD; reset UI verificado (type-check/lint/60 tests).
- Siguiente: el usuario construye la pantalla con los agentes del repo.

## Agente ui-curator + DS en raíz (2026-09-21, workflow-architect)

- Paquete movido a `Groasis/design-system/groasis/` (raíz del workspace, fuera del
  producto): Skill, `AGENTS.md`, `docs/design.md` y manifest actualizados. Desde acá
  se sincroniza a OD.
- Agente nuevo `.opencode/agents/ui-curator.md`: externo y autónomo, loop por sesiones
  con el usuario (inventario → propuesta con opinión → aprobación de IDs → adaptación
  → sync → confirmación en OD → registro). Límites: nada inventado, números/tiempos
  del port intactos, colores/tipos base nueva, dudas al usuario. Memoria propia en el
  paquete (`DECISIONS.md`, `MAPPINGS.md`, `ADAPTATION.md` semillas creadas).
- Mandato incluye checklist de consumo OD (listado, vista, kit, prompt, estado).
  Referencias: fila en `workflow.md`, métrica en `progress.md` (6 agentes).

## Reset UI a cero (2026-09-21, workflow-architect, aprobado por el usuario)

- Borrado: `src/components/*` (13 archivos, incluidas excepciones `service-icon` y
  `top-pick-badge` del piloto), `src/app/page.tsx`, dirs vacíos `src/assets/`,
  `src/styles/`. `portal.html` ya no existía. Preservado: `src/lib/**`, `proxy.ts`,
  `api/auth`, `public/`, docs, Skills, paquete, `showcase-port/`.
- `globals.css` reescrito mínimo (fuentes DM Serif/Manrope/Inter + tokens del paquete +
  foco; afuera forest/terracota/app-viejo/dark). `layout.tsx` mínimo (símbolos,
  metadata, sin theme-script). Sin restos: grep de imports/components/forest/
  Urbanist en cero. Verificación: type-check + lint limpios, 60/60 tests
  (solo hubo que limpiar caché `.next/`).
- El piloto pin/badge se evaporó con el reset a pedido (loop validado, a reconstruir
  desde el port cuando el workflow esté listo).
- OD: marca `user:groasis` ("Groasis") confirmada registrada en el daemon vía CLI
  (primera del listado). Si no se ve en la UI: buscar "Groasis" en el picker del
  Design System (categoría Imported/usuario) o refrescar; el catálogo se escanea por
  request. Sin skill ni plugin custom pendientes.
- Visibilidad resuelta mismo día: el import crea el sistema en `draft` tras una
  revisión pendiente de contrato de tokens; el picker solo lista publicados. Se
  completó el paquete (slots compartidos + escala `--text-*` + 6 derivados),
  se aceptó la revisión (`PATCH revision → accepted`) y se publicó
  (`PATCH system → published`). Verificado en listado API. Si la UI aún no lo
  muestra, refrescar la superficie Design System.
- Visibilidad real (mismo día, causa raíz): la UI lee el workspace
  `wcgupggo61b8vf19cmhua0ax` (`app.sqlite` → `workspace_resources`); los imports CLI
  iban al store legacy. Con la app cerrada y backup previo
  (`Temp/opencode/sqlreader/app.sqlite.bak`): insertado `user:groasis` activo +
  proyecto `brand-groasis` + link; los 5 viejos (portal + 4 Product) pasados a
  `deleted` (soft, reversible; proyectos e historial intactos). Verificado releyendo
  la BD viva.

## Corrección `button-showcase` obsoleto (2026-09-21, workflow-architect)

- El usuario declaró obsoleto `button-showcase/` (build MUI compilado + `AI_COMPONENT_GUIDE.md`
  + `PROMPT_OPENDESIGN.md`): **no es fuente de assets**. La única fuente es `showcase-port/`.
- Se revertieron los edits de esta misma sesión que lo habían integrado a la Skill
  `groasis-assets` y a `AGENTS.md` (lectura obligatoria de la guía + segunda fuente):
  la Skill y `AGENTS.md` volvieron a su estado anterior, sin restos.
- Queda registrado en `progress.md` (Supersedido) para que ningún agente lo levante.

## Regla mandatoria port-primero (2026-09-21, workflow-architect)

- El usuario la declaró obligatoria: ante cualquier necesidad UI, primero se busca qué
  se puede usar del port (`showcase-port/README.md`); no se inventa nada. Al traer un
  asset, lo único que se modifica es la capa de colores y las tipografías.
- Endurecimiento mínimo aplicado: sección "Orden obligatorio (port primero, capa después)"
  en la Skill `groasis-assets` (buscar → traer tal cual → solo piel) + criterio de
  aprobación en el reviewer (UI nueva: vino del port y solo cambió la piel).
- `groasis-design` y `frontend` ya eran coherentes (flujo plantilla → producto, preservar
  estructura y comportamiento); no se tocaron. Auditoría de la Skill: crece solo lo
  mandado, sin mezclar detalle (el catálogo sigue en `showcase-port/README.md`).

## Integración Dyad — `AI_RULES.md` de raíz (2026-09-21, workflow-architect)

- El usuario trabaja en Dyad con la app "Groasis" (apunta a la raíz del workspace;
  hay una segunda app "groasis-gestion-negocio" sobre una copia en `dyad-apps/`,
  que quedó como divergente a eliminar para no duplicar el código real).
- El `AI_RULES.md` autogenerado de raíz describía un stack ajeno (Vite + MUI +
  React Router + ApexCharts: corresponde a `material-kit-react-main/`, no al
  producto) y se reemplazó por reglas Groasis reales: mapa del workspace
  (producto / plantilla solo-lectura / paquete de marca / legado intocable),
  flujo frontend obligatorio port-primero → export con `export-component.ps1` →
  traer tal cual → solo capa de piel (tokens + tipografías) → integrar según
  `code-quality.md`, disciplina Salvia/Ámbar, orden de lectura, prohibiciones
  (Git, DB, Forest/Terracota) y verificación. Descartado el contenido anterior
  (nada rescatable: stack equivocado). Sin duplicar valores (referencia a
  `tokens.css`/`DESIGN.md`/`screens.md`, que Dyad ve porque su raíz es el
  workspace). Skills y docs intactos: el `AI_RULES.md` es config de la
  herramienta externa, no documento del conjunto cerrado.

## Auditoría port-primero en todo el workflow (2026-09-21, workflow-architect)

- Verificado que la regla mandatoria (port primero, solo capa de piel) vive igual
  en: Skills `groasis-assets` (orden obligatorio + export) y `groasis-design`
  (flujo plantilla → producto), `frontend` (§Skills: ambas Skills + code-quality),
  `reviewer` (criterio de aprobación + derivación a workflow-architect),
  `ui-curator` (verbatim del port + capa de tokens), `AGENTS.md`, `AI_RULES.md`
  de raíz (Dyad) y `planner` (Paso 9: persistencia con confirmación; Paso 10:
  deriva hallazgos de workflow). `developer` y `architect` no tocan UI por rol;
  correctos sin cambios.
- Único hueco: al reviewer le faltaban `screens.md` y `code-quality.md` en su
  lista de lectura inicial (el criterio ya los exigía). Agregados dos bullets,
  sin duplicar reglas.

## Dyad descartado — limpieza total (2026-09-21, workflow-architect)

- El usuario descartó Dyad (los free de Zen solo andan dentro de OpenCode; los
  free de OpenRouter no soportan tool use para el agente). Orden explícita de
  eliminar todo lo referido.
- Eliminado: `Groasis/AI_RULES.md` (el adaptado de la intervención anterior),
  y todo el residuo que Dyad había creado en la raíz (nunca existió antes):
  `.gitattributes`, `.gitignore` (solo `.dyad/`), `pnpm-workspace.yaml`,
  `package.json` + `pnpm-lock.yaml` + `node_modules/` (install a raíz),
  `.env.local` (duplicaba `DATABASE_URL`/`AUTH_SECRET` del `.env` de la app;
  el canónico sigue intacto), `.dyad/`, `.git/` (git init de Dyad; la raíz no
  era repo) y la carpeta externa `C:/Users/agust/dyad-apps/` (copia divergente).
- Raíz verificada: volvió a sus 8 entradas originales. No se revirtieron
  ediciones de producto (hay cambios sin commitear en `groasis-gestion-negocio`
  que mezclan trabajo del equipo con posibles toques de Dyad: revisar
  `git status/diff` antes de seguir). Las menciones a Dyad en este historial se
  conservan como registro. Queda pendiente desinstalar la app Dyad y rotar keys
  expuestas en capturas.

## Diseño conversacional previo en frontend (2026-09-21, workflow-architect)

- Pedido del usuario: al diseñar o arreglar algo, primero una serie de
  conversaciones con frontend para decidir qué hacer y cómo (assets con ID,
  ideas, textos, todo); cerrado eso se aplica y desde ahí se ajusta.
- Nueva sección obligatoria en `frontend.md`: Fase 1 conversar (assets con ID
  del catálogo + ideas + textos + integración, cierre explícito, proporcional
  al tamaño), Fase 2 aplicar lo cerrado, Fase 3 ajustar iterando. Más:
  checklist port-primero de 3 preguntas antes de implementar, formato de
  faltantes del port (propuesta en `drafts.md` con necesidad + IDs revisados +
  motivo + propuesta) y criterio de evidencia visual (impacto visible exige
  verificación declarada; sin impacto visual basta compilación).
- Coherencia: `frontend.md` §Tareas pequeñas remite a Fase 1 corta; reviewer
  suma a su criterio "corresponde a lo cerrado, sin agregados no acordados".
  Skills y docs intactos (la sección referencia, no duplica).

## Rol creativo del frontend (2026-09-21, workflow-architect)

- Pedido del usuario: el frontend también aporta ideas creativas y sugerencias.
- `frontend.md` Fase 1 suma punto 5 obligatorio: recomendación + al menos una
  alternativa con motivo, más sugerencias proactivas (UX, jerarquía, copy,
  estados, accesibilidad) dentro de la identidad; el usuario decide, proponer
  de más es el trabajo, imponer es la falta. Guardarraíl intacto (no inventar
  identidad completa innecesaria).
- `planner.md` (Relación con Frontend): las ideas del frontend se evalúan como
  cualquier propuesta y las cierra el usuario. Reviewer y Skills sin cambios
  (las sugerencias no aprobadas mueren como iteración puntual sin documentar).

## Limpieza de workflow 2026-09-22 (Reviewer, por orden del usuario)

Hallazgos de la auditoría de calidad del mismo día, resueltos tras autorización
("lo demás hacelo"):

- **Informe `revision-frontend-m0m1-2026-09-22.md` eliminado tras uso** (estaba en
  la raíz del workspace, fuera del conjunto cerrado). Su contenido útil ya vivía en
  `progress.md`/`history-2026-09.md` (decisiones D1-D4, tareas, criterios §5). Regla
  establecida: los informes de revisión son transitorios y se eliminan cuando su
  información útil fue consolidada.
- **`code-quality.md` §7 actualizado**: intro deja de decir "pocas pruebas"
  (82/82 gate); §7.3 exige `.test.ts` adyacente para toda lógica nueva/modificada en
  `src/lib/`; §7.4 agrega `npm test` al checklist de verificación continua y la regla
  de verificación visual declarada (Skill `groasis-design`). §10.2 vigente: crece por
  decisión (aprobada por el usuario en esta sesión).
- **`reviewer.md`**: nueva sección "Auto-reverificación tras corregir" — cuando el
  Reviewer corrige por autorización, la verificación final queda declarada como
  auto-revisión y se recomienda segunda lectura de Developer/Architect para lógica de
  contrato; se separan los hallazgos propios de los del resto del código.
- **`planner.md` Paso 7**: énfasis en verificar las métricas de `progress.md` contra
  la realidad al cerrar sesión (evita métricas desactualizadas como la de 60/6).
- **`.opencode/prompts/` eliminada** (categoría declarada pero sin archivos);
  mención eliminada de `AGENTS.md` y `workflow-architect.md` para no mantener
  carpetas/categorías vacías.
- Cierre de T9 en `progress.md`: verificación declarada con límites (server-side
  completo; confirmación visual del usuario pendiente).

## Revisión de calidad 2026-09-22 (Reviewer)

Revisión completa del codebase tocado en M0/M1 + validators/mocks, más ronda de
corrección autorizada por el usuario ("arreglá todos los issues hasta que la
calidad sea del 100%"). Resultado: **0 CRÍTICOS, 0 ALTOS; 3 MEDIOS + 7 BAJOS,
todos resueltos el mismo día.**

- **Homoglifo cirílico** `cuandо:` → `cuando:` en `src/lib/validators/search.ts`
  (U+043E; único encontrado en todo `src/` por barrido de bytes).
- **Mojibake** en 5 comentarios de `src/app/port.css` (líneas 2, 3768, 3772,
  3826, 3832: `‐`, `§`, `Dónde`, `anuló`) → corregidos.
- **`parseHeroFilters` all-or-nothing** → rewrite fail-soft por campo en
  `src/lib/hero-params.ts`: constante única `MAX_DONDE_LENGTH = 120`, validación
  independiente de `dia`/`franja`/`lat`/`lng`; el hook acota `setDonde` con
  `trim().slice(0, 120)`.
- **Sin tests del contrato URL** → creados `src/lib/hero-params.test.ts` (11) y
  `src/lib/mock/search.test.ts` (11): parseo/límites/fail-soft/round-trip,
  bloques y orden del mock (`recomendada ?? parciales[0]` y ``%2C`` de
  URLSearchParams verificados contra la implementación), `nextCursor`, lunes
  fijo (`vi.setSystemTime('2026-09-21T12:00:00')`), precio, favoritas,
  distancia, `priorizarPor`.
- **Dead code** `toggleService` en `src/hooks/use-hero-filters.ts` (interfaz,
  implementación y return; sin consumidores).
- **`prefers-reduced-motion`** → `globals.css` fuerza `scroll-behavior: auto`.
- **Popper "Dónde" frágil** en `src/components/organisms/Hero.tsx` (refoco
  durante el fade-out de 195 ms dejaba el popper cerrado) → `openDonde` cancela
  el timer antes del guard y revive con `revealDonde()`; sin depender del
  batching de React 19.
- **Formato** → doble espacio en `Autocomplete.tsx` (L100) y listbox
  sobreexplotado (dedent de L374-440 preservando CRLF/sin BOM); `return` pegado
  en `Ripple.tsx` (~L227).
- **`MockSearchResponse` sin `nextCursor`** → shape alineado a
  `SearchResponseDTO` (null en mock, con comentario del porqué).
- **Verificados, sin defectos:** el `@import` de Google Fonts es canónico vs.
  `DESIGN.md` (L97-102) y `tokens.css` (L1); `Button`/`Chip` se conservan como
  porteos para M2 (decisión de arquitectura de producto).
- **Gates finales:** `type-check` ✅, `lint` ✅, 82/82 tests (8 suites), `next
  build` ✅ (`ƒ /`, `○ /_not-found`, `ƒ /api/auth/[...nextauth]`, Proxy) y
  verificación SSR `GET /?servicios=1,2&dia=hoy` → 200 con Hero/H1/chip en el
  HTML inicial (37 KB), sin `BAILOUT`.
- **Barrido de prolijidad:** sin `TODO`/`FIXME`/`HACK` reales, sin
  `console.*`, sin archivos `.log`/`.bak`/`.tmp`/`.swp` en el workspace.
- **Consolidado en `docs/progress.md`** (sección "Revisión de calidad de código
  (2026-09-22) — cerrada").
- **Pendiente declarado (ya en progress):** T9 verificación visual (server-side
  verificado; confirmación en navegador a cargo del usuario). **Workflow mismo día:**
  ver entrada "Limpieza de workflow 2026-09-22" más arriba.

## Workflow Git establecido (2026-09-22, workflow-architect)

A pedido del usuario ("configuremos GitHub: manejo del repo, ramas, cuándo
commitear, subir") se alineó la práctica con el flujo documentado y se añadió
enforcement. El árbol sucio previo (28 modificados + 24 untracked) se partió en
4 bloques lógicos.

**Regla «Camino a `main`» (nueva, `docs/workflow.md`):**
- `docs/`, `README`, comentarios → push directo a `main`.
- `src/`, `prisma/`, `package.json`, `.github/` → **rama + PR obligatorio** con CI
  verde (incluye branch preview de Neon).
- Doc que describe código de un PR en curso viaja dentro de ese PR.

**Enforcement de Conventional Commits (doble local + remoto):**
- Local: husky + commitlint en `.husky/commit-msg` (header ≤ 72 chars), rama
  `chore/git-workflow`.
- Remoto: job `commitlint` en `.github/workflows/ci.yml` valida el rango completo
  de cada PR.
- `.gitattributes` saneado (`* text=auto eol=lf` + binarios), eliminando restos
  de Dyad y los warnings CRLF.
- `AGENTS.md`: todo commit (humano o agente autorizado) debe cumplir
  Conventional Commits — lo valida el hook local y CI.

**Decisiones de GitHub pendientes de configuración (requieren al usuario):**
- `gh` CLI no está instalado → los PRs se abren manualmente (links en el reporte).
- Protección de `main` (required checks, no force-push): **no disponible en repo
  privado con plan Free**; reinstalar cuando el repo sea público.
- Repo actualmente **privado**, proyectado público en el futuro.

**Árbol particionado (trabajo previo del reviewer incluido):**
1. `docs:` alinear workflow + limpiar documentación → `main` directo (da08632).
2. `chore/git-workflow` → husky/commitlint/.gitattributes/CI (91ce123).
3. `feature/ui-design-system` → UI showcase + mock search + hero-params (a2a0cbe).
4. `feature/favoritas-validators` → validators reservas/favoritas/whatsapp +
   borrador Favorita en schema.prisma (de3447c).

**Hallazgos de workflow del reviewer 2026-09-22 (cerrados el mismo día, ver
"Limpieza de workflow 2026-09-22" arriba):**
- Informe de revisión del reviewer en la raíz del workspace → **resuelto**:
  el informe se eliminó tras consolidar su contenido en `progress.md`/`history-2026-09.md`.
- `code-quality.md` §7.4: gates sin `npm test` → **resuelto**: agregado a §7.4 + regla de
  `.test.ts` adyacente en §7 + verificación visual declarada.
- `.opencode/prompts/` existe vacío → **resuelto**: eliminada junto con su mención en
  `AGENTS.md` y `workflow-architect.md`.
- Ciclo corrección-rerevisión no formalizado → **resuelto**: nueva sección
  "Auto-reverificación tras corregir" en `reviewer.md`.
- `CLAUDE.md` (alias de `AGENTS.md`) desapareció del working tree durante la
  sesión; no se commiteó. **Pendiente:** recrear si se quiere mantener la compatibilidad.

## Primer conflicto de merge resuelto con el workflow nuevo (2026-09-22)

- El PR `feature/ui-design-system` (#2) chocó con `main` en `package.json` y
  `package-lock.json` (deps UI vs devDeps de husky/commitlint del PR #1
  mergeado encima). Ejemplo real del flujo documentado en acción.
- Resolución canónica aplicada: `git checkout feature/ui-design-system` →
  `git merge origin/main` → `package.json` auto-mergeó limpio (secciones
  distintas) → para el lock se tomó la base de la rama y se **regeneró con
  `npm install`** (el lock es un derivado determinístico, no se edita a mano).
  Gates verdes (type-check/lint/tests 67) → `chore(deps): resolver conflicto
  de lock tras merge con main` (a8cda23) → push.
- Hallazgo menor abierto: warning de ESLint
  `import/no-anonymous-default-export` en `commitlint.config.mjs` (config
  — 0 errores, no rompe CI). Fix cosmético pendiente: asignar a variable
  antes del export.

## Segundo conflicto: favoritas (#4) — lock viejo por base anterior (2026-09-22)

- `feature/favoritas-validators` nació de `a2a0cbe` (estado de la rama UI
  **anterior** a su resolución de lock), por eso arrastraba el
  `package-lock.json` pre-husky y chocó con el lock ya regenerado de `main`.
- Simulación read-only con `git merge-tree --write-tree` confirmó el único
  archivo en conflicto (`package-lock.json`; `package.json` auto-mergeó).
- Resolución: `git merge origin/main` → `git checkout --theirs
  package-lock.json` (la rama no cambia `package.json`, así que el lock final
  es exactamente el de `main`) → `npm install` de verificación → gates verdes
  (type-check/lint/82 tests) → `chore(deps): resolver conflicto de lock tras
  merge con main` (eb7daca) → push.
- Segunda vuelta: el job `commitlint` del CI marcó el PR porque el header del
  commit original `feat(validation)` tenía 80 chars — fue creado **antes** de
  que existiera el hook, y el CI valida el rango completo del PR (funciona,
  tapa el hueco). Fix: reescritura de historia pre-merge (única práctica
  aceptable) — rama recreada sobre `main`, `cherry-pick -n de3447c` y commit
  con header conforme (`feat(validation): validators de reservas, favoritas
  y whatsapp`, 62 chars → ac20673) → gates verdes → `push --force-with-lease`.
  El diffs de código es idéntico, solo cambió el mensaje.
- Resultado: los 3 PRs mergeados y el lock de `main` es el canónico; el PR #4
  quedó sin conflicto y con commitlint verde (post-reword ac20673); queda
  pendiente post-merges local: `git pull --rebase` + `npm install` (activa el
  hook local) + sanity final de gates.

## Cierre de la intervención de workflow (2026-09-22)

- Verificación final completa: `main` limpio y sincronizado (solo rama
  restante), 3 ramas locales muertas borradas (subconjunto verificado por
  árbol, no por SHA), gates 82/82 + type-check + lint + build en verde,
  hook local confirmado vía `core.hooksPath` (husky v9).
- Auditoría de instrucciones de agentes (`.opencode/agents/`): los 5 agentes
  que tocan Git ya referenciaban `docs/workflow.md` + `AGENTS.md`. Faltaba:
  - `workflow-architect.md`: no referenciaba `docs/workflow.md` en sus reglas
    custodiadas; descripción de `docs/` decía "12 + histórico" sin listar los
    aprobados entre sesión. Actualizado: regla Git con referencia al flujo
    operativo (GitHub Flow, Camino a main, Conventional Commits, squash) y
    conjunto cerrado descripto completo (12 del planner + setup.md +
    workflow.md + dbml-reference.md + historical).
  - `ui-curator.md`: tenía la regla de autorización pero no la referencia a
    `docs/workflow.md`. Alineada con la sección estándar de los demás agentes.
- Hallazgo menor abierto (sin tocar, requiere decisión del usuario): el set de
  `docs/` en filesystem tiene 16 .md — los 12 del planner + setup.md +
  workflow.md + dbml-reference.md + history-2026-09.md — mientras que
  `AGENTS.md` aún dice "12 listados en el planner"; verificar si `dbml-reference.md`
  pertenece al conjunto oficial o es drift.

---

## Sesión de diseño Hero `/` (2026-09-23)

Informe `informe-sesion-hero.md` (raíz del workspace) consumido y eliminado; el conocimiento
se distribuyó a su hogar: composición a `screens.md`, decisión/excepción a `decisions.md`,
pendientes a `progress.md`.

- **Decisiones de la sesión (Frontend + usuario):** mínimo texto + iconos/animación para
  comunicar; chips con dibujo (tijera/espejo/ojo/palette/cara), no letras; X por campo sin
  empujar layout; CTA `Descubrir` como 4° segmento del box (difió el CTA en fila de
  `screens.md`, actualizado); foto real `hero.webp` + velo negro (descartada ilustración de
  mapa); wording rubro-neutro (H1 «Encontrá tu lugar. Tu estilo.»); iconos del port primero,
  Solar solo si falta (excepción ya en `decisions.md`).
- **Excepciones aprobadas (documentadas en código):** (1) blanco sobre Ámbar 600 (3.2:1,
  válido solo para texto grande; alternativa que pasa todo: `#B45F05`); (2) sombra de texto
  mínima (`0 1px 10px` 30%) solo en «Tu estilo.».
- **Hallazgos técnicos (patrones ya aplicados en código):** muesca del outlined = legend
  espejo con MISMO icono/medida (afecta TextField/Autocomplete); `overflow:hidden` vs
  fieldset (altura fija + nowrap, nunca recorte); doble `router.replace` con estado viejo se
  pisa → un solo update (`clearCuando()` en `use-hero-filters.ts`); ripple faltante en 7+
  controles → `RippleButton`/`RippleOption` en `ui/`; assets: `brush.svg` 150KB como fondo
  externo con clip-path, `hero.webp` 228KB (era PNG 1.8MB).
- **Faltantes verificados del port** (grep, set solar ~119 svg): `gps`/`mirror` inexistentes;
  `scissors`/`cosmetic`/`eye`/`palette` lineales inexistentes en el set (bold/duotone solo)
  → traídos de Iconify Solar (CC BY 4.0) con comentario de origen; `brush.svg` es asset del
  usuario, no Solar.
- **Pendientes repartidos:** verificación visual del usuario en navegador (progress, cierre
  M1); recorte de `hero.webp` en mobile (tarea Frontend M2); `screens.md` actualizado (CTA
  4° segmento, wording); M2-M6 sin cambios de alcance.

---

## Sesión header + filtros (2026-09-24, Frontend + usuario)

Ronda larga sobre la barra rápida, el panel y los filtros. Todo implementado con
gates verdes (type-check + lint + 94 tests + build) y capturas headless de
verificación (hero, chips, dropdown abierto, tinta del ripple).

### Decisiones cerradas por el usuario (aplicadas)

1. **Iconos hero/header** (excepción `decisions.md` ampliada): Dónde label+lista
   `solar:point-on-map-bold-duotone`; Qué label `icon-park-outline:makeups`
   (Apache 2.0); chip de ubi + pill `solar:map-point-wave-bold-duotone`;
   pills del header con icono de campo (opción A, coherencia).
2. **Header sólido salvia tenue a prueba** (`sage-100`, pastilla blanca intacta).
3. **Tres superficies y sus funciones:** hero = rápido y acotado; quick del
   header = solo ver + quitar; panel = completo, nace de la barra.
4. **Panel, orden nuevo:** Buscar > Dónde (texto + GPS + distancia) > Día
   (presets + calendario real 1 mes) > Hora (presets + slider doble 8–23h)
   > Servicios (igual Hero) > Precio (hasta $X, máx $50.000 step $500) +
   footer con conteo vivo + `Limpiar todo`. Rápidos por sección.
5. **Modelo a rangos:** `desde/hasta` + `horaDesde/horaHasta`; los presets
   escriben rangos; etiquetas derivadas (`Hoy`, `jue 24 → sáb 26`, `14–19h`);
   `dia/franja` viejos se descartan fail-soft. `screens.md` actualizado.
6. **Barra rápida:** toggle sort adentro (un solo
   `solar:sort-from-top-to-bottom-bold`, rota 180°), sin lupita; el fondo
   abre salvo en chips; panel con revelado por recorte (antes accordion por
   altura: se trababa re-maquetando el calendario).
7. **Vocabulario quitar:** tacho monocromo por item (chips/pills/deletes, tapa
   al hover) + escoba `streamline-plump` (CC BY 4.0) para borrar-todo
   (limpiadores de campo + footer). `ui/trash-icon.tsx`, `ui/broom-icon.tsx`.
8. **Ripple:** en todo clickeable salvo animación propia del port (text field).
   Tinta del fondo solo en la barra (en campos se retiró); vida mínima 250ms.
9. **RangeSlider doble** (port 419) en `ui/Slider.tsx`; `lib/localities.ts` y
   `ui/service-icons.tsx` compartidos.

### Hallazgos técnicos

- El `:not()` amplio sobre el control rompió el `fieldset` (lo sacó de su
  `absolute` y pintó píldoras fantasma): verificar reglas anchas contra
  absolute del port; se detectó y corrigió con captura headless.
- El giro del port en el botón + el giro animado del svg sumaban 360° (la
  flecha "no rotaba"): el giro vive solo en el svg (`.rotate-icon`).
- `useRipple` no sirve en contenedores con botones (secuestra Enter/Espacio):
  `useBarRipple` solo-puntero reutilizando sus clases.
- Harness CDP propio (click real + medición de tinta + capturas) para probar
  lo interactivo sin adivinar; scripts en `Temp/opencode` (fuera del repo).

### Pendientes y candidatos (no implementar sin cierre)

- **ABIERTO — ripple invisible en el navegador del usuario aun con hold,**
  con tinta probada en DOM + fotos headless. Marcador de frescura: escobas =
  código actual. Si persiste en fresco: cambiar de mecanismo.
- Verificación visual del usuario en navegador (recargas duras; el HMR no es
  confiable con archivos nuevos).
- Tinte `sage-100`: consagrar al paquete o revertir (puntual por ahora).
- `GpsIcon` duplicado Hero/panel → módulo compartido al tercer uso.
- Menú de perfil sin ripple (plomería de refs BaseUI; fuera del flujo).
- `screens.md`: wording hero y resto sin cambios.

---

## Asignación de modelos free + retiro de ui-curator (2026-10-09, workflow-architect)

- Investigación previa (benchmarks oficiales, `opencode.ai/data`, comunidad):
  Space Bunny constructor elite pero pésimo cazando bugs; Big Pickle obrero
  generoso con Atlas-QnA 50.8% (no oráculo); Muse contributor = mismo cerebro,
  techo xhigh en free + tier frágil; Step 5 free de ~1 semana (vence ~15/10).
- `opencode.json`: titulares + `fallback_models` (2 por agente, plugin
  `@razroo/opencode-model-fallback`) + limpieza del override muerto de
  `nex-n2.5-pro:free` + `compaction.keep.tokens: 12000`. Frontmatter de los
  `.md` unificado como fuente única de `model` (developer divergía: `.md`
  minimax vs json nex, ambos muertos).
- ui-curator eliminado (`.opencode/agents/ui-curator.md` borrado): sin app
  OpenDesign su checklist no tiene consumidor. Preservado: `MAPPINGS.md` (4
  precedentes, ahora los consulta `groasis-design`), `ADAPTATION.md` (todo
  pendiente, vigente), paquete de tokens (dueño: Frontend). Actualizados
  `workflow.md` (fila), este archivo y `decisions.md`.
- Estructura resultante: 5 agentes + workflow-architect supervisor (con modelo
  propio por primera vez). Probar primero: planner+Step 5 en español,
  architect+big con contratos, frontend+bunny en Max.
- Post-cierre (mismo día): `settings` modernizado (default a muse-contrib,
  `largeModel` no documentado eliminado, smallModel big-pickle para títulos);
  built-ins `build`/`plan` deshabilitados (`disabled: true`, no se usan y
  ensucian Tab/catálogo).
- Carpeta `.opencode/research/` (nueva, fuera del conjunto cerrado de docs):
  `free-models.md` con fichas verificadas de los 30 free al 2026-10-09
  (specs medidas, benchmarks con fuente, comunidad, caveats). Sin asignaciones
  a agentes a propósito; re-verificar con `free-models.ps1` (staleness guard).