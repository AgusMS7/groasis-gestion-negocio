# Groasis — Capa de Datos: Tipos, Tablas y Reglas

Guía autónoma para trabajar sobre el backend **sin tener que leer todo el código**.
Contiene el contrato de tipos (cómo se validan/conectan los datos), el catálogo de
tablas y relaciones, y las reglas/expectativas que TODO cambio a la capa de datos
debe respetar.

> **Fuentes de verdad:**
> - Diseño (entidades, relaciones, enums, constraints) → `docs/schema.dbml` y `prisma/schema.prisma`
> - Tipos generados → `src/generated/prisma-client/` (NO editar, generados por Prisma)
> - Validación de entrada → `src/lib/validators/`
>
> **Estado:** sincronizado con `schema.prisma` y `schema.dbml` (2026-09-03).
> 19 modelos, 7 enums, RLS aplicado en producción.
>
> **Estado draft (2026-09-05):** esta pagina tiene en la §6 las **propuestas
> pendientes de Architect** (Favorita + contrato WhatsApp sin cuenta). Son
> BORRADOR: no hay migraciones aplicadas, no cambian el catálogo actual.

---

## 1. Arquitectura de tipos (el contrato de consistencia)

El backend usa **cuatro roles de tipo** claros y separados. Cualquier feature nueva
debe usarlos en este orden y no inventar tipos manuales para datos que ya existen.

```
 Entrada cruda         Validado              Entidad (DB)          Wire / DTO
 ─────────────         ─────────             ─────────────          ─────────
 form / query           parsed.data           row de la BD          response de API
  "string del UI"       tipado y limpio       Prisma generado        lo que ve el front
      │                     │                      │                      │
      ▼                     ▼                      ▼                      ▼
 z.*Schema            schema.safeParse()      src/generated/        select/mapeo
                       .success ? .data :     prisma-client/        explícito en la
                       .error.issues          models + enums        action / handler
```

| Rol | Dónde vive | Convención de nombre | Cómo se obtiene |
|-----|-----------|----------------------|-----------------|
| **Input (crudo)** | `src/lib/validators/<dominio>.ts` | `type XxxInput` | `z.input<schema>` (tipado del `z.schema`) |
| **Validated** | `src/lib/validators/<dominio>.ts` | `type XxxValidated` | `z.output<schema>` (resultado de `safeParse().data`) |
| **Entity** | `src/generated/prisma-client/models` y `enums` | `Tenant`, `Booking`, `Gender`, … | Prisma genera tipos exactos del schema |
| **Wire / DTO** | `src/app/**/route.ts` / `src/lib/*/actions.ts` | `type XxxResult`, `XxxResponse`, `XxxDTO` | mapeo explícito (seleccionar campos, dar forma) |

### Reglas del contrato de tipos

1. **Validar solo en el límite** con un schema Zod (`z.*Schema`). Nada de `if (typeof x === ...)` disperso.
2. **Nunca** tipar datos que provienen de la BD con un type manual: usá el tipo generado por Prisma (re-exportado por `@/lib/domain`).
3. **`safeParse()` siempre**, no `parse()` que lanza. En Server Actions devolvés `{ ok:false, error }`; en APIs, `400` con el mensaje.
4. El **campo que el front envía** entra como `Input` (crudo). El **dato que se persiste/usa** sale de `Validated` (`.data`).
5. **Wire/DTO**: nunca exponer directamente campos internos que el front no necesita (ej: `passwordHash`). Dar forma explícita.
6. Los **enums** vienen de Prisma (`Gender`, `BookingStatus`, …) y sus **valores que llegan por red** se validan con Zod (`z.enum` o `z.string().refine` — ver `auth.ts`, `validators/`).

> **Importar tipos desde un solo lugar:** re-exportamos entidades, enums y los
> dos keysets en `src/lib/domain.ts`. Preferí `import type { Tenant, Gender } from '@/lib/domain'`
> salvo que necesites valores en runtime (enums).

---

## 2. Catálogo de tablas y relaciones

