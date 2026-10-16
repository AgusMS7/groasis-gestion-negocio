# Groasis — Arquitectura Técnica (Fase 0)

## Estado del documento
- **Versión:** 1.0
- **Fase:** 0 (fundación / auth / base de datos)
- **Autor:** Architect
- **Última actualización:** Fase 0

---

## 1. Contexto y decisiones confirmadas (input del Planner)

Decisiones que NO se cambian:

1. **Auth:** NextAuth.js v5 con Google, Facebook y Email (con `password_hash` + sesión persistente; **Magic Link descartado para login** — el email registra password y sesión).
2. **Sesión:** JWT (con `session: { strategy: "jwt" }`).
3. **Multitenancy:** RLS en PostgreSQL (shared-schema, `tenant_id` en todas las tablas tenant-scoped) + Middleware (Proxy) de Next.js.
4. **Datos del usuario (identidad global `users`):** `name`, `surname`, `age` (Int) y `gender` (enum `Gender`) **todos obligatorios** (`not null`) — los 4 se obtienen siempre (Google/Facebook, ingreso del usuario, o preguntando por WhatsApp).
5. **Roles:** **Developer** (plataforma, global, NO por-tenant), y por-tenant **admin** y **professional** (`StaffRole`). **No existe rol OWNER por-tenant**: el Developer crea tenants y asigna un Admin; el "dueño" de una barbería se representa como Admin.

---

## 2. Stack real detectado (al inspeccionar el proyecto)

> ⚠️ **Hallazgo importante:** El stack real del proyecto difiere de lo supuesto en la planificación. Es crítico implementar dentro del stack REAL.

| Capa | Real detectado | Nota |
|------|----------------|------|
| Framework | **Next.js 16.3.4** | No Next 14/15 |
| React | **19.2.8** | |
| ORM | **Prisma 7.10.0 (estable)** | Ahora con `@prisma/client` clásico + driver adapter (`@prisma/adapter-pg`). **NO** Prisma 5/6. Se descartó Prisma 8 RC (`@prisma/orm-postgres`, contract-based) |
| Base de datos | **Neon PostgreSQL 18.6** | Via `@neon/config` + `@neon/env` |
| Estilos | **Tailwind v4** (`@tailwindcss/postcss`) | No Tailwind v3 |
| UI | **showcase-port** (plantilla de assets, export vía `tools/export-component.ps1`) + Tailwind CSS v4 + `@base-ui/react` (primitives accesibles). ShadcnSpace **obsoleto** (2026-09-21). |
| CLI Prisma | **Prisma 7 CLI** (`prisma` + `prisma.config.ts`) | Migraciones SQL clásicas en `prisma/migrations/` (`prisma migrate` / `db push`) |
| Auth | **Instalado (Fase 0)** | `next-auth@^5.0.0-beta.32` + `@auth/prisma-adapter` en `package.json`; sesiones vía `src/lib/auth/` y route handler en `src/app/api/auth/[...nextauth]` |

### Implicaciones críticas para la Fase 0

1. **`proxy.ts` en lugar de `middleware.ts`:** En Next.js 16, el middleware se renombró a `proxy.ts` y se exporta como `proxy` (no `middleware`), corriendo en runtime Node.js.

2. **Compatibilidad NextAuth v5 con Next.js 16:** requiere `next-auth@beta` (>=5.0.0-beta.30) que amplió el peer range a `^16`.

3. **Data Cache de sesión (CRÍTICO seguridad):** En Next.js 15+, los GET route handlers se cachean por defecto. El handler de auth (`app/api/auth/[...nextauth]`) es GET y debe forzarse dinámico con `export const dynamic = 'force-dynamic'`, o el cache servirá la sesión del primer usuario a todos.

4. **El adapter de Auth.js con Prisma:** El `PrismaAdapter` estándar (`@auth/prisma-adapter`) espera el **cliente Prisma clásico** (`@prisma/client`, generador `prisma-client`). Con **Prisma 7 estable** este es ahora el cliente único y compatible: el `PrismaAdapter` funciona directamente sin necesidad del runtime contract-based `@prisma/orm-postgres`. Con esto, la antigua "incompatibilidad" de coexistencia (Opción A/B) **queda superada** (ver sección 3.3).

---

## 3. Decisión arquitectónica (Architect)

### 3.1. Modelo de identidad: dos conceptos distintos

Existe una distinción fundamental que debe reflejarse en el schema:

- **Identidad global (Auth)**: quién es el usuario a nivel de plataforma (colección de personas). Atraviesa los tenants. Es manejada por Auth.js (cuentas OAuth, verificación de email, sesión).
- **Membresía por tenant**: la relación de un usuario concreto con UN tenant + un rol dentro de ese tenant.

Esto rompe falsamente en dos tablas el concepto de "User" que el Planner trató como uno solo. La distinción correcta:

- **En `users` (identidad global)** van los datos de la persona: `id`, `email`, `name`, `surname`, `age`, `gender`. Los 4 (`name`, `surname`, `age`, `gender`) son **obligatorios** (`not null`) — decisión del usuario (2026-09-03): se obtienen siempre (Google/Facebook, ingreso manual, o preguntando por WhatsApp). Estos son datos de la persona, invariantes entre tenants.
- **NO va en `users`** el `role` por-tenant: un usuario puede pertenecer a varios negocios con roles distintos, por eso el rol vive en `user_tenants` (relación M:N con `role`).

### 3.2. Modelo de base de datos propuesto

```
                        ┌────────────────────────────┐
      Identity (global)  │                            │
┌──────────────────────┐ │  ┌──────────────────────┐  │
│ users (identidad)     │ │  │ tenants (negocio)    │  │
│ id, name, surname,    │ │  │ id, name, phone, ... │  │
│ gender, age           │ │  └──────────┬───────────┘  │
└──────────┬───────────┘ │             │              │
           │             │  ┌──────────▼───────────┐  │
           │  M:N        │  │ user_tenants         │  │
           └─────────────┼─>│ userId, tenantId,    │  │
                         │  │ role (admin/         │  │
                         │  │  professional)       │  │
                         │  └──────────┬───────────┘  │
                         │             │              │
                         │   ┌─────────▼─────────┐    │
                         │   │ employees         │    │
                         │   │ (detalle por-     │    │
                         │   │  tenant, RLS)     │    │
                         │   └───────────────────┘    │
                         └────────────────────────────┘
   services (catálogo GLOBAL, sin tenant_id)
   bookings + booking_services (RLS por tenant)
   tenant_services / employee_services / horarios / excepciones (RLS por tenant)
```

