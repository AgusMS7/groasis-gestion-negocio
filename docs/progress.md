# Progreso del proyecto

Registro del estado actual de Groasis. Se actualiza al avanzar el trabajo.

---

## Estado general

| Campo | Valor |
|------|-------|
| **Fase actual** | 0 (setup) |
| **Última actualización** | 2026-09-03 (revisión integral de coherencia + BD limpia + documentación versionada en git) |
| **Bloqueadores** | Ninguno confirmado |

---

## Lo que está hecho

- ✅ **Visión documentada** (`docs/vision.md`): se definió el propósito, el problema, los principios y el norte del producto.
- ✅ **Stack tecnológico decidido** (`docs/decisions.md`): Next.js 16 + TypeScript + PostgreSQL + Prisma + NextAuth.js + shadcn/ui/Tailwind + TanStack Query + Pusher/Ably + Vercel + Neon. Monolito modular, multitenancy desde día 1, API-first con SSR híbrido.
- ✅ **Contexto estratégico del Planner** (`docs/planner_context.md`): líneas de razonamiento vigentes, hipótesis abiertas, preguntas pendientes y riesgos a monitorear.
- ✅ **Arquitectura inicial documentada** (`docs/architecture.md`): capas, esquema de datos, autenticación, multitenancy, real-time, despliegue.
- ✅ **Arquitectura técnica actualizada** (`docs/architecture.md` en repo principal): Prisma 7 schema, NextAuth v5, RLS, proxy, estructura de carpetas.
- ✅ **Requisitos funcionales documentados** (`docs/requirements.md`): módulos, historias de usuario, criterios de aceptación, requisitos no funcionales.
- ✅ **Roadmap definido** (`docs/roadmap.md`): fases 0-7 con entregables, dependencias y riesgos.
- ✅ **Este documento de progreso** (`docs/progress.md`): registro del estado actual.
- ✅ **Neon PostgreSQL configurado**: Proyecto `cool-mouse-36470944`, branch `production`, PostgreSQL v18, región `aws-sa-east-1`. Base de datos `neondb` con tabla `user` (id, email, name, surname, age, gender).
- ✅ **BD gestionada por Prisma Migrate**: se aplicó el **baseline** `init` (2026-09-02). Antes la tabla `user` existía sin historial (creada con `db push`); ahora hay una migración versionada `20260902200156_init` registrada como aplicada en `_prisma_migrations`. `npx prisma migrate status` → "Database schema is up to date!". De acá en más los cambios de schema se versionan con migraciones (`npm run db:migrate` / `db:deploy`).
- ✅ **Prisma 7 estable configurado y verificado**: migrado desde Prisma 8 RC (`@prisma/orm-postgres`, contract-based). Cliente único `@prisma/client` + driver adapter `@prisma/adapter-pg`, config en `prisma.config.ts`, generador `prisma-client` en `src/generated/prisma-client`. Script `npm run db:check` verifica la conexión a Neon de forma repetible.
- ✅ **Proveedores de autenticación decididos** (`docs/decisions.md`): Google + Facebook + Email (**con password + sesión persistente**; Magic Link descartado para login, actualizado 2026-09-03). Instagram descartado (no ofrece OAuth). Nombre y apellido se auto-completan desde el proveedor.
- ✅ **Datos mínimos del usuario decididos** (`docs/decisions.md`): Nombre, apellido, edad y género — **los 4 obligatorios** (actualizado 2026-09-02). Implementados en la base de datos del scaffold (edad/género existentes); el diseño objetivo de schema (`schema.dbml`) los define `not null`.
- ✅ **Paleta de colores definida** (`docs/design.md`): 12 colores light + 13 colores dark + 4 colores logo.
- ✅ **Tipografía definida** (`docs/design.md`): Rubik (logotipo/títulos), Fira Sans Condensed (subtítulos), Telex (cuerpo/UI).
- ✅ **GitHub configurado** (`groasis-gestion-negocio`): Repo en `AgusMS7/groasis-gestion-negocio`, rama `main`. Documentación integrada y versionada en `docs/` dentro del repo (2026-09-03).
- ✅ **Workflow de Git documentado** (`docs/workflow.md`): Convenciones de commits, ramas, PR y Definition of Done.
- ✅ **Revisión integral de coherencia** (2026-09-03): se alineó el código con la documentación (schema.prisma al scaffold `User` real, README con la visión correcta, `.env.example` con variables Auth.js v5) y se limpió la BD (se eliminó el schema `prisma_contract`, residuo de Prisma 8 RC). Sin avanzar nuevas funcionalidades.
- ✅ **shadcn/ui inicializado** (`components.json`): Estilo Nova (base-nova), color base neutral. Componente `Button` creado. `src/lib/utils.ts` con función `cn()`.
- ✅ **Estructura de carpetas creada**: `src/app/(auth)/`, `src/app/(dashboard)/`, `src/app/(portal-cliente)/`, `src/app/api/`, `src/components/`, `src/hooks/`, `src/lib/auth/`, `src/lib/validators/`, `src/types/`, `src/styles/`. (Carpetas vacías, solo estructura).
- ✅ **Root layout y página mínimos creados**: `src/app/layout.tsx` y `src/app/page.tsx` (antes vacíos) con un layout básico y una página de inicio. El build (`npm run build`) y `npm run type-check` pasan.

