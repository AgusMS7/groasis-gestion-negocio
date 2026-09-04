# Progreso del proyecto

Registro del estado actual de Groasis. Se actualiza al avanzar el trabajo.

---

## Estado general

| Campo | Valor |
|------|-------|
| **Fase actual** | 0 (setup) → **cerrada** |
| **Última actualización** | 2026-09-04 (CI/CD A1+B2 verificado y smoke test de PR completado; `AUTH_SECRET` sincronizado en GitHub) |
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
- OK. **Autenticación Auth.js v5 IMPLEMENTADA** (2026-09-03): estructura `src/lib/auth/` (`config.ts` db-free para el proxy + `index.ts` con adapter Prisma + provider Credentials), route handler `src/app/api/auth/[...nextauth]/route.ts` (force-dynamic), **`src/proxy.ts`** (Next 16 middleware: protege rutas -> `/login` con callbackUrl, redirige a `/dashboard` si ya hay sesión, excluye `api/auth`), páginas `/login` y `/register` en el grupo `(auth)`, server action `register()` (bcrypt, 4 datos obligatorios + email + passwordHash), `/dashboard` protegido con `auth()` + cierre de sesión. `.env` alineado a Auth.js v5 (`AUTH_SECRET`, `AUTH_TRUST_HOST`, `AUTH_GOOGLE_*`, `AUTH_FACEBOOK_*`). Verificado: `build` + `type-check` OK, providers `/api/auth/providers` OK (google/facebook/credentials), proxy (login/register 200, dashboard/agenda 307), y round-trip DB real (insert User + bcrypt).
- OK. **Tenant resolution + RLS system IMPLEMENTADO** (2026-09-03):
  - **Schema actualizado:** `Tenant.slug` (String @unique @db.VarChar(100)) + `Employee.tenantId` (Int, denormalizado para RLS con FK + índice).
  - **Migraciones creadas:** `20260903180000_add_tenant_slug_and_employee_tenantid` (schema) + `20260903180001_rls_tenant_isolation` (RLS policies DO block en 13 tablas).
  - **`src/lib/tenant/index.ts`:** `getTenantIdBySlug()` (1 indexed query), `withTenant()` (Interactive Transaction + SET LOCAL), `withTenantContext()` (convenience: lee x-tenant-slug, resuelve, envuelve).
  - **`src/proxy.ts` actualizado:** `extractTenantSlug()` (regex), inyecta `x-tenant-slug` header. Edge-compatible (sin DB).
  - **Decisión documentada** en `docs/decisions.md` (nueva entrada completa) y actualizada en `docs/architecture.md` (secciones 6, 7, 8, 9).
- ✅ **Mejoras post-revisión aplicadas** (2026-09-03): respondiendo al reviewer code review:
  - **Tipos de error específicos** (`src/lib/tenant/errors.ts`): `InvalidTenantSlugError`, `InvalidTenantIdError`, `MissingTenantContextError`, `TenantNotFoundError`. Las funciones de tenant ahora distinguen claramente entre casos esperados (slug inválido, slug no existe, sin header) e inesperados (errores de BD), alineado al estándar 5.2 de `docs/code-quality.md`.
  - **Validación de input con Zod** (`src/lib/validators/tenant.ts` + `auth.ts`): se consolidó **Zod 4 como patrón único de validación** del proyecto (estándar 5.1 de code-quality). Schemas `tenantSlugSchema`, `tenantIdSchema`, `registerSchema` con mensajes en español. El proxy (Edge) usa `tenantSlugSchema.safeParse(...)` como única fuente de verdad del formato de slug. `getTenantIdBySlug()` lanza `InvalidTenantSlugError` en vez de hacer una query innecesaria; `withTenant()` lanza `InvalidTenantIdError` si tenantId no es entero positivo. `src/lib/auth/actions.ts` refactorizado para validar el registro con `registerSchema` (devuelve `{ ok: false, error }` con el primer issue, sin lanzar).
  - **JSDoc mejorado**: completa documentación en `index.ts` — complejidad temporal/espacial, notas de rendimiento, patrón fail-closed explicado, ejemplos de uso, `@throws` para cada error específico.
  - **Unit tests con Vitest** (`vitest.config.ts` + 4 archivos, 45 tests): `validators/tenant.test.ts` (schemas slug/id), `validators/auth.test.ts` (schema registro), `errors.test.ts` (nombres y mensajes), `index.test.ts` (mocked: getTenantIdBySlug, withTenant, withTenantContext — happy path + error paths). Config: `npm run test` (run) / `npm run test:watch` (watch).
