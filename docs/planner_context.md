# Contexto estratégico del Planner

Contexto de trabajo del Planner entre sesiones. **No repite** decisiones (`decisions.md`),
requisitos (`requirements.md`), visión (`vision.md`) ni estado (`progress.md`).
Solo razonamiento vivo: hipótesis, preguntas, riesgos y preferencias del usuario.

Las decisiones pendientes con propuesta concreta viven en `docs/drafts.md`; acá solo el
razonamiento estratégico que las rodea.

---

## Líneas de razonamiento vigentes

- Stack: Next.js 16 + TypeScript + Neon/PostgreSQL + Prisma 7 + NextAuth.js v5 + Tailwind v4
  + TanStack Query + Vercel. Monolito modular, multitenancy día 1 (RLS + Proxy), API-first SSR híbrido.
- **Identidad UI vigente:** Salvia `#4E6347` + Ámbar `#D97706` (ver `design.md`). Tipografías
  DM Serif Display (display, una vez por vista) + Manrope (títulos) + Inter (cuerpo/UI).
  La UI anterior Forest + Terracota está obsoleta; el UX de `screens.md` sigue vigente.
- **UI desde plantilla:** la UI del producto se construye desde `showcase-port` (plantilla
  terminada) vía exportación + capa Salvia/Ámbar (Skills `groasis-design`, `groasis-assets`).
  Prohibido recrear lo exportable y reintroducir la identidad vieja.
- **Reescritura UI arranca por la pantalla principal `/`** (screens.md): es la única pantalla
  pública detallada y el piloto OpenDesign validado apuntaba a ella. Se maqueta consumiendo
  los mocks existentes (`src/lib/mock/`) que ya implementan la forma de los contratos
  (search/slots/tenants), sin backend nuevo. La base de componentes que se construya acá
  (header, cards, popup, chips, botones) se reutiliza en Fase 1 (dashboard, CRUD, agenda).
- Multitenancy RLS + middleware: defensa en profundidad, aislamiento garantizado a nivel BD.
- La agenda es el núcleo: disponibilidad ≠ "horario vacío" sino "¿este horario sirve para este servicio?".
- Los canales cambian, la operación es una sola. La IA es evolución, no producto inicial.
- Identidad del cliente mínima y persistente; no CRM al inicio.
- "Automatizar lo normal y hacer visible lo extraordinario" rige cada decisión.
- **Servicios dinámicos:** catálogo global + config por tenant; la disponibilidad se calcula
  según la combinación elegida por el cliente.
- **Schema en DBML:** diseño en `docs/schema.dbml` (dbdiagram.io), código en
  `prisma/schema.prisma`. Ver `docs/data-layer.md` para el contrato operativo.
- **Iconos:** SVG inline del port como fuente canónica; excepción SOLAR (CC BY 4.0) aprobada
  para Hero con atribución diferida a M6 (ver `decisions.md`).
- **Animaciones:** diferidas a M6 (incluye CTA hero→explorer); M1 funciona sin animación.

## Hipótesis abiertas

- El cliente se identifica cross-channel por dato mínimo (teléfono / nombre + contacto).
- WhatsApp V1 (`wa.me` con contexto, sin bot) alcanza para el MVP; V2 (Cloud API) solo con
  costo aceptado. Decisiones a confirmar en `docs/drafts.md` §6.
- Matching de mensajes WhatsApp Fase 5 puede bastar con patrones simples, sin IA.
- El motor de disponibilidad puede arrancar con reglas modulares y crecer sin reescribirse.
- El MVP (agenda + reservas + WhatsApp) valida el mercado de barberías/estética.
- La agenda semana/día es la pantalla crítica del profesional ("llega → consulta → atiende → se va").
- El portal cliente debe ser radicalmente simple: necesidad → buscar → filtrar → elegir → reservar.

## Preferencias del usuario (cómo trabajar con él)

- **Preguntar antes de ejecutar comandos:** explicar qué, por qué y alternativas antes de proceder.
- **Planificar, no implementar:** el Planner documenta y planifica; no edita código ni ejecuta
  implementación. Lo técnico se delega a Architect (qué vs cómo).
- **Git:** ningún agente opera Git sin su autorización explícita en esa tarea. Nunca.
- **Separa "lo que dice la investigación" de "lo mejor para este proyecto."** Presentar primero
  la recomendación estándar y después la propuesta concreta para Groasis con su trade-off.
- **Pondera simplicidad vs complejidad:** lo suficiente sin sobre-ingeniería.
- **Aclara la justificación para que un reviewer no la "corrija":** dejar el motivo escrito
  (ej. `// NOTA PARA EL REVIEWER`) cuando se rompe una regla estándar a propósito.