**Tablas de identidad/auth (globales, heredadas del modelo estándar de Auth.js + diseño de dominio):**
- `users` — identidad de plataforma (id `cuid` String, name, surname, gender, age, email, email_verified_at). `id` es String porque lo exige el `PrismaAdapter` estándar de Auth.js.
- `accounts` — modelo **ESTÁNDAR** de Auth.js: login email+password (provider "credentials") + OAuth Google/Facebook (provider "google"/"facebook"). **No Magic Link.**
- `verification_tokens` — OTP/recuperación de contraseña (NO login). Se **omite** el modelo `sessions` (estrategia JWT).
- `whatsapp_contact` — dato de **CONTACTO** (número de teléfono), NO es login. El user puede reservar por WhatsApp sin loguearse.

> **Decisión (2026-09-03):** se **ELIMINARON** los canales `account_email` / `account_google` / `account_facebook`. La autenticación/registro se delega **COMPLETO** a Auth.js en el modelo `Account` estándar (no en tablas propias). Consecuencia estructural: `User.id` pasó de `Int` (autoincrement) a `String` (cuid) — requisito del `PrismaAdapter` estándar — y las FK que referencian `User.id` (`UserTenant.userId`, `Booking.userId`, `WhatsappContact.userId`) quedaron como String.

**Tablas de dominio (datos del negocio, con RLS por tenant):**
- `tenants` — el negocio (barbería, etc.)
- `user_tenants` (Membership) — relación M:N usuario↔tenant con rol (`admin`/`professional`)
- `employees` — detalle del que trabaja, por-tenant
- `services` — catálogo **GLOBAL** de la plataforma (sin `tenant_id`)
- `tenant_services` / `employee_services` — config de servicios por barbería/empleado
- `bookings` + `booking_services` — reservas/turnos (RLS por tenant)
- `business_hours`/`business_hour_days`, `employee_hours`/`employee_hour_days`, `exceptions`, `addresses`, `maps_info` — horarios, excepciones, dirección, maps (RLS por tenant)

**Nota:** El cliente SIEMPRE es un `user` (no hay tabla `clients`). Un `user` que reserva es un cliente; el admin puede agregar clientes manualmente creando un `user` sin cuentas de auth (`Account`).

### 3.3. ¿Cómo concilia Auth.js adapter con Prisma? (resuelto con Prisma 7)

> ⚠️ **Actualización (2026-09-02):** Esta sección quedó **superada** por la decisión de migrar a **Prisma 7 estable** como única capa de datos. El plan original contemplaba dos escenarios (Opción A: adapter manual sobre `@prisma/orm-postgres`; Opción B: coexistir dos clientes Prisma) porque el proyecto corría **Prisma 8 RC** (contract-based), cuyo runtime no era compatible con el `PrismaAdapter` clásico de Auth.js.

**Situación anterior (obsoleta):**
- **Opción A:** implementar el flujo OAuth/magic link manualmente sobre `@prisma/orm-postgres`.
- **Opción B (elegida entonces):** coexistir dos clientes (Prisma clásico para Auth.js + `@prisma/orm-postgres` para el dominio).

**Decisión actual (Prisma 7 estable):** se descarta `@prisma/orm-postgres` (Prisma 8 RC) y se usa **un único cliente Prisma 7** (`@prisma/client` con generador `prisma-client` + driver adapter `@prisma/adapter-pg`). Este cliente es el que espera el `PrismaAdapter` de Auth.js, por lo que **la coexistencia ya no es necesaria**: no hay contrato/contract, no hay segundo cliente, no hay adapter manual.

**Por qué Prisma 7 (no 8 RC):** según la línea oficial, para enviar hoy en producción Prisma 7 es la versión recomendada; Prisma 8 sigue en RC (inestable). La conexión se configura vía `prisma.config.ts` (URL de Migrate) + driver adapter en runtime. Esto elimina la complejidad y el riesgo de la Opción B.

**Implicación para Developer:** hay **un solo cliente** (`lib/prisma/db.ts`), usado tanto para el dominio como para el adapter de Auth.js. Ya no existe `lib/prisma/prisma-client.ts` ni `src/prisma/contract.prisma`.

> **OAuth usuarios nuevos — capa de completado (2026-10-10, ver §5.6 y `decisions.md`):** el `PrismaAdapter(db)` simple de arriba es la **base**, no toda la historia. Sobre él hay una capa de completado pre-creación: `callbacks.signIn` en `src/lib/auth/index.ts` (Node, con acceso a BD — **no** en `config.ts` edge) intercepta el primer login OAuth sin cuenta linkeada y redirige el popup a `/oauth/finish` con ticket JWE; los `profile()` por provider mapean `family_name`/`last_name` → `surname`; y un wrapper de `adapter.createUser` mergea los pendientes (edad/género/apellido) desde la cookie firmada `groasis_oauth_pending` antes del INSERT. El paso vive en el modal (sin página nueva). Sin migración, sin tabla nueva. `events.createUser` corre **post-insert** y no sirve para esto.

---

## 4. Schema de Prisma completo

> **Guía para trabajar (2026-09-03):** para desarrollar sobre la capa de datos, consultá
> **`docs/data-layer.md`** — catálogo de tablas/relaciones, contrato de tipos
> (Input/Validated/Entity/Wire), alcance tenant-scoped + RLS y reglas de oro. Los
> tipos se importan desde **`src/lib/domain.ts`**. Este documento (architecture) explica
> la *forma* global; data-layer.md es la referencia operativa.