- **Eliminado `src/lib/tenant/slug.ts`**: los helpers `isValidTenantSlug`/`isValidTenantId` se consolidaron en schemas Zod dentro de `src/lib/validators/`. El proxy importa el schema directamente (una sola fuente de verdad).
- ✅ **Capa de datos de referencia** (`docs/data-layer.md` + `src/lib/domain.ts`): creada guía autónoma para trabajar sobre el backend sin leer todo el código. Incluye: contrato de tipos (Input/Validated/Entity/Wire), catálogo de tablas/relaciones con alcance tenant-scoped + RLS, reglas de oro para futuros desarrolladores. Los tipos se importan desde `src/lib/domain.ts` (superficie única para entidades/enums/keysets).

- ✅ **Workflow CI/CD creado y rediseñado** (`.github/workflows/ci.yml`, decisión **A1 + B2** 2026-09-04):
  - **PR a main:** crea una **branch preview efímera** en Neon (`preview/pr-N`), corre `npm ci` + `db:generate` + **`db:deploy` (migraciones)** sobre esa branch con `neondb_owner` (`DATABASE_URL_UNPOOLED`) + **`db:check`** con `app_user` (`DATABASE_URL`, RLS activo), y luego `lint`, `type-check`, `test`, `build`. La branch se borra al cerrar el PR (job `cleanup` con `delete-branch-action`).
  - **Push a main:** solo `lint`, `type-check`, `test`, `build` (**sin** migraciones automáticas — protege la única branch `production`).
  - **Se corrigieron los 3 problemas del CI anterior:** (1) las migraciones ahora setean `DATABASE_URL_UNPOOLED` (lo que lee `prisma.config.ts`), (2) ya no se asume inyección de URLs por la Neon integration (usa `create-branch-action@v6` con sus outputs reales), (3) ya no se arma la URL a mano con `project_id` como host (las URLs salen de la action, idempotente, roles heredados de la branch).
  - **Subido a GitHub (commits `e22f9a5` + `6f173ca`, 2026-09-04).** El primer run en **push a main** falló en `db:generate` con `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL_UNPOOLED`, porque `prisma.config.ts` usa `env('DATABASE_URL_UNPOOLED')` y en CI no hay `.env` (gitignored). **Fix (2026-09-04):** se agregaron `DATABASE_URL` y `DATABASE_URL_UNPOOLED` a **nivel de job** con un placeholder de generación (`postgresql://user:pass@localhost:5432/db`); `prisma generate` no conecta a la BD, así que el placeholder basta para generar el client, y en PRs los pasos `db:deploy`/`db:check` los sobrescriben con las URL reales de la branch preview. En push a main no se corre BD, así que producción queda intacta.
  - **✅ Run verde confirmado (2026-09-04):** después del fix del placeholder, el CI en push a main pasó (check verde). El camino A1 de PRs (branch preview + migraciones + RLS check) se verificó manualmente contra el Neon real (crear branch preview `preview/pr-test`, `db:deploy` no-op OK, `db:check` con `app_user` OK, limpieza de la branch OK). Este commit forma parte de un smoke test de PR del pipeline CI/CD.

---

## Qué sigue (Fase 1)

**Objetivo:** Que el profesional pueda configurar su negocio y ver su operación en agenda semana/día.

**Entregable demo-able:** Dashboard del profesional con agenda semana/día, CRUD de servicios y horarios propios.

**Dependencias:** Fase 0 completada (auth, multitenancy, RLS, build pasando).