---

## Qué sigue (Fase 0)

| Tarea | Estado |
|-------|--------|
| Inicializar repo Next.js 16 con TypeScript, App Router, Tailwind y shadcn/ui | ✅ Hecho |
| Configurar Prisma 7 + Neon (Postgres serverless) + `db:check` | ✅ Hecho |
| Configurar GitHub y workflow de Git | ✅ Hecho |
| **Migrar capa de datos de Prisma 8 RC a Prisma 7 estable** | ✅ Hecho |
| Diseñar `docs/schema.dbml` (dominio: identidad global + canales + servicios catálogo global + config por-tenant + agenda + reservas) con RLS/`tenant_id` | ✅ En curso (validado visualmente) |
| Traducir `docs/schema.dbml` a Prisma (sin tabla `clients`; `user_tenants` con rol `admin`/`professional`; servicios catálogo global) | ⬜ Pendiente |
| Configurar NextAuth.js v5 con Google, Facebook y Email | ⬜ Pendiente |
| Crear `proxy.ts` (Next.js 16: auth + tenant) | ⬜ Pendiente |
| Configurar CI/CD (GitHub Actions) | ⬜ Pendiente |
| Implementar RLS de PostgreSQL | ⬜ Pendiente |
| Implementar `layout.tsx` y `page.tsx` mínimos | ✅ Hecho (básico) |
| Configurar `globals.css` con variables CSS de la paleta | ⬜ Pendiente |
| Documentar variables de entorno y setup | ⬜ Pendiente |

---

## Métricas