> **Actualización (2026-09-02):** Con Prisma 7 hay **un solo schema estándar** (`prisma/schema.prisma`), sin contrato ni segundo schema de coexistencia. La URL de conexión vive en `prisma.config.ts` (no en el schema). El cliente se genera con el generador `prisma-client` a `src/generated/prisma-client` y se instancia con un driver adapter.

### 4.1. Estado actual (Fase 0)

> **Actualización (2026-09-03):** el schema de **dominio completo** (traducido de `docs/schema.dbml`) ya vive en `prisma/schema.prisma`. La sección 4.2 de abajo sintetizaba parcialmente ese modelo; la **fuente de verdad del detalle es el propio `schema.prisma`** (y su origen `docs/schema.dbml`). A continuación se muestra la *forma* del archivo (generador + datasource) y el mínimo que servía para validar la conexión.

El `prisma/schema.prisma` contiene, además del bloque `generator` + `datasource` (sin URL), los enums (`TenantStatus`, `DayOfWeek`, `Gender`, `StaffRole`, `BookingStatus`, `BookingSource`, `ExceptionScope`) y **todos los modelos del dominio** (convención nativa de Prisma: PascalCase/camelCase; el modelo `User` mapea a la tabla `"User"` existente):

```prisma
// Shape del archivo (el detalle completo está en prisma/schema.prisma)
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma-client"
}

datasource db {
  provider = "postgresql"
}
// + enums + models: User, AccountEmail, AccountGoogle, AccountFacebook,
//   WhatsappContact, UserTenant, Employee, Tenant, Service, TenantService,
//   EmployeeService, EmployeeHour, EmployeeHourDay, Exception, Booking,
//   BookingService, Address, MapsInfo, BusinessHour, BusinessHourDay
```

> **Nota de migración (2026-09-03):** la migración del schema completo se **aplicó** a la BD de Neon (`20260903042803_dominio_completo`). `migrate status` = "up to date", `db:check` pasa. A partir de acá, los cambios de schema futuros se versionan con `npm run db:migrate` (dev) / `db:deploy` (prod).

La conexión para Migrate se declara en `prisma.config.ts`:
```ts
// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

El cliente en runtime se instancia con el driver adapter de PostgreSQL/Neon:
```ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma-client/client';
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
```

> **Nota (2026-09-03):** ~~El modelo `User` actual es un scaffold~~. El schema de **dominio completo** ya fue traducido a `prisma/schema.prisma` y **la migración se aplicó a la BD** (migraciones `dominio_completo` + `auth_estandar_authjs`). `User.id` es `String` (cuid), `age`/`gender` `not null` con enum `Gender`, y `User.email`/`email_verified_at` están en `User` (ya no en canales). Ver el propio `schema.prisma` para el detalle.

> **Migraciones (baseline `init`, 2026-09-02):** La BD de Neon quedó bajo gestión de Prisma Migrate con la migración `20260902200156_init` (CREATE TABLE "User" + índice único) registrada como aplicada (`prisma migrate resolve --applied`). El schema vive en `prisma/migrations/`. Cuando se defina el schema completo (sección 4.2), los cambios se versionan con `npm run db:migrate` (dev) / `db:deploy` (prod).

### 4.2. Diseño de schema objetivo (dominio, sintaxis Prisma 7)

> **Fuente de verdad (actualizado 2026-09-03):** el diseño de dominio completo vive en **`docs/schema.dbml`**, y su traducción **ya está en `prisma/schema.prisma`** (que es la representación exacta y vigente). Esta sección es una síntesis previa del modelo objetivo; ante cualquier diferencia, **manda `schema.prisma` (y su origen el DBML)**. El modelo de identidad global (Auth.js) y el dominio conviven en el mismo schema (un solo cliente con `prisma-client` + driver adapter).

```prisma
// ⚠️ Bloque PARCIAL y ANTICIPADO (síntesis previa). El schema exacto y
// completo está en prisma/schema.prisma. Diferencias ya resueltas:
// - User.email es String? OBLIGATORIO para Auth.js pero NULLABLE (no not-null),
//   y ya NO hay campo `slug` en Tenant (no estaba en el DBML).
// - UserTenant tiene id propio + @@unique([userId, tenantId]) (no PK compuesta
//   sin id), y una relación 1:1 con Employee.
// - El modelo de User aquí NO incluye emailVerifiedAt (sí está en schema.prisma).
enum StaffRole {
  ADMIN        = "admin"
  PROFESSIONAL = "professional"
}

enum Gender {
  MALE        = "male"
  FEMALE      = "female"
  NON_BINARY  = "non_binary"
  UNDEFINED   = "undefined"
}

// Identidad global (persona). Los 4 datos son obligatorios (decisión 2026-09-03).
// El rol por-tenant NO va acá (un user puede pertenecer a varios negocios).
model User {
  id      Int     @id @default(autoincrement())
  email   String  @unique
  name    String
  surname String
  age     Int     // obligatorio
  gender  Gender  // obligatorio
}

model Tenant {
  id        Int      @id @default(autoincrement())
  name      String
  slug      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  tenantServices TenantService[]
  employees      Employee[]
  bookings       Booking[]
  memberships    UserTenant[]
}

// Relación usuario (identidad global) <-> tenant (negocio), con rol por-tenant.
model UserTenant {
  userId   Int
  tenantId Int
  role     StaffRole

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@id([userId, tenantId])
  @@index([tenantId])
  @@map("user_tenants")
}

model Employee {
  id           Int      @id @default(autoincrement())
  userTenantId Int
  tenantId     Int // denormalizado (RLS)
  // ..., détalle profesional por tenant
  @@index([tenantId])
  @@map("employees")
}

// Catálogo GLOBAL de la plataforma (sin tenant_id). 
model Service {
  id          Int      @id @default(autoincrement())
  name        String
  category    String
  // ... 
  @@map("services")
}

// Config de un servicio dentro de un tenant (precio/duración/activo).
model TenantService {
  id          Int      @id @default(autoincrement())
  tenantId    Int
  serviceId   Int
  durationMin Int
  price       Decimal
  active      Boolean  @default(true)
  //...
  @@index([tenantId])
  @@map("tenant_services")
}