| Tarea | Estado |
|--------|--------|
| Inicializar repo Next.js 16 con TypeScript, App Router, Tailwind y shadcn/ui | ✅ Hecho |
| Configurar Prisma 7 + Neon (Postgres serverless) + `db:check` | ✅ Hecho |
| Configurar GitHub y workflow de Git | ✅ Hecho |
| Configurar CI/CD (GitHub Actions) | 🔄 En verificación (subido; 1er run falló en `db:generate`, fix del placeholder aplicado, falta run verde) |
| Autenticación Auth.js v5 (login + registro + OAuth + dashboard protegido) | ✅ Hecho |
| Tenant resolution + RLS system | ✅ Hecho |
| Mejoras post-revisión (Zod 4, errores tipados, tests) | ✅ Hecho |
| Capa de datos de referencia | ✅ Hecho |
| `globals.css` con paleta de colores | ✅ Hecho (tokens de Stitch, 2026-09-04) |
| Documentar variables de entorno y setup | ✅ Hecho (`docs/setup.md`, 2026-09-04) |
| **Iniciar Fase 1 (CRUD de dominio + Agenda visual)** | ⬜ Pendiente |

---

## Métricas

| Métrica | Valor |
|---------|-------|
| Líneas de código | ~120 (button.tsx + utils.ts + db.ts + schema.prisma + db-check.ts + layout/page) |
| Archivos TypeScript/TSX | 8 (layout.tsx, page.tsx, button.tsx, utils.ts, db.ts, db-check.ts, schema.prisma + generado) |
| Documentos existentes | 12 (vision, decisions, architecture, requirements, roadmap, progress, planner_context, design, workflow, v0-instructions, data-layer, code-quality) |
| Repositorio inicializado | ✅ Next.js 16 + shadcn/ui Nova |
| Base de datos configurada | ✅ Neon PostgreSQL v18 (region: aws-sa-east-1) |
| Prisma configurado | ✅ Prisma 7.10.0 estable, cliente único + driver adapter, `db:check` OK |
| GitHub configurado | ✅ AgusMS7/groasis-gestion-negocio (rama main, documentación versionada) |
| Workflow CI/CD | ⬜ `.github/workflows/ci.yml` rediseñado (A1+B2), falta subir y verificar |
| Tablas en BD | 20 tablas (19 dominio + Account/VerificationToken Auth.js; sin los viejos canales; `User` con `passwordHash`) | — sin los viejos canales `AccountEmail`/`AccountGoogle`/`AccountFacebook` |
| Primera reserva funcional | No |
| Fase actual | **Fase 0 cerrada** → listo para Fase 1 (CRUD de dominio + Agenda visual) |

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
- **Rediseño de CI/CD (2026-09-04, decisión A1+B2):** se rediseñó el workflow para que la validación de BD (migraciones + RLS check) se haga sobre una **branch preview efímera de Neon** en cada PR (nunca sobre `production`), y que el push a main corra solo calidad de código (sin tocar la BD). Esto protege la branch `production` de migraciones automáticas no deseadas y valida el schema + RLS antes del merge. Ver `.github/workflows/ci.yml` y la decisión en `docs/decisions.md`.
- **`.env` con `AUTH_SECRET` real (2026-09-04):** se regeneró `AUTH_SECRET` con CSPRNG (48 bytes) y se subieron `DATABASE_URL`/`DATABASE_URL_UNPOOLED` a `sslmode=verify-full` (más seguro, sin warning). **✅ Sincronizado:** el `AUTH_SECRET` ya se actualizó en GitHub (secret `AUTH_SECRET`), así que local y CI usan el mismo valor (2026-09-04).
- **✅ Smoke test de PR completado (2026-09-04):** el PR #1 (`docs/ci-smoke-test`) se mergeó a `main` (squash, `ab61627`), el job `ci` corrió en verde sobre su branch preview, y el job `cleanup` borró correctamente `preview/pr-1` de Neon al cerrar. Se eliminó la rama local y remota.

---

## Avance del diseño de schema (DBML) — 2026-09-02

