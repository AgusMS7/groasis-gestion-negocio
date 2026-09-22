# Progreso del proyecto

Estado actual de Groasis. Solo presente y siguiente paso; la historia vive en
`docs/history-2026-09.md`.

---

## Estado general

| Campo | Valor |
|------|-------|
| **Fase actual** | 0 cerrada → Reescritura UI (pantalla `/` desde showcase-port) → Fase 1 |
| **Última actualización** | 2026-09-22 (revisión frontend M0/M1 cerrada + revisión de calidad de código cerrada: 0 críticos/altos, 82/82 tests) |
| **Bloqueadores** | Decisiones de `docs/drafts.md` §6 (bot WhatsApp + identidad sin cuenta) — no bloquean UI ni Fase 1 |

---

## Lo que está hecho (Fase 0)

- Visión, stack, arquitectura, requisitos, roadmap: documentados.
- Repo Next.js 16 + TypeScript + Tailwind v4; Prisma 7 + Neon (migraciones al día, RLS en 13 tablas, rol `app_user` sin BYPASSRLS).
- Auth.js v5 (Google + Facebook + email/password, JWT, `/dashboard` protegido, `proxy.ts` con tenant slug).
- CI/CD A1+B2 verificado (branch preview Neon en PRs; push a main solo calidad).
- 82 tests Vitest pasando; `type-check` + `lint` + `build` OK.
- Capa de datos de referencia (`data-layer.md` + `src/lib/domain.ts`); validators Zod de los 6 contratos borrador (`src/lib/validators/`) + mocks (`src/lib/mock/`).
- Workflow de agentes migrado: planner, architect, frontend, developer, reviewer; Skills `groasis-design` y `groasis-assets`; identidad Salvia/Ámbar en `design.md`; UX vigente en `screens.md`; borradores en `drafts.md`.

## Supersedido (no retomar sin decisión explícita)

- UI Forest + Terracota (componentes en `src/components/`, `globals.css`, `portal.html`, prompts Stitch): **obsoleta**. Se reescribe desde `showcase-port` con identidad Salvia/Ámbar.
- `button-showcase/` (build MUI compilado, `AI_COMPONENT_GUIDE.md`, `PROMPT_OPENDESIGN.md`): **obsoleto** (2026-09-21). Fuente única de assets: `showcase-port/`.

---

## Qué sigue

| Tarea | Estado |
|--------|--------|
| Pantalla principal `/` (screens.md) desde showcase-port + Salvia/Ámbar | ▶ En plan (hitos M0–M6 abajo) |
| Verificar CI y carpeta `minimal ui/` | ✅ **Hecha (2026-09-21):** `.github/workflows/ci.yml` existe (7 KB); la carpeta `minimal ui/` ya no existe en la raíz. Pregunta cerrada en `planner_context.md`. |
| Piloto OpenDesign (loop validado 2026-09-21) | ✅ Loop validado; código retirado en reset UI mismo día — la pantalla `/` se reconstruye desde el port (no depende de OpenDesign) |
| Instalar Leaflet+OSM | ⬜ Pendiente (requisito del hito M4) |
| Iniciar Fase 1 (CRUD de dominio + Agenda visual) | ⬜ Pendiente (después de la base UI) |

---

## Plan: pantalla principal `/` (Hero + Header + Explorer + B2B/Footer + Popup)

Se construye según `screens.md` (única pantalla pública detallada), desde `showcase-port` +
tokens Salvia/Ámbar (Skill `groasis-design`, `groasis-assets`), consumiendo los mocks de
`src/lib/mock/` que ya implementan la forma de los contratos (search, tenants, services,
tenantsServices, semáforo de availability). Los componentes base que se construyan acá se
reutilizan en Fase 1.

Dependencias presentes: `@base-ui/react` 1.7, `react-day-picker` 10, `motion`, `date-fns`,
`globals.css` con tokens listo, `layout.tsx` base listo. **Iconos: SVG inline del port, sin
librería npm** (eliminadas `lucide-react`, `@iconify/react`, `material-symbols` el 2026-09-21).
Falta instalar Leaflet (M4) y crear el mock de slots (M5).