enum BookingStatus {
  PENDING   = "pending"
  CONFIRMED = "confirmed"
  CANCELLED = "cancelled"
  COMPLETED = "completed"
  NO_SHOW   = "no_show"
}

model Booking {
  id       Int            @id @default(autoincrement())
  tenantId Int
  clientId Int            // = User id (el cliente SIEMPRE es un user)
  employeeId Int          // profesional a cargo
  startAt  DateTime
  endAt    DateTime
  status   BookingStatus  @default(PENDING)
  //...
  subtotal Decimal        // precio congelado
  // ... servicio(s): booking_services

  @@index([tenantId])
  @@index([clientId])
  @@index([startAt])
  @@map("bookings")
}

model BookingService {
  // línea de detalle: 1..N servicios por booking, con precio/duración congelados
  tenantId Int // denormalizado (RLS)
  // serviceId, bookingId, price, durationMin
  @@map("booking_services")
}
```

**Tablas Auth.js (identidad global, estándar de `@auth/prisma-adapter`):** `User` (id `cuid` String), `Account`, `VerificationToken` (sesión = JWT, se omite `Session`). Con Prisma 7, el `PrismaAdapter` se usa directamente sobre este mismo cliente; no se necesita un schema separado. La autenticación/registro (email+password con provider "credentials" y OAuth Google/Facebook) vive **en `Account`**; `whatsapp_contact` es dato de **contacto** (no login). Los antiguos canales `account_email`/`account_google`/`account_facebook` se eliminaron.

> **Nota sobre `surname/age/gender`:** El `User` de este schema es la **identidad global** y **sí** contiene los 4 datos (`name`, `surname`, `age`, `gender`) como **obligatorios** (`not null`). Decisión del usuario (2026-09-03): son invariantes de la persona. **No va en `User`** el `role` por-tenant (vive en `user_tenants`). El scaffold actual en BD (`age Int?`, `gender String?`) es de verificación y se alineará a `not null` al traducir el DBML.

---

## 5. Estructura de NextAuth.js v5

### 5.1. Archivos

```
src/
├── lib/
│   ├── auth/
│   │   ├── config.ts        (NextAuthConfig db-free: OAuth + JWT + pages) 
│   │   ├── index.ts         (NextAuth() main export + adapter Prisma + Credentials)
│   │   └── actions.ts       (server actions: register con bcrypt)
│   ├── prisma/
│   │   └── db.ts            (PrismaClient Prisma 7 singleton + driver adapter) 
│   └── ...
├── proxy.ts                  (ex - middleware.ts - Next.js 16, edge, sin BD)
├── generated/prisma-client/  (cliente generado por Prisma, no editar)
└── app/api/auth/[...nextauth]/route.ts
```

### 5.2. `src/lib/auth/config.ts`

```ts
import type { NextAuthConfig } from "next-auth"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"

// Config sin database (para runtime EDGE del proxy y para separar responsabilidades).
// El email+password NO está acá: el provider Credentials necesita la BD
// (authorize con bcrypt) y se agrega en index.ts.
export default {
  providers: [
    Google,
    Facebook,
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id
      }
      return token
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub as string
      }
      return session
    },
  },
} satisfies NextAuthConfig
```

### 5.3. `src/lib/auth/index.ts`

```ts
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import bcrypt from "bcryptjs"
import { db } from "@/lib/prisma/db" // PrismaClient Prisma 7 (único cliente)
import authConfig from "./config"

