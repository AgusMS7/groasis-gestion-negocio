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
| UI | **shadcn v4** (`base-nova`), `@base-ui/react` | |
| CLI Prisma | **Prisma 7 CLI** (`prisma` + `prisma.config.ts`) | Migraciones SQL clásicas en `prisma/migrations/` (`prisma migrate` / `db push`) |
| Auth | **NO instalado** | `next-auth` no está en package.json (pendiente Fase 0) |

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

---

## 4. Schema de Prisma completo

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

---

## 6. Middleware / Proxy de tenant identification

El proxy (Next.js 16: `src/proxy.ts`) tiene dos responsabilidades:
1. **Auth check** global (redirigir no logueados a `/login`).
2. **Identificación del tenant** por subdominio (o path) → se resuelve antes que los Server Components, y se inyecta para que RLS pueda operar.

### 6.1. Estrategia de identificación (path-based primero, subdominio después)

**Decisión (2026-09-03):** arrancar con **path-based** (`groasis.com/mi-negocio/...`) — simple, sin DNS wildcard, funciona en el subdominio gratuito de Vercel (`tu-app.vercel.app`). El `proxy.ts` resuelve el tenant del path. Migrar a **subdomain por tenant** (`mibarberia.groasis.com`) cuando se quiera vanity URL: Vercel lo soporta (wildcard domain + SSL por subdominio) y solo cambia el extractor del proxy (de path a header `Host`). Ambas comparten el mismo mecanismo de resolución de tenant.

```ts
// src/proxy.ts
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

// Mapa de subdominio/tenant -> establecido en build o lookup dinámico
export const proxy = auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const hostname = req.headers.get("host") ?? ""
  const subdomain = hostname.split(".")[0] // ej: "mibarberia" de "mibarberia.groasis.com"

  // Redirigir /login si ya está logueado
  if (nextUrl.pathname === "/login" && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  // Proteger el resto
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl)
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  // TODO: resolver el tenantId a partir del subdomain (lookup cacheado)
  // e inyectarlo en headers para que RLS lo use (ver sección siguiente)

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
```

> ⚠️ **Importante:** En Next.js 16, el proxy corre en Node.js runtime. Esto simplifica, pero NO se deben hacer queries de BD costosas en el proxy. El lookup tenant→id debe estar cacheado (ver sección de RLS).

---

## 7. RLS (Row-Level Security) para aislamiento de tenant

### 7.1. Enfoque

RLS se activa a nivel de PostgreSQL en **todas las tablas tenant-scoped**. Cada request inyecta el identificador de tenant y las policies restringen las filas visibles.