El diseño de la base de datos se está haciendo en `docs/schema.dbml` (DBML, dbdiagram.io), de forma **incremental y por entidad**, discutiendo cada decisión con el usuario y manteniendo **3FN** con una excepción intencional: el `tenant_id` se denormaliza en todas las tablas tenant-scoped por RLS (ver sección "RLS / multitenancy"). El schema se traducirá a Prisma después de la validación visual.

**Entidades ya definidas en el schema (validado visualmente en preview de VS Code):**
- `users` + canales: `account_email`, `account_google`, `account_facebook`, `whatsapp_contact` (canales separados por 3FN, con deduplicación por admin). — *Nota superada: con la decisión de Auth.js estándar (2026-09-03), estos canales propios se eliminaron; ver sección "Rediseño de auth".*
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

1. ~~Validación general del schema y traducción a Prisma~~ → **Schema traducido (2026-09-03)**. Pendiente: aplicar la migración a la BD (requiere confirmación) y validar `db:check` contra la BD real.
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

---

### Traducción DBML → Prisma (2026-09-03)

Se tradujo el diseño de dominio completo de `docs/schema.dbml` (fuente de verdad del diseño) a `prisma/schema.prisma` (fuente de verdad del código) y se aplicó la **migración `20260903042803_dominio_completo` a la BD de Neon** (2026-09-03). La BD quedó sincronizada con las tablas del dominio + `User` alterada. Luego se aplicó la **migración `20260903044714_auth_estandar_authjs`** (2026-09-03) por el rediseño de auth (ver sección siguiente). `migrate status` = "up to date" (3 migraciones). `prisma generate`, `type-check`, `validate` y `db:check` pasan.

**Decisiones de traducción, validadas por el usuario y el reviewer** (documentadas también en el encabezado del schema):