// provider Credentials: authorize() lee User.passwordHash y valida con bcrypt.
const credentials = Credentials({
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Contraseña", type: "password" },
  },
  async authorize(c) {
    return null // ver acciones.ts / implementación completa en src/lib/auth/index.ts
  },
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  ...authConfig,
  providers: [...(authConfig.providers ?? []), credentials],
})
```

### 5.4. Route handler — `src/app/api/auth/[...nextauth]/route.ts`

```ts
import { handlers } from "@/lib/auth"
export const { GET, POST } = handlers
export const dynamic = 'force-dynamic'  // CRÍTICO: evita cache de sesión en Next 16
```

### 5.5. Email + password (provider Credentials) y OAuth

**Decisión (2026-09-03):** el login por email usa el provider **"credentials"** de Auth.js + sesión **JWT persistente** — **NO Magic Link** ni sesión en BD. El usuario registra email + password; `authorize()` busca el `User` por email y valida el hash con **bcrypt**. **El hash vive en `User.passwordHash`** (patrón estándar de Credentials + Prisma), **no** en `Account`. `Account` es exclusivo de **OAuth** (google/facebook). `VerificationToken` queda disponible para OTP/verificación puntual (no para login).

**Estructura implementada (2026-09-03):**
- `src/lib/auth/config.ts` → `NextAuthConfig` db-free (OAuth Google/Facebook + callbacks JWT + `pages.signIn`), usado por el proxy (edge).
- `src/lib/auth/index.ts` → `NextAuth({ adapter: PrismaAdapter(db), ...authConfig, providers: [OAuth..., Credentials] })`. El provider Credentials depende de la BD (authorize con bcrypt), por eso se agrega acá, no en config.
- `src/lib/auth/actions.ts` → server action `register()` (bcrypt, 4 datos obligatorios + email + passwordHash).
- `src/app/api/auth/[...nextauth]/route.ts` → `export const { GET, POST } = handlers` + `dynamic = 'force-dynamic'`.
- `src/proxy.ts` → middleware Next 16 de auth (edge, sin BD).

**Variables de entorno requeridas (Auth.js v5):**
```
AUTH_SECRET=...
AUTH_TRUST_HOST=true            # en dev; en prod usar AUTH_URL
AUTH_GOOGLE_ID=...
AUTH_GOOGLE_SECRET=...
AUTH_FACEBOOK_ID=...
AUTH_FACEBOOK_SECRET=...
(AUTH_RESEND_KEY=... solo si se usa envío transaccional para recuperar contraseña)
```

### 5.6. OAuth usuarios nuevos — paso de completado pre-creación (2026-10-10)

**Problema:** `User.surname/gender/age` son `NOT NULL` sin defaults (migración `20260903042803`) y el `PrismaAdapter` crea el User solo con `name/email/image` → el primer login Google/Facebook revienta. Ningún proveedor entrega edad ni género; el apellido solo llega si se mapea (`family_name`/`last_name`).

**Patrón (validado contra el install: `next-auth@5.0.0-beta.32` / `@auth/core@0.41.3` / `@auth/prisma-adapter@2.11.3`):** *additional signup step* — interrumpir el login social **antes** de crear la cuenta, pedir los faltantes y crear el usuario completo. Descartados: *progressive profiling* (exigiría nullable + migración, contra la decisión de 4 obligatorios) y `events.createUser` (corre post-insert en `handle-login.js`, no sirve).

**Flujo (variante modal con popup — decisión 2026-10-10, opción A):**
1. Click "Continuar con Google/Facebook" dentro del modal → el modal pasa a estado **cargando** (`busy`, botones y X deshabilitados, mensaje "Conectando con Google…"). La home no se navega.
2. Se abre `window.open` **vacío y sincrónico** en el gesto (si lo devuelve `null` = bloqueador → fallback redirect abajo) y luego `signIn(provider, { redirect: false })` → `popup.location = res.url`. Si `res.url` es `null` → fallback redirect.
3. El popup hace el dance y llega a `/api/auth/callback/:provider`. `callbacks.signIn` (**en `src/lib/auth/index.ts`, Node con BD — nunca en `config.ts`**): sin `Account(provider, providerAccountId)` linkeada → retorna `"/oauth/finish#t=<JWE>"` (ticket de perfil, exp 5 min, **sin tokens OAuth**). `handleAuthorized` lo convierte en redirect del popup y **salta** la creación. Con pendientes `ready` válidos → `true` (crea); con cuenta existente → `true` (login normal, se limpia pendiente rancio).
4. Ruta liviana `/oauth/finish` (pública, sin tenant, sin auth): lee el ticket del fragmento (fallback query si el spike muestra que Auth.js pela el fragmento), lo POSTea a la Server Action `ingestOAuthTicket()` (valida JWE + Zod, setea la cookie `stage:'profile'`), hace `postMessage({ type:'groasis:oauth-pending' })` al opener con guarda de origen y se cierra. Ante error → `postMessage({ type:'groasis:oauth-error', code })` y se cierra. Sin opener → muestra "volvé a la pestaña principal".
5. El opener recibe el mensaje → `router.refresh()` + `getOAuthPending()` (lee la httpOnly en servidor, devuelve perfil para prefill) → el modal **sale de cargando** y abre el registro en el paso que falte: pasos 1–2 precompletados (email + logo del proveedor, nombre bloqueado), apellido editable solo si vino vacío, paso 3 pide edad + género. `Atrás` deshabilitado solo (sin regla especial: se apaga cuando no hay paso editable anterior).
6. Submit → `completeOAuthPending({ age, gender, surname })` (Zod, `stage:'ready'`) → se **relanza el OAuth** (mismo popup, rebote silencioso, modal en cargando) → `signIn` ve `ready` → `true` → `profile()` custom + wrapper `createUser` crean el User completo y borran la cookie → `postMessage({ type:'groasis:oauth-done' })` → el opener verifica con `leerSesion()` (`/api/auth/session`), cierra el modal y el usuario queda adentro en la home.
7. **Fallo / cancelación (el modal nunca queda colgado):** cierre manual del popup sin mensaje (detectado por `popup.closed` + foco) → "Cancelaste el ingreso, podés intentar de nuevo"; error de proveedor/red → "No se pudo conectar, probá de nuevo"; email en conflicto → "Ya existe una cuenta con ese email, iniciá sesión"; ticket/cookie expirado → se reabre el form (la cookie se renueva al enviar). Todos en la **banda de error existente** del modal (no agranda el layout). Cada intento fallido/cancelado **vuelve al estado anterior del modal** (filtros intactos, nada creado).
8. **Fallback redirect (si el popup es imposible):** navegar la página principal a `res.url`; el callback redirige a la home con marcador `?oauth=pending` (filtros preservados en la URL) y `page.tsx` lee la cookie en servidor y abre el modal en el paso que falte. Mismo estado final, sin popup.

**Dónde vive cada pieza (todo en `src/lib/auth/index.ts` + actions + `/oauth/finish`, nada en `config.ts` ni `proxy.ts`):**
- `callbacks.signIn`: lookup `db.account.findUnique({ where: { provider_providerAccountId } })` (+ `db.user.findUnique({ where: { email } })` para `existing-account`); lectura/validación de la cookie; retorno `true` | `"/oauth/finish#t=<JWE>"` | finish-error. Nunca setea la cookie directo (solo retorna strings).
- `ingestOAuthTicket(ticket)` / `completeOAuthPending(data)` / `getOAuthPending()` (Server Actions): JWE con `AUTH_SECRET`, Zod (subset de `registerSchema`), máquina de estados `stage:'profile' → 'ready'` con `nonce` + `exp` + `callbackUrl` same-origin. Reemplazan al `savePendingOAuth` con forma anterior.
- `profile()` por provider (override obligatorio): Google OIDC `defaultProfile` descarta `given_name`/`family_name` si no se overridea; Facebook pide solo `id,name,email,picture` por defecto — pedir `family_name` / `first_name`+`last_name` → `surname`. El spread del adapter (`createUser: ({ id, ...data }) => p.user.create(...)`) lo deja pasar sin adapter custom.
- Wrapper de `adapter.createUser`: valida cookie `ready`, mergea `{ surname, age, gender }` (la cookie manda sobre el provider), crea y borra la cookie (single-use).
- `callbacks.redirect`: permite `/oauth/finish` y la home con `?oauth=pending` (same-origin).
- `proxy.ts`: sin cambios (`/oauth/finish` es pública e ignora el header de tenant).
- `AuthModal`: estados `oauth-loading` / `oauth-error(code)` + `leerSesion()` como verificación (no como señal de éxito sola); `window.open` vacío **antes** del `await` (si va después, el navegador lo bloquea por perder el gesto).

**Dónde vive cada pieza (todo en `src/lib/auth/index.ts` + actions + `/oauth/finish`, nada en `config.ts` ni `proxy.ts`):**
- `callbacks.signIn`: lookup `db.account.findUnique({ where: { provider_providerAccountId } })` (+ chequeo `db.user.findUnique({ where: { email } })` para el caso de conflicto `OAuthAccountNotLinked`); lectura/validación de la cookie pendiente; retorno `true` | `"/oauth/finish#t=<JWE>"` | finish-error.
- `profile()` por provider (override obligatorio, no opcional): Google OIDC usa `defaultProfile` (`id/name/email/image` — **descarta** `given_name`/`family_name` si no se overridea); Facebook pide por defecto solo `id,name,email,picture`. Hay que pedir/mapear `family_name`/`first_name`+`last_name` → `surname`. El spread del adapter instalado (`createUser: ({ id, ...data }) => p.user.create(...)`) deja pasar ese `surname` sin adapter custom.
- Wrapper de `adapter.createUser`: lee la cookie `ready` (JWE con `AUTH_SECRET`), valida Zod, mergea `{ surname, age, gender }` sobre lo del `profile()`, llama al `PrismaAdapter.createUser` real y borra la cookie. Regla de merge: lo validado en la cookie manda sobre lo del provider.
- `callbacks.redirect`: permitir `"/oauth/finish"` y la home con `?oauth=pending` (same-origin, default lo permite); la `callbackUrl`/filtros viaja en la cookie pendiente (el `signIn` no recibe `callbackUrl`).
- `proxy.ts`: sin cambios (su matcher ya excluye `api/auth`; `/oauth/finish` es pública, sin guard, e ignora el header de tenant).

**Cookie `groasis_oauth_pending` (decisión: cookie, no tabla — ver `decisions.md`):** JWE con `AUTH_SECRET` (cifrada, no solo firmada), `httpOnly`, `SameSite=Lax`, `Secure` en prod, `Path=/`, `Max-Age` 600–900s. Payload: `{ stage:'profile'|'ready', provider, email, name, surname?, age?, gender?, callbackUrl? (same-origin validada), nonce, exp }` — **sin tokens OAuth**. Fail-closed: ausente/expirada/inválida → se reabre el form o se reintenta, nunca INSERT incompleto. Abandono = expira sola, cero filas huérfanas. Tamaño < 1 KB.

**Contratos:** entrada validada con `src/lib/validators/auth.ts` (misma fuente que `register()`); `User` global sin RLS/`withTenant` (como `authorize()`); email en conflicto → error honesto "ya existe cuenta con ese email, iniciá sesión" (no auto-link; `allowDangerousEmailAccountLinking` sigue `false`). `postMessage` solo same-origin (`groasis:oauth-pending` / `groasis:oauth-done` / `groasis:oauth-error`). Tests: unit (Zod, stage machine, ticket round-trip) + integración (nuevo OAuth → finish sin User; ready → User completo; existente → login directo; cancel/fallo → mensaje sin User; bloqueador → fallback redirect).

---

## 6. Middleware / Proxy de tenant identification

El proxy (Next.js 16: `src/proxy.ts`) tiene dos responsabilidades:
1. **Auth check** global (redirigir no logueados a `/login`).
2. **Identificación del tenant** por path → extrae el slug y lo inyecta como header para que la capa de aplicación lo resuelva (Edge no tiene acceso a Prisma/BD).

### 6.1. Estrategia de identificación (path-based primero, subdominio después)

**Decisión (2026-09-03):** arrancar con **path-based** (`groasis.com/mi-negocio/...`) — simple, sin DNS wildcard, funciona en el subdominio gratuito de Vercel (`tu-app.vercel.app`). El `proxy.ts` extrae el slug del path y lo inyecta como `x-tenant-slug`. Migrar a **subdomain por tenant** (`mibarberia.groasis.com`) cuando se quiera vanity URL: Vercel lo soporta (wildcard domain + SSL por subdominio) y solo cambia el extractor del proxy (de path a header `Host`). Ambas comparten el mismo mecanismo de resolución.

**Flujo implementado:**

```
URL: /mi-barberia/dashboard
  → proxy.ts (Edge, NO puede usar Prisma/BD)
    → extractTenantSlug("/mi-barberia/dashboard") → "mi-barberia"
    → NextResponse.next() + headers.set("x-tenant-slug", "mi-barberia")
  → Server Component / API route
    → withTenantContext(fn)
      → headers().get("x-tenant-slug") → "mi-barberia"
      → getTenantIdBySlug("mi-barberia") → SELECT "id" FROM "Tenant" WHERE "slug" = $1
      → withTenant(42, fn)
        → $transaction(async (tx) => {
            await tx.$executeRaw`SELECT set_config('app.tenant_id', '42', true)`;
            return fn(tx);   ← RLS activo aquí
          })