**Estrategia definida (2026-09-03): shared-schema + RLS, con `tenant_id` denormalizado en TODAS las tablas del negocio** (ver `docs/decisions.md`). Esto incluye las tablas hijas que podrían deducir su tenant por join (`booking_services`, `employee_services`, `employee_hours`, `employee_hour_days`, `business_hour_days`): se denormaliza `tenant_id` en cada una para que la política RLS sea un simple filtro indexable `tenant_id = current_setting(...)`, evitando subqueries/joins por fila (causa #1 de seq scans). **No corregir esa redundancia argumentando 3FN — es la decisión arquitectónica correcta.**

Forma típica: el proxy resuelve `tenantId` (del path al inicio, del subdomain después), lo inyecta en un header (p.ej. `x-tenant-id`), y la capa de acceso de la app establece `app.tenant_id` con `set_config(..., true)` en una transacción antes de cada query.

### 7.2. Activar RLS (migración SQL)

Para cada tabla tenant-scoped (todas las de dominio):

```sql
-- Habilitar y FORZAR RLS (aplica incluso al OWNER, que de otro modo lo bypasea)
ALTER TABLE "booking_services" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "booking_services" FORCE ROW LEVEL SECURITY;

-- Policy simétrica: read (USING) + write (WITH CHECK) con la misma expresión.
-- current_setting('...', true) → NULL si falta → fail-closed (0 filas), no error.
-- Las columnas físicas usan la convención de Prisma (camelCase): "tenantId".
CREATE POLICY tenant_isolation ON "booking_services"
  USING ("tenantId" = current_setting('app.tenant_id', true)::int)
  WITH CHECK ("tenantId" = current_setting('app.tenant_id', true)::int);
```

Mismo patrón para: `tenant_services`, `employee_services`, `employee_hours`, `employee_hour_days`, `bookings`, `exceptions`, `addresses`, `maps_info`, `business_hours`, `business_hour_days`. (`tenants` y `user_tenants` se consultan en contexto global o con política propia; el Developer/plataforma accede con rol/flag de plataforma.)

**Inyección del contexto (crítico para pooling):**
- Usar `set_config('app.tenant_id', $1, true)` (tercer argumento `is_local=true`) **dentro de una transacción explícita**, no `SET` de sesión. Así el contexto muere con el `COMMIT`/`ROLLBACK` y no se fuga entre checkouts de un pool (PgBouncer transaction mode).
- `current_setting('app.tenant_id', true)` con el flag "missing ok" devuelve NULL → 0 filas (fail-closed), no un error ni todos los tenants.

### 7.3. Consideración de diseño (Architect)

- **RLS = aislamiento de tenant, NO autorización por rol.** RLS protege de cruzamientos de tenant (el peor fallo: un query que olvida filtrar). La app sigue validando membresía y rol dentro del tenant (Admin vs Professional vs Client).
- Con Prisma 7, la inyección de `set_config(..., true)` por request requiere que las consultas corran dentro de una transacción (o un middleware de Prisma sobre el cliente único que abra transacción + `set_config`). Este es uno de los puntos de mayor complejidad de la Fase 0.
- Todo `tenant_id` debe llevar índice, idealmente compuesto liderando con `tenant_id` (p.ej. `(tenant_id, created_at)`), para que la política RLS sea un index scan y no un seq scan.
- **Rol de aplicación sin `BYPASSRLS` / `SUPERUSER`:** el rol con el que se conecta la app no debe poder eludir las políticas. Verificar `rolbypassrls = false`. Usar rol separado de administración (con `BYPASSRLS`) solo para jobs/migraciones audited.
- **Documentación para reviewers:** la denormalización del `tenant_id` en las tablas hijas está marcada en `docs/schema.dbml` con comentarios `// NOTA PARA EL REVIEWER`. No eliminarla.

**Decisión de alcance:** En la Fase 0 se implementa el **schema + datasource + política RLS + mecanismo de inyección de tenant**, pero las conexiones y pruebas de aislamiento se validan con un flujo mínimo (obtener `services` del tenant correcto). No se construye todo el módulo de negocio aún.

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
│   ├── ui/                    # shadcn base (button, etc.)
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── hooks/
├── lib/
│   ├── auth/
│   │   ├── config.ts
│   │   ├── index.ts
│   │   └── adapter.ts
│   ├── prisma/
│   │   └── db.ts              # PrismaClient Prisma 7 (único cliente, driver adapter)
│   ├── tenant/                # helpers de tenant (getTenantId, inject RLS)
│   ├── validators/
│   └── utils.ts
├── generated/prisma-client/   # cliente generado por Prisma (no editar)
├── prisma/
│   ├── schema.prisma          # schema único (dominio + auth), sintaxis Prisma 7
│   └── migrations/            # migraciones SQL clásicas (prisma migrate)
├── types/
└── proxy.ts                    # Next.js 16 (ex middleware)
```

### Reglas de dependencia
- `lib/prisma/db.ts` → **único cliente Prisma 7**, usado en toda la app (dominio y auth).
- `lib/tenant/` → componentes de resolución de tenant e inyección RLS.

---

## 9. Riesgos y decisiones pendientes

### Completado / decidido
- [x] Stack real detectado y documentado.
- [x] **Migración a Prisma 7 estable** (descartado Prisma 8 RC `@prisma/orm-postgres`). Cliente único con driver adapter.
- [x] Modelo de identidad (tablas Auth.js) separado del dominio.
- [x] ~~Estrategia de coexistencia de 2 clientes Prisma (Opción B)~~ → **superada**: un solo cliente Prisma 7 compatible con el `PrismaAdapter`.
- [x] Estructura de NextAuth v5 (config + adapter + handlers + proxy).
- [x] Schema de dominio diseñado en **`docs/schema.dbml`** (identidad global + canales + servicios catálogo global + config por-tenant + agenda + reservas) con RLS/`tenant_id` en todas las tablas tenant-scoped, validado visualmente en dbdiagram.io. Pendiente de traducir a Prisma.
- [x] Estructura de carpetas.
- [x] **Verificación de conexión a Neon** repetible vía `npm run db:check` (script `scripts/db-check.ts`).
- [x] **Gestión del schema con Prisma Migrate** (baseline `init` aplicado 2026-09-02): el schema se administra con migraciones SQL versionadas (`prisma migrate` / `prisma/migrations/`), no con `db push`. Se descarta `db push` como flujo habitual más allá del scaffold inicial.
- [x] **Activación RLS y policies base.**
- [x] **`surname/age/gender`:** **Resuelto (2026-09-03).** Los 4 datos (`name`, `surname`, `age`, `gender`) viven en `users` (identidad global) y son **obligatorios** (`not null`). El rol por-tenant vive en `user_tenants`. Se alineará el scaffold actual (`age/gender` nullable) al traducir el DBML.
- [x] **Autenticación email:** **Resuelto (2026-09-03).** Email con `password_hash` + sesión persistente (NO magic link). Email transaccional solo para recuperación de contraseña.

### Pendiente de resolver antes de implementar (requiere confirmación de Planner/Producto)
- [ ] **Lookup tenant→tenant_id:** ¿In-memory cache, DB, o tabla dedicada? Impacto en rendimiento del proxy.
- [ ] **Inyección RLS con Prisma 7:** Confirmar el mecanismo exacto (transacción con `sql``SET LOCAL app.tenant_id` vs middleware de Prisma). Este es el mayor riesgo técnico.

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