| Métrica | Valor |
|---------|-------|
| Líneas de código | ~120 (button.tsx + utils.ts + db.ts + schema.prisma + db-check.ts + layout/page) |
| Archivos TypeScript/TSX | 8 (layout.tsx, page.tsx, button.tsx, utils.ts, db.ts, db-check.ts, schema.prisma + generado) |
| Documentos existentes | 10 (vision, decisions, architecture, requirements, roadmap, progress, planner_context, design, workflow, v0-instructions) |
| Repositorio inicializado | ✅ Next.js 16 + shadcn/ui Nova |
| Base de datos configurada | ✅ Neon PostgreSQL v18 (region: aws-sa-east-1) |
| Prisma configurado | ✅ Prisma 7.10.0 estable, cliente único + driver adapter, `db:check` OK |
| GitHub configurado | ✅ AgusMS7/groasis-gestion-negocio (rama main, documentación versionada) |
| Tablas en BD | 1 (`user` con 6 columnas: id, email, name, surname, age, gender) |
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
- **Neon + Prisma 7 están configurados y funcionando.** La tabla `user` existe en la base de datos con los campos: id, email, name, surname, age, gender. `npm run db:check` confirma la conexión a Neon y que el schema está sincronizado.
- **Migración completa a Prisma 7 estable** (2026-09-02): se retiró Prisma 8 RC (`@prisma/orm-postgres`, `@prisma/cli-engine`, `contract.prisma`, `prisma.config.ts` de Prisma 8). Ahora hay un único cliente `@prisma/client` con generador `prisma-client`, driver adapter `@prisma/adapter-pg` y `prisma.config.ts` para Migrate.
- **Layout/Page mínimos creados** para que el build pase (`src/app/layout.tsx`, `src/app/page.tsx`).
- **GitHub está configurado** con repo en `AgusMS7/groasis-gestion-negocio`, rama `main`. La documentación está integrada y versionada en `docs/` dentro del repo.
- **Última verificación:** 2026-09-03. Se verificó `npm run build`, `npm run type-check` y `npm run db:check` (todos OK) tras la alineación del schema; la BD quedó con solo la tabla `User` (se eliminó el schema `prisma_contract`).
- **SSL verificada** (2026-09-02): el `DATABASE_URL` (y `DATABASE_URL_UNPOOLED`) pasó de `sslmode=require` a `sslmode=verify-full` en `.env`, eliminando el warning de `pg-connection-string`. Conexión a Neon OK.
- **Baseline de migraciones** (2026-09-02): `prisma migrate dev` se negaba a crear la migración inicial por detectar la tabla `user` sin historial (drift → pedía reset). Se aplicó baseline manual: `prisma/migrations/20260902200156_init/migration.sql` (CREATE TABLE "User" + índice único coincidente con la tabla existente) y `npx prisma migrate resolve --applied 20260902200156_init` para registrarla sin re-ejecutar el SQL. La BD quedó bajo gestión de Prisma Migrate sin pérdida de datos.

---

## Avance del diseño de schema (DBML) — 2026-09-02

El diseño de la base de datos se está haciendo en `docs/schema.dbml` (DBML, dbdiagram.io), de forma **incremental y por entidad**, discutiendo cada decisión con el usuario y manteniendo **3FN** con una excepción intencional: el `tenant_id` se denormaliza en todas las tablas tenant-scoped por RLS (ver sección "RLS / multitenancy"). El schema se traducirá a Prisma después de la validación visual.

**Entidades ya definidas en el schema (validado visualmente en preview de VS Code):**
- `users` + canales: `account_email`, `account_google`, `account_facebook`, `whatsapp_contact` (canales separados por 3FN, con deduplicación por admin).
- `tenants`, `addresses`, `maps_info`.
- Horarios del local en patrón **M:N**: `business_hours` + `business_hour_days` (rango una sola vez + días asociados; cubre todos los casos de días/horarios).
- Staff: `user_tenants` (relación user↔tenant con rol), `employees`, `services` (catálogo global), `tenant_services`, `employee_services` (N:M + override), y horarios del empleado `employee_hours` + `employee_hour_days`.
- **Reservas / agenda:** `bookings` + `booking_services` (turno compuesto por 1..N servicios con duración/precio congelados).
- **Excepciones de horario:** `exceptions` (empleado o local, con rango de fechas y rango horario opcional).