```

**ExtractTenantSlug (regex):**
- Patrón: `^[a-z0-9][a-z0-9-]{1,99}$` (minúsculas, números, guiones, 2-100 chars)
- Valida que el primer segmento del path sea un slug válido
- Si no coincide → retorna `null` (sin tenant, ej: `/dashboard`, `/login`)

```ts
// src/proxy.ts
function extractTenantSlug(pathname: string): string | null {
  if (!pathname || pathname === '/') return null;
  const firstSegment = pathname.split('/')[1];
  if (firstSegment && /^[a-z0-9][a-z0-9-]{1,99}$/.test(firstSegment)) {
    return firstSegment;
  }
  return null;
}
```

> **Importante:** El proxy NO hace queries a la BD. Solo extrae el slug del path (operación puramente de strings) y lo pasa como header. La resolución slug→ID ocurre en la capa de aplicación (Server Components, API routes) usando `getTenantIdBySlug()`.

---

## 7. RLS (Row-Level Security) para aislamiento de tenant

### 7.1. Enfoque

RLS se activa a nivel de PostgreSQL en **todas las tablas tenant-scoped**. Cada request inyecta el identificador de tenant y las policies restringen las filas visibles.

**Estrategia implementada (2026-09-03): shared-schema + RLS, con `tenant_id` denormalizado en TODAS las tablas del negocio** (ver `docs/decisions.md`). Esto incluye las tablas hijas que podrían deducir su tenant por join (`booking_services`, `employee_services`, `employee_hours`, `employee_hour_days`, `business_hour_days`): se denormaliza `tenant_id` en cada una para que la política RLS sea un simple filtro indexable `tenant_id = current_setting(...)`, evitando subqueries/joins por fila (causa #1 de seq scans). **No corregir esa redundancia argumentando 3FN — es la decisión arquitectónica correcta.**

**Mecanismo:** Interactive Transaction de Prisma 7 con `SET LOCAL`:

```ts
// src/lib/tenant/index.ts
export async function withTenant<T>(
  tenantId: number,
  fn: (tx: typeof db) => Promise<T>,
): Promise<T> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${String(tenantId)}, true)`;
    return fn(tx);
  });
}
```

