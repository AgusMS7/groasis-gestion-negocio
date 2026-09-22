# Roadmap de Groasis

Fases progresivas e iterativas. Cada fase entrega un valor concreto y verificable. Las fases se construyen sobre las anteriores sin depender de funcionalidades futuras.

---

## Fase 0 — Setup del repo, CI/CD, Auth y base de datos ✅ CERRADA

**Objetivo:** Tener el proyecto inicializado, el pipeline de desarrollo funcionando y la autenticación operativa con multitenancy desde la primera línea de código.

**Entregable demo-able:** Profesional puede loguearse con Google y ver un dashboard vacío dentro de su tenant. ✅ **Logrado.**

**Dependencias:** Ninguna (fase fundacional).

**Estado:** **Completada.** Todo lo fundacional está validado: repo Next.js 16 + TypeScript + App Router + Tailwind + shadcn/ui (base inicial de UI — superada por showcase-port el 2026-09-21), Prisma 7 + Neon, Auth.js v5 (Google + Facebook + Email), Tenant resolution + RLS, proxy.ts, 45 tests Vitest pasando, build + type-check OK, workflow CI rediseñado (A1+B2 — branch preview de Neon en PRs, solo calidad de código en push a main; falta subir y verificar primer run).

**Tareas:**

- ✅ Inicializar repo Next.js 16 con TypeScript, App Router, Tailwind y shadcn/ui.
- ✅ Configurar Prisma + Neon (Postgres serverless) con schema base.
- ✅ Configurar NextAuth.js con Google OAuth y JWT.
- ✅ Implementar Middleware de autenticación y tenant (`proxy.ts`).
- ✅ Definir esquema base de Prisma: Tenant, User, Role (+ dominio completo traducido desde `docs/schema.dbml`).
- ✅ Configurar CI/CD (GitHub Actions + Neon branch preview), decisión **A1+B2** (PR→branch preview con migraciones + RLS check; push a main→solo calidad de código). **Listo y verificado al 100% (2026-09-04):** push a main VERDE; camino A1 de PRs validado (branch preview + `db:deploy` + `db:check` con `app_user` + limpieza); smoke test del PR #1 mergeado con `cleanup` OK. `AUTH_SECRET` sincronizado en GitHub.
- ✅ Implementar RLS de PostgreSQL para aislamiento de tenant.
- ✅ Documentar variables de entorno y setup de desarrollo.