| Hito | Contenido | Responsable | Criterio de fin |
|------|-----------|-------------|-----------------|
| M0 | Scaffold: `src/app/page.tsx` con las 4 zonas esqueleto + base de componentes mínima (sin estilos finos) | Frontend | `build` OK; `/` renderiza Hero/Header/Explorer/B2B+Footer en blanco |
| M1 | Hero: Qué (catálogo desde mock services) + Dónde (texto + geolocation opcional) + Cuándo (chips `Hoy/Mañana/Esta semana` + franjas) + CTA `Descubrir ↓` (ancla a `#explorer`; animación fade+slide diferida a M6) | Frontend | Filtros del hero setean estado compartido → URL params; Hero en HTML inicial (SSR, sin bailout) |
| M2 | Header (logo \| `Groasis para tu negocio` \| perfil/sesión Auth.js \| toggle tema oculto sin tokens) + barra específica colapsable con pills resumen + lupita. Login = **modal con steppers del showcase** (decisión 2026-09-21), reutiliza `src/lib/auth` | Frontend | Header sticky, estado de sesión real, pills reflejan filtros |
| M3 | Explorer cards + minicards: 4 secciones desde `runMockSearch`, `Recomendada` destacada (badge "Top Pick"), indicador de encaje (pin + pill + forma, nunca solo color), ♥ display, `Mostrar más` (corte client-side del mock), empty estado "nunca seco" | Frontend | Bloques correctos según filtros; orden por `priorizarPor`; a11y teclado |
| M4 | Mapa Leaflet+OSM: pins (salvia normales / ámbar recomendada), minicard en hover/click, sync hover card↔pin, `Mostrar más` agrega pins | Frontend + Architect | Mapa SSR-safe renderiza los 9 tenants del mock con sync |
| M5 | Popup de reserva: servicios editables (recalcula total), Cuándo slot concreto (mock de slots con `SlotsResponseDTO` + `closest`), profesional, resumen sticky, auth inline (sin modal-sobre-modal, persiste URL/localStorage), WhatsApp toast "en desarrollo" | Frontend + Developer (mock de slots) | Flujo completo sin sesión: popup → auth → vuelve intacto |
| M6 | B2B (`Groasis para tu negocio`) + Footer + responsive 3 breakpoints + states (skeleton loading) + `prefers-reduced-motion` | Frontend | 3 breakpoints OK (≥1024 / 768–1023 / <768 bottom-sheet); sin scroll horizontal |

**Orden:** M0 → M1 → M2 → M3 → M5 (M4 puede ir en paralelo tras M3). M6 cierra.
**Decisiones tomadas:** login = modal con steppers del showcase (2026-09-21); jerarquía del
ámbar la resuelve Frontend por zona vía Skill. Ver `decisions.md`.
**Pendientes de alinear con stack:** resueltos el 2026-09-21 — TanStack Query queda declarado
sin instalar (se instala con server-state real); iconos unificados en SVG del port (0 librerías
npm); `components.json` eliminado. Orden logrado: M0 → M1 → M2 → M3 → M5 (M4 en paralelo tras
M3, instala Leaflet).

---

## Alineación de stack (2026-09-21)

- **ShadcnSpace** reemplazado por **showcase-port + tokens Salvia/Ámbar + `@base-ui/react`**
  en todos los docs (`decisions.md`, `architecture.md`, `setup.md`, `roadmap.md`). Las Skills
  y `code-quality.md` ya apuntaban a esta modalidad desde el reset de UI.
- **Ejecutado 2026-09-21:** desinstaladas `lucide-react`, `@iconify/react`, `cn`,
  `class-variance-authority`, `material-symbols` (0 usos; `cn` redundante con `cn()` local en
  `src/lib/utils.ts`). Eliminado `components.json`. `layout.tsx` sin import de la font de
  iconos; comentario obsoleto de `services.ts` corregido. **Verificado:** type-check, lint, 60
  tests Vitest y `next build` OK. TanStack Query queda declarado, sin instalar (server-state real).
  **Regla nueva:** los iconos del producto son SVG inline provenientes del port, nunca una
  librería npm de iconos.

---

## Métricas

| Métrica | Valor |
|---------|-------|
| Tests | 82/82 Vitest |
| Tablas en BD | 20 (dominio + Auth.js) |
| Migraciones | al día (`migrate status` up to date) |
| CI | verde en push a main; camino de PRs validado |
| Agentes / Skills | 7 agentes (6 de trabajo + workflow-architect supervisor), 2 Skills |
| Documentos de trabajo | 12 (conjunto cerrado) + `history-2026-09.md` (archivo) |

---

## Decisiones pendientes (no bloquean Fase 1)

Ver `docs/drafts.md`: favoritas, slots, search, precios (Fase 2/3) y WhatsApp V1/V2 + identidad (Fase 5). Proveedor real-time (Fase 4), email transaccional (Fase 3), ratings externos (Fase 6).

---

## Pendientes de la revisión frontend M0/M1 (2026-09-22)

**Decisiones aprobadas (ver `decisions.md`):**
- D1: Limpieza del middleware — quitar redirecciones a `/dashboard` y `/login` (rutas muertas).
- D2: Iconos SOLAR — excepción aprobada con atribución diferida a M6.
- D3: Animación CTA — diferida a M6 (M1 queda con CTA funcional sin animación).
- D4: `@base-ui/react` reservada; `tailwind-merge` para desinstalar.

**Tareas post-decisiones — completadas (verificado por Reviewer 2026-09-22):**