- **Investigar con múltiples fuentes** antes de cerrar decisiones técnicas importantes.
- **Decisiones fundamentadas, no por moda.**

> **Consecuencia para el equipo:** toda propuesta trae (1) lo que dice la
> investigación, (2) qué se propone para Groasis y por qué, (3) justificación escrita.

## Criterios ante decisiones nuevas

1. ¿Hace a Groasis mejor gestionando la relación negocio-clientes, o es otra cosa?
2. ¿A quién ayuda? ¿Qué problema concreto resuelve?
3. ¿Reduce trabajo del profesional / fricción del cliente?
4. ¿Fortalece la automatización? ¿Mantiene el núcleo?
5. ¿Agrega complejidad innecesaria?

## Preguntas abiertas (investigación)

- ¿Cómo vincular al mismo cliente entre WhatsApp y webapp sin perfil complejo?
- ¿Qué formato de mensaje WhatsApp da mejor experiencia de reserva/disponibilidad?
- ¿Cómo integrar valoraciones de mapas sin sistema propio ni API compleja?
- ¿Impacto real de los límites del free tier de Neon al crecer tenants?
- ¿Theming por tenant futuro (brand colors por barbería) sin romper la base?
- ¿Carga de disponibilidad en tiempo real sin peticiones excesivas (debounce + caché)?
- OpenDesign (decisiones pendientes del usuario): ¿piloto por A (Studio sobre el repo) o B (prototipo aislado)? ¿contrato de marca directo (`design.md`/`screens.md`) o `DESIGN.md` derivado one-way? ¿motor OpenCode o BYOK aparte? — el loop ya se validó (2026-09-21); hoy la pantalla `/` se construye desde el port, sin depender de esta decisión.
- **Orden DOM Header/Hero:** precondición de M2 — `screens.md` exige header sticky transparente→sólido sobre el hero; hoy el DOM tiene Hero antes de SiteHeader. Definir si se reordena en M1 o M2 (M1 cerrado sin reordenar → queda para M2).
- **Jerarquía del ámbar (resuelta parcialmente):** la resuelve Frontend por zona vía Skill `groasis-design` en M1 (hero), M3 (cards) y M5 (popup). Si emerge un principio reutilizable, se propone a `design.md` con confirmación.

## Riesgos a monitorear

- Motor de disponibilidad incorrecto = pérdida de confianza en la agenda. Pruebas rigurosas Fase 2.
- Identidad cross-channel puede costar más investigación de lo previsto.
- Free tiers (Neon, Vercel, real-time) pueden generar costos al crecer. Monitorear límites.
- Monolito modular con 1 dev: disciplina de límites crítica si el equipo crece.
- Reescritura UI desde showcase: no reintroducir identidad vieja; no recrear lo exportable.
- Mapa con pins en vivo: debounce + caché, `Mostrar más` progresivo.
- Popup de reserva: simple y claro, solo campos estrictamente necesarios.
- Reescritura UI pantalla `/`: sin backend real → los mocks dan la forma; riesgo de que la UI "dependa" de datos de prueba (el mock debe reemplazarse 1:1 por la query de Fase 2 sin tocar la UI).
- Leaflet + Next 16/React 19: riesgo de peers incompatibles o problemas SSR (window/document). Mitigación: dynamic import `ssr:false` y wrapper aislado; si `react-leaflet` falla, wrapper vanilla.
- "Un solo ámbar por vista" con 3 CTA candidatos en la misma pantalla (hero/cards/popup): riesgo de violar la disciplina de marca si no se define la jerarquía antes de pintar.
- Alcance del popup (servicios + slots + profesional + resumen + auth inline): es casi una pantalla aparte; mantenerlo minimalista y rehacer los tests si crece.

---

## Nota sobre este documento

Liviano por diseño. Si una hipótesis se confirma o descarta, sale de acá: a `decisions.md`
(decisión), `requirements.md` (requisito), `drafts.md` (propuesta pendiente) o se elimina.
Si una pregunta se responde, sale de acá.

---

## Documentos de trabajo (conjunto cerrado)

Lista única y vigente: `Groasis/AGENTS.md` (raíz del workspace), sección "Documentación".
Incluye este archivo, `drafts.md`, `setup.md`, `workflow.md` y `dbml-reference.md`.
Cada información tiene un hogar único; no crear documentos nuevos sin aprobación del
usuario. Los `history-2026-09.md` / `history-2026-10.md` son registro histórico
consultable, no documentos de trabajo. Diseño de BD: `schema.dbml` → `prisma/schema.prisma`
(ver "Fuentes de verdad" en `Groasis/AGENTS.md`).