- `set_config(..., true)` = `is_local=true` → scoped a la transacción (no se fuga en PgBouncer transaction mode).
- **Fail-closed (validado 2026-09-03):** `current_setting('app.tenant_id', true)` con flag "missing ok" → NULL en una sesión donde nunca se seteó. **PERO en Neon**, tras un `set_config(..., true)` previo + COMMIT, queda `""` (cadena vacía), no NULL; `""::int` lanza error. La política usa `NULLIF(current_setting(...), '')::int` → `""` y NULL → NULL → 0 filas (fail-closed correcto sin error).
- `USING` + `WITH CHECK` en pares simétricos.
- `FORCE ROW LEVEL SECURITY` (aplica incluso al owner de la tabla).

### 7.2. Activar RLS (migración SQL)

Migración `20260903180001_rls_tenant_isolation` — DO block que itera 13 tablas tenant-scoped:

```sql
DO $$
DECLARE
  tbl TEXT;
  tenant_scoped_tables TEXT[] := ARRAY[
    'UserTenant', 'Employee', 'TenantService', 'EmployeeService',
    'EmployeeHour', 'EmployeeHourDay', 'Exception', 'Booking',
    'BookingService', 'Address', 'MapsInfo', 'BusinessHour', 'BusinessHourDay'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_scoped_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I '
      'USING ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), '''')::int) '
      'WITH CHECK ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), '''')::int)',
      tbl
    );
  END LOOP;
END $$;
```

**Tablas SIN RLS (globales):** `Tenant`, `Service`, `User`, `Account`, `VerificationToken`, `WhatsappContact`.

### 7.3. Consideración de diseño (Architect)

- **RLS = aislamiento de tenant, NO autorización por rol.** RLS protege de cruzamientos de tenant (el peor fallo: un query que olvida filtrar). La app sigue validando membresía y rol dentro del tenant (Admin vs Professional vs Client).
- Interactive Transaction de Prisma 7: `$transaction(async (tx) => {...})` + `$executeRaw` para `set_config`. Más explícito que una Prisma Extension; no oculta el `set_config`.
- Todo `tenant_id` debe llevar índice, idealmente compuesto liderando con `tenant_id` (p.ej. `(tenantId, startAt)` en bookings), para que la política RLS sea un index scan y no un seq scan.
- **Rol de aplicación sin `BYPASSRLS` / `SUPERUSER` (validado 2026-09-03):** es el requisito clave para que RLS funcione. En Neon, `neondb_owner` (y roles creados vía API/CLI/Console) tienen `rolbypassrls=true` e ignoran las policies. El rol de la app se crea por SQL con `NOBYPASSRLS`:
  ```sql
  CREATE ROLE app_user WITH LOGIN PASSWORD '...' NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB;
  GRANT USAGE ON SCHEMA public TO app_user;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
  ```
  Verificar `rolbypassrls = false`. `neondb_owner` queda SOLO para migraciones/scripts admin (DDL). En `.env`: `DATABASE_URL` → `app_user` (runtime/RLS, pooled); `DATABASE_URL_UNPOOLED` → `neondb_owner` (migraciones); `prisma.config.ts` usa `DATABASE_URL_UNPOOLED`.
- **Documentación para reviewers:** la denormalización del `tenant_id` en las tablas hijas está marcada en `docs/schema.dbml` con comentarios `// NOTA PARA EL REVIEWER`. No eliminarla.
- **`withTenantContext()` (convenience wrapper):** lee `x-tenant-slug` del header, resuelve con `getTenantIdBySlug()`, y envuelve en `withTenant()`. Usa en Server Components, Server Actions y Route Handlers.
- **Costo por request:** 1 indexed lookup + 1 `set_config` + las queries de la callback. En Neon free tier, esto es ~36M requests/month budget — no es el bottleneck.

---