**Decisiones clave adoptadas durante el diseño:**
- Roles de staff por-tenant: `admin` y `professional` (enum `StaffRole`). El Developer es rol de **plataforma** (no por-tenant).
- El rol vive en `user_tenants` (depende del par {user, tenant}), no en el user — 3FN.
- `services` es un **catálogo GLOBAL** de la plataforma (no por-barbería): las barberías no crean sus servicios. La barbería elige cuáles ofrece y define su precio/duración.
- El "servicio gestor" (`is_bookable: false`) es un servicio global, independiente del rol: un empleado con solo ese servicio (o sin servicios bookable) no figura al reservar.
- Nombre/apellido/género/edad en `users` son `not null` (siempre se obtienen: Google, ingreso del usuario, o preguntando por WhatsApp).
- **Config de servicios en 3 niveles:** `services` (global, nombre/desc), `tenant_services` (config por barbería: `time_blocks` + `price`), `employee_services` (override del empleado: `time_blocks`/`price` nullable → null = hereda). `time_blocks` es int; la granularidad (5/10/15 min) es una constante global del sistema.
- **Override con NULL no rompe 3FN:** el valor heredado vive una sola vez en `tenant_services`; NULL en `employee_services` = "hereda" (evita duplicar precio/duración por cada empleado).
- **Booking = tiempo real, no bloques:** `bookings.start_at`/`end_at` son timestamps (la conversión bloques→horario la hace el backend). La flexibilidad de bloques vive solo en la config de servicios.
- **`booking_services` congela** `duration_minutes` + `price` al momento del turno, para que cambios futuros de precio/duración no alteren reservas pasadas.
- **Un turno compuesto:** un `booking` puede tener 1..N servicios (`booking_services`) y aparece como una sola entrada en la agenda.
- **Ciclo de vida:** `BookingStatus` = pending / confirmed / in_progress / completed / cancelled / no_show. `BookingSource` = web / whatsapp / manual.
- **El admin agrega clientes manualmente** creando un `user` (sin registro/cuenta). El cliente SIEMPRE es un `user` — no se creó tabla `clients` (sería redundancia).
- **Excepciones de horario:** `exceptions` con `time_start`/`time_end` **opcionales** (presentes = bloquea ese rango horario en esos días; NULL = bloquea los días completos). `employee_id` nullable: presente = del profesional, NULL + scope business = del local (compartida, no duplicada).
- **Estadísticas derivadas, no guardadas:** métricas como "veces que vino / canceló / no_show" se calculan de `bookings` (COUNT/GROUP BY), NO se almacenan como contadores en `users` (evita dependencia transitiva — 3FN).
- **No doble reserva y disponibilidad:** los maneja la lógica del **backend** (no la BD). Disponibilidad = horario del empleado − turnos reservados (− excepciones). Los bookings cancelados no cuentan como ocupados (quedan en el historial).
- **El campo de género es un enum:** `male` / `female` / `non_binary` / `undefined`. La edad es un `integer` (no fecha de nacimiento).

### Rol "OWNER" (resuelto 2026-09-03)

- Se resolvió que **NO existe rol OWNER por-tenant**. El Developer (plataforma, global) crea el tenant y asigna un **Admin**; el "dueño" de una barbería se representa como Admin.
- `StaffRole` por-tenant = `admin` / `professional` (sin OWNER). Se alinearon `docs/architecture.md`, `docs/requirements.md`, `docs/decisions.md` y `docs/planner_context.md` para eliminar la mención de OWNER por-tenant.

### RLS / multitenancy (resuelto 2026-09-03)

- **Estrategia:** shared-schema + RLS en PostgreSQL. `tenant_id` denormalizado en **TODAS** las tablas tenant-scoped (incluidas las que podrían deducirlo por join). Documentado en `docs/decisions.md` y `docs/architecture.md` (sección 7).
- **Se agregó `tenant_id` (con FK + índice) a:** `booking_services`, `employee_services`, `employee_hours`, `employee_hour_days`, `business_hour_days`. Las demás tablas del negocio ya lo tenían.
- **Aclaraciones en el schema (`schema.dbml`):** se agregaron comentarios `// NOTA PARA EL REVIEWER — denormalización intencional de tenant_id (NO corregir)` en cada tabla denormalizada, para que un reviewer no la revierta argumentando 3FN.
- **Empleado multi-tenant:** un `user` puede tener varios `employee` (uno por tenant) vía `user_tenants`; cada `employee` y sus tablas hijas apuntan a un `tenant_id` unívoco. Sin duplicación problemática.
- **Mecanismo RLS:** `set_config('app.tenant_id', $1, true)` dentro de transacción explícita (no `SET` de sesión, para no fugarse en pooling). `current_setting('app.tenant_id', true)` → fail-closed (0 filas). `USING` + `WITH CHECK` en pares. `FORCE ROW LEVEL SECURITY`. Índices compuestos líder en `tenant_id`. Rol de app sin `BYPASSRLS`.
- **Identificación del tenant:** path-based primero (`groasis.com/mi-negocio/...`), migrar a subdomain wildcard después. Mismo mecanismo en el `proxy.ts` de Next.js 16.
- **Se agregó el enum `Gender`** (`male`/`female`/`non_binary`/`undefined`) al schema (estaba pendiente).

