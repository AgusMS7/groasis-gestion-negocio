# Archivo histórico — Groasis (hasta 2026-09-20)

Registro consultable, fuera del flujo diario. Lo vigente vive en los 12 documentos de
trabajo; acá solo historia y backlog rescatado.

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
