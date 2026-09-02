# Progreso del proyecto

Registro del estado actual de Groasis. Se actualiza al avanzar el trabajo.

---

## Estado general

| Campo | Valor |
|------|-------|
| **Fase actual** | 0 (setup) |
| **Última actualización** | 2026-09-02 |
| **Bloqueadores** | Ninguno |

---

## Lo que está hecho

- ✅ **Visión documentada** (`docs/vision.md`): se definió el propósito, el problema, los principios y el norte del producto.
- ✅ **Stack tecnológico decidido** (`docs/decisions.md`): Next.js 15 + TypeScript + PostgreSQL + Prisma + NextAuth.js + shadcn/ui/Tailwind + TanStack Query + Pusher/Ably + Vercel + Neon. Monolito modular, multitenancy desde día 1, API-first con SSR híbrido.
- ✅ **Contexto estratégico del Planner** (`docs/planner_context.md`): líneas de razonamiento vigentes, hipótesis abiertas, preguntas pendientes y riesgos a monitorear.
- ✅ **Arquitectura inicial documentada** (`docs/architecture.md`): capas, esquema de datos, autenticación, multitenancy, real-time, despliegue.
- ✅ **Requisitos funcionales documentados** (`docs/requirements.md`): módulos, historias de usuario, criterios de aceptación, requisitos no funcionales.
- ✅ **Roadmap definido** (`docs/roadmap.md`): fases 0-7 con entregables, dependencias y riesgos.
- ✅ **Este documento de progreso** (`docs/progress.md`): registro del estado actual.
- ✅ **Neon CLI configurado** (`neon.ts`): Neon CLI instalado, autenticado y vinculado al proyecto `cool-mouse-36470944`. Branch `production` activo en región `aws-sa-east-1`. Variables de entorno `DATABASE_URL`, `DATABASE_URL_UNPOOLED` y `NEON_BRANCH` en `.env`.
- ✅ **Prisma 8 instalado** (`package.json`): Prisma 8 con `@prisma/orm-postgres`. Contract mínimo emitido (User: id, email, name). Base de datos conectada y funcional.
- ✅ **Proveedores de autenticación decididos** (`docs/decisions.md`): Google + Facebook + Email (Magic Link). Instagram descartado (no ofrece OAuth). Nombre y apellido se auto-completan desde el proveedor.
- ✅ **Datos mínimos del usuario decididos** (`docs/decisions.md`): Nombre (obligatorio), apellido (obligatorio), edad (opcional), género (opcional). Estos datos se implementarán en la Fase 0.
- ✅ **Paleta de colores definida** (`docs/design.md`): 12 colores light + 13 colores dark + 4 colores logo. Light: teal + naranja/dorado + menta + marrón. Dark: superficies con tinte teal, texto off-white, colores más brillantes. Logo: gris metal navajas + teal oasis + verde planta + gris oscuro borde. Principios de dark mode aplicados (sin negro puro, off-white, elevación por luminosidad, WCAG AA).
- ✅ **Tipografía definida** (`docs/design.md`): Rubik (logotipo/títulos), Fira Sans Condensed (subtítulos), Telex (cuerpo/UI). Jerarquía tipográfica documentada.
- ✅ **GitHub configurado** (`groasis-gestion-negocio`): Repo en `AgusMS7/groasis-gestion-negocio`. Rama `main` como principal. Commit inicial con descripción en español. Workflow de Git actualizado para priorizar español en commits y ramas.
- ✅ **Workflow de Git documentado** (`docs/workflow.md`): Convenciones de commits (type en inglés, descripción en español), nombres de ramas en español, proceso de PR, Definition of Done.
- ✅ **shadcn/ui inicializado** (`components.json`): Estilo Nova (base-nova), color base neutral, React Server Components habilitado, Lucide React como librería de iconos. Archivos creados: `src/components/ui/button.tsx`, `src/lib/utils.ts`, `src/app/globals.css` actualizado con variables CSS.

---

## Qué sigue (Fase 0)

| Tarea | Estado |
|-------|--------|
| Inicializar repo Next.js 15 con TypeScript, App Router, Tailwind y shadcn/ui | ✅ Hecho |
| Configurar Prisma + Neon (Postgres serverless) | ✅ Hecho |
| Configurar GitHub y workflow de Git | ✅ Hecho |
| Definir schema completo de Prisma (Tenant, User, Role, Service, Client, Booking) | ⬜ Pendiente (solo decisiones, no implementado) |
| Configurar NextAuth.js con Google, Facebook y Email | ⬜ Pendiente |
| Implementar Middleware de autenticación y tenant | ⬜ Pendiente |
| Configurar CI/CD (GitHub Actions) | ⬜ Pendiente |
| Implementar RLS de PostgreSQL | ⬜ Pendiente |
| Documentar variables de entorno y setup | ⬜ Pendiente |

---

## Métricas

| Métrica | Valor |
|---------|-------|
| Líneas de código | ~100 (button.tsx + utils.ts + globals.css) |
| Documentos existentes | 8 (vision, decisions, architecture, requirements, roadmap, progress, planner_context, design) |
| Repositorio inicializado | ✅ Next.js 15 + shadcn/ui Nova |
| Base de datos configurada | ✅ Neon PostgreSQL v18.6 (region: aws-sa-east-1) |
| Prisma configurado | ✅ Prisma 8 con contract mínimo |
| GitHub configurado | ✅ AgusMS7/groasis-gestion-negocio (rama main) |
| Primera reserva funcional | No |

---

## Decisiones pendientes (no bloquean la Fase 0)

| Decisión | Fase estimada |
|----------|---------------|
| Proveedor real-time exacto (Pusher vs. Ably) | Fase 4 |
| WhatsApp Cloud API vs. Twilio | Fase 5 |
| Esquema de identidad del cliente cross-canales | Fase 3-5 |
| Proveedor de email para confirmaciones | Fase 3 |
| Librería de mapas (Mapbox, Leaflet, Google Maps) | Fase 3 |

---

## Notas

- El stack y la arquitectura están documentados y listos para ejecutarse.
- La Fase 0 es la base: si el setup es sólido (auth, multitenancy, CI/CD), las fases siguientes avanzan sin problemas.
- Se prioriza la calidad del schema de Prisma y la seguridad del RLS antes que velocidad de feature.
- No hay bloqueadores externos: toda la documentación previa está completa.
- **Neon + Prisma están configurados pero el schema completo aún no se ha implementado.** Las decisiones de autenticación (Google, Facebook, Email) y datos del usuario (nombre, apellido, edad, género) están documentadas en `docs/decisions.md` pero no se han implementado en la base de datos.
- **GitHub está configurado** con repo en `AgusMS7/groasis-gestion-negocio`. El workflow prioriza español en commits y ramas.