### Próximos bloques de diseño (en orden de prioridad propuesto)

1. Validación general del schema y traducción a Prisma.
2. Discusiones de fases posteriores: WhatsApp, notificaciones, métricas dashboard.

---

### Consolidación de documentación (2026-09-03)

Se consolidó toda la documentación para alinearla con las decisiones más actualizadas del usuario:
- **Rol OWNER eliminado por-tenant** en `architecture.md`, `requirements.md`, `decisions.md`, `planner_context.md` y `progress.md`. El Developer (plataforma) crea el tenant y asigna un **Admin**.
- **Datos del usuario obligatorios:** `name/surname/age/gender` son `not null` en `users` (se descarta la idea vieja de perfil por-tenant).
- **Servicios = catálogo global** + config por-tenant (sección 4.2 de `architecture.md` actualizada; requisito de servicios actualizado).
- **Auth email con password + sesión persistente** (se descarta Magic Link para login) en `architecture.md`, `decisions.md`, `planner_context.md`, `progress.md`.
- **Modelo de identidad:** el cliente SIEMPRE es un `user` (no hay tabla `clients`).
- **Lecciones de metodología** del usuario agregadas a `planner_context.md` (sección "Cómo el usuario toma decisiones").

---

### Revisión integral de coherencia (2026-09-03)

Se revisó el proyecto real (`groasis-gestion-negocio/`) contra la documentación (`docs/`) y se corrigieron las incoherencias detectadas sin avanzar nuevas funcionalidades:

- **`prisma/schema.prisma` desactualizado → alineado al scaffold.** El archivo contenía el diseño VIEJO desechado (enum `MembershipRole`/`OWNER`, tabla `Client` por-tenant, `Service` con `tenantId`/`price`, `Booking` con `serviceId` directo, sin `booking_services`/`StaffRole`/`Gender`/`account_email`), que contradecía la documentación y NO estaba aplicado en la BD (solo existe la tabla `User`). Se redujo a **solo el scaffold `User`** (id, email, name, surname, age Int?, gender String?), coincidente con la migración `init` aplicada. Se documentó que el diseño completo del dominio se traducirá del `docs/schema.dbml` (fuente de verdad) cuando corresponda. `npm run db:generate`, `db:check`, `type-check` y `build` verificados OK.
- **`README.md` describía OTRO producto** (ERP con facturación/inventario/proveedores, Next.js 14) → reescrito con la visión real de Groasis (agenda/reservas para barberías y estética) y el stack real (Next.js 16, Prisma 7, Neon).
- **`.env.example` desactualizado** (usaba `NEXTAUTH_*`/`GOOGLE_*`) → alineado a la convención Auth.js v5 de la documentación (`AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_FACEBOOK_ID`, `AUTH_FACEBOOK_SECRET`, `AUTH_RESEND_KEY`), con `DATABASE_URL_UNPOOLED` y `NEON_BRANCH`. Se corrigieron también las menciones en `docs/workflow.md` y `docs/requirements.md` que aún usaban `GOOGLE_CLIENT_*`/`NEXTAUTH_SECRET`.
- **Schema `prisma_contract` (residuo de Prisma 8 RC) eliminado de la BD:** decidido y ejecutado (2026-09-03). Se drogó el schema de PostgreSQL (tablas `contract`, `ledger`, `marker`) que había quedado como huella del Prisma 8 RC descartado. La BD quedó limpia: solo `User` y `_prisma_migrations`. No se generó nada nuevo en la base.
- **Documentación integrada al repositorio git:** la carpeta `docs/` se movió a `groasis-gestion-negocio/docs/` para que toda la documentación quede versionada (decidido 2026-09-03). Antes vivía en `Groasis/docs` (raíz), fuera del control de versiones, y en el historial del repo aparecía como eliminada.