- **Naming = convención NATIVA de Prisma** (modelos PascalCase, campos camelCase). Se descartó forzar `@@map`/`@map` a snake_case del DBML: el DBML usa snake_case por ser formato de dibujo, y en Prisma lo correcto es el nombre nativo (menos ruido, tooling al día, RLS usa el nombre físico de cada columna). El modelo `User` mapea a la tabla `"User"` ya existente en BD → sin renombrar/crear tabla. El RLS (architecture §7.2) usa `"tenantId"` (camelCase).
- **Tipo `time` → `String "HH:mm"`** (`@db.VarChar(5)`): Prisma no tiene tipo nativo de hora. Opción elegida por el usuario como la más recomendada (no usar `DateTime`, que inventaría una fecha/riesgo de zona horaria). El parsing/aritmética de hora lo hace el backend. Diverge del `time` del DBML en los 4 campos de horario (trade-off aceptado).
- **Tipo `date` → `DateTime @db.Date`** para `date_start`/`date_end`.
- **`User.email` AÑADIDO como `String? @unique` + `User.emailVerifiedAt DateTime?`:** lo exige Auth.js (PrismaAdapter) para la sesión. Es nullable porque un user dado de alta solo por WhatsApp aún no tiene email. Se completa al registrarse/loguearse con Auth.js. La fuente de verdad del email VIVE en `User` (no en canales). Además mantiene la columna `email` que ya existe en BD → **sin drift/descarte de columna al migrar**. (Resuelve el bloqueador #2 del reviewer.)
- **Alcance Auth.js (SUPERADO por la decisión del 2026-09-03, ver sección siguiente):** originalmente este schema traducía el DBML y los modelos `Account`/`Session`/`VerificationToken` de `@auth/prisma-adapter` se agregarían en el paso de auth. Con el rediseño a Auth.js estándar, esos modelos ya están en el schema (`Account`, `VerificationToken`; `Session` se omite por JWT) y los canales propios se eliminaron.
- **onDelete (Diseño, validado caso por caso con el usuario):**
  - `users` → al borrar un user, Cascade a sus cuentas de auth (`Account`)/membresías. El "registro" de la persona se borra junto con el user (no hay registro separado).
  - `user_tenants` → Cascade a `user` y `tenant` (la membresía muere con cualquiera de los dos). Un tenant puede quitar un empleado (lógica/active=false).
  - `employees` → Cascade desde `user_tenant`; detalle (`employee_services`, `employee_hours`, `employee_hour_days`, `exceptions`) → Cascade al empleado. Para quitar un empleado, preferir `active = false` (baja lógica) antes que borrado físico.
  - `bookings` → `booking_services` Cascade al booking. **Para conservar estadísticas NO se borra el turno**: se usa el ciclo de estados (cancelled/no_show/completed). Si se borra físicamente, arrastra su detalle (intencional).
  - `Restrict` en: `TenantService.service`, `EmployeeService.service`, `BookingService.service` (no borrar un servicio global en uso), y `Booking.employee` + `Booking.user` (no borrar empleado/cliente con turnos; primero cancelar/mover sus reservas).
- **Mejoras del reviewer aplicadas:** `@@unique([employeeHourId, dayOfWeek])` y `@@unique([businessHourId, dayOfWeek])` (impedir día duplicado en un rango); índices compuestos líderes en `tenantId` en `bookings(tenantId,startAt)`, `bookingServices(tenantId,bookingId)`, `employeeServices(tenantId,employeeId)`, `exceptions(tenantId,dateStart)`; NOTA PARA EL REVIEWER en `exceptions` (uniformidad); corregido architecture §4.2 (obsoleta → apunta al schema.prisma real) y §7.2 (`"tenantId"`).
- **`db:check` pasa** (conexión OK + `user.count()` = 0 filas) tras aplicar la migración: el modelo `User` mapea a la tabla `"User"` existente y las tablas del dominio quedaron creadas.

---

### Rediseño de auth: Auth.js ESTÁNDAR (2026-09-03)

Se rectificó el modelo de identidad durante la etapa de diseño, al detectar que los "canales" propios duplicaban la funcionalidad que Auth.js ya provee. El usuario aprobó **Opción 1 (Auth.js estándar)**.

**Qué cambió:**
- **Se ELIMINARON** las tablas `AccountEmail`, `AccountGoogle`, `AccountFacebook`. El login/registro se delega **COMPLETO** a Auth.js en el modelo `Account` estándar:
  - email+password → provider `"credentials"`
  - Google/Facebook → provider `"google"`/`"facebook"` (OAuth)
- **`whatsapp_contact`** se **REDEFINIÓ** como dato de **CONTACTO** (número de teléfono), NO login. El user puede reservar por WhatsApp sin loguearse.
- **`User.id` pasó de `Int @default(autoincrement())` a `String @default(cuid())`** — requisito del `PrismaAdapter` estándar de Auth.js (llama `p.user.findUnique({ id })` con String). Afectó solo las FK que referencian `User.id`: `UserTenant.userId`, `Booking.userId`, `WhatsappContact.userId` → `String`. El resto de PK/FK (`Tenant`, `Service`, `Employee`, etc.) siguen en `Int`.
- **`Account` y `VerificationToken`** (modelos estándar de Auth.js) se agregaron al schema. Se **omite** `Session` (estrategia JWT, sesión stateless). `VerificationToken` queda para OTP/recuperación de contraseña (no login).
- **Migración aplicada:** `20260903044714_auth_estandar_authjs` (drop de las 3 tablas de canales + alter `User`/`WhatsappContact` id y FKs + create `Account`/`VerificationToken`). BD vacía → sin pérdida de datos. Verificada: `prisma validate`, `db:generate`, `type-check`, `db:check` ✅; tablas confirmadas en BD.

**Resultado neto de identidad/auth:** `User` (identidad) + `Account` (Auth.js) + `VerificationToken` (OPCIONAL, OTP/reset) + `whatsapp_contact` (contacto). Sin tablas de auth propias.

---

## Punto de retoma (2026-09-03)

**Ultima accion verificada:** Sistema RLS de aislamiento por tenant COMPLETO y VALIDADO en producción. Migraciones aplicadas, rol de aplicación creado, `.env` separado app/admin, build + type-check + `migrate status` OK.

**Hallazgos críticos de esta sesión (resueltos):**
1. **Roles de Neon ignoran RLS:** `neondb_owner` (y roles de la API Neon) tienen `BYPASSRLS=true` → ignoran las policies. La app DEBE conectarse con un rol creado vía SQL `CREATE ROLE ... NOBYPASSRLS`. Creado `app_user` en producción (rolbypassrls=false, login sí).
2. **Fail-closed roto en Neon:** tras un `set_config(..., true)` previo + COMMIT, `current_setting('app.tenant_id', true)` devuelve `""` (cadena vacía), no NULL. `""::int` lanza error. La política RLS usa `NULLIF(current_setting('app.tenant_id', true), '')::int` → fail-closed correcto (0 filas sin error).

**Estado del código:**
- Auth.js v5 end-to-end (registro + login email/password + OAuth + proxy + /dashboard protegido) — listo y verificado.
- `src/proxy.ts`: auth check + `extractTenantSlug()` (usa `tenantSlugSchema` de `validators/tenant.ts`) + inject `x-tenant-slug` header.
- `src/lib/tenant/`:
  - `index.ts`: `getTenantIdBySlug` (valida slug → InvalidTenantSlugError), `withTenant` (valida tenantId + IT + SET LOCAL), `withTenantContext` (lee header → MissingTenantContextError/TenantNotFoundError). JSDoc completo con @throws, @example, complejidad, rendimiento.
  - `errors.ts`: `InvalidTenantSlugError`, `InvalidTenantIdError`, `MissingTenantContextError`, `TenantNotFoundError` (extienden Error, nombre específico).
  - Tests: `errors.test.ts` + `index.test.ts` (mocked db/headers).
- `src/lib/validators/` (**Zod 4, patrón único de validación**):
  - `tenant.ts`: `TENANT_SLUG_PATTERN`, `TENANT_SLUG_MAX_LENGTH`, `tenantSlugSchema`, `tenantIdSchema`.
  - `auth.ts`: `registerSchema` (normaliza email/name/surname, valida género/edad/contraseña) + tipos `RegisterInput`/`RegisterValidated`.
  - Tests: `tenant.test.ts` + `auth.test.ts`.
- Schema: `Tenant.slug` + `Employee.tenantId` agregados.
- Migraciones: `20260903180000_add_tenant_slug_and_employee_tenantid` + `20260903180001_rls_tenant_isolation` — **APLICADAS a producción** + registradas en `_prisma_migrations` con checksums consistentes.

**Roles de BD (producción `br-wandering-mouse-ac30fe2s`):**
- `neondb_owner` → admin, SOLO migraciones/scripts (BYPASSRLS=true, no cumple aislamiento).
- `app_user` → rol de aplicación, SIN BYPASSRLS (RLS aplicado). GRANT en schema + tablas + sequences.
- Config: `.env` `DATABASE_URL`=app_user (runtime/RLS, pooled), `DATABASE_URL_UNPOOLED`=neondb_owner (migraciones). `prisma.config.ts` usa `DATABASE_URL_UNPOOLED` para el CLI.

**Validación en producción (app_user):** conexión OK, `rolbypassrls=false`, 13 tablas con `relrowsecurity=true` + `relforcerowsecurity=true` + 1 policy, fail-closed 0 filas, aislamiento por `SET LOCAL app.tenant_id` OK.

**PENDIENTE (en orden):**
1. ~~Commit + push a `main` (lo hace el usuario, no los agentes)~~ → **Hecho** (consolidación de Zod 4, mejoras post-revisión, refactor proxy, vitest configurado). El código actual incluye todo lo mencionado.
2. ~~Limpieza branch de prueba~~ → `br-mute-poetry-ack04t6j` eliminada. Roles de prueba (`app_worker`/`app_user`) eliminados con el branch.
3. Luego: CI/CD (GitHub Actions), `globals.css` con paleta, variables de entorno y setup documentados.
4. Recordatorio: `npm install` mostro "4 high severity vulnerabilities" sin analizar - revisar.
5. Al consolidar Zod se eliminó `src/lib/tenant/slug.ts` (helpers) → consolidado en schemas Zod `src/lib/validators/`. Verificar que no queden referencias huérfanas.

**Notas de ambiente:** proyecto personal de Agustin Sandoval (sin licencia MIT). BD Neon proyecto `cool-mouse-36470944`, branch `production`, PG 18, BD `neondb`. Rama de trabajo: `main` (sin PR). Migraciones aplicadas: **6** ("up to date" confirmado).

---

## Revisión del Auditor (2026-09-04) — resolución del Architect

Estado: **APROBADO CON OBSERVACIONES**. Resueltas las de severidad MEDIO; rechazadas/registradas las que correspondía.

**Aplicado (5):**
- **M2 (bcrypt cost):** `actions.ts` → `BCRYPT_COST = 12` (constante local con doc OWASP), usado en `bcrypt.hash`.
- **M1 (User global sin withTenant):** JSDoc en `authorize()` de `auth/index.ts` documenta la EXCEPCIÓN intencional (User es tabla global, sin RLS) y advierte revisar si se agrega un campo tenant-scoped.
- **B3 (TxClient frágil):** `tenant/index.ts` → reemplazado `Parameters<...>` derivado por `type TxClient = Prisma.TransactionClient` (importado de `@/generated/prisma-client/client`).
- **B1 (email nullable unique):** comentario en `schema.prisma` sobre que UNIQUE en PG permite múltiples NULL (email único solo cuando existe).
- **B6 (placeholder URL inválida):** `ci.yml` → placeholders con formato estándar local `postgresql://postgres:postgres@localhost:5432/postgres` + doc de propósito.

**Rechazado (2, eran incorrectos):**
- **B2 (mover NextAuth fuera del handler):** FALSO POSITIVO. `const { auth } = NextAuth(authConfig)` YA está a nivel de módulo en `proxy.ts:24`, fuera del handler. El reviewer apuntó a `proxy.ts:55` (donde se USa dentro de `proxy`), asumiendo que ahí se instanciaba. No hay nada que mover.
- **B1 (ubicación):** el reviewer apuntó a `schema.prisma:150` (es el `id`), pero el email está en `:151`. El contenido es correcto; la línea estaba mal señalada.

**Registrado como pendiente (no bloqueante):**
- **B4 (test de integración Neon):** los tests unitarios mockean db; no validan RLS end-to-end. La validación RLS real se hizo vía smoke test de PR (auto-deploy en branch preview). Crear `test:integration` con branch Neon efímera como mejora futura.
- **B5 (cobertura tests auth/proxy):** `code-quality.md` ~declara honestamente el alcance (`tenant/` y `validators/`). Faltan tests de `auth/actions.ts`, `auth/index.ts`, `proxy.ts`, `db.ts`.

**Verificación post-correcciones:** `type-check` PASS, `lint` PASS, `test` 45/45 PASS, `db:generate` PASS (schema válido).

**Cierre de Fase 0 (2026-09-04):** completados todos los pendientes nominales. `docs/setup.md` creado (variables de entorno/setup). El único trabajo restante de Fase 0 son los **pendientes no bloqueantes del auditor** registrados más arriba: **B4** (tests de integración Neon end-to-end, mejora futura) y **B5** (cobertura de tests de `auth/`/`proxy`/`db.ts`). Ambos no bloquean el inicio de la Fase 1.

**Stack de UI alineado al design system de Stitch (2026-09-04):** eliminado `lucide-react`, `shadcn` (CLI) y `tw-animate-css`; instalado `material-symbols` (iconografía oficial). `src/app/globals.css` reescrito con **todos los tokens del system design** (modo oscuro `:root` + claro `html.light`, sombras, radios, tipografías Syne/Newsreader/Space Mono/Plus Jakarta Sans, Material Symbols, scrollbar, disabled, focus, cursor, `@custom-variant dark`, componentes `surface-card`/`surface-sunken-box`/`chip`, utilidades tipográficas `@layer utilities`). `src/components/ui/button.tsx` reescrito según §6.6 (rounded-none, mono uppercase, layout con precio, `var(--token)`, sobre `@base-ui/react`). `components.json` iconLibrary → `material-symbols`. Verificación: `type-check` PASS, `lint` PASS, `build` PASS (sin warnings).