**Riesgos:**
- CI/CD 100% verificado (push a main verde, camino A1 de PRs validado, smoke test PR #1 mergeado con `cleanup` OK, `AUTH_SECRET` sincronizado en GitHub). Sin riesgos pendientes en esta área.
- Configuración de RLS bien implementada — validada manualmente en producción.

---

## Fase 1 — CRUD de dominio + Agenda visual

**Objetivo:** Que el profesional pueda configurar su negocio y ver su operación en una agenda visual.

**Entregable demo-able:** Dashboard del profesional con agenda semana/día, CRUD de servicios y horarios propios.

**Dependencias:** Fase 0 (Auth, Tenant, schema base).

**Tareas:**

- CRUD de Servicios: crear, editar, inactivar servicios del negocio.
- CRUD de Horarios/Disponibilidad: definir horario de apertura/cierre por día, por profesional.
- Agenda visual: vista de semana y día del profesional con espacios marcados.
- UI desde `showcase-port` (exportación) + tokens Salvia/Ámbar (`design-system/groasis/`) + `@base-ui/react` en primitives accesibles — ver Skills `groasis-design` / `groasis-assets`.
- Server Components para el dashboard y la agenda.
- Navegación básica entre módulos.

**Riesgos:**
- La agenda visual puede quedarse limitada a "mostrar horarios" sin calcular disponibilidad real. Se aborda en Fase 2.
- UI puede tardar más de lo esperado; se acepta funcionalidad sobre perfección visual.

---

## Fase 2 — Motor de disponibilidad + Reservas manuales

**Objetivo:** Que el sistema calcule disponibilidad real y el profesional pueda crear reservas manualmente.

**Entregable demo-able:** Al buscar un servicio, el sistema solo muestra horarios donde cabe ese servicio. El profesional puede crear un turno manualmente que se integra a la agenda.

**Dependencias:** Fase 1 (Servicios, Horarios, Agenda visual).

**Tareas:**

- Motor de disponibilidad: calcular espacios utilizables considerando:
  - horario del profesional,
  - duración del servicio,
  - reservas existentes,
  - bloqueos manuales,
  - reglas del negocio.
- Validación de disponibilidad al crear/modificar reservas.
- Reservas manuales por el profesional (cliente llega al local).
- Estado de reserva: pending → confirmed → completed/cancelled.
- Pruebas del motor de disponibilidad (unitarias y de integración).

**Riesgos:**
- El motor de disponibilidad es el corazón del producto. Si es incorrecto, la confianza en la agenda se pierde. Mitigación: pruebas exhaustivas + cálculo simple desde el inicio, complejidad creciente después.
- Duración de servicios variables puede complicar el cálculo; resolver desde Fase 2.

---
## Fase 3 — Portal cliente + Confirmaciones

**Objetivo:** Que un cliente desconocido pueda descubrir el negocio y reservar sin login. Confirmaciones automáticas.

**Entregable demo-able:** Cliente externo puede ver disponibilidad, reservar un turno y recibir confirmación por email.

**Dependencias:** Fase 2 (Motor de disponibilidad, Reservas).

**Diseño:** La pantalla principal del cliente está definida en `docs/screens.md` (composición Hero + Header + Explorer + B2B/Footer, UX vigente) con identidad en `docs/design.md` (Salvia/Ámbar). La UI se construye desde la plantilla `showcase-port` vía la Skill `groasis-assets` (ver Skill `groasis-design` para el flujo completo).

**Tareas:**

- Portal público del cliente: descubrimiento básico del negocio y sus servicios.
- Selector de turno para cliente: filtra por disponibilidad real.
- Flujo de reserva: por sitio con cuenta, por WhatsApp sin cuenta (el bot pide mínimos en chat). Sin formulario previo.
- Confirmación por email al cliente (proveedor: Resend o similar).
- Identidad mínima del cliente: `User` siempre; `WhatsappContact.phoneNumber` como puente cross-channel (ver `docs/drafts.md` §6).
- Las reservas del cliente convergen en la misma agenda del profesional.

**Riesgos:**

- El portal público necesita SSR + SEO → requiere Server Components configurados.
- El flujo con cuenta + WhatsApp sin cuenta requiere el mecanismo de identidad mínima (`User` + `WhatsappContact`, ver `docs/drafts.md` §6).
- La UI se construye desde `showcase-port` (plantilla terminada) con la identidad Salvia/Ámbar; la UI anterior del producto está obsoleta y se reescribe.

---

## Fase 4 — Real-time

**Objetivo:** Que la agenda se actualice en vivo y las notificaciones lleguen de forma inmediata.

**Entregable demo-able:** Cuando un cliente reserva, el profesional ve el cambio en su agenda en tiempo real. Notificaciones push de eventos importantes.

**Dependencias:** Fase 3 (Reservas funcionales, flujos de confirmación).

**Tareas:**

- Integrar Pusher o Ably (decisión pendiente).
- Canales por tenant: `tenant:{id}:agenda`, `tenant:{id}:notifications`, `tenant:{id}:reservations`.
- Agenda en vivo: actualización automática sin recarga del navegador.
- Notificaciones push al profesional para reservas nuevas o situaciones extraordinarias.
- Cliente puede ver estado de su reserva en tiempo real (futuro).

**Riesgos:**
- Decisión del proveedor real-time puede demorarse; Pusher y Ably son similares, elegir el que ofrezca mejor SDK/price.
- La suscripción a canales debe gestionarse bien para no tener fugas de memoria o eventos no deseados.

---

## Fase 5 — WhatsApp Cloud API

**Objetivo:** Que WhatsApp sea un canal de interacción donde el cliente pueda reservar y consultar disponibilidad por mensaje.

**Entregable demo-able:** Cliente envía un mensaje por WhatsApp → Groasis responde con disponibilidad o crea una reserva.

**Dependencias:** Fase 4 (Real-time), Fase 2-3 (Motor de disponibilidad, Reservas).

**Tareas:**

- Integrar WhatsApp Cloud API (Meta) o Twilio (decisión pendiente).
- Webhook incoming: recibir mensajes de clientes.
- Procesamiento de mensajes: "¿Tenés lugar mañana?", "Reservame para Juan", etc.
- Crear reserva desde WhatsApp consultando el motor de disponibilidad.
- Consultar disponibilidad desde WhatsApp.
- Envío de mensajes outbound desde Groasis.
- El mensaje del cliente converge en la misma agenda que las reservas web.

**Riesgos:**
- El procesamiento de lenguaje natural simple es suficiente al inicio (no IA).
- WhatsApp Cloud API tiene limitaciones de formato de mensaje y costos; evaluar antes de comprometer.
- Identidad del cliente跨WhatsApp ↔ webapp requiere matching de número o nombre.

---

## Fase 6 — Búsqueda y descubrimiento

**Objetivo:** Que una persona que no conoce el negocio pueda encontrarlo según sus necesidades concretas.

**Entregable demo-able:** Cliente busca "corte y barba mañana después de las 18, cerca mío" → ve negocios capaces de atender su necesidad.

**Dependencias:** Fase 3 (Portal cliente), Fase 1-2 (Servicios, Disponibilidad).

**Tareas:**

- Motor de búsqueda: filtros por ubicación, servicios, precio, disponibilidad.
- Conexión descubrimiento → disponibilidad → reserva.
- Integración de valoraciones externas (plataformas de mapas) sin construir sistema propio.
- SEO optimizado para el descubrimiento (Server Components + meta tags).
- Experiencia simple: 1. Necesidad → 2. Buscar → 3. Filtrar → 4. Elegir → 5. Reservar.

**Riesgos:**
- La búsqueda con disponibilidad en tiempo real es compleja; considerar caché o pre-cálculo.
- Integración de plataformas externas requiere APIs y acuerdos de uso de datos.

---

## Fase 7 — Dashboard profesional

**Objetivo:** Que el profesional entienda cómo funcionó su jornada y su negocio.

**Entregable demo-able:** Dashboard con métricas del día/semana: ocupación, facturación, fuentes de reservas, clientes nuevos.

**Dependencias:** Fase 2-3 (Reservas, Clientes, Confirmaciones).

**Tareas:**

- Dashboard con métricas: turnos atendidos, ocupación, facturación aproximada.
- Fuentes de reservas: webapp, WhatsApp, manual.
- Clientes nuevos vs. recurrentes (identidad mínima).
- Gráficos simples y accesibles (componentes propios del sistema UI).
- Información accionable, no abundancia de estadísticas.
- Server Components para renderizar datos agregados del servidor.

**Riesgos:**
- Las métricas deben ser útiles y no abrumadoras. Evitar "llenar la aplicación de estadísticas".
- El cálculo de métricas en tiempo real puede ser costoso; considerar agregación batch.

---

## Resumen de dependencias

```
Fase 0 ──→ Fase 1 ──→ Fase 2 ──→ Fase 3 ──→ Fase 4 ──→ Fase 5
  │                         │                        │
  └─────────────────────────┼────────────────────────┘
                            │
                            ▼
                     Fase 6 ──→ Fase 7
```

Fase 6 depende de Fase 3 (portal cliente) y Fase 1-2 (datos de servicios y disponibilidad).
Fase 7 depende de Fase 2-3 (datos de reservas y clientes).
Fase 5 depende de Fase 4 (real-time) y de las fases 2-3 (motor de disponibilidad, reservas).

---

## Principio de roadmap

Cada fase agrega funcionalidad **sin requerir reescribir fases anteriores**. La arquitectura monolito modular permite ir creciendo sin descomponer. El enfoque es:

> **Automatizar lo normal y hacer visible lo extraordinario.**

Cada fase debe responder: ¿Esto hace que Groasis sea mejor gestionando y automatizando la relación entre el negocio y sus clientes?