## 8. Estructura de carpetas del monolito

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (dashboard)/           # vistas autenticadas del negocio
│   │   ├── dashboard/page.tsx
│   │   ├── agenda/page.tsx
│   │   ├── profesionales/page.tsx
│   │   └── servicios/page.tsx
│   ├── (portal-cliente)/      # página pública del cliente
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       └── webhooks/whatsapp/route.ts
├── components/
│   ├── ui/                    # primitives del design system propio (button, input, etc.) — NO shadcn
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── hooks/
├── lib/
│   ├── auth/
│   │   ├── config.ts          # NextAuthConfig db-free (edge proxy)
│   │   └── index.ts           # NextAuth() main + adapter + Credentials
│   ├── prisma/
│   │   └── db.ts              # PrismaClient Prisma 7 singleton + driver adapter
│   ├── tenant/                # helpers de tenant (getTenantIdBySlug, withTenant)
│   │   └── index.ts           # getTenantIdBySlug + withTenant + withTenantContext
│   ├── validators/
│   └── utils.ts
├── generated/prisma-client/   # cliente generado por Prisma (no editar)
├── types/
└── proxy.ts                    # Next.js 16 (edge): auth + tenant slug extraction
```

### Reglas de dependencia
- `lib/prisma/db.ts` → **único cliente Prisma 7**, usado en toda la app (dominio y auth).
- `lib/tenant/index.ts` → resolución de tenant (slug→ID) + wrapper de transacción RLS (`withTenant`, `withTenantContext`).
- `proxy.ts` → NO tiene acceso a Prisma/BD (Edge runtime). Solo extrae el slug del path y lo inyecta como `x-tenant-slug`.

---

## 8.5. Contratos de la main page — borradores (índice)

> Las 6 propuestas de esta sección se mudaron a su hogar único: `docs/drafts.md`
> (contratos, decisiones propuestas y pendientes, con referencia a los validators en
> `src/lib/validators/`). Todo sigue en estado BORRADOR: sin aprobar, sin migraciones
> aplicadas, sin endpoints implementados. Este índice existe solo para no romper
> referencias externas; el contenido canónico está en `drafts.md`.

| # | Borrador | Hogar |
|---|---|---|
| 1 | Favoritas (tabla + endpoints) | `docs/drafts.md` §1 |
| 2 | Mis reservas (contrato cliente) | `docs/drafts.md` §2 |
| 3 | Disponibilidad / slots (Fase 2) | `docs/drafts.md` §3 |
| 4 | Búsqueda / paginación / Priorizar | `docs/drafts.md` §4 |
| 5 | Precio total (regla y congelado) | `docs/drafts.md` §5 |
| 6 | WhatsApp sin cuenta (V1/V2, identidad) | `docs/drafts.md` §6 |

---

## 9. Riesgos y decisiones pendientes

### Completado / decidido
- [x] Stack real detectado y documentado.
- [x] **Migración a Prisma 7 estable** (descartado Prisma 8 RC `@prisma/orm-postgres`). Cliente único con driver adapter.
- [x] Modelo de identidad (tablas Auth.js) separado del dominio.
- [x] ~~Estrategia de coexistencia de 2 clientes Prisma (Opción B)~~ → **superada**: un solo cliente Prisma 7 compatible con el `PrismaAdapter`.
- [x] Estructura de NextAuth v5 (config + adapter + handlers + proxy).
- [x] Schema de dominio diseñado en **`docs/schema.dbml`** y traducido a `prisma/schema.prisma`. Migraciones aplicadas a BD.
- [x] Estructura de carpetas.
- [x] **Verificación de conexión a Neon** repetible vía `npm run db:check`.
- [x] **Gestión del schema con Prisma Migrate** (baseline `init` + 3 migraciones adicionales).
- [x] **Autenticación Auth.js v5**: registro + login email/password + OAuth Google/Facebook + proxy + /dashboard protegido.
- [x] **Lookup tenant→slug:** resolución por path con `extractTenantSlug()` en proxy (Edge, sin DB) + `getTenantIdBySlug()` en la capa de aplicación (1 query indexed).
- [x] **Inyección RLS con Prisma 7:** Interactive Transaction (`$transaction` + `SET LOCAL app.tenant_id`). Implementado en `src/lib/tenant/index.ts`.
- [x] **RLS policies en 13 tablas** tenant-scoped vía DO block migration.
- [x] **CI/CD diseñado, subido y verificado (2026-09-04, A1+B2):** `.github/workflows/ci.yml`. PR→branch preview en Neon (migraciones con `neondb_owner` + RLS check con `app_user`) + lint/type-check/test/build; push a main→solo calidad de código. **Run de push a main VERDE (2026-09-04).** Camino A1 de PRs verificado manualmente contra el Neon real (branch preview + `db:deploy` no-op OK + `db:check` con `app_user` OK + limpieza OK). Nota técnica: `DATABASE_URL_UNPOOLED`/`DATABASE_URL` se definen a **nivel de job** con placeholder de generación (el `env()` de `prisma.config.ts` lanza `PrismaConfigEnvError` si falta) y se sobrescriben en PRs con las URL reales de la action. Actions `checkout`/`setup-node` en v5 (runtime Node 24, sin warning de deprecación).

### Pendiente
- [x] ~~`globals.css` con variables CSS base~~ → **HECHO:** tokens base de Groasis implementados en `src/app/globals.css` (Tailwind v4, dark mode, componentes base).
- [x] ~~Documentar variables de entorno y setup~~ → **HECHO (2026-09-04):** creado `docs/setup.md` (variables `.env`, roles BD/RLS, Auth.js, comandos, stack UI, CI/CD, troubleshooting).

---

## 10. Orden de implementación sugerido (para Developer)

1. Instalar dependencias: `next-auth@beta`, `@auth/prisma-adapter`. Verificar peer range `^16`.
2. Configurar `.env` (AUTH_SECRET, AUTH_GOOGLE_*, AUTH_FACEBOOK_*, AUTH_RESEND_KEY — este último solo si se usa envío transaccional para recuperación de contraseña).
3. **Capa de datos Prisma 7 (parcialmente hecho en Fase 0):** `prisma/schema.prisma` + `prisma.config.ts` + `src/lib/prisma/db.ts` (singleton con driver adapter) + `src/generated/prisma-client`. Comandos: `npm run db:generate`, `db:check`, `db:push`.
4. **Traducir `docs/schema.dbml` a Prisma** (identidad + canales + dominio) y correr `npm run db:migrate` para generar la migración, alineando `users.age`/`users.gender` a `not null` (enum `Gender`).
5. Crear estructura NextAuth (`config.ts`, `index.ts`, route handler, `dynamic = 'force-dynamic'`); el `PrismaAdapter` usa el misvo `db` de `lib/prisma/db.ts`.
6. Implementar login page (`/login`) con Google/Facebook/Email (password + sesión persistente vía Auth.js; provider "credentials" y OAuth).
7. Crear `src/proxy.ts` con auth check + identificación de tenant (subdomain/path).
8. Activar RLS (migración SQL) en tablas de dominio.
9. Implementar capa `lib/tenant/` para resolver tenantId e inyectar `SET LOCAL` (transacción/middleware sobre el cliente Prisma 7).
10. Validar flujo mínimo de aislamiento (leer Services del tenant correcto).