Fuente fiel de `prisma/schema.prisma` (19 modelos). Para columnas exactas, tipos
y constraints, ver el schema. Acá está el **mapa de lectura rápida**: qué es cada
tabla y cómo se relaciona.

### 2.1. Los DOS keysets de identificadores (¡crítico!)

El modelo usa **dos familias de claves** que NO deben mezclarse:

- **`Int` autoincrement** → claves *de negocio por-tenant*: `Tenant`, `Service`,
  `UserTenant`, `Employee`, `TenantService`, `EmployeeService`, `EmployeeHour(+Day)`,
  `Exception`, `Booking`, `BookingService`, `Address`, `MapsInfo`, `BusinessHour(+Day)`.
- **`cuid` `String`** → claves *de identidad global* (via Auth.js/PrismaAdapter):
  `User.id`, `Account.id`, `WhatsappContact.id`. **Y las FKs que apuntan a `User.id`**
  (`UserTenant.userId`, `Booking.userId`, `WhatsappContact.userId`) son **`String`**,
  no `Int`. Esto es un punto frecuente de errores de tipo.

> ⚠️ **Regla:** nunca asumas que un id de relación es `Int`. Verificá en `UserTenant.userId`
> o `Booking.userId` que son `String`. El type-checker de TS ya protege esto si usás los
> tipos generados en lugar de literales `number`.

### 2.2. Alcance de datos: GLOBAL vs TENANT-SCOPED + RLS

Marcador de cada modelo (usá este encabezado de columna para decidir si una query
necesita contexto de tenant):

| Modelo | Scoped | RLS ON | Key | Relaciones principales |
|--------|:------:|:------:|-----|------------------------|
| `User` (identidad) | — | — | `String` cuid | `accounts`, `whatsappContacts`, `userTenants`, `bookings` |
| `Account` (Auth.js) | — | — | `String` cuid | → `User` (Cascade) |
| `VerificationToken` | — | — | compuesta | — (OTP/reset) |
| `WhatsappContact` | — | — | `String` cuid | → `User?` (Cascade) |
| **`Tenant`** | **SCOPE** | **New root de scope** | `Int` | → todo lo scoped |
| `UserTenant` | SCOPE | ✓ `tenantId` | `Int` | → `User`, `Tenant`, `Employee?` — `@@unique([userId,tenantId])` |
| `Employee` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `UserTenant`; hijos `EmployeeService`, `EmployeeHour(+Day)`, `Exception`, `Booking` |
| `Service` (catálogo GLOBAL) | — (global) | — | `Int` | usada por `TenantService`, `EmployeeService`, `BookingService` |
| `TenantService` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Service` — `@@unique([tenantId,serviceId])` |
| `EmployeeService` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Employee`, `Service` — override price/timeBlocks |
| `EmployeeHour` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Employee`; hijos `EmployeeHourDay` |
| `EmployeeHourDay` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `EmployeeHour` — `@@unique([employeeHourId,dayOfWeek])` |
| `Exception` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Employee?` — scope employee/business |
| `Booking` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Employee`, `User`; hijos `BookingService` |
| `BookingService` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `Booking`, `Service` — congela duration+price |
| `Address` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant` |
| `MapsInfo` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant` |
| `BusinessHour` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`; hijos `BusinessHourDay` |
| `BusinessHourDay` | SCOPE | ✓ `tenantId` | `Int` | → `Tenant`, `BusinessHour` — `@@unique([businessHourId,dayOfWeek])` |

**Glosario RLS / scoped**
- **GLOBAL (no scoped):** `User`, `Service`, `Account`, `VerificationToken`, `WhatsappContact`. No llevan `tenantId` ni RLS. `Service` es el catálogo global de la plataforma.
- **TENANT-SCOPED:** todo lo demás. **Toda** tabla scoped lleva su propio **`tenantId`** (denormalización INTENCIONAL para RLS — ver §3) y RLS ON.

### 2.3. Relaciones "padre→hijo" clave