| Agente | Tarea | Estado |
|--------|-------|--------|
| Frontend | T1: SSR del Hero — `src/app/page.tsx` lee `searchParams` y pasa `initialFilters` al Hero; `useSearchParams` que disparaba el bailout quitado del hook. `GET /` verificado con el Hero en el HTML inicial | ✅ Hecho |
| Frontend | T3: Registro de faltantes del port (iconos SOLAR) en `docs/drafts.md` §7 (D2) | ✅ Hecho |
| Frontend | T6: `clearAll` eliminado de `src/hooks/use-hero-filters.ts` | ✅ Hecho |
| Frontend | T7: Comentarios de `src/app/layout.tsx` y `port.css` corregidos (orden globals→port) | ✅ Hecho |
| Frontend | T9: Verificación visual declarada — correr `npm run dev`, revisar desktop + mobile + `prefers-reduced-motion`, declarar qué se pudo verificar | ⏳ Pendiente — requiere browser |
| Developer | T5: `tailwind-merge` desinstalado de `package.json` | ✅ Hecho |
| Developer | D1: `src/proxy.ts` limpio — sin redirecciones a `/dashboard` ni `/login`; sin `/portal.html`; solo tenant slug + auth básica | ✅ Hecho |
| Developer | D4: `package.json` `_reserved` documenta `@base-ui/react` y dependencias de M2/M5 | ✅ Hecho |
| Architect | D1: Limpieza del proxy validada (sin redirecciones a 404; `isPublicRoute` sin `/portal.html`) | ✅ Hecho |
| Architect | T1: Aprobado que `/` sea dinámica (filtros por URL; SSR híbrido) — build muestra `ƒ /` | ✅ Hecho |

**Revisión de calidad de código (2026-09-22) — cerrada:**

Auditoría del codebase tocado en M0/M1 + validators/mocks, con ronda de corrección
completa (usuario autorizó: "arreglá todos los issues"). Resultado: 0 CRÍTICOS,
0 ALTOS; 3 MEDIOS + 7 BAJOS, todos resueltos el mismo día.

- **Homoglifo cirílico** `cuandо:` → `cuando:` en `src/lib/validators/search.ts` (U+043E).
- **`parseHeroFilters` all-or-nothing** → rewrite fail-soft por campo (`src/lib/hero-params.ts`):
  `MAX_DONDE_LENGTH` (120) como constante única, validación parcial de `dia`/`franja`/`lat`/`lng`;
  setter `setDonde` del hook acotado con `trim().slice(0, 120)`.
- **Sin tests del contrato URL** → nuevos `src/lib/hero-params.test.ts` (11) y
  `src/lib/mock/search.test.ts` (11): parseo/límites/fail-soft/round-trip, bloques y orden del
  mock, `nextCursor`, lunes fijo (`vi.setSystemTime`), precio, favoritas, distancia.
- **Mojibake** en 5 comentarios de `src/app/port.css` (solo comentarios → corregidos).
- **Dead code** `toggleService` en `src/hooks/use-hero-filters.ts` (sin consumidores → eliminado).
- **`prefers-reduced-motion`** → `globals.css` fuerza `scroll-behavior: auto` dentro del media query.
- **Popper "Dónde" frágil** (refoco durante fade-out de 195 ms) → `openDonde` cancela el timer
  antes del guard y revive con `revealDonde()`; ya no depende del batching de React 19.
- **Formato** → doble espacio en `Autocomplete.tsx` y listbox sobreexplotado (dedent L374-440);
  cleanup de `return` pegado en `Ripple.tsx`.
- **`MockSearchResponse` sin `nextCursor`** → shape alineado a `SearchResponseDTO` (null en mock).
- **Verificaciones:** `type-check`, `lint`, 82/82 tests, `next build` y
  `GET /?servicios=1,2&dia=hoy` (200, Hero en HTML inicial, sin bailout).
- **Sin defectos (verificados):** el `@import` de Google Fonts es canónico vs. `DESIGN.md`/`tokens.css`;
  `Button`/`Chip` se conservan como porteos para M2 (decisión).

**Nota Reviewer 2026-09-22:** `port.css` recibió fixes menores de compatibilidad CSS
(`appearance: none;`, `print-color-adjust`). El `toggleService` que se marcó como candidato en
esta sección quedó eliminado en la revisión de calidad (fila de arriba).

**Precondición de M2:** el orden DOM actual (Hero antes de `SiteHeader`) no rompe hoy (esqueleto M0), pero `screens.md` exige header sticky transparente→sólido sobre el hero → **dejar anotado como precondición de M2** (reordenar DOM si es necesario).

**Criterios de cierre de la iteración (ver `revision-frontend-m0m1-2026-09-22.md` §5):**
- `GET /` devuelve Hero completo en HTML inicial (sin bailout ni salto de layout).
- Proxy consistente con D1 (sin redirecciones a 404; sin `/portal.html`).
- `docs/drafts.md` registra excepción de iconos SOLAR (D2).
- Dependencias: `tailwind-merge` fuera; `@base-ui/react` decidida (D4).
- Gates: type-check + lint + test + build OK; verificación visual declarada.
- Firma del Reviewer: sin hallazgos ALTOS ni CRÍTICOS pendientes.