- **`User` 1—N `UserTenant`** (rol por tenant). Un user puede estar en varios tenants.
- **`Tenant` 1—N `UserTenant`**, **1—N `Employee`**, **1—N `Booking`**, **1—N `TenantService`**, 1—N de horarios/direcciones.
- **`UserTenant` 1—? `Employee`** (un staff "que atiende" tiene su fila `Employee`; no todo staff atiende).
- **`Employee` N—M `Service`** → vía `EmployeeService` (con override opcional de price/timeBlocks).
- **`Employee` / `BusinessHour` N—M `DayOfWeek`** → vía `EmployeeHourDay` / `BusinessHourDay` (3NF: el rango se guarda una vez, los días se asocian).
- **`Booking` 1—N `BookingService`** (un turno = 1..N servicios; congela duración y precio).
- **`TenantService`** = catálogo por-tenant (qué ofrece cada negocio + precio/bloques default).

### 2.4. Enums (7) — valores exactos

| Enum | Valores (`@map` = físicos) |
|------|---------------------------|
| `TenantStatus` | `ACTIVE`/`active`, `INACTIVE`/`inactive`, `SUSPENDED`/`suspended` |
| `DayOfWeek` | `MON`/`mon` … `SUN`/`sun` |
| `Gender` | `MALE`, `FEMALE`, `NON_BINARY`, `UNDEFINED` |
| `StaffRole` | `ADMIN`/`admin`, `PROFESSIONAL`/`professional` |
| `BookingStatus` | `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW` |
| `BookingSource` | `WEB`, `WHATSAPP`, `MANUAL` |
| `ExceptionScope` | `EMPLOYEE`, `BUSINESS` |

> **Semántica de negocio:** `StaffRole` es el rol de STAFF por-tenant (admin/professional).
> El **Developer es rol de PLATAFORMA (global)** y NO es un valor de `StaffRole`.

---

## 3. RLS y aislamiento de tenant (reglas de oro)

El aislamiento se resuelve en la **base de datos** con Row-Level Security, no en el
código de la app. La app usa una **única role de DB** (`app_user`, `NOBYPASSRLS`).

### Cómo funciona

1. Cada **tabla tenant-scoped** tiene RLS `ON` y una política que compara
   `tenantId = current_setting('app.tenant_id')::int`.
2. El **contexto de tenant** se setea por sesión/conexión (lógica en `src/lib/tenant/`).
3. **Fail-closed:** si no hay tenant en contexto, la política devuelve **0 filas**
   (`NULLIF(current_setting(...), '')::int`) → no hay fuga entre tenants.

### Reglas de oro (no negociables)

1. **TODA tabla tenant-scoped lleva su propio `tenantId`** + índice líder compuesto
   `@@index([tenantId, ...])`. **No** "corregir" esa redundancia: es requisito de RLS
   (política simple `= current_setting`, index scan en vez de seq scan). Ver `docs/decisions.md`.
2. **No consultes una tabla scoped sin contexto de tenant.** Usá siempre el helper
   de tenant (`src/lib/tenant`) para resolver/validar el id antes de tocar la BD.
3. **No uses el `db` global suelto** dentro de un scope: el contexto de tenant lo
   gestiona la capa de tenant. Mantené las queries scoped tras resolver el tenant.
4. **Nunca setees el GUC de tenant directamente** fuera de la capa de tenant
   (`set_config('app.tenant_id', ...)`). La capa de tenant es la única autoridad.
5. **Índices:** toda tabla scoped debe consultarse por `tenantId` (index scan, no seq scan).

### Roles → qué pueden hacer

| Rol | Alcance | Acceso de datos |
|-----|---------|-----------------|
| `Developer` (plataforma) | global, fuera de RLS | Admin de todo; crea tenants, asigna staff. NO es un `StaffRole`. |
| `admin` (staff, por-tenant) | dentro de su tenant | Gestiona el negocio (servicios, horarios, staff, bookings). |
| `professional` (staff, por-tenant) | dentro de su tenant | Ve/atiene sus reservas y agenda (según permisos definidos por feature). |

> La membresía se modela en `UserTenant` (rol + active). El aislamiento de datos lo
> garantiza RLS por `tenantId`; el **control de acciones (qué puede hacer cada rol)**
> se implementa en el backend según `UserTenant.role` por feature.

---

## 4. Trabajando con la capa de datos (receta por feature)

Flujo estándar para **cualquier** endpoint/acción que toque la DB:

```
1. Identificar si toca datos SCOPED o GLOBAL (tabla §2.2).
2. Si es SCOPED → resolver tenant (slug del header x-tenant-slug → tenantId) vía
   src/lib/tenant. Si falla → 404/401, no tocar la BD.
3. Validar la entrada del front con el zod schema (§1). Si falla → 400/{ok:false}.
4. Consultar con Prisma usando el tipo ENTITY generado (importar desde @/lib/domain).
   - SCOPED: siempre filtrar/crear con tenantId = el resuelto (RLS valida de todos modos).
   - GLOBAL: sin tenantId (User, Service, ...).
5. Mapear a Wire/DTO explícito (nunca devolver passwordHash ni campos internos).
```

**Lo que NO está permitido en una feature nueva:**
- ❌ Validar a mano con `if` en lugar del zod schema.
- ❌ Tipar la BD con un type manual en vez del generado por Prisma.
- ❌ Crear/quitar columnas sin actualizar PRIMERO `docs/schema.dbml` y luego `schema.prisma`.
- ❌ Consultar una tabla scoped con el `db` global sin haber resuelto/validado el tenant.
- ❌ Devorar `"any"` en el límite de datos; el contrato de tipos (§1) es obligatorio.

---

## 5. Checklist de cambios a la capa de datos

Cuando agregás/modificás tablas, campos o tipos:

- [ ] Actualizar **`docs/schema.dbml`** (diseño) → luego **`prisma/schema.prisma`** (código). El DBML es la fuente de verdad del diseño.
- [ ] Definir/alimentar el **zod schema** en `src/lib/validators/<dominio>.ts` (Input/Validated, mensajes en español).
- [ ] Si es table scoped: `tenantId` + índice compuesto líder + RLS en la migración + confirmar en test.
- [ ] Re-importar los tipos desde `src/lib/domain` (entidades/enums expuestos).
- [ ] `npm run lint` + `npm run type-check` + `npm run test` + `npm run build`.
- [ ] Migración: `prisma migrate dev` local y aplicado a producción vía flujo de migración segura (branch temporal) — ver `docs/workflow.md`.

---

## 6. Propuestas pendientes (índice)

> Los borradores de esta capa (tabla `Favorita`, puente de identidad WhatsApp, `chat_context`
> futuro) viven en su hogar único: `docs/drafts.md` (§1 y §6). Todo sigue en estado BORRADOR:
> sin aprobar, sin migraciones aplicadas. Este índice existe solo para no romper referencias;
> el contenido canónico está en `drafts.md`. Regla que no cambia: el cliente siempre es `user`;
> en V2 el bot pide mínimos en el chat y `WhatsappContact.phoneNumber` (E.164) es el puente;
> el front nunca arma URLs de `wa.me` (usa `buildWaMeUrl`).

---

## Anexo: referencias cruzadas

- `prisma/schema.prisma` — tipos/columnas/constraints exactos (código).
- `docs/schema.dbml` — diseño (fuente de verdad del diseño).
- `src/generated/prisma-client/` — tipos generados (NO editar).
- `src/lib/domain.ts` — superficie de import de tipos (entidades, enums, keysets).
- `src/lib/validators/` — zod schemas (contrato de entrada).
- `src/lib/tenant/` — helpers de resolución de tenant + errores propios.
- `src/lib/auth/` — registro/sesión (ejemplo real de aplicacion del contrato: `registerSchema` → `RegisterInput`/`RegisterResult`).
- `docs/architecture.md` — decisiones de estructura del monolito.
- `docs/decisions.md` — decisiones (RLS denormalización, Auth.js estándar, etc.).