# Decisiones clave del proyecto

Este documento registra las decisiones técnicas y de producto más relevantes, sus motivos, alternativas evaluadas y sus consecuencias. Toda decisión futura debe poder justificarse en relación con la visión de Groasis.

---

## Decisión de stack tecnológico

### Qué se decidió

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 16 (App Router) |
| Lenguaje | TypeScript |
| ORM / BD | Prisma + PostgreSQL |
| Auth | NextAuth.js (Google OAuth + JWT + roles por tenant) |
| UI | **showcase-port** (plantilla de assets, export vía `tools/export-component.ps1`) + Tailwind CSS v4 + `@base-ui/react` (primitives accesibles). Iconos: SVG inline provenientes del port (sin librería npm). ShadcnSpace **obsoleto** (2026-09-21); `components.json` **eliminado** (2026-09-21). |
| Client-side state | TanStack Query (React Query) |
| Real-time | Pusher o Ably (channels por tenant) |
| BD serverless | Neon (Postgres serverless) |
| Hosting / Deployment | Vercel |

**Estilo arquitectónico**: monolito modular, multitenancy desde el día 1, API-first con SSR híbrido (Server Components + Server Actions + API Routes).

### Por qué se eligió

La elección responde a la alineación con la visión y a las restricciones explícitas del proyecto:

1. **Un solo desarrollador.** Next.js fullstack permite construir frontend, backend y acceso a BD desde un solo codebase y un solo lenguaje (TypeScript). No requiere coordinar múltiples equipos, repos ni despliegues.

2. **Aprendizaje fullstack moderno como valor de portfolio.** El stack es el más demandado en el mercado actual de desarrollo web. Un proyecto construido con estas herramientas demuestra capacidad real de producción, no solo teoría.

3. **Free tier viable.** La combinación Vercel + Neon ofrece capas gratuitas suficientes para el MVP y las primeras fases de crecimiento. No implica costo fijo hasta que haya tracción real.

4. **Alineación con la visión:**
   - **Monolito modular** → los canales pueden cambiar; la operación no. Un único código converge toda la lógica del negocio.
   - **Multitenancy desde el día 1** → cada barbería/profesional es un tenant independiente desde la primera reserva. No hay migración posterior.
   - **API-first con SSR híbrido** → la agenda es el núcleo operativo y necesita renderizado del lado del servidor para rendimiento, SEO y rapidez en la carga de la operación del profesional.
   - **Real-time** → "automatizar lo normal y hacer visible lo extraordinario" requiere que la agenda se actualice en vivo cuando llegan reservas, confirmaciones o cambios.

5. **TypeScript como contrato.** Tipos compartidos entre cliente y servidor reducen errores y aceleran el desarrollo. Especialmente útil en un proyecto donde una persona construye todo.

6. **Prisma como ORM.** Generación de tipos automática, migraciones versionadas y acceso limpio a PostgreSQL. Se alinea con el enfoque API-first y con la necesidad de un esquema de datos fiable desde el inicio (la agenda debe ser confiable).

7. **NextAuth.js.** Solución probada para autenticación en el ecosistema Next.js. Soporta OAuth social (Google), sesiones JWT y permisos basados en roles — necesario para diferenciar profesional, cliente y administrador dentro del mismo tenant.

8. **showcase-port como base de UI (supersede ShadcnSpace, 2026-09-21).** Los componentes
   del producto se exportan desde la plantilla vanilla `showcase-port`
   (`tools/export-component.ps1`) y se adaptan con los tokens Salvia/Ámbar
   (`design-system/groasis/`). Prohibido recrear lo exportable e introducir identidad vieja.
   `@base-ui/react` cubre las primitivas accesibles (menú, dialog, switch, slider…). El
   registro de `components.json` (shadcn-space) quedó inerte y fue **eliminado** el
   2026-09-21 (no hay CLI shadcn en uso). Esto acelera el desarrollo manteniendo control
   total sobre el look.

9. **TanStack Query (declarado, no instalado).** Gestión del estado del servidor del lado
   del cliente prevista para la agenda. Elimina la carga manual de estados de carga, errores
   y caché. **No está en `package.json` todavía**: la pantalla inicial usa mocks sin
   server-state real; se instala cuando exista una capa de datos real que consumir. El
   stack tabla-superior lo lista como capa prevista, con esta nota como regla de
   instalación.

10. **Pusher / Ably.** Servicios gestionados de real-time con free tiers. Canales por tenant permiten que cada barbería tenga su propia dimensión de actualización en vivo sin mezclar eventos de otros negocios.

### Alternativas evaluadas y descartadas

#### Spring Boot + React separado

| Aspecto | Valoración |
|---------|-----------|
| Descripción | Backend Java con Spring Boot + frontend React en repositorio separado |
| Razón de descarte | Multiplica la infraestructura (dos repos, dos despliegues, dos lenguajes), duplica el esfuerzo de un solo dev y añade fricción en la coordinación entre capas. Para un proyecto de un desarrollador orientado a aprendizaje fullstack moderno, el costo de operación supera el beneficio. |
| Alternativas dentro de la opción | — |

#### Otras alternativas consideradas y por qué no se priorizaron

| Alternativa | Razón |
|-------------|-------|
| Django / Rails | Excelentes frameworks fullstack, pero el ecosistema TypeScript/Next.js es más alineado con el perfil de portfolio y las necesidades real-time del producto. |
| Supabase en lugar de Neon + Prisma | Supabase ofrece Auth + Real-time + Postgres en un solo servicio, pero Prisma ofrece mejor experiencia de ORM con tipos generados y migraciones. La separación Vercel + Neon + Prisma es más modular y cada herramienta es mejor en su dominio. |
| Firebase en lugar de PostgreSQL | No soporta consultas relacionales complejas necesarias para la lógica de disponibilidad de la agenda. El modelo de datos del producto es inherentemente relacional. |
| Socket.io propio | Requeriría infraestructura propia de WebSocket. Pusher/Ably son servicios gestionados que eliminan esa carga. |
| Astro / Qwik | No ofrecen el ecosistema de Server Actions, SSR híbrido y middleware que Next.js provee para este caso de uso. |

### Trade-offs clave

1. **Monolito vs. microservicios.** Se eligió monolito modular a cambio de simplicidad operativa. El costo es que a medida que el proyecto crezca, las fronteras entre módulos necesitarán disciplina estricta (packages internos, límites claros de responsabilidad). Esto es manejable mientras sea 1 dev.

2. **Server Components vs. Client Components.** Next.js 16 requiere decidir qué componentes son server y cuáles client. El principio aplicado: todo lo que no necesita interactividad o estado del lado del cliente es Server Component. Esto minimiza el JavaScript enviado al navegador y mejora el rendimiento.

3. **PostgreSQL serverless (Neon) vs. gestión propia.** El free tier de Neon es suficiente al inicio, pero hay límites de conexión y almacenamiento. No es la opción más barata a escala masiva, pero elimina la gestión de infraestructura de BD, que es prioridad para 1 dev.

4. **NextAuth.js vs. auth propia.** NextAuth.js es robusto y rápido de implementar, pero su flexibilidad para autenticación sin proveedor social puede requerir workarounds. Se acepta este trade-off por la velocidad que aporta.

5. **showcase-port como base de UI (supersede ShadcnSpace).** Componentes de plantilla
   vanilla que se exportan al proyecto (copy-paste con `tools/export-component.ps1`),
   sin dependencia npm. Permite arrancar con UI funcional sin construir cada componente
   desde cero, manteniendo control total para personalizar con los tokens Salvia/Ámbar.
   ShadcnSpace quedó obsoleto el 2026-09-21.

### Decisión de estrategia de multitenancy

**Qué se decidió:** estrategia de Row-Level Security (RLS) en PostgreSQL combinada con Middleware de autenticación y tenant en Next.js.

**Por qué se eligió:**

1. **Seguridad por defecto.** El RLS de PostgreSQL actúa como capa definitiva de aislamiento: cada query, independientemente de si el código de la aplicación incluye o no el `tenantId`, solo puede acceder a las filas del tenant correspondiente. Es una defensa en profundidad donde la base de datos misma impone el límite.

2. **Aislamiento garantizado.** Los datos de un negocio nunca se mezclan con los de otro, a nivel de motor de base de datos. Esto es crítico porque la agenda es el núcleo operativo y su confiabilidad depende de que cada tenant vea solo su información.

3. **Middleware como primera capa.** El Middleware de Next.js identifica el `tenantId` del request (a partir del JWT o la sesión) y lo propaga antes de que llegue a cualquier resuelver. Esto permite validación, logging y control de acceso a nivel de aplicación antes de tocar la base de datos.

4. **Convergencia con la visión.** Los canales pueden cambiar (plataforma, WhatsApp, futuro), pero la operación es una sola y cada operación pertenece a un tenant. El aislamiento a nivel de BD refleja este principio: la operación no se mezcla, venga del canal que venga.

**Alternativa evaluada y descartada:** usar solo una columna `tenantId` con filtros en la capa de aplicación (sin RLS). Fue descartada porque depende enteramente de la disciplina del código: si un query olvida incluir el filtro, los datos se filtran mal o no se filtran. Es un riesgo inaceptable para un sistema donde la confiabilidad de la agenda es fundamental.

**Trade-offs:**

- El RLS requiere configuración inicial más rigurosa (políticas, funciones `current_setting('app.current_tenant')`, habilitar RLS por tabla). A cambio, el aislamiento es automático e ineludible.
- El Middleware de Next.js debe ejecutarse en cada request, añadiendo una capa de verificación. Esto es aceptable dado que el middleware de Vercel opera en el Edge y el costo es mínimo.
- Las migraciones de Prisma deben considerar las políticas RLS al crear tablas. Se documentará el procedimiento.

### Consecuencias de esta decisión

**Arquitectura:**
- Cada tabla que contenga datos de tenant tendrá RLS habilitado con políticas que filtren por `tenantId`.
- El Middleware de Next.js establecerá `app.current_tenant` en el contexto de la request antes de que Prisma ejecute cualquier query.
- Prisma incluirá el `tenantId` en todas las queries por defecto, como práctica de seguridad.

**Mantenimiento:**
- Las políticas RLS se versionan junto con las migraciones de Prisma.
- Cualquier nueva tabla que maneje datos de tenant debe habilitar RLS desde el primer momento.
- El esquema de Prisma incluirá `tenantId` en los modelos que lo requieran como campo obligatorio.

**Escalabilidad:**
- Agregar un nuevo tenant no requiere nueva base de datos ni nueva aplicación: solo un nuevo registro `Tenant`.
- El RLS escala junto con PostgreSQL sin cambios arquitectónicos.

**Arquitectura:**
- Estructura de proyecto Next.js con Server Components, Server Actions, API Routes y Middleware.
- Prisma como única capa de acceso a datos con tipos generados.
- Módulos organizados por dominio (auth, tenants, profesionales, clientes, servicios, agenda, reservas, notificaciones).

**Hiring y equipo:**
- El stack es altamente demandable. Cualquier desarrollador TypeScript/Next.js puede contribuir sin curva de aprendizaje excesiva.
- La documentación debe mantenerse rigurosa porque la complejidad del dominio (multitenancy, disponibilidad) crecerá.

**Mantenimiento:**
- TypeScript + Prisma reducen errores en tiempo de ejecución.
- Las migraciones de Prisma versionan el esquema de datos.
- El monolito modular requiere convenciones claras de organización de carpetas y responsabilidad de módulos.

**Escalabilidad:**
- Neon serverless escala automáticamente con la demanda.
- Vercel escala el frontend sin configuración.
- Pusher/Ably escalan las conexiones real-time.
- La arquitectura monolito puede requerir descomposición futura si el proyecto crece mucho, pero eso es un problema de más adelante.

### Decisión de proveedores de autenticación

> **Actualización (2026-09-03):** El **Email** no usa Magic Link para login. La autenticación/registro se delega **COMPLETO** a **Auth.js** (modelo `Account` estándar): OAuth (Google/Facebook) con provider "oauth" y email+password con provider "credentials". Se **eliminaron** los canales propios `account_email`/`account_google`/`account_facebook`. El email transaccional (Resend o similar) queda solo para recuperación de contraseña (`VerificationToken`/OTP). `User.id` es `cuid` (String) por requisito del `PrismaAdapter` estándar.

**Qué se decidió:** Tres métodos de login para profesionales y administradores del negocio.

| Proveedor | Tipo | Campos que provee | Modelo |
|-----------|------|-------------------|--------|
| Google | OAuth (Auth.js `Account`) | name, email, image | provider "google" |
| Facebook | OAuth (Auth.js `Account`) | name, email, image | provider "facebook" |
| Email | Credentials (Auth.js `Account`) | email (name/surname/age/gender se piden) | provider "credentials" |
> **IMPLEMENTADO (2026-09-03):** Corrección del detalle anterior: el email+password NO se guarda en `Account`. El hash vive en **`User.passwordHash`** (`String?`) y el provider Credentials hace `authorize()` leyéndolo y validando con bcrypt. `Account` queda exclusivo para OAuth (google/facebook). Se implementó y verificó: `src/lib/auth/` (config db-free + index con adapter + Credentials), `src/proxy.ts` (Next 16 edge), server action `register()` (bcrypt + 4 datos obligatorios), páginas `/login` y `/register`, `/dashboard` protegido, `.env` con `AUTH_SECRET`/`AUTH_TRUST_HOST`/`AUTH_GOOGLE_*`/`AUTH_FACEBOOK_*`. Build + type-check OK y round-trip de registro/login verificado contra la BD real de Neon.

**Por qué se eligió:**
1. Google y Facebook cubren la mayoría de usuarios profesionales
2. Email (password + sesión) es alternativa para quien no quiere usar redes sociales
3. Instagram no ofrece OAuth para login (limitación de Meta), se descarta
4. El nombre y apellido se auto-completan desde Google/Facebook sin pedirlos

> **Matiz (2026-10-10, ver decisión al final del archivo):** el punto 4 era parcialmente incorrecto. Google (OIDC, `defaultProfile` solo `id/name/email/image`) y Facebook (`userinfo` solo `id,name,email,picture`) **no** entregan apellido/edad/género por defecto. El nombre sí llega; el apellido se rescata con `profile()` custom (`family_name`/`last_name` → `surname`); edad y género **nunca** vienen y se piden en el paso de completado pre-creación (cookie firmada). `events.createUser` corre post-insert y no sirve.

**Flujo de registro:**
1. Profesional hace click en "Continuar con Google/Facebook", o se registra con email + password
2. Si es primera vez → se crea la cuenta automáticamente con datos del proveedor (o pidiendo los 4 datos si es email)
3. Si ya tiene cuenta → se loguea directamente

**Trade-offs:**
- Instagram como login no es posible (Meta no lo permite)
- Facebook puede requerir revisión de permisos de la app en Meta Developer Console
- Email transaccional (Resend o similar) se usa solo para recuperación de contraseña (ya no para login)

### Decisión de datos mínimos del usuario

> **Actualización (2026-09-02):** Revisada junto al diseño del schema. La decisión nueva es que **los 4 datos son obligatorios** (nombre, apellido, edad y género) porque siempre se obtienen — por Google/Facebook OAuth, por ingreso del usuario, o preguntando por WhatsApp. Aplica a todos los usuarios (profesionales, admins y clientes). Queda registrada así:

> **Matiz (2026-10-10):** el "siempre se obtienen — por Google/Facebook OAuth" se precisa: OAuth aporta nombre/email/imagen + apellido parcial vía `profile()` custom; **edad y género se piden en el paso de completado** (flujo interceptado pre-creación, cookie firmada, sin migración). La obligatoriedad de los 4 **no cambia**. Ver decisión al final del archivo.

**Qué se decidió:** Todos los usuarios deben proporcionar **4 datos obligatorios**: nombre, apellido, edad y género. Se obtienen siempre (OAuth los auto-completa; si no, se piden; por WhatsApp se preguntan).

| Campo | Tipo | Obligatorio | Notas |
|-------|------|-------------|-------|
| name | String | Sí | Nombre del usuario |
| surname | String | Sí | Apellido del usuario |
| age | integer | Sí | Edad (número entero, NO fecha de nacimiento) |
| gender | enum | Sí | `male` / `female` / `non_binary` / `undefined` |

**Por qué se eligió (revisado):**
1. Son solo 4 datos, no molestan al usuario.
2. Son necesarios para una identidad mínima coherente y para estadísticas de clientela (frecuencia, edad, género).
3. Se auto-completan de Google/Facebook; si no, se piden (o por WhatsApp).
4. Es un requisito del diseño de schema: en `users` estos 4 campos son `not null`.

**Implicación:** la tabla `User` de scaffolding actual (edad/género opcionales en la BD real) deberá alinearse al diseño objetivo cuando se traduzca el schema a Prisma y se corra la migración correspondiente.

## Decisión: Resolución de tenant por path + RLS via Interactive Transaction

**Fecha:** 2026-09-03

### Qué se decidió

Resolución de tenant por URL path en el `proxy.ts` (Next.js 16 Edge) + inyección del contexto RLS vía Interactive Transaction de Prisma 7 en la capa de aplicación.

**Cadena completa (por request):**

```
URL: /mi-barberia/dashboard
  → proxy.ts (Edge, sin DB)
    → extrae slug "mi-barberia" del path (regex)
    → inject header: x-tenant-slug: mi-barberia
  → Server Component / API route
    → withTenantContext(fn) lee header x-tenant-slug
    → getTenantIdBySlug("mi-barberia") → 1 query indexed
    → withTenant(42, fn)
      → db.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.tenant_id', '42', true)`;
          return fn(tx);   ← RLS activo, todas las queries filtran por tenantId
        })
```

### Por qué se eligió

1. **Edge no puede usar Prisma/BD.** El proxy de Next.js 16 corre en Edge runtime. No tiene acceso a Prisma ni a la base de datos. Por eso el proxy solo extrae el **slug** (sin DB) y lo pasa como header.

2. **1 query indexed por request.** `getTenantIdBySlug()` es una `findUnique` sobre un índice único. En Neon free tier (~36M queries/month budget, ver research) esto no es el bottleneck.

3. **Interactive Transaction es la forma nativa de Prisma 7.** No requiere extensiones, plugins ni hacks. `$transaction(async (tx) => {...})` abre una conexión, ejecuta las queries, y cierra. `SET LOCAL` dentro de la transacción es seguro con PgBouncer transaction-mode.

4. **Fail-closed por diseño.** `current_setting('app.tenant_id', true)` retorna NULL cuando la variable no está set → RLS devuelve 0 filas. Nunca expone datos de otro tenant.

5. **Sin cache (Fase 0).** Cache (in-memory Map → cache-aside) se agregará en Fase 4+ cuando haya tracción. En Vercel serverless, el in-memory Map es inútil (cold start = cache vacío).

### Alternativas evaluadas y descartadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Cache in-memory en el proxy | Proxy corre en Edge sin DB; in-memory en serverless es inútil (cold start). Además, Neon free tier soporta ~36M lookup queries/mes. |
| Cache in-memory en el server (Map) | Inútil en Vercel serverless: cada cold start resetea el Map. Útil solo con tráfico alto (>100K requests/day). |
| Prisma Extension (`$extends`) para RLS | Más acoplado al cliente Prisma. Interactive Transaction es más explícito y no oculta el `set_config`. |
| Header `x-tenant-id` (ID numérico) | El proxy (Edge) no puede resolver slug→ID (sin DB). El header lleva el slug, el server resuelve. |
| `SET SESSION` en vez de `SET LOCAL` | Se fuga entre conexiones del pool (PgBouncer transaction mode). `SET LOCAL` es seguro porque muere con el COMMIT/ROLLBACK. |

### Consecuencias

- **Schema:** `Tenant` necesita campo `slug String @unique @db.VarChar(100)` para resolución por path. `Employee` necesita `tenantId Int` denormalizado para RLS (no deducible por join en Edge).
- **Proxy:** `proxy.ts` se vuelve async, extrae el slug del path (regex `^[a-z0-9][a-z0-9-]{1,99}$`), inyecta `x-tenant-slug`.
- **API:** cada Server Component/API route que accede a datos tenant-scoped debe usar `withTenantContext(fn)` o `withTenant(tenantId, fn)`.
- **Migraciones:** 2 nuevas — schema (slug + tenantId) y RLS (policies en 13 tablas).
- **Mantenimiento:** cualquier tabla nueva tenant-scoped necesita RLS policy. El DO block de la migración RLS itera las 13 tablas conocidas; tablas nuevas requieren agregar la policy manualmente o extender el DO block.

### Hallazgos de implementación (validados en BD real, 2026-09-03)

Dos hallazgos críticos descubiertos al validar el aislamiento en un branch de prueba y en producción:

1. **El rol de conexión DEBE carecer de `BYPASSRLS`, y en Neon eso requiere crearlo por SQL.** `neondb_owner` (y cualquier rol creado vía la API/CLI/Console de Neon) tiene `rolbypassrls=true`: **ignora todas las policies RLS, incluso con `FORCE ROW LEVEL SECURITY`**. Para que el aislamiento funcione, la app se conecta con un rol creado vía SQL con `NOBYPASSRLS`:
   ```sql
   CREATE ROLE app_user WITH LOGIN PASSWORD '...' NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB;
   GRANT USAGE ON SCHEMA public TO app_user;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
   ```
   `neondb_owner` queda SOLO para migraciones/scripts admin. Con el rol correcto se validó: tenant 1 ve solo sus filas, tenant 2 solo las suyas, y un INSERT inter-tenant es rechazado por RLS ("new row violates row-level security policy"). Verificado con `SET LOCAL app.tenant_id` (mismo patrón de `withTenant`).

2. **Fail-closed y el flag `''` en Neon.** `current_setting('app.tenant_id', true)` devuelve NULL en una sesión donde la variable nunca se seteó. PERO en Neon, tras un `set_config(..., true)` en una transacción previa + su `COMMIT`, la variable queda registrada con valor `""` (cadena vacía), no como inexistente. `""::int` lanza "invalid input syntax for type integer" (error), no 0 filas. La política RLS debe usar `NULLIF`:
   ```sql
   USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::int)
   WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::int)
   ```
   Con `NULLIF(..., '')` tanto `""` como NULL → NULL → 0 filas → fail-closed correcto sin error. (Migración `20260903180001_rls_tenant_isolation` actualizada con esta forma.)

**Separación de roles en la config:** `.env` `DATABASE_URL` → `app_user` (runtime, pooled, RLS activo); `DATABASE_URL_UNPOOLED` → `neondb_owner` (migraciones/scripts, DDL). `prisma.config.ts` usa `DATABASE_URL_UNPOOLED` para el CLI (las migraciones requieren DDL que `app_user` no puede ejecutar). El cliente runtime en `src/lib/prisma/db.ts` sigue leyendo `process.env.DATABASE_URL` (app_user).

---

## Decisiones pendientes

Las siguientes decisiones quedan abiertas y se abordarán en las fases correspondientes:

| Decisión | Contexto | Fase estimada |
|----------|---------|---------------|
| Proveedor real-time exacto (Pusher vs. Ably) | Ambos ofrecen free tier y canales por tenant. Se evaluará según precio, SDK y estabilidad. | Fase 4 |
| WhatsApp Cloud API vs. Twilio para mensajería | La visión menciona WhatsApp como canal principal. Hay que definir si se usa WhatsApp Cloud API directa (Meta) o un intermediario como Twilio. | Fase 5 |
| Estrategia de identidad del cliente cross-channel | Cómo vincular un cliente de WhatsApp con uno de la webapp. Se necesitará un mecanismo de matching mínimo. | Fase 3-5 |
| Esquema de precios de servicios | ¿Cómo se asocian precios a servicios y cómo se reflejan en la disponibilidad? | Fase 1 |
| Proveedor de email para confirmaciones | Resend, SendGrid, o servicio similar para confirmaciones de reservas por email. | Fase 3 |
| Estrategia de rating externo | Cómo integrar valoraciones de plataformas de mapas sin construir un sistema de reseñas propio. | Fase 6 |
| Cache de tenant lookup | In-memory Map o similar para evitar la query indexed. Se implementa cuando haya tracción (>100K requests/day). | Fase 4+ |

---

## Decisión de diseño: Pantalla principal del cliente

### Qué se decidió

La pantalla principal del cliente se estructura en 4 bloques invisibles (sin bordes ni separadores visibles):

| Bloque | Ubicación | Contenido |
|--------|-----------|-----------|
| Filtros | Izquierda superior | Checklist de sliders de día y horario |
| Mapa | Derecha superior | Mapa con pins de disponibilidad por color |
| Mejor opción | Izquierda inferior | Card destacada con la mejor opción |
| Resultados | Derecha inferior | Cards de barberías con filtros de ordenamiento |

### Por qué se eligió

1. **Comunicación visual.** Los colores (verde/amarillo/gris) comunican disponibilidad sin texto. El usuario entiende de un vistazo qué opciones son mejores.

2. **Sin fricción.** Los filtros son opcionales. El usuario puede reservar directamente o explorar. Ambos caminos coexisten.

3. **Diseño invisible.** Los bloques no tienen bordes. La interfaz es limpia y continua. El contenido fluye naturalmente.

4. **Responsive.** En pantallas pequeñas, los bloques se apilan verticalmente sin scroll horizontal.

5. **Escalabilidad.** El sistema de colores y badges funciona con cualquier cantidad de servicios y barberías.

### Sistema de colores de disponibilidad

| Color | Significado |
|-------|-------------|
| 🟢 Verde | Cumple todos los requisitos: servicios + horario |
| 🟡 Amarillo | Cumple parcialmente: horario sí, servicios no todos |
| ⚪ Gris | No coincide (pero se muestra como opción alternativa) |

### Sistema de servicios en cards

| Elemento | Visual |
|----------|--------|
| Servicio seleccionado + disponible | Icono con ✓ (ej: ✂️ ✓) |
| Servicio seleccionado + no disponible | Icono con ✗ (ej: 🧔 ✗) |
| Servicio no seleccionado | Icono sin marca (ej: 💇) |

### Popup de reserva

Al tocar "Reservar" se abre un modal con:
- Servicios pre-seleccionados (editables)
- Selector de día y horario (independiente de los filtros)
- Selector de barbero (opcional, si la barbería lo permite)
- Resumen en tiempo real
- Dos botones: "Reservar en sitio" (primario) y "WhatsApp" (secundario)

> **Decisión de diseño (FINAL): el barbero NO tiene rating.** Solo la barbería
> tiene rating (fuente `MapsInfo`, del negocio). No es posible obtener el rating
> de un barbero individual vía el rating de Google Maps, por lo que no se modela
> ni se muestra rating por profesional en ninguna parte del proyecto. En el
> selector de barbero, estos se listan **solo por su nombre** (sin estrellas ni
> puntaje).

### Filtros de rango

- **Día:** Slider con dos puntos. Desde (hoy, mañana, etc.) hasta (sin límite). Permite definir un rango o no filtrar.
- **Horario:** Slider de 00:00 a 23:59. Permite definir un rango o no filtrar.

### Alternativas evaluadas y descartadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Layout con sidebar | Complejiza la interfaz y no escala bien en móvil |
| Tabs por sección | Oculta información y requiere navegación adicional |
| Filtros con date picker | Más clicks necesarios, más fricción |
| Botón único de reserva (sin WhatsApp) | Elimina una opción válida para el usuario |
| Navegación a nueva página para reserva | Rompe el contexto y agrega fricción |

### Consecuencias de esta decisión

**Arquitectura:**
- La pantalla principal se implementa como una página única con 4 bloques.
- El mapa se integra con una librería (Mapbox, Leaflet, o Google Maps).
- Los sliders se implementan como componentes reutilizables.

**Diseño:**
- La paleta de colores de disponibilidad debe ser consistente en toda la app.
- Los iconos de servicios deben ser vectoriales y escalables.
- El popup de reserva es un componente modal que se reutiliza en otras pantallas.

**Responsive:**
- Se requieren 3 breakpoints: desktop (≥1024px), tablet (768px-1023px), móvil (<768px).
- Los bloques se apilan verticalmente en tablet y móvil.
- Los sliders deben ser táctiles en móvil.

### Documentación completa

El diseño detallado de la pantalla principal se encuentra en `docs/screens.md`.

---

---

## Decisión: Prisma 7 estable como capa de datos (migración desde Prisma 8 RC)

**Fecha:** 2026-09-02

### Qué se decidió

Migrar la capa de datos de **Prisma 8 RC** (`@prisma/orm-postgres`, contract-based) a **Prisma 7.10.0 estable** como ORM único y definitivo. Contexto: el proyecto había quedado instalado con Prisma 8 RC (un release candidate).

- Cliente único `@prisma/client` con generador `prisma-client` (output en `src/generated/prisma-client`).
- Conexión a Neon vía **driver adapter** `@prisma/adapter-pg` (`new PrismaClient({ adapter })`).
- URL de conexión para Migrate en `prisma.config.ts` (ya no se declara en el schema).
- Scripts de BD: `db:generate`, `db:push`, `db:migrate`, `db:deploy`, `db:studio`, `db:check` (verificación repetible de conexión).
- Se retiraron `@prisma/orm-postgres`, `@prisma/cli-engine`, `contract.prisma`, `src/prisma/`, y el `prisma.config.ts` de Prisma 8.

### Por qué se eligió

1. **Prisma 8 sigue en RC** (`8.0.0-rc.x`); la línea oficial recomienda **Prisma 7 para producción** ("si envías hoy, Prisma 7 es la versión recomendada"). Usar un RC como base de datos de un proyecto real es riesgo innecesario.
2. **Menos complejidad y riesgo:** Prisma 8 RC usaba un runtime contract-based (`@prisma/orm-postgres`) no documentado/obvio en su API pública, incompatible con el `PrismaAdapter` de Auth.js (obligaba a coexistir dos clientes). Prisma 7 usa el cliente clásico, **directamente compatible con `@prisma/prisma-adapter`** → desaparece la coexistencia de dos clientes (antigua "Opción B").
3. **Estabilidad y ecosistema:** Prisma 7 tiene migraciones SQL clásicas, driver adapters maduros y mejor soporte con Next.js.

### Alternativas evaluadas y descartadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Mantener Prisma 8 RC (`@prisma/orm-postgres`, contract-based) | Release candidate inestable; la "coexistencia con 2 clientes" (Opción B) para Auth.js agregaba complejidad y riesgo innecesarios en Fase 0 |
| Prisma 5/6 | Versiones con soporte más limitado que Prisma 7; el proyecto ya venía de una línea nueva |
| TypeScript 7.0.2 (rewrite en Go) | No adoptado aún por Next/Prisma; se mantuvo TypeScript 5.9.x (peer dep de Prisma 7) |

### Consecuencias

- **Una sola capa de acceso a datos** en `src/lib/prisma/db.ts` (dominio + auth) — se simplifica la arquitectura.
- El `PrismaAdapter` de Auth.js funciona directamente sobre el mismo cliente; se eliminan la "Opción B" y los archivos de coexistencia documentados previamente en `docs/architecture.md` (actualizado).
- El schema vive en `prisma/schema.prisma` (único) + `prisma.config.ts` para Migrate; las migraciones son SQL clásicas en `prisma/migrations/`.

---

## Decisión: Prisma Migrate como estrategia de versionado de schema + baseline `init`

**Fecha:** 2026-09-02

### Qué se decidió

- El schema se administra con **Prisma Migrate** (migraciones SQL versionadas en `prisma/migrations/`), no con `db push` como flujo habitual. `db push` queda solo como helper puntual de scaffold.
- Se aplicó el **baseline `init`** (`20260902200156_init`) para incorporar la BD de Neon existente al control de versiones de Migrate sin perder la tabla `user` (0 filas): se generó la migración SQL coincidente y se registró como aplicada con `prisma migrate resolve --applied`, porque la tabla ya existía y `migrate dev` exigía resetear el schema por el drift detectado.
- `DATABASE_URL` / `DATABASE_URL_UNPOOLED` usan `sslmode=verify-full` (no `require`) para eliminar el warning de `pg-connection-string` y validar el certificado del host.

### Por qué se eligió

1. **Git para la BD:** las migraciones versionadas reproducen el mismo esquema en cualquier ambiente (dev/staging/prod) de forma ordenada, indispensable cuando se defina el schema completo de dominio + Auth.js en Fase 0 (la agenda debe ser confiable).
2. **Baseline en vez de reset:** mantener la tabla existente y registrarla como aplicada evita la pérdida de datos y deja la BD en un estado "up to date" verificable con `npx prisma migrate status`.
3. **SSL verify-full** es el modo más seguro y el recomendado para Neon en `*-pooler.sa-east-1.aws.neon.tech`.

### Consecuencias

- De acá en más, los cambios de schema se hacen con `npm run db:migrate` (dev) / `db:deploy` (prod); ambientes nuevos reproducen la BD desde cero con `prisma migrate deploy`.
- El flujo del siguiente paso de Fase 0 (schema completo) generará una nueva migración versionada sobre el baseline `init`.

---

## Decisión: Roles del sistema y niveles de acceso

**Fecha:** 2026-09-02

### Qué se decidió

El sistema tiene **4 roles** organizados en **5 niveles** de acceso. No confundir roles (dentro de un negocio) con el acceso de plataforma.

### Roles

| Rol | Quién | Alcance |
|-----|-------|---------|
| **Developer** | El dueño del producto (1 persona). | **A nivel plataforma**: funciones ilimitadas, puede crear tenants y asignar un **Admin** a cada uno. NO es un rol por-tenant. |
| **Admin** | Encargado de un negocio (que el Developer asigna). | **Dentro de su tenant**: gestiona el negocio, ve estadísticas completas, gestiona empleados, horarios y precios. |
| **Employee (PROFESSIONAL)** | Empleado del negocio. | **Observador**: ve solo su propia agenda y estadísticas. Puede modificarla levemente y avisar excepciones propias (no va tal día / horario excepcional distinto al general). No gestiona el negocio. |
| **Client (registrado)** | Cliente con cuenta. | Reserva por el sistema. **NO accede a ningún dashboard.** |
| **Usuario no registrado** | Persona sin cuenta. | Solo ve y está pensado para **reservar por WhatsApp**. Puede generarse (en el futuro) un perfil estático asociado a su número de WhatsApp. |

### Niveles

1. **Developer** (plataforma, global).
2. **Admin** (por tenant).
3. **Employee/Professional** (por tenant).
4. **Client** (registrado).
5. **Usuario no registrado** (visitante).

### Notas

- **Developer** es un rol de **plataforma**, no un rol dentro de un tenant. NO va en `StaffRole` (que es el rol por-tenant para el staff del negocio: `admin`/`professional`).
- **Client registrado es un `user` con cuenta que reserva.** NO se crea una tabla `clients` separada: todo cliente es un `user`. La "lista de clientes" del dashboard se obtiene de `users` (registros + reservas) y de usuarios agregados manualmente por el admin (creando un `user` sin cuenta).
- **Empleado "sin cuenta"** se descarta: todos los empleados del negocio están registrados (ver diseño de entidad `employees`).
- La validación de **dirección real** se maneja en el frontend con la **API de autocompletado de Google Maps**, no en la BD. La BD solo impone integridad estructural; la API de Maps valida que la dirección sea real y la devuelve normalizada.

---

## Decisión: Modelado de datos del dominio (bookings, excepciones, estadísticas)

**Fecha:** 2026-09-02

Decisiones estructurales del diseño de schema (en `docs/schema.dbml`), manteniendo **3FN**:

### El cliente SIEMPRE es un `user`
- No se crea tabla `clients`. Todo cliente (registrado, que reserva, o agregado manualmente) es un `user`.
- El admin puede agregar un cliente manualmente creando un `user` con sus 4 datos básicos y sin cuentas/canales (sin vía de login).
- La "lista de clientes" del dashboard = consulta de `users` (registros + reservas + agregados).

### Booking = turno compuesto por 1..N servicios
- `bookings` (encabezado) + `booking_services` (detalle). Un turno aparece como una sola entrada en la agenda aunque tenga varios servicios.
- `start_at`/`end_at` en **tiempo real** (timestamp); la conversión bloques→horario la hace el backend, no el front.
- `booking_services` **congela** `duration_minutes` + `price` al momento del turno.

### Config de servicios en 3 niveles (bloques + precio)
- `services` (catálogo global), `tenant_services` (config por barbería), `employee_services` (override del empleado, `time_blocks`/`price` nullable → null = hereda).
- `time_blocks` es int; la granularidad (5/10/15 min) es constante global del sistema.

### Excepciones de horario (una sola tabla)
- `exceptions` con `time_start`/`time_end` opcionales. Presentes = bloquea rango horario; NULL = bloquea día(s) completo.
- `employee_id` nullable: presente = del profesional; NULL + scope business = del local (compartida, no duplicada por empleado).
- La excepción siempre gana sobre el horario general.

### Estadísticas derivadas, no almacenadas
- Métricas (veces que vino, canceló, no_show, etc.) se **calculan** de `bookings` (COUNT/GROUP BY), NO se guardan como contadores en `users` (evita dependencia transitiva — 3FN).
- La data de edad/género (para stats de clientela) vive en `users`.

### Disponibilidad y no doble reserva: las maneja el backend
- No hay constraint de exclusión en la BD por ahora; la lógica de negocio valida solapamientos.
- Disponibilidad = horario del empleado (− local) − turnos reservados − excepciones.
- Bookings cancelados quedan en el historial (para stats) y no cuentan como ocupados.

---

## Decisión: RLS / multitenancy — `tenant_id` denormalizado en todas las tablas del negocio

**Fecha:** 2026-09-03

### Qué se decidió

- **Estrategia:** **shared-schema + RLS** en PostgreSQL. Un solo set de tablas para todos los tenants; cada fila "sabe" a qué tenant pertenece vía su columna `tenant_id`. El aislamiento lo impone la base de datos (política RLS), no solo el código de la aplicación.
- **`tenant_id` en TODAS las tablas tenant-scoped, incluso las que podrían deducirlo por join** (hijas/composición). Es la **denormalización intencional** recomendada para multitenancy.
- **RLS + validación en la app (dos capas).** RLS es la "red de seguridad" contra el error humano (query que olvida el filtro); la app además valida membresía del usuario dentro del tenant para la autorización fina.
- **Path-based al inicio, subdomain después:** el `proxy.ts` de Next.js 16 resuelve el tenant (del path al principio; migrar a wildcard subdomain cuando se quiera vanity URL). Ambos comparten el mismo mecanismo de resolución.

### Las tablas donde se denormalizó `tenant_id` (y por qué)

Estas tablas **podrían** deducir su tenant por una cadena de joins (o directamente de su tabla padre), pero se denormaliza `tenant_id` en cada una:

| Tabla | Cómo se deduciría sin denormalizar |
|-------|------------------------------------|
| `booking_services` | sube por `bookings.tenant_id` |
| `employee_services` | sube por `employees.user_tenant_id → user_tenants.tenant_id` |
| `employee_hours` | idem |
| `employee_hour_days` | sube por `employee_hours.employee_id → employees.user_tenant_id → user_tenants.tenant_id` |
| `business_hour_days` | sube por `business_hours.tenant_id` |

### Por qué denormalizar (y por qué NO es un error de normalización que deba "corregirse")

1. **Es la práctica canónica de multitenancy en PostgreSQL.** Múltiples fuentes (Supabase, Neon, Vercel y guías de RLS de PostgreSQL) indican con unanimidad: *"every tenant-scoped table needs its own `tenant_id`, no exceptions, even if it has a FK to another tenant-scoped table."* Sin él, la política RLS tendría que hacer una **subquery/join por fila**, que es la **causa #1 de seq scans** y puede multiplicar 5-20× la latencia.
2. **Política RLS simple e idéntica:** con `tenant_id` en cada tabla, la política es `USING (tenant_id = current_setting('app.tenant_id')::int) WITH CHECK (...)` — un filtro indexable, predecible y uniforme.
3. **Índices líder en `tenant_id`:** permite compuestos `(tenant_id, x)` que aceleran las consultas típicas del negocio (agenda, mercado, disponibilidad), que casi siempre filtran por tenant.
4. **El costo es despreciable a esta escala:** una columna `not null` + índice por tabla; el overhead de almacenamiento es mínimo y el beneficio de rendimiento/seguridad es alto. Es redundancia controlada de seguridad, no un "atributo derivado" que rompa la 3FN en el sentido problemático.

> **IMPORTANTE para reviewers:** en `docs/schema.dbml` estas columnas están marcadas con comentarios `// NOTA PARA EL REVIEWER — denormalización intencional de tenant_id (NO corregir)`. No eliminar ese `tenant_id` argumentando 3FN: es la decisión arquitectónica correcta para RLS.

### Empleado en varios tenants (aclaración)

- Un `user` (persona, identidad global) puede trabajar en varios tenants: tiene una fila `user_tenants` por tenant y un `employee` por tenant. El `tenant_id` de cada `employee` y sus tablas hijas es unívoco porque cada `employee` pertenece a un solo `user_tenant` (y este a un solo tenant).
- **No hay duplicación problemática:** la persona vive UNA vez en `users`; lo que se repite es el vínculo de trabajo (`user_tenants`/`employees`), que es semánticamente corregto (un registro por local). Esto ya está resuelto por el diseño actual (3FN) y no agrega complejidad.

### Consecuencias

- **Arquitectura:** todas las tablas tenant-scoped llevan `tenant_id NOT NULL` + FK → `tenants.id` + índice (idealmente compuesto liderando con `tenant_id`). RLS habilitado con `FORCE ROW LEVEL SECURITY` (para que aplique incluso al owner). `USING` + `WITH CHECK` en pares.
- **Inyección del contexto:** vía `set_config('app.tenant_id', $1, true)` (scoped a la transacción, `is_local=true`) dentro de una transacción explícita — no `SET` de sesión, que se fuga en pooling (PgBouncer transaction mode).
- **Fail-closed:** `current_setting('app.tenant_id', true)` con el flag de "missing ok" → devuelve NULL (0 filas), no un error ni todo el dataset, cuando falta el contexto.
- **No confundir:** RLS aisla tenants, NO reemplaza la autorización por rol dentro de un tenant. La app sigue validando membresía/rol.

---

## Decisión: Estrategia de CI/CD con branch preview de Neon (A1 + B2)

**Fecha:** 2026-09-04

### Qué se decidió

El workflow CI (`.github/workflows/ci.yml`) usa la estrategia **A1 + B2**:

- **A1 — RLS validado en los PRs sobre una branch preview efímera:** en cada PR a `main` se crea una branch de Neon (`preview/pr-N`) con `create-branch-action@v6`, se corren las **migraciones** (`db:deploy`) sobre ella con `neondb_owner`, y luego `db:check` con `app_user` (rol sin `BYPASSRLS` → RLS activo). Así se valida que el schema migra limpio y que `app_user` puede conectar/buscar bajo RLS **antes** de tocar producción. La branch se borra al cerrar el PR (`delete-branch-action`).
- **B2 — el push a `main` NO corre migraciones automáticas:** solo `lint`, `type-check`, `test`, `build`. La única branch de Neon en producción (`production`) queda protegida: no se le aplican migraciones desde CI sin pasar por el flujo de PR + decisión manual.

### Por qué se eligió

1. **Proteger `production` (B2).** El rediseño anterior corría `db:deploy` en el push a main, lo que aplicaba migraciones automáticamente sobre la branch de producción. Ante el riesgo de romper la única branch de producción con migraciones no revisadas, se decidió que la BD solo se modifique explícitamente (dev local / decisión manual de merge), no por el trigger de push.
2. **Validación real de BD sin ensuciar producción (A1).** Crear una branch efímera por PR permite probar migraciones y RLS contra una copia de los datos/roles **sin riesgo** para producción, y con **cleanup automático** al cerrar el PR.
3. **Los roles/contraseñas se heredan en las branches (hallazgo clave de Neon).** Al crear una branch, esta hereda los roles Y las passwords del padre. Por eso `app_user` (RLS) y `neondb_owner` (migraciones) ya existen en la branch preview sin crearlos por SQL: basta pedir la URL de cada rol a la action.
4. **Los 3 problemas del CI anterior quedan resueltos:** (a) las migraciones leen `DATABASE_URL_UNPOOLED` (lo que realmente usa `prisma.config.ts`), (b) ya no se asume que la Neon integration inyecta URLs (usa los outputs reales de `create-branch-action`), (c) ya no se arma la URL a mano (salía inválida al usar `project_id` como host).

### Alternativas evaluadas y descartadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| **B1 — correr migraciones automáticas en el push a main** | Aplicaría DDL directamente sobre la branch `production` de Neon en cada push. Riesgo de romper la única branch de producción sin revisión. Se eligió **B2** (solo código en main; BD por PR + decisión manual). |
| **A2 — validar BD solo en local / no validarla en CI** | No da red de seguridad: una migración rota llegaría a producción sin detectarse. Se eligió **A1** (branch preview por PR, que valida migraciones + RLS). |

### Consecuencias

- **Contratos de la action:** `create-branch-action@v6` → `branch_name`, `project_id`, `api_key`, `role` (`neondb_owner`/`app_user`), `ssl: verify-full`; outputs `db_url` (directo/unpooled → migraciones) y `db_url_pooled` (→ check). `delete-branch-action@v3` → `project_id`, `api_key`, `branch`.
- **Secrets/variables de GitHub usados:** `NEON_API_KEY` (secret), `NEON_PROJECT_ID` (variable), `NEON_APP_USER_PASSWORD` (heredada en branches, referencia documental), `AUTH_SECRET`/`AUTH_GOOGLE_*`/`AUTH_FACEBOOK_*`.
- **`AUTH_SECRET`:** se regeneró en `.env` local (CSPRNG, 48 bytes) y **se sincronizó en GitHub** (2026-09-04), así que local y CI usan el mismo secreto.
- **Prisma:** las migraciones en CI setean `DATABASE_URL_UNPOOLED` (que es lo que lee `prisma.config.ts`); `db:check` usa `DATABASE_URL` (app_user, RLS).
- **Corrección por `PrismaConfigEnvError` (2026-09-04, tras 1er run):** `prisma.config.ts` usa `env('DATABASE_URL_UNPOOLED')`, que lanza error si la variable no está definida. En CI no hay `.env` (gitignored), así que `db:generate` fallaba el 1er run de push a main. Fix: se definen `DATABASE_URL` y `DATABASE_URL_UNPOOLED` a **nivel de job** con un placeholder de generación (`postgresql://user:pass@localhost:5432/db`). Como `prisma generate` no conecta a la BD, el placeholder basta para generar el client; en PRs los pasos `db:deploy`/`db:check` los sobrescriben con las URL reales de la branch preview, y en push a main no se corre BD (producción intacta).

---

## Redefinición de la main page (2026-09-05) — supersede 4 bloques

**Qué se decidió:** se reemplaza el layout de 4 bloques (Filtros / Mapa / Mejor opción / Resultados, sliders dobles, semáforo verde/amarillo/gris) por **Hero + Header + Explorer + B2B/Footer** (detalle en `screens.md`).

### 1. Hero 100vh + header transparente→sólido
- Hero solo Qué/Dónde/Cuándo + CTA `Descubrir ↓` (se descartó `Reservar` porque promete compromiso cuando el hero solo busca; `Descubrir` invita a explorar sin filtros).
- Sin login/registro en hero. Header siempre presente pero transparente sobre hero (se descartó "sin header hasta scrollear" por romper login/back y por CLS).
- Filtros rápidos setean los específicos (única fuente de verdad). Vacío = sin filtro.

### 2. Cuenta: sitio exige, WhatsApp no (cambio de producto)
- Reserva por sitio **exige cuenta básica** (cambio vs requirements viejo donde se podía sin login). WhatsApp **sin cuenta en web**; el bot pide mínimos en chat (nombre/apellido/edad) más adelante. De eso no nos ocupamos ahora.
- Se avisa upfront en el popup (`Para reservar por acá necesitás cuenta`), nunca como error al final (costo sorpresa descartado).
- Se descartó formulario desplegable previo a WhatsApp (fricción doble: escribir datos en web para igual hablar con el bot). Si el bot es inteligente, que pida él.
- Copy: "asistente que confirma tu turno", no "bot inteligente/IA" (confianza por capacidad, no hype). Transparencia: aclarar que es automático, no el barbero.
- Auth wall = **mismo modal cambia a estado auth** + persistencia URL/localStorage (se descartó modal-sobre-modal por foco/a11y, y redirect con pérdida).
- **Pendiente Architect (bloqueante de bot, no de maquetar):** identidad WhatsApp (`User` vs `WhatsappContact`), `BookingSource WEB/WHATSAPP`, bot que continúa con contexto en vez de reiniciar, número origen (`Tenant.phone`), costos/límites WhatsApp Cloud API vs `wa.me` gratuito.

### 3. Mapa gratuito + rating solo en card
- Leaflet + OSM (sin key, sin billing) protagonista, mapa un poco más central como diferenciador. Google **solo** rating en card con atribución; sin rating sobre pins (restricción overlay + ruido).
- Ubicación: Geolocation API + texto libre para MVP (Places Autocomplete diferido por costo). Proyecto 100% gratuito como constraint.
- Pins chicos; hover/click abre minicard. `Mostrar más` pagina cards y pinta pins progresivamente (escala ciudad, nunca todo de golpe). Sincronía hover card↔pin.

### 4. Cards: misma base, glifo, 4 secciones, Priorizar dentro del bloque
- 4 bloques viejos eran demasiada info de golpe → 3 zonas (mapa + cards + filtros en header) + hero/B2B.
- Semáforo verde/amarillo/gris descartado (genérico, inaccesible solo-color, obliga a aprender leyenda). Sliders dobles descartados (no táctiles, no accesibles, "extremos al borde = sin filtro" incomprensible). Excepción: día/hora sí necesita rango (reservar punto exacto casi nunca encuentra) → va a prueba calendario-rango + timeline (ver punto 6).
- Diferenciador elegido: **glifo plenitud monocromo** `●/◐/○` (opciones evaluadas: A plenitud, B bloque-habla, C racha `2/3`; se combinan A+B). Recomendada = mismo glifo + aro exterior (halo). Un componente `FitGlyph(fit, recommended)` en pin y en esquina superior-izquierda de card. `Recomendada` mejor que "Mejor opción" (transparente si se explica criterio).
- Secciones con divisorio sutil (texto 4 veces, no por card): `Recomendada (una, mayor) / Coincidencias / Coincidencia parcial / Seguir explorando` (se eligió sobre `Para otra ocasión`; se descartó `No disponible` por negativo; transmite "otro servicio/otro momento").
- **Bloques fijos por disponibilidad + `Priorizar por` dentro del bloque** (se descartaron 4 botones de "ordenar" que High expectation = reordenar todo; como solo cambia la Recomendada se llamaba a confusión → se renombró a Priorizar; default `Favoritos > Rating > Precio > Distancia` + toggle `Solo favoritas`). Una parcial barata nunca salta sobre una completa.
- Principio: **nunca descartar, solo degradar** (se descartó card gris apagada/inerte: la no ajustada muestra horario real para invitar a pagar/viajar/ir en otro horario sin volver a filtros). Toda card accionable; el popup pre-configura lo más cercano.
- Minicard = botón sin botones internos (a11y: botón-dentro-de-botón inválido), sin rating, solo filtrados (faltante apagado, sin ✗), ♥ display-only (se marca desde card). Click abre popup directo.

### 5. Filtros específicos (orden cerrado)
`Buscar local destacada (sugerencias: favoritas, últimas, cercanas — a detallar) > Servicios > Cuándo > Distancia > Precio`. Colapsable a pills + lupita. Distancia single `Hasta X km`; precio single `Hasta $X` sobre **suma de elegidos** (ej: 3500+2000=5500; el máximo manda). Búsqueda solo local específico.

### 6. Cuándo en prueba
Calendario-rango (1 mes mobile, 2 desktop, pasado off, click1→hover preview→click2, presets Hoy/Mañana/Finde/Semana/Sin límite, librería candidata `react-day-picker` MIT) + timeline 24h con franjas arrastrable + resumen + conteo en vivo. Fallback: Desde/Hasta nativos. Usuario escéptico → queda en prueba con asset/inspiración a buscar.

### 7. Popup (orden cerrado)
Servicios (solo bookable) > Cuándo (slot concreto + "lo más cercano") > Quién (colapsado, solo nombre, sin rating — decisión final) > Resumen sticky > Confirmar/WhatsApp. Cierre X/fuera/Esc + foco atrapado; mobile bottom-sheet. Card lleva `Reservar` (sublabel `con cuenta` fuera del botón) + `WhatsApp` ancho completo secundario (transmite "más fácil"; layout a validar; interino toast "en desarrollo"; futuro `wa.me` con contexto tenant+elegidos+rango).

**Por qué global:** reducir info de golpe, bajar fricción real (no sliders ciegos), no mentir con disponibilidad, no sorprender con cuenta, escalar a ciudad sin cargar todo, mantener proyecto gratuito.

---

## Decisión: Limpieza del middleware — rutas muertas (2026-09-22)

**Qué se decidió:** quitar del `proxy.ts` las redirecciones a `/dashboard` y `/login` (rutas que ya no existen tras la migración a modal de login y la definición de dashboard como Fase 1), y eliminar `/portal.html` de `isPublicRoute`. El middleware queda solo para lo necesario hoy: extraer tenant slug y verificar auth básica.

**Por qué:** las páginas `/login` y `/dashboard` fueron eliminadas en el reset UI (2026-09-21). `/portal.html` fue retirado. Mantener esas rutas genera redirecciones a 404. El happy path `/` no pasa por el middleware; el modal de login decide por su cuenta.

**Alternativas evaluadas:**
1. Quitar redirecciones (elegida) — simple, alineada con la decisión de modal.
2. Restaurar rutas placeholder — código muerto temporal que hay que limpiar después.
3. Mantener `/login` como ruta real — contradice la decisión de modal.

**Consecuencias:**
- `proxy.ts` solo extrae tenant slug y verifica auth general (no redirige a rutas específicas).
- El modal de login se auto-gestiona (ya lo hace).
- Si algo dependía de esas rutas, falla silenciosamente (verificado: no hay dependencias).
- **Tarea para Developer:** implementar la limpieza del proxy tras esta decisión.

---

## Decisión: Iconos externos — excepción SOLAR / CC BY 4.0 (2026-09-22)

**Qué se decidió:** aprobar el uso de iconos SOLAR (Solar Icons, CC BY 4.0) que no existen en `showcase-port` para el Hero: `solar:gps-linear`, tijeras, espejo, ojo, palette, cosmetic, más `public/images/brush.svg` (asset del usuario, no Solar). **Ampliación 2026-09-24 (header/Dónde, a pedido del usuario):** `solar:point-on-map-bold-duotone` (label + lista del Dónde), `solar:map-point-wave-bold-duotone` (chip de ubi + pill del header) e `icon-park-outline:makeups` (Icon Park de ByteDance, Apache 2.0; label del Qué + pills de servicio del header). **Rediseño barra rápida 2026-09-24:** `solar:sort-from-top-to-bottom-bold` (toggle del panel, rota 180°) + `streamline-plump:clean-broom-wipe` (Streamline CC BY 4.0, "Limpiar todo" del panel: barre, no tira). Se inlinean en el componente con comentario de origen + licencia (aplicado en `Hero.tsx`/`SiteHeader.tsx`/`FilterPanel.tsx`). Detalle de faltantes verificados del port: `docs/history/history-2026-09.md` (sesión Hero 2026-09-23).

**Por qué:** los iconos del port no cubren las necesidades específicas del Hero (GPS, herramientas de estética). SOLAR es open-source con licencia clara (CC BY 4.0 = obligación de atribución, no comercial restrictivo).

**Alternativas evaluadas:**
1. Aprobar con atribución diferida a M6 (elegida) — footer con créditos de iconos.
2. Rechazar — buscar alternativas del port (puede no existir equivalente).
3. Aprobar sin atribución — viola la licencia CC BY 4.0.

**Consecuencias:**
- Iconos inline con comentario de origen + licencia en cada componente (ya en `Hero.tsx`/`SiteHeader.tsx`).
- Sin atribución visible en el sitio por ahora; **M6** incluye sección de créditos en el footer (atribución de iconos SOLAR + Icon Park).
- Si el usuario rechaza después, se buscan alternativas del port para los 6 iconos.
- `drafts.md` §7 (donde se registró la excepción) se cerró al aprobarse: la decisión vive acá.

---

## Decisión: Animación CTA diferida a M6 (2026-09-22)

**Qué se se decidió:** diferir la animación "fade+slide" del CTA `Descubrir ↓` hacia explorer a **M6** (junto al resto del pulido de animaciones). M1 queda con el CTA funcional (ancla a `#explorer`) sin la animación.

**Por qué:** la animación es pulido visual, no funcionalidad core. M6 es el lugar natural de animaciones (incluye `prefers-reduced-motion`, motion design completo). M1 ya tiene el CTA funcional.

**Alternativas evaluadas:**
1. Diferir a M6 (elegida) — respeta separación de hitos; M6 cierra animaciones.
2. Implementar ahora — cumple M1 al 100%, pero puede requerir ajustes en M6.

**Restricción:** cualquiera debe respetar las reglas del port (verbatim, sin animaciones inventadas) y `prefers-reduced-motion`.

**Consecuencias:**
- `progress.md` actualiza el criterio de fin de M1: CTA funcional, animación pendiente en M6.
- M6 incluye animación hero→explorer en su alcance.
- No es bloqueante para el cierre de M1.

---

## Decisión: La pestaña del header es UNA silueta SVG que se transforma (2026-10-05)

**Qué se decidió:** la barra rápida y su desplegable **no son dos cajas**: son una sola forma blanca, un `<path>` (`.site-header__shape`) que va desde el techo de la pestaña hasta adentro del panel. La forma se anima **interpolando el atributo `d`** entre el estado cerrado y el abierto (ambos con exactamente los mismos 14 comandos en el mismo orden, que es la condición de interpolación de SVG 2 §Paths). Los costados de la pestaña son **líneas rectas de punta a punta**; sólo su mitad de abajo se abre en una elipse tendida (`FLARE_X` 44 × `FLARE_Y` 18) que aterriza tangente en el borde del panel. La geometría vive en `SiteHeader.tsx` y se recalcula con la posición real de la pestaña (`ResizeObserver`), porque su ancho es flexible.

**Por qué:** con dos cajas, el punto donde el costado vertical de la pestaña se cruza con el borde horizontal del panel es una esquina de 90°, y sólo hay dos salidas, **las dos malas**: redondear la esquina (la salvia muerde la pestaña) o tapar con blanco (el blanco sale de la pestaña y queda un bulto). Ninguna curva de `border-radius` resuelve las dos cosas a la vez — un arco tangente a ambas líneas separa sus puntos de tangencia `ry` px, y ese costo lo paga el lateral. La silueta única no tiene la restricción: la curva es parte del contorno, no una construcción de cajas. Además el morph es **gratis del navegador**: no hay JS de animación ni loop de `requestAnimationFrame`.

**Alternativas evaluadas:**
1. Silueta SVG con morph del `d` (elegida) — única sin restricción de tangencia; `d` es interpolable nativamente en Chrome/Edge/Safari 16+/Firefox 97+.
2. CSS puro con alas/curvas (`border-radius`, `radial-gradient`, `clip-path`) — probada y descartada en cinco formas: se leía "mordida" o "con bultos". Requiere que el coste de la curva caiga sobre el lateral o sobre la banda.
3. Aire de salvia entre banda y panel + curva del panel — funciona, pero baja 20px el borde de la banda al abrir y agrega una franja que hay que pintar.
4. Técnica "round out borders" (CSS-Tricks) — corte cóncavo de ~8px con un círculo del color de fondo; buena para pestañas de navegación, acá se come 8 de los 40px del lateral.

**Faltante del port (confirmado):** no existe asset. `showcase-port` tiene Tabs 661–675 (indicador lineal), Collapse/Accordion 708–711 (altura) y navbar 811–815 (estática); ninguno es "pestaña fundida a su desplegable". Es el faltante ya declarado en `drafts.md` §8. Comportamiento de referencia para el revelado: Collapse 708 (`clip-path`, curva easeInOut) — pero **la duración ya no es la del Collapse**: es fija (`PANEL_DUR`) y se inyecta como `--panel-dur` para que silueta y panel duren lo mismo.

**Consecuencias:**
- La sombra **estuvo** en el `path` (`drop-shadow`) y sólo con el panel abierto. **Corregido el 2026-10-05**: la sombra la dibuja el panel (ver la decisión de sombra de overlay más abajo). El `clip-path` del reveal recorta el panel y no el path, así que al cerrarse la superficie se iba y la sombra se quedaba: una banda gris colgando.
- `prefers-reduced-motion` y táctil: sin transición del `d` (snap binario), igual que el panel.
- Degradación: si el navegador no soporta `d` como propiedad CSS, manda el atributo `d` del JSX → **la forma correcta pero sin morph**. Aceptado.
- La caja `.site-header__quick` no puede llevar fondo ni radio de superficie: la forma la pinta el path. **Puede** llevar `border-radius` (sí lleva, 8px) porque no pinta nada: sólo recorta el wrap del ripple.
- `screens.md` §Header actualizado (la redacción de "filetes cóncavos de 24px" quedó obsoleta).

---

## Decisión: Shape y Elevation pasan a la identidad, transcritos del port (2026-10-05)

**Qué se decidió:** la identidad canónica (`design-system/groasis/`) suma **§9 Shape** y **§10 Elevation**, con sus tokens en `globals.css`. No son reglas nuevas: son la escala del port transcrita 1:1, con la piel Salvia/Ámbar. El `:root` de `port.css` deja de tener los valores y pasa a **apuntar** a los tokens de la identidad (`--shape-border-radius: var(--radius-sm)`, `--shadows-8: var(--elev-menu)`, etc.), así que una sola fuente de verdad para los ~60 componentes del port.

**Por qué:** el paquete de marca tenía color y tipografía, pero **no tenía radio ni elevación**. No era un vacío teórico: se notaba en el código. `.hero-cta` usaba `20px` (fuera de toda escala), `.auth-btn--*` y `.auth-oauth__btn` usaban `10px` a mano, `.site-header__login` usaba `999px` con `#FFFFFF` crudo, y la sombra de la silueta era `drop-shadow(0 14px 28px /20%)`, inventada. Todo decidiéndose por componente, en el CSS. La tabla sola no evita eso; **la regla** es la que lo evita:

- **Dos familias de radio que nunca se mezclan.** Control (lo que se aprieta) → pastilla = `alto/2`, o `--radius-sm` constante. Superficie (lo que contiene) → múltiplo de 8. Por eso un chip, un login y un FAB se leen como familia, y una card, un dialog y un campo como otra.
- **Plano por default.** Anillo de 1px para lo que está en el flujo; sombra sólo para lo que de verdad tapa contenido.

**Consecuencias:**
- **La pestaña del header es `--radius-lg` (12px), no pastilla.** Es una *superficie*, no un control: no tiene botón ni estado, y contiene pills. Una pastilla tiene dos tapas; tapar arriba y abrir abajo es una forma que se contradice. 12px además es el radio real del port para sus superficies con forma de card (`8 × 1.5`), y a 8px sobre una pestaña de 44px las esquinas quedan casi rectas y se pierde la lectura de "pestaña". Queda escrito como **excepción nombrada** en §9 para que no se re-litigue en cada superficie.
- **El CTA del hero queda como excepción nombrada:** es un bloque, no un botón — su silueta la define la caja del hero contra la que se apoya. Su `20px` es deliberado y está fuera de la escala a propósito. **No "corregirlo" sin decisión del usuario.**
- **Login y AuthModal migran al `Button` del port** (`src/components/ui/button.tsx`), que estaba portado y sin usar. Se elimina un tercer estilo de botón. La primaria del modal pasa de `amber-700` + texto blanco (4.6:1) a la canónica `amber-600` + texto oscuro (5.3:1).
- **`Button` gana los colores `white`/`black`** del port, que hacen falta para controles sobre foto (el login sobre el hero). No es una extensión propia: son `.button--*-color-white/black` del port.
- El estado sólido del login pasó de CSS (`.is-solid .site-header__login`) a la prop `color`. El ajuste de mobile se escribe con las **mismas variables que usa `.button--size-*`** (`--button-py`/`--button-px`/`min-height`), no con números propios.
- **Pendiente, no se resuelve acá:** la fila del header de `DESIGN.md` §5 dice `#FFFFFF` (95%) y el código usa `--sage-100`. Es una contradicción conocida entre doc y código; se reescribe **una sola vez** cuando el header esté terminado, no antes (decisión del usuario: el header sigue en diseño).

**Alternativas evaluadas:**
1. Transcribir las escalas al paquete de marca (elegida) — una sola casa; `Groasis/AGENTS.md` exige hogar único por información.
2. Un documento aparte de "shape & depth" — descartada: parte una sola casa en dos.
3. Dejar la identidad como está y seguir decidiendo por componente — es exactamente lo que YA pasaba y produjo los cinco valores fuera de escala de arriba.

**Alcance:** la deck no cambió en color, tipografía ni layout. Sólo radio, elevación y el botón del login/modal. Lo demás sigue pendiente de M3+.

---

## Decisión: La silueta se mide sin transform; la sombra la lleva el panel (2026-10-05)

**Qué se decidió:** cuatro correcciones sobre la zona pestaña+panel, todas con la causa
medida en navegador (no supuestas). El detalle del diagnóstico y el plan están en
`drafts.md` §9; acá queda la decisión y por qué.

1. **La caja que se mide no lleva transform.** El reveal del scroll (`opacity` + `y: 8`)
   pasó a un hijo interno (`.site-header__quick-inner`). Antes la llevaba la caja que
   `applyShape()` mide con `getBoundingClientRect()`, que **incluye** el transform: la
   silueta quedaba dibujada 8px más abajo de donde estaba el texto, y como el
   `ResizeObserver` no se dispara con transforms, no se recomponía sola. Al hacer click
   se volvía a medir y la pestaña saltaba. **Causa raíz de dos síntomas del usuario.**
2. **La forma se apaga con la banda.** Su `opacity` se escribe en el handler de scroll,
   en el mismo canal que `morph`. Antes sólo se ocultaba el contenido, así que sobre la
   foto del hero quedaba una barra blanca vacía.
3. **El panel se cierra solo al volver a la zona hero**, con umbral `morph < 0.15`. Se usa
   `morph` —la misma señal que mueve el reveal— y no `scrollY`, así que no es una regla
   nueva ni depende del alto de la pantalla. Además tapaba 8px de la pestaña al bajar.
4. **La sombra la lleva el panel, no la silueta** (decisión del usuario entre tres
   opciones: sombra del panel / agrandar la silueta / sin sombra).

**Por qué la sombra va en el panel y no en la silueta:** `clip-path` recorta el
`box-shadow` del propio elemento, así que un overlay que se revela con `clip-path` tendría
la sombraCortada durante el gesto y saltaría al quitar el clip. Y al revés —dejar la sombra
en una forma decorativa que no se recorta junto con la superficie— es peor: la sombra
sobrevive a la superficie y queda colgando cuando ésta se cierra (la banda gris que
reportó el usuario). Estructura final: `.site-header__panel` es la caja de alto completo,
sin fondo ni clip, y lleva la sombra en un `::after` con `filter: blur()` **fuera** del
elemento clipado; el blanco, el borde y el `clip-path` del reveal viven en
`.site-header__panel-inner`. Ver `DESIGN.md` §10.

**Radio de la pestaña: 12px → 8px.** Corrige una decisión de la sesión del 2026-10-05 (ver
§Shape de `DESIGN.md`): 12px era el radio de las *cards* del port, pero el precedente
literal de este gesto —el papel del accordion expandido— usa el base 8px, y 12 era el único
radio distinto en toda la banda. **La pestaña tampoco puede ser pastilla:** es una
superficie, no un control, y una pastilla tiene dos tapas —tapar arriba y abrir abajo es una
forma que se contradice.

**Ripple:** el wrap se recorta con `border-radius` heredado de la barra (8px 8px 0 0). El
`border-radius: inherit` del port ya estaba; lo que faltaba era que la barra declarara radio,
así que la tinta se recortaba contra un rectángulo y entraba en las esquinas de la pestaña.

**Consecuencias:** el texto de la pestaña deja de moverse 8px al hacer scroll (efecto
colateral del 1, aceptado). Además `motion.svg` resultó inservible para la opacidad de la
silueta —`motion` no actualiza el `opacity` de un elemento SVG y queda clavado en el valor
inicial—, así que se escribe por DOM.

**Verificación:** `type-check`, `lint`, 94 tests, `build`. En navegador a 1440, 768 y 390:
`d` idéntica antes y después del scroll, opacidad 0 en hero y 1 en banda sólida, wrap del
ripple 8px 8px 0 0, panel cierra solo al subir, uniones limpias a 8×, sombra con caída
suave desde el borde, sin scroll horizontal, y reveal instantáneo con
`prefers-reduced-motion`.

---

## Decisión: el morph de la silueta interpola UNA sola cantidad (2026-10-05)

**Qué se decidió:** en el arco de la boca, `ry` y `yJoin` son **constantes** (`FLARE_Y` y
`yPanel - FLARE_Y`). La única magnitud que el navegador interpola es `rx`, el ancho de la
boca. La geometría pasó a `src/lib/header-silhouette.ts` con 13 tests que afirma el
invariante sobre el `d` real.

**Por qué:** el usuario reportó "un círculo metido en el costado". La causa es una regla de
SVG: **si los radios de un arco no alcanzan para cerrar su cuerda, el navegador los escala
por su cuenta.** Con `yJoin` fijo y `ry` interpolando 0→`FLARE_Y`, para todo `t < 0.5` el
radio quedaba más chico que la mitad de la cuerda y el renderer corregía. Medido, el ancho
que pintaba daba `0 → 25.5 → 28.2 → 32.5 → 35.6 → 34.3 → 34.9 → 39.8 → 44` para
`t = 0…1`: subía, se achicaba y volvía a crecer. No era una interpolación, era un bulto.

**Por qué "una sola cantidad" y no "atar `yJoin` a `ry`":** atar `yJoin` a `ry` también
funciona (la cuerda escala con el radio), pero deja **dos** números que el navegador
interpola por separado, y la condición `ry >= cuerda/2` queda satisfied sólo por casualidad
aritmética. Con los dos fijos, la cuerda no cambia nunca y el radio la alcanza holgadamente
para todo `t`: no hay nada que el renderer pueda corregir. **Menos piezas, menos formas de
romperlo.**

**Consecuencias:**
- Las formas final (abierta) y cerrada **no cambian**: `rx = 0` es un arco degenerado, que SVG
  dibuja como línea recta. Medido con el código final: el ancho renderizado es exactamente
  `rx` en los nueve pasos muestreados, y monótono.
- **El bug era invisible a los tipos, al lint y a los tests.** Y no es testeable desde los
  dos estados: la función es correcta en `t=0` y en `t=1` y está mal en el medio, porque el
  problema es la interpolación, no los extremos. El primer guard que escribí calculaba el
  invariante en vez de leerlo del `d`, y pasó las tres regresiones. El que quedó lo afirma
  sobre la salida real y **se verificó rompiendo el bug a propósito**.
- Movió la geometría fuera del componente (`code-quality.md` §7: la lógica de `lib/` va con
  su test).

**Regla general que deja:** cuando una forma SVG interpola, la cantidad de números que
dependen unos de otros tiene que ser **una**. Si dos números tienen que mantener una
relación en todo el morph, no pueden ser ambos interpolados.

---

## Decisión: la sombra del header es una sola y se mueve con el panel (2026-10-05)

**Qué se decidió:** la sombra del header es **un único elemento**, `.site-header::after`, que
marca el borde inferior de la banda cuando está cerrado y **baja hasta el borde inferior del
panel** cuando está abierto. `SiteHeader` publica `--panel-h` al montar el panel y lo vuelve a
0 al cerrar; el CSS transiciona el `top`. La banda perdió su `border-bottom: 1px`: la
sombra lo sustituye.

**Por qué no un crossfade entre dos sombras** (una en la banda y otra en el panel): dos
sombras inevitably desincronizan en el instante del cambio y se leen como dos objetos. Una
sombra que **viaja** mantiene la lectura de "una sola superficie" que sostiene toda la
decisión de la silueta. Y es lo que pidió el usuario: "un sombreado al header que se va a
mover cuando se abra el panel".

**Consecuencias:** la sombra quedó fuera del elemento con `clip-path` (va en el header, el
recorte del reveal está en `.site-header__panel-inner`), así que no se corta durante el
gesto. `SHAPE_OVERLAP` sigue sirviendo para que la unión no se abra durante el morph.
Verificado en 390 / 768 / 1440 px: `sombra top = borde del panel − 14` en los tres.

**También corregido:** el JS animaba el `clip-path` del panel (`outer`) mientras el CSS lo
tenía en el `panel-inner` — dos recortes. Con eso la sombra quedaba dentro del elemento
clipado y saltaba al terminar el gesto. Segundo ref (`panelClipRef`) apuntando al inner.

**Sombras que sólo caen (2026-10-05, segundo pase).** El rect de la sombra arrancaba 14px
**antes** del borde para meter la densidad en el borde, y como el `::after` se pinta por
encima del fondo del propio header, eso pintaba un degradado sobre los últimos 14px de la
banda: **una sombra interior**. Una sombra proyectada cae hacia abajo — nada del rect puede
quedar arriba del borde. El rect arranca justo en el borde y, para que igual se lea como
sombra y no como franja, la caída es más larga y suave (`18%` / `blur(14px)` / 28px de alto).
Queda escrito en `DESIGN.md` §10 como regla.

**Alto de la pestaña derivado del botón (2026-10-05).** La pestaña usa
`--tab-top: calc((100% - var(--btn-h)) / 2)` y `height: calc(100% - var(--tab-top))`: como
el login está centrado en la fila, su borde superior está a `(100% - btn-h)/2` del techo, y
la pestaña va de ahí hasta abajo de la fila. Los bordes superiores alinean **por construcción**,
no por número. `--btn-h` tiene que bajar a 30px en mobile junto con el login — medido: si no,
la pestaña se alinea contra una posición que ya no existe (3px de desvío).

**Panel a ancho completo (2026-10-05).** El `max-width: 1280px` del inner se sacó (decisión
del usuario). Efecto colateral útil: **destapó el campo `Servicios`**, que con el contenido
capado caía fuera de la grilla y no se veía. Consecuencia a decidir: el contenido del panel
arranca en `x=16` y la fila del header en `x=80`, así que **ya no alinean**; la alternativa es
devolver el cap de 1280 y que el panel se aligne con la fila de arriba.

---

## Decisión: una sombra va por debajo de lo que la proyecta — y eso exige capas (2026-10-05)

**Qué se decidió:** la banda del header se pinta en su propia capa, `.site-header::before`
(z 41), y la sombra queda en `.site-header::after` (z 40). El header no lleva fondo propio.

**Por qué es estructural y no un ajuste:** aunque el rect de la sombra arranque exactamente en
el borde, **`filter: blur()` sangra hacia arriba por diseño** — y un hijo, aunque sea un pseudo,
**nunca** se pinta por debajo del fondo de su padre. No hay valor de `top`, `blur` ni `z-index`
de hijo que arregle eso. La única forma de garantizarlo es darle su propia capa a la
superficie. Verificado: `backgroundColor` del header `transparent`, banda z41 > sombra z40, y el
sangrado cae debajo de la banda.

**Bug encontrado al verificar lo anterior:** con la opacidad de la banda en el `style` del
`motion.header`, **`motion` no actualiza custom properties después del primer render** — las
escribe una vez y quedan clavadas. Con `prefers-reduced-motion` la banda quedaba invisible
(`is-solid` puesto, `--band-a` en `0`). Ahora `--band-a` se escribe por DOM en el handler de
scroll, igual que la opacidad de la silueta.

**Perfil:** replica la geometría de `--elev-float` (port `customShadows-z8` — la que el port usa
para lo que flota: FAB, toast, barra sticky, accordion expandido): pico a ~10px del borde,
apagado a ~28px. Vive como `--shadow-soft-*` y no como `--elev-float` porque aquél lleva
`box-shadow` con offset y acá hace falta un rect difuminado (§10). `18%` / `blur(14px)` / 18px de
alto.

---

## Decisión: el feedback de un control arranca en el primer frame (2026-10-05)

**Qué se decidió:** el feedback de un control —rotación de un ícono, check, toggle, ripple— usa
`--feedback-dur` (200ms) y `--ease-feedback` (el `--transition-easing-easeOut` del port). Los
movimientos simétricos de contenedor pueden seguir con `easeInOut`.

**Por qué, medido:** el usuario reportó que el botón de filtros "esperaba a que el desplegable
subiera para girarlo". **No había delay**: icono y clip arrancan en el mismo frame (t=94ms). Lo
que pasaba era la curva — con `transform 225ms ease-in-out`, a los 105ms el icono había girado
**18.2° de 180°**: el primer frame es imperceptible y se lee como vacilación. Con `easeOut`, a
los 110ms ya va **79.5°**. El icono termina antes que el panel (277ms vs 370ms), que es lo
correcto: el feedback precede al contenedor, no lo espera.

**Las dos cosas que no son "esperar":**
1. **No condicionar el feedback de un control a una animación de layout.** Nunca. Arrancan
   juntos; si las duraciones difieren, el control simplemente termina primero.
2. **`ease-in-out` en feedback es el culpable habitual**, no un offset de tiempo. Ante un
   "parece que espera", sospechar la curva antes de agregar un delay.

**Alcance:** aplicado al sort del header y a `.rotate-icon` (flechas de los desplegables del
panel), que tenían el mismo `ease-in-out`. Los tokens viven en `.site-header__row`; la regla,
en `DESIGN.md` §11, para que sea replicable.

---

## Decisión: la pestaña es superficie, no control — y el feedback es del port (2026-10-05)

**Qué se decidió (usuario):** el fondo de la pestaña **no abre ni cierra el panel**. Sólo el
botón sort lo hace. Y se quita la tinta que se generaba sobre el fondo.

**Por qué la tinta:** era un ripple propio (`useBarRipple`), no el del port: un segundo
comportamiento de feedback con su propio DOM, su propio ciclo de vida y su propio recorte de
radio. El port ya define cómo se siente el feedback de un control; duplicarlo en una
superficie produce exactamente la clase de detalle que después hay que defender. Los botones
dentro de la barra (chips y sort) **conservan** su ripple del port, que sí es el estándar.

**Efectos secundarios que había que limpiar (no opcionales):**
- El `onClick` estaba en un `div` sin rol ni teclado: era un problema de accesibilidad
  independiente del pedido. Al sacar el handler, la caja es superficie y listo.
- `cursor: pointer` prometía una acción que ya no existe → `auto`.
- `useBarRipple` quedó huérfano y se eliminó de `Ripple.tsx`.
- `border-radius` y `z-index: 1` de la barra existían solo para recortar la tinta; el radio se
  queda (es el token de la pestaña) pero el `z-index` y sus comentarios ya no.

**Regla reutilizable candidata** (pendiente de confirmación del usuario para `DESIGN.md`): el
feedback de tinta es **de los controles, del port, y no se replica en superficies**. Si algo no
es un control, no lleva ripple.

---

## Decisión: "¿montado?" y "¿desplegado?" son dos estados distintos (2026-10-05)

**Qué se resolvió:** el ícono del sort, su `aria-expanded` y su etiqueta se gobiernan por
`expanded` ("¿desplegado?"), **no** por `panelOpen` ("¿está montado el panel?").

**El bug que lo destapó:** al cerrar, `panelOpen` sigue en `true` los 300ms que dura
el pliegue — se desarma en el `setTimeout` de fin de gesto. El ícono leía `panelOpen`, así que
**no rotaba hasta que el accordion ya había terminado**: la espera exacta que reportó el
usuario. En la apertura no se notaba porque ahí `panelOpen` cambia de inmediato; por eso la
ronda anterior lo arregló sin tocar el cierre y el cierre quedó con el mismo error.

`expanded` ya existía para el `d` de la silueta (el morph de cierre necesita seguir vivo con el
panel montado). Pasarlo a gobernar también el ícono no inventó un estado: **reconcilió dos que
ya discrepaban.** Antes la forma se plegaba mientras el ícono seguía apuntando arriba.

**Medido (latencia desde `pointerdown`):** primer cambio visible **49ms**, yendo **132° de
180°**; 0° a los **216ms**. El ícono termina **antes** de que el panel se desmonte (300ms).

**Regla reutilizable candidata** (pendiente de confirmación): *el estado que se muestra es el de
la intención, no el del montaje.* Un `aria-expanded` que tarda 300ms en bajarse le miente a un
lector de pantalla; y un indicador que espera al contenedor a cerrarse se lee como bloqueo.

---

## Decisión: la primitiva de overlay es dueña de su geometría (2026-10-05)

**Qué se decidió:** el CSS del producto **no** pone `position`, `inset`, `width` ni `height` en
los positioners de `@base-ui/react`. Se conserva sólo la piel (color, radio, sombra, tipografía) y
lo que la primitiva no escribe (el `z-index`). Y **el popup queda en flujo**, no en `absolute`.

**Por qué, medido.** Los dos wrappers de overlay estaban mal y rompían cosas distintas:

- **`Dialog`**: el port define tres clases —`dialog-backdrop`, `dialog-container`,
  `dialog-paper`— y sólo se renderizaba backdrop + paper. El `dialog-container` es el que
  centra (`position: fixed; inset: 0; display: flex; align-items: center`). Sin él, el paper
  queda en flujo normal al final del `<body>` y **el modal aparecía abajo de la página**. También
  le daba al paper la altura de referencia de su `max-height`.
- **`Menu`**: el positioner llevaba `position: fixed; inset: 0` y el popup `position: absolute`.
  Tres fallos encadenados, todos medidos:
  1. Con `inset: 0` el popup abría en la **esquina** (x=5), a 1300px del avatar.
  2. Con el positioner a `0×0`, los `max-width/max-height: calc(100% - …)` del paper se
     resolvían contra 0, daban negativos y **colapsaban el popup a 16×16**: los items quedaban
     sin ancho y **sin click** — "Cerrar sesión" no cerraba la sesión.
  3. Con el popup en `absolute` (fuera de flujo) el positioner queda vacío, así que la primitiva
     **no puede medirlo para alinear**: `align="end"` no hacía nada y el menú se salía de la
     ventana por la derecha.

  La causa de fondo del 3 es la misma del 2: **el popup en flujo es lo que permite al positioner
  medirlo.** Con el paper en `relative`, el positioner lo envuelve (134×124) y la alineación y la
  anti-colisión de la primitiva funcionan solas.

**Las dos reglas:**
1. **El positioner es de la primitiva.** Su geometría (posición, tamaño, alineación,
   anti-colisión) no se toca desde el CSS del producto: se pelea con la aritmética interna y
   siempre se pierde.
2. **El popup queda en flujo** (`position: relative`), nunca `absolute`. Es lo que permite que el
   positioner lo mida. Y los límites de tamaño van contra el **viewport** (`vw`/`vh`), nunca en
   `%`: un `calc(100% - 32px)` sobre un ancestro que shrink-wrap al popup se auto-referencia.

**Corolario:** el `z-index` sí es nuestro (la primitiva no lo escribe), y es lo único que
corresponde a esta capa del CSS.

---

## Decisión: el login sin stepper, y el modal sin título visible (2026-10-05)

**Qué se decidió (usuario):** el modal de auth **no muestra título**, **no lleva stepper**, y
agrega una **X** de cierre. Los botones sociales van `soft` con el logo a color.

**Por qué el stepper era un problema de concepto, no de estilo.** El modal tenía **una**
estructura de 3 pasos (`Cuenta → Tus datos → Listo`) para **dos** recorridos:

| | Recorrido | Pasos que usa |
|---|---|---|
| Login | Cuenta → ~~Tus datos~~ → Listo | **1 de 3** |
| Registro | Cuenta → Tus datos → Listo | 3 de 3 |

Tres fallas encadenadas: anunciaba 3 pasos para algo que se resuelve en uno; **contaba "Listo"
como paso**, y una confirmación no es un paso; y el login **se saltaba el 2**, así que el
indicador describía un recorrido que el usuario no estaba haciendo. Con dos pantallas, el
progreso lo dicen el contenido y el botón "Volver".

**El estado pasó a ser `AuthView`, no un índice de paso.** Entrar y registrarse **no comparten
recorrido** —el login nunca pide los 4 datos—, así que son tareas distintas y cada una tiene su
propio nombre accesible. Eso arregla además un bug: el título era `title="Entrar a Groasis"`
**hardcodeado** y no cambiaba nunca, así que decía "Entrar" mientras el usuario creaba la cuenta.

**Título oculto ≠ título ausente.** El dialog necesita nombre para el lector de pantalla
(`aria-labelledby`); `hideTitle` lo saca de la vista pero lo deja en la capa de accesibilidad,
y **cambia con la vista**. La X y el padding son la contrapartida: al ocultar el título se pierde
el `padding: 24px` que daba el paper, así que el contenido lo recupera (48px = la X + su `top` +
aire), y la X es la única salida visible porque en mobile no hay `Esc`.

**Copy:** `Continuar` → **`Entrar`**. "Continuar" promete un paso siguiente que en el login no
existe; era el eco del stepper fantasma.

**Orden (decisión del usuario, tomado como referencia de la industria):** credenciales → acción
principal **a todo el ancho** → divider → OAuth **apiladas a todo el ancho, logo a la izquierda**
→ enlace a registro al pie, separado por una línea. Se descartó la idea de poner Google, Facebook
y "Crear cuenta" en una fila de tres: **no son el mismo tipo de acción** —las dos primeras te
identifican, la tercera te compromete—, y en fila de iguales se leen como equivalentes.

**El color de marca va en el logo, no en el botón.** Los logos vienen a color del port
(`632-social-icons`: Google a 4 colores, Facebook `#1877F2`) y el botón es **`outlined` neutro**
(sin fondo, borde `grey/48%`). Se evaluó teñir el fondo con el tono del proveedor y **no convence**
—duplicaba el color y le disputaba el peso al CTA ámbar, que tiene que seguir siendo lo único
saturado de la vista—, así que el botón queda neutro y el logo hace todo el trabajo de
reconocimiento. El set monocromo del port (`642-social-icons-set`) queda descartado justamente
por esto: con logo monocromo el botón sería un óvalo neutro indistinguible de otro, y ahí sí
habría que mudarle el color al fondo.

**El divider dice sólo "o".** Los botones de abajo ya dicen "Continuar con…", así que
"o continuá con" repetía la misma palabra dos veces y, además, el texto largo apretaba las
líneas del divider contra los bordes.

**Links dentro de un texto: convención del port (asset 701, breadcrumbs).** Un link embebido en
una frase **hereda el color del texto y no se subraya; el subrayado aparece al hover**
(`.breadcrumb-link { color: inherit; text-decoration: none }` + `:hover { text-decoration: underline }`).
Estaban en salvia y siempre subrayados, que es lo contrario de la convención — y con dos enlaces
de salvia el pie competía con el CTA en vez de acompañarlo. El foco no se pierde: lo aporta el
**ripple pulsante** del port (`is-pulsate` al `focus`), no un outline.

**El aire del cierre lo aporta el contenido, no el dialog.** El `.dialog-content` sólo trae el
padding lateral (24px); normalmente el cierre lo cierra `.dialog-actions`. El modal de auth no
tiene botonera —la X va arriba y el CTA vive dentro del contenido—, así que el contenido suma su
`padding-bottom: 24px`. Sin eso el último renglón quedaba pegado al borde. Mismo 24px del lateral
para que el bloque se lea parejo.

**"Olvidé mi contraseña": DISEÑADO, NO IMPLEMENTADO** (decisión del usuario). No hay proveedor de
email instalado, `AUTH_RESEND_KEY` está comentado en `.env` y no existe la acción
`forgotPassword`; el modelo `VerificationToken` está sin usar. La vista está designed y el aviso
es explícito ("todavía no está disponible") en vez de fingir que se envió un correo — un link
ausente es honesto, uno roto no.

**La sesión se refleja al entrar, no al cerrar.** El refresh del server ocurre en `onSuccess`, no
en `close`. Antes el header se quedaba stale durante toda la vista de "Listo": se veía que la
cuenta se había creado y el header decía que no, que se lee como un fallo. El modal es estado de
cliente, así que refrescar no lo cierra ni lo interrumpe — el avatar queda listo detrás y el cierre
sólo confirma. El `refresh` de `close()` se conserva: es el camino de cerrar sin haber iniciado
sesión, y no cuesta nada.

### El login: dos pasos, y el fallo nunca saca del modal (2026-10-05)

**Qué se decidió:** el login por email se intenta **en modo modal** (con `redirect: false`) y,
sólo si la sesión **de verdad** quedó, se repite **por el path del redirect** (el único que
escribe la cookie siempre). Un fallo se muestra en el modal y **no navega**.

**Por qué dos pasos.** `next-auth@5.0.0-beta.32` es inconsistente según el modo:

| Modo | Login OK | Login fallido |
|---|---|---|
| `redirect: false` | a veces **sin `Set-Cookie`**; a veces **`TypeError`** en `new URL(data.url)` con `data.url = null` — having éxito y rechazar | se queda en el modal ✓ |
| redirect (default) | `302` + `Set-Cookie`, siempre ✓ | **navega a `/api/auth/error`** (inglés, sin modal): el usuario pierde el formulario ✗ |

Ninguno de los dos modos sirve solo. El de modal da buenos errores pero no garantiza la cookie;
el de redirect garantiza la cookie pero **destruye el formulario al fallar**. Encadenados se
cubren los tres casos: éxito con `ok`, éxito que launchó `TypeError` (la sesión existe) y
fracaso real (no hay sesión).

**Dos trampas de `signIn` que hay que conocer:**

1. **`res.ok` es el status HTTP, no "entró bien".** El server responde `200` también cuando el
   login falla: el error viaja en el body y `res.url` queda `null`. El discriminante real es
   **`res.error`**.
2. **`/api/auth/session` devuelve `null`, no `{}`, sin sesión.** Acceder a `.user` sobre ese
   `null` revienta con `TypeError` y el `catch` genérico muestra "No se pudo entrar" en vez de
   "Email o contraseña incorrectos" — otro mensaje falso.

**El precio:** en el login correcto se hacen **dos** requests (el primero en modo modal, el
segundo el que deja la cookie). Es el precio de que el login sea correcto en los dos sentidos:
nunca entra sin cookie y nunca pierde el formulario.

---

## Decisión: el desplegable de perfil es un Popover, no un Menu (2026-10-05)

**Qué se decidió:** las opciones de cuenta (*Mis reservas / Mi cuenta / Cerrar sesión*) se muestran
con el **Popover del port (asset 714, variante "icon")**, con su flecha, en lugar del `Menu`.

**Por qué:** el pedido fue usar el efecto y la viñeta del popover tal cual para las opciones
desplegables. `side=bottom` + `align=end` es la posición `top-*` del asset: el popover queda debajo
del avatar y pegado a su borde derecho (medido: `popover right = 1344 = avatar right`).

**Cómo:** el `Popover` acepta ahora **trigger propio** (`BasePopover.Trigger`), que es lo correcto
para un desplegable — el ancla y el trigger son el mismo elemento. El modo `anchor` queda para el
caso en que el ancla ya es trigger de otro overlay, que fue para lo que se inventó.

**Accesibilidad:** los items llevan `role="menuitem"` y la lista `role="menu"`, y los dos
pendientes van `disabled` + `aria-disabled`. Se pierde el *roving focus* con flechas que daba el
`Menu` de la primitiva (el popover no lo trae); `Tab`, `Esc` y el cierre por click afuera sí
funcionan. Aceptado: con una acción viva ("Cerrar sesión") alcanza, y `role="menu"` sigue siendo
correcto.

**Bug al portarlo:** el popover salió **sin fondo**. Los wrappers del port resuelven sus tokens
resolviendo `--palette-*` **en la raíz del componente** (`.menu-popover`, `.dialog-paper`,
`.slider`… están en esa lista). `.popover-root` no estaba, así que `--palette-background-paper`
quedaba indefinido y el `background-color` no resolvía. Sumado al token list.

**Pendiente de decidir:** `src/components/ui/Menu.tsx` quedó **sin uso** (y con él
`.menu-popover` / `.menu-paper`). No se borró: es una primitiva del port y eliminar una primitiva
no es necesario para esta tarea. Queda a criterio del usuario.

---

## Decisión: el registro es UNA pantalla con revelado progresivo (2026-10-05)

**Qué se decidió:** el alta pide correo y contraseña, y **el bloque "Tus datos" aparece recién
cuando esas dos quedan completas**. Sin navegación, sin stepper, sin vista aparte de perfil.
Indicador: dos renglones numerados (círculo + rótulo).

**Por qué no el stepper vertical 698,** que el usuario propuso como referencia: el *concepto* de
revelado progresivo es correcto y se conserva, pero la máquina no. En un dialog de 444px —y más a
390— una columna vertical con conector y etiquetas come altura **antes** de mostrar un campo; y
con dos secciones, el número no dice nada que el propio rótulo no diga. Es el mismo criterio por
el que se sacó el stepper del login.

**Por qué no dos pantallas:** la navegación obliga a decidir si el CTA de la primera pantalla
"continúa" o "crea", y obliga a un botón "Volver". Con revelado no hay ningún paso: se escribe
correo y contraseña, el bloque aparece abajo, se completa y se crea.

**Orden de campos:** Correo → Contraseña → Nombre → Apellido → Edad → Género. Identidad y
credenciales primero (el email *es* el identificador de acceso, y va pegado a su credencial);
**los demográficos al final**, que es lo estándar y además son lo más sensible y lo que menos
entiende el usuario.

**Copy de la segunda sección:** *"Son los datos que necesita el profesional para saber con quién
reserva"* — el por qué de los 4 datos, que antes no estaba en ningún lado y es lo que hace que la
pregunta tenga sentido.
---

## Decisión: `drop-shadow()` sólo acepta tres longitudes (2026-10-05)

**Qué se decidió:** toda sombra de forma no rectangular (silueta SVG, `clip-path`, etc.) usa un token de **tres longitudes** — `--elev-float` (`0 8px 16px`). Los tokens con spread negativo (`--elev-menu`, `--elev-dropdown`, `--elev-dialog`) son **sólo para cajas**.

**Por qué:** el filtro `drop-shadow()` de Blink acepta offset-x, offset-y y blur, y **nada más**. Un cuarto valor —el spread— invalida la declaración entera y la sombra desaparece **en silencio**: `getComputedStyle().filter` devuelve `none` y no hay error en consola. Y el cuarto valor no tiene que ser un spread con signo: **un `0` explícito también lo mata**. Es decir, `box-shadow: 0 8px 16px 0 X` funciona;llevado a `drop-shadow(0 8px 16px 0 X)` no se ve nada.

**Cómo se encontró:** al pasar la sombra de la silueta de `drop-shadow(0 14px 28px /20%)` (sin spread, andaba) a un token con spread, el `filter` computado volvió `none`. La regla CSS era válida, el selector matcheaba, `:has()` matcheaba — y no había sombra. Se ordenaron las hipótesis equivocadas (transición del `d`, especificidad, `:has()`) antes de medir la propiedad directamente.

**Consecuencia:** `--elev-float` se guarda **sin el `0` de spread**, aunque `box-shadow` lo aceptaría. Es la única forma de que el mismo token sirva para las dos propiedades. El hecho queda escrito en `DESIGN.md` §10 y en el comentario del CSS, porque es el tipo de detalle que se vuelve a romper.

---

## Decisión: Dependencia `@base-ui/react` reservada (2026-09-22)

**Qué se decidió:** mantener `@base-ui/react` (^1.7.0) instalada como dependencia reservada para M2+ (primitives accesibles: menú, dialog, switch, slider). Documentar en `package.json` o comentario que está reservada. **Desinstalar `tailwind-merge`** (dependencia muerta comprobada, sin usos).

**Por qué:** `@base-ui/react` es el stack declarado para primitives accesibles (`decisions.md` § Stack). Instalarlo ahora es coherente con la arquitectura; se usará en M2+ (header, popup, filtros). `tailwind-merge` ya no se importa en ningún lado (`cn` de `src/lib/utils.ts` volvió a clsx puro).

**Consecuencias:**
- `@base-ui/react` queda en `package.json` con comentario de reserva.
- `tailwind-merge` se desinstala (`npm uninstall`).
- `motion`, `react-day-picker`, `date-fns` se mantienen reservadas para M2/M5 (no tocar).
- **Tarea para Developer:** desinstalar `tailwind-merge`, documentar reserva de `@base-ui/react`.

---

## Decisión: Login como modal con steppers (2026-09-21)

> **SUPERADO en parte (2026-10-05): el modal sigue siendo la decisión, pero SIN stepper.**
> Ver "Login sin stepper" más abajo. Se conserva el texto original como registro de
> por qué se eligió modal en lugar de página.

**Qué se decidió:** el login/registro se presenta como **modal** dentro del popup de reserva
(o desde el header), usando los steppers del showcase
(`showcase-port/pages/navigation/stepper.html`, export vía Skill `groasis-assets`). Resuelve
el pendiente #3 de `screens.md`.

**Por qué:** mantiene la regla UX "sin modal-sobre-modal" (el popup cambia a estado auth
en el mismo overlay, conservando filtros y elecciones con URL + localStorage) y evita
recrear la página de login que se borró en el reset UI. El stepper guía al usuario paso a
paso (email/datos → cuenta) sin navegar fuera de la reserva.

**Alternativas descartadas:** página de login dedicada (navegación + pérdida de contexto del
popup); modal-sobre-modal (foco/a11y); redirect con pérdida de estado.

**Consecuencias:** los hilos de auth de Fase 0 (`src/lib/auth/`) se reutilizan tal cual; el
modal usa la misma validación Zod (`src/lib/validators/auth.ts`). No hay página `/login`
nueva por ahora.

---

## Decisión: Jerarquía del ámbar en la pantalla principal (2026-09-21)

**Qué se decidió:** la jerarquía del "único ámbar por vista" (DESIGN.md §1/§4) entre el CTA
del hero (`Descubrir`), `Reservar` de las cards y `Confirmar reserva` del popup la resuelve
**Frontend** vía la Skill `groasis-design` al maquetar cada hito. El criterio es: un solo
ámbar por zona de decisión; el resto en salvia secundario/ghost.

**Por qué:** es una decisión visual que depende de la composición real (qué acción domina
cada zona), no una directiva que pueda fijarse a priori sin verla.

**Consecuencias:** no es bloqueante; se define en M1 (hero), M3 (cards) y M5 (popup) sobre
el layout real, y si emerge un principio reutilizable se propone a `design.md` con
confirmación.

---

## Design System Forest Green + Terracota (2026-09-05) — SUPERSEDED

El 2026-09-05 se decidió reemplazar el dark mode genérico de ShadcnSpace por un sistema
Forest Green + Terracota extraído de `stitch_mainpage.html` (identidad propia, light mode
default, táctil, Material Symbols). Motivó: identidad de "cuidado personal", legibilidad
de datos y consistencia táctil.

**Supersesión (2026-09-20):** todo lo visual de esta decisión está obsoleto. La identidad
vigente (Salvia + Ámbar, DM Serif/Manrope/Inter) vive en `docs/design.md`; el procedimiento
en la Skill `groasis-design`. Se conserva acá solo el registro de que la decisión existió y
por qué. Detalle histórico en `docs/history/history-2026-09.md`. Lo que sobrevive de esta época es
únicamente el UX (`docs/screens.md`), no la piel.

---

## Decisión: Modelos free por agente + retiro de ui-curator (2026-10-09)

**Qué se decidió:** cada agente tiene modelo titular free y cadena de fallback
(plugin `opencode-model-fallback`, 2 fallbacks por agente): planner `step-5-preview-free`
→ muse → inkling-small; architect `muse-spark-1.3-contributor-free` → big-pickle →
inkling grande; frontend `space-bunny-free` → muse → gemma-4-31b; developer
`mimo-v2.6-flash-free` → muse → north-mini-code; reviewer `gemma-4-31b-it:free`
(temp 0.1) → inkling-small → nemotron-3-ultra-free; workflow-architect
`step-5-preview-free` → muse. Se elimina el agente `ui-curator` (sin uso de la app
OpenDesign; su checklist no tiene consumidor): el paquete `design-system/groasis/`
pasa a Frontend, los precedentes (`MAPPINGS.md`) los consulta la Skill
`groasis-design`, y la identidad vigente sigue en `design.md`.

**Por qué:** relevamiento de benchmarks oficiales + uso real en opencode +
opiniones de comunidad (retención, rate-limits, timeouts). Reglas que emergen:
mismo cerebro ≠ mismo servicio (el tier free capa esfuerzo y confiabilidad);
Space Bunny genera pero no audita (Bug Finding 4.6/20); Big Pickle es obrero
generoso, no oráculo (escalar tras 2 fallos); nada sensible por Big Pickle
(entrena con tus datos).

**Consecuencias:** `model` vive en el frontmatter de cada `.md` (fuente única);
`opencode.json` agrega solo `fallback_models`, `temperature` de reviewer y el
plugin. Step 5 free vence ~15/10: si cae, planner y workflow-architect absorben a
muse sin cambios. `compaction.keep.tokens` en 12000 (más contexto reciente
conservado).

---

## Decisión: Modelos free por agente — actualización 2026-10-15

**Qué se decidió:** replanteo de titulares y fallbacks tras caída confirmada de
`step-5-preview-free` (invocación real falló) y entrada de 3 modelos nuevos en el
registro Zen/OpenRouter (`deepseek-v4.1-flash-free`, `nemotron-3.5-super-vl-free`,
`cat-jam-free`, más `inkling:free` e `inkling-small:free` en OpenRouter):

| Agente | Titular | Fallback 1 | Motivo |
|---|---|---|---|
| planner | `openrouter/thinkingmachines/inkling:free` | `opencode/muse-spark-1.3-contributor-free` | HLE-tools 46.0 (razona con herramientas), 1M ctx, pesos abiertos Apache 2.0; DeepSeek descartado (consenso: mal planificador) |
| architect | `opencode/muse-spark-1.3-contributor-free` | `opencode/deepseek-v4.1-flash-free` | Mejor generalista free (AA 62, MRCR 98.5); salida DeepSeek por grounding de implementabilidad |
| developer | `opencode/deepseek-v4.1-flash-free` | `opencode/mimo-v2.6-flash-free` | TB2.1 90.6, DeepSWE 74.2, **zero-retention**; MiMo baja a suplente |
| frontend | `opencode/space-bunny-free` | `openrouter/google/gemma-4-31b-it:free` | 524K out + visión + zero-retention; gemma por IFBench 91.5 (respeta tokens de diseño) |
| reviewer | `openrouter/thinkingmachines/inkling:free` | `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` | SWE-V 77.6 > Ultra 70.7; IFBench 79.8; salida 262K vs 64K del Ultra por OR; `temperature: 0.1` intacta |
| workflow-architect | `opencode/muse-spark-1.3-contributor-free` | `openrouter/thinkingmachines/inkling-small:free` | 1M ctx sobrado para docs/config; inkling-small más obediente (IFBench 89.2) que Ultra/Super VL para este rol liviano |

**Cambios fuera de tabla:**
- `settings.smallModel` pasa de `opencode/big-pickle` a `opencode/nemotron-3.5-lightning-free` (big-pickle es slot rotativo no-determinístico: cambió de GLM-4.6 → deepseek → ox-alpha según fecha).
- `nemotron-3.5-super-vl-free` entra como **reserva especializada de visión/documentos** (watchlist: DeepSWE 24.65 muy bajo e IFBench ~71 lo descartan como coder/reviewer titular; GPQA 89.5 y 1M ctx lo hacen apto para fallback de visión). No asignado a ningún rol hoy.
- `cat-jam-free`: sin benchmarks, no seleccionable. Se declara sin datos.

**Por qué:** DeepSeek V4.1 Flash es el mejor agéntico del pool (TB2.1 90.6, DeepSWE 74.2) y es el único free con zero-retention confirmado por docs oficiales de Zen. Inkling supera al Ultra como reviewer (SWE-V 77.6 vs 70.7, IFBench 79.8, 262K out). El consenso comunitario clasifica a DeepSeek como "ejecutor, no planificador" — por eso no va de planner ni reviewer titular.

**Consecuencias:** `model` sigue viviendo en el frontmatter de cada `.md` (fuente única); `opencode.json` declara `model` + `fallback_models` por agente para que el plugin de fallback resuelva. `compaction.keep.tokens` se mantiene en 12000. `temperature: 0.1` del reviewer se mantiene.

---

## Decisión: OAuth usuarios nuevos — paso de completado con cookie firmada (2026-10-10)

**Fecha:** 2026-10-10 (a pedido de Developer, hallazgo #14 del review ui-m0-m2)

### Qué se decidió

Patrón *additional signup step* para el primer login Google/Facebook: `callbacks.signIn` (en `src/lib/auth/index.ts`) intercepta **antes** de crear la cuenta y redirige a "Completá tu registro"; los pendientes (edad/género/apellido) viajan en cookie firmada `groasis_oauth_pending` (JWE, httpOnly, 10–15 min, single-use) y se mergean en un wrapper de `adapter.createUser`. `profile()` custom por provider mapea `family_name`/`last_name` → `surname`. Sin migración, sin tabla nueva, sin tocar `schema.dbml`; registro email+password y "Olvidé mi contraseña" (Fase 3) intactos. Detalle técnico en `architecture.md` §3.3/§5.6.

Matiza (no revierte) la decisión 2026-09-02 "OAuth los auto-completa": OAuth aporta nombre/email/imagen + apellido parcial vía `profile()` custom; **edad y género nunca vienen** y se piden en el paso de completado. La obligatoriedad de los 4 datos no cambia. Corrige además la nota de `drafts.md` §8: `events.createUser` corre **post-insert** y no sirve para este problema.

### Por qué se eligió

1. **Es el mecanismo nativo para este install** (`next-auth@5.0.0-beta.32` / `@auth/core@0.41.3`): `handleAuthorized` corre antes de `handleLoginOrRegister` y un string de retorno redirige saltando la creación. Sin hacks.
2. **El spread del adapter instalado lo permite:** `createUser: ({ id, ...data }) => p.user.create(...)` deja pasar el `surname` mapeado sin adapter custom.
3. **Respeta el invariante NOT NULL** sin debilitarlo para todos (lo que haría nullable + progressive profiling) y sin tabla/cleanup nuevos.
4. **Falla cerrado:** sin pendientes válidos no hay INSERT; el abandono expira solo sin filas huérfanas.

### Alternativas evaluadas y descartadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Tabla `pending_oauth_signup` | Escrituras pre-auth (abuso/spam), TTL + job de limpieza, migración y queries extra en el camino crítico, filas huérfanas. Solo se justificaría con auditoría, resume multi-device o payload > 4 KB — ninguno aplica. Complejidad prematura. |
| `events.createUser` con defaults | Corre **después** del INSERT (`handle-login.js`): no puede aportar los NOT NULL. |
| Campos nullable + progressive profiling | Requiere migración y debilita el invariante de los 4 obligatorios (stats de clientela) para resolver un borde de OAuth. |
| Pasar pendientes por query string | PII en URL (historial/logs); la cookie JWE httpOnly no la expone. |

### Consecuencias

- **Backend (Developer):** `signIn` con lookup `Account(provider, providerAccountId)` en `index.ts` (nunca en `config.ts` edge); `profile()` Google/Facebook con mapeo de apellido; wrapper `createUser` con merge (cookie manda) + borrado single-use; Server Actions `ingestOAuthTicket` / `completeOAuthPending` / `getOAuthPending` (Zod, subset de `registerSchema`, máquina `stage:'profile' → 'ready'`); `redirect` same-origin con preservación de `callbackUrl`; `allowDangerousEmailAccountLinking` sigue `false`.
- **Frontend:** el paso vive en el modal (sin página nueva): Edad + Género obligatorios + Apellido editable solo si vino vacío; pasos 1–2 precompletados con logo del proveedor; submit → Server Action → relanzar OAuth mismo provider; conservar filtros vía URL/`callbackUrl` de la cookie. Estados `oauth-loading` / `oauth-error` en la banda existente.
- **Seguridad:** JWE con `AUTH_SECRET`, sin tokens OAuth en la cookie ni en el ticket, `Secure` en prod, `SameSite=Lax`, validación Zod en lectura, single-use, `postMessage` solo same-origin.
- **Evolución:** si algún día hiciera falta auditoría/multi-device, se migra cookie → tabla sin cambiar el UX.

---

## Decisión: OAuth en popup con modal en cargando (2026-10-10, opción A)

**Fecha:** 2026-10-10 (decisión del usuario sobre `drafts.md` §10)

### Qué se decidió

El paso de completado vive en el modal de registro (no en `/completar-registro`): click OAuth → popup del proveedor + **modal en cargando** ("Conectando con Google…", todo deshabilitado) → el popup vuelve con ticket JWE a la ruta liviana `/oauth/finish` → cookie `stage:'profile'` → el modal reabre en el paso que falte → submit → rebote silencioso que crea el User → usuario adentro en la home. **Fallo o cancelación nunca dejan el modal colgado:** cierre manual → "Cancelaste, intentá de nuevo"; error de red/proveedor → "No se pudo conectar, probá de nuevo"; email en conflicto → "Ya existe una cuenta con ese email, iniciá sesión"; expiración → se reabre el form. Todo en la banda de error existente, volviendo al estado anterior (filtros intactos, nada creado). Si el popup es imposible (bloqueador, `res.url` nulo, móvil sin opener) → **fallback redirect** clásico con marcador `?oauth=pending`. Detalle en `architecture.md` §5.6.

> **Actualización (2026-10-16):** el copy de email en conflicto pasó a "Email ya registrado. Probá con el método original." Solo texto (`oauth-copy.ts`); el código del contrato (`existing-account`) no cambió.

### Por qué se eligió

1. La home no se descarga ni el modal se destruye: el usuario entiende qué pasa (estaba "conectando") en vez de aterrizar en otra pantalla sin explicación.
2. El cargando con mensajes cierra los 4 finales abiertos del flujo: éxito, fallo, cancelación y expiración — antes el cancelado quedaba en limbo.
3. El fallback preserva la robustez: popup donde se puede, redirect donde no. Los filtros sobreviven en ambos porque viven en la URL.

### Consecuencias

- `window.open` vacío va **antes** del `await signIn(..., { redirect: false })` (después pierde el gesto y el navegador lo bloquea).
- `/oauth/finish` es pública, sin tenant, sin auth; `proxy.ts` sin cambios.
- La extracción del stepper (`RegisterStepper` reutilizable, modo `solo-lo-que-falta`) sigue en paralelo y además resuelve review #21 en estructura.

## Decisión: la zona del Explorer es mapa a la izquierda + lista vertical (2026-10-21)

**Fecha:** 2026-10-21 (decisión del usuario, ronda M3)

### Qué se decidió

La zona Explorer se compone de **dos columnas en desktop (≥1024px): el mapa a la IZQUIERDA (46%) y la lista de cards a la derecha (54%)**. El mapa es **sticky** (alto de la ventana menos el header fijo, 64px) y la lista scrollea a su lado: el scroll es el de la página, no un scroll interno. La lista vive en una columna de **640px** anclada a la izquierda de su mitad (en pantallas anchas el sobrante va al mapa). La lista de cards es **vertical en todos los tamaños** (la card es horizontal: foto a la izquierda, contenido a la derecha).

Mientras el mapa no exista (M4), su columna es un **placeholder** con la geometría real (sticky + alto de ventana), para que la lista se mida contra la columna que le va a tocar.

### Por qué se eligió

1. **El mapa a la izquierda mantiene la coherencia con mobile**, donde el mapa va arriba y las cards abajo: en los dos tamaños el mapa es lo primero. Con el mapa a la derecha, el modelo mental se da vuelta entre breakpoints.
2. **La sincronía card↔pin se lee mejor**: el pin queda a la izquierda de la card que lo acompaña y el ojo va pin→card.
3. **La lista vertical deja ver más locales por pantalla** que el carrusel horizontal que figuraba antes en la tabla de responsive de `screens.md` — y una card horizontal no entra en un carrusel angosto.
4. El `id="explorer"` (ancla del CTA "Descubrir ↓" y de la acomodada hero→explorer) pasa a la **zona**, no a la lista: en mobile el destino es el mapa.

### Alternativas evaluadas

1. **Cards a la izquierda, mapa a la derecha** (la convención de Airbnb/Google Maps/Yelp): pone la superficie de conversión primero, pero rompe la continuidad con mobile y da la espalda a la decisión previa de "mapa protagonista" (`decisions.md` #3).
2. **Mapa como fondo full-bleed con las cards flotando encima** (estilo Airbnb): el mapa queda más protagonista, pero no encaja con la identidad de superficies claras ni con el header fijo; queda para M4 si el mapa real lo pide.
3. **Mapa en una columna de ancho fijo (px)** en vez de porcentaje: no acompaña al resize ni a los distintos anchos de pantalla.

### Consecuencias

- `ExplorerZone` es el componente de la zona (`components/organisms/explorer/`); el `id` vive ahí y el `Explorer` (la lista) queda presentacional.
- En M4 el placeholder se reemplaza por Leaflet + OSM y se le suma la sincronía hover card↔pin, que necesita **estado compartido entre las dos columnas**.
- **Pendiente (siguiente ronda):** la densidad de la card — la card actual mide ~199px de alto y la lista 2060px para 9 locales. Se ajusta después de esta ronda, con la columna ya measuring.
- `screens.md` §Bloque Explorer y su tabla de responsive quedan actualizados con esta composición.

## Decisión: la geometría sale de la referencia, la identidad es nuestra (2026-10-21)

**Fecha:** 2026-10-21 (decisiones del usuario, ronda de sistema de diseño)

### Qué se decidió

El Minimal UI Kit (Material UI 5) — el mismo sistema que porta `showcase-port` — pasa a ser la **referencia geométrica** del producto: de ahí salen, transcritos 1:1, los radios, la escalera de elevación, las líneas, las capas de estado y la anatomía de la card. La **identidad** (color, tipografía, palabras) sigue siendo de Groasis: nunca se toma el azul `#1877F2`, el violeta `#8E33FF` ni DM Sans/Barlow.

Sobre esa base:

1. **La card es una pieza**: radio **16** (`shape.borderRadius × 2`), **sin borde**, sombra de **dos capas** (contacto `0 0 2px 0 /20%` + halo `0 12px 24px -4px /12%`). La minicard, lo mismo en miniatura, con radio 12.
2. **La sombra = pieza; la línea = lo que vive dentro de un panel.** El input, el chip, el divisor y los controles del panel se separan con una **línea de alfa** (no con sombra).
3. **Las líneas son alfa de un neutro**, nunca un paso sólido: divisor 20%, superficie 16% (los valores de la referencia). Sobre blanco, `--line-hairline` da lo mismo que el `neutral-200` que se usaba antes; sobre salvia o ámbar, se adapta. El borde de los **controles** conserva el paso sólido del port (`neutral-400`): su peso está medido en el panel.
4. **La luz**: las cards proyectan **vertical** (son una hoja sobre la mesa); lo que flota (menú, popover, dialog) proyecta **lateral**, como en la referencia (dropdown `-20px`, dialog `-40px`).
5. **El ámbar de fondo con texto es siempre el 700** (`#B45F05`) con texto blanco (4.6:1), hover `#8F4A06`, presionado `#6B3808`. Los demás pasos quedan para acentos sin texto (estrellas 500, borde de la card destacada 600, badge 100). **Esto arregla un AA roto**: el CTA del hero era blanco sobre `#D97706` (3.2:1).
6. **La capa de estado es el color de texto de la superficie** (on-surface) al 8 / 16 / 24% (los alphas de la referencia; la base es nuestra). El mismo hover sirve en un chip salvia, uno ámbar o una fila neutra.
7. **Una sola retroalimentación por acción**: si el control tiene una animación propia, esa manda y el resto se apaga. El **ripple está siempre**. Los controles genéricos del port no se tocan.
8. **Los iconos no se dibujan ni son emojis**: Iconify `solar` primero, después los sets del port, después internet. Los que ya están, se quedan.

### Por qué se eligió

- El port y esta referencia son **el mismo sistema** (mismo `shape.borderRadius`, mismo `grey-500`, mismos `customShadows`): no había dos sistemas que conciliar, sino uno solo del que se estaba usando la mitad. Adoptar su geometría **evita el choque** en vez de crearlo.
- La card con sombra en dos capas (referencia) se lee como una hoja de papel: es la diferencia entre una lista de etiquetas pegadas y una lista de piezas. El radio 16 y el halo de 24px son los que la hacen legible.
- La línea en alfa es la misma línea sobre cualquier fondo, con el mismo valor: un paso sólido obligaba a elegir un color por superficie.
- El ámbar 700 con texto blanco además de gustar **cumple** AA donde el 600 no cumplía.
- La capa de estado con la base on-surface hace que el hover sea el mismo en toda la app, sin excepciones por componente.
- Una sola retroalimentación por acción: dos ideas en un hover (el barrido + el outline expandiéndose) competían entre sí y ninguna se leía.

### Consecuencias

- Tokens nuevos: `--elev-card`, `--elev-overlay` (el menú y el dropdown comparten valor), `--elev-dialog` con luz lateral, `--line-hairline`, `--line-surface`, `--on-surface-rgb`, `--state-hover/selected/focus`. El paquete (`design-system/groasis/tokens.css`) es el canónico y la app los replica en `globals.css`.
- El botón con barrido invierte el texto **con el mismo barrido** (un degradado `background-clip: text` que se mueve al mismo ritmo): con el texto blanco fijo, en reposo sería invisible sobre el botón blanco, y con un retardo habría un tramo ilegible.
- `DESIGN.md` gana §0 (fuentes), §12 (estados), §13 (retroalimentación) y §14 (iconografía); §5, §7, §9 y §10 quedan reescritos.
- **Pendiente (Ronda B):** el header — banda translúcida 80% con `blur(6px)`, elipse de sombra (inset 48px) que sigue la forma visible y hairline alfa en el borde inferior, conservando el morph M2.

## Decisión: la familia del ámbar es "naranja quemado" (tono 24°) (2026-10-21)

**Fecha:** 2026-10-21 (decisión del usuario, después de comparar en pantalla)

### Qué se decidió

El ámbar de la identidad **cambia de familia**: de la canela (tono 31°, `#B45F05`) a la **naranja quemada (tono 24°)**. Es una familia completa, no un hex: cada paso es el mismo tono con otra luz.

| Paso | Antes | Ahora | Uso |
| --- | --- | --- | --- |
| 500 | `#E58614` | `#F67B28` | estrellas de rating |
| 600 | `#D97706` | `#EF660A` | borde de la card destacada |
| **700** | `#B45F05` | **`#C45308`** | **botón primario** (texto blanco, 4.58:1) |
| 800 | `#8F4A06` | `#9A4106` | hover |
| 900 | `#6B3808` | `#743105` | presionado |
| 950 | `#452406` | `#5F2904` | sombra de legibilidad sobre el pincel |

Los pasos claros (50/100/200/300/400) se derivan del mismo tono. El **pincel del H1** pasa a ser **máscara con token** (`--amber-700`) en vez de un SVG con el hex congelado: así el pincel sigue al color de la identidad.

### Por qué se eligió

1. **El texto blanco obliga al ámbar a oscurecerse, y oscureciéndolo se volvía canela.** Con el 31° y esa saturación, el bloque se leía como madera. A 24° el mismo nivel de luz se ve **naranja**: es el único que sigue siendo una "chispa" (que es lo que la identidad dice del ámbar: *"one amber spark"*).
2. **La rampa queda en una sola familia de tono.** La anterior derivaba (el 500 era un naranja claro y el 700 ya era madera); la nueva es un tono con cinco luces, y por eso las estrellas, el borde de la card y el botón leen como el mismo color.
3. **Con la salvia funciona mejor**: el naranja cálido y el verde apagado son complementarios, y la salvia es lo bastante desaturada como para no pelear. Las familias amarillas (mostaza, ocre) se descartaron porque junto a la salvia dejan de ser "ámbar y salvia" y pasan a ser dos verdes.
4. El lema ("donde la estética crece") pide calor y vitalidad, no ocre.

### Alternativas evaluadas

1. **Mantener la canela 31°** con texto blanco: cumple AA (4.59:1) pero se ve madera.
2. **Mantener el 600 con texto oscuro**: el ámbar más vivo, pero el texto deja de ser blanco (el 600 con blanco da 3.19:1 y falla AA para texto normal) y el barrido del "Reservar" pierde la inversión de texto.
3. **Familias amarillas** (miel 38°, mostaza 42°, ocre 46°, aceitunado 52°): más artesanales, pero apagadas y en competencia con la salvia.

### Consecuencias

- El nombre de los tokens **se mantiene** (`--amber-*`): son identificadores, no descripciones, y el tono exacto de la familia está documentado en `DESIGN.md` §2.
- El pincel del hero deja de traer el color dentro del SVG (usa máscara + token).
- La regla del ámbar se mantiene: **el 700 lleva texto blanco; los demás pasos son acentos sin texto**.

*(Decisión tomada sobre el preview `/preview/amber`, que queda como herramienta de comparación.)*

## Decisión: el header adopta el tratamiento de la referencia (2026-10-21)

**Fecha:** 2026-10-21 (decisión del usuario, Ronda B)

### Qué se decidió

El header conserva **todo** su mecanismo (el morph de scroll M2, la silueta
única, el panel que se abre abajo) y le cambian **tres cosas de superficie**:

1. **La banda es translúcida con desenfoque**: `rgb(228 235 225 / 0.8)` +
   `backdrop-filter: blur(6px)` (antes: salvia 100 opaco).
2. **La sombra es una elipse**, no una banda difusa: un óvalo chato
   (`border-radius: 50%`, 24px de alto, con 48px de margen a cada lado) sin
   fondo, colgado del borde inferior de lo que se ve. La sombra la proyecta
   su propio `box-shadow` (`--elev-float` al 48% de opacidad, como en la
   referencia).
3. **Un hairline de alfa** (20%) en el borde inferior: el de la banda cuando
   está cerrada y el del panel cuando está abierto (el panel tapa la banda, así
   que nunca se ven los dos).

El desenfoque **acompaña al morph**: `blur(calc(6px * clamp(0, (--band-a - .5) * 2, 1)))`.
No puede ser fijo: con la banda transparente sobre la foto del hero, un
`backdrop-filter` permanente difuminaría el hero detrás del header y el morph
dejaría de existir. Sube de 0 a 6px en la segunda mitad del morph, cuando la
banda ya está casi opaca (antes no se nota y no hace falta pagarlo).

La sombra **sigue la forma visible**: su `top` transiciona con `--panel-h`, así
que baja del borde de la banda al borde del panel cuando el panel se abre, en
vez de cruzfade entre dos sombras.

### Por qué se eligió

- Es el mismo criterio que el resto de la ronda: **la geometría de la
  referencia** (barra translúcida con blur, sombra elíptica, borde de alfa) y
  **el mecanismo propio** (el morph, la silueta, el panel).
- La elipse se lee como "hoja suspendida" y no como "barra pegada": la sombra
  no llega a los bordes de la ventana y el centro se levanta.
- El desenfoque sólo entra cuando la banda ya tapa: el hero se ve entero.

### Consecuencias

- Los tokens `--shadow-soft-*` quedan sin uso (el header era su único
  consumidor): se quedan en la identidad como la respuesta para el overlay que
  se recorte con `clip-path`, que es lo que la regla de §10 sigue diciendo.
- **Bug encontrado y corregido en la zona (no era del header):** en mobile el
  mapa sticky de la zona del Explorer quedaba *debajo* de los botones de las
  cards. Los controles del port (`.button-base`, por el ripple) son
  `position: relative` y se pintan después que un sticky sin `z-index`. El mapa
  ahora lleva `z-index: 2` (por encima de esos controles, por debajo del
  header (50) y del velo del foco (60)).

### El color de la banda (2026-10-21, misma ronda)

La banda es lo único del header que **no** viene de la referencia (allá es un
gris neutro al 80%): es donde más se nota la piel. Se compararon seis
variantes sobre contenido real (`/preview/header`) y quedó la **salvia 200
(`#CBD8C6`) al 80%**, con desenfoque.

Por qué esta y no las otras: la identidad ya dice que la salvia es el color
dominante y que el header es uno de sus lugares (§1); el ámbar —la única
acción por vista— destaca más contra el verde que contra una barra oscura; y
el morph sigue siendo **sutil** (aparece un velo verde claro, no una barra
negra).

Se descartó la variante oscura (salvia 900 al 80%): no es "el mismo header con
otro color" —el texto tiene que pasar a claro y el anillo de foco deja de
verse— y le roba protagonismo a la chispa ámbar. **Esa variante queda
decidida para el modo oscuro**, que sigue diferido: ver `drafts.md` (nota de
dark mode).

**Efecto colateral corregido:** el anillo de foco global (salvia 400) daba
2.12:1 sobre la banda salvia-200, y el indicador de foco pide 3:1 (ya daba
2.57:1 sobre la banda anterior: el problema venía de antes). El header usa
ahora `neutral-700` (6.52:1 sobre la banda, 14:1 sobre la pestaña blanca).

### El header: dos estados, y el scroll nunca aterriza a medio construir (2026-10-21)

**Qué se decidió.** El header tiene **dos estados**, no una rampa: *sobre la
hero* (sin banda, texto blanco) y *scrolleado* (banda cristal 80% + blur 6px,
texto oscuro). El **corte** es el borde inferior de la imagen: el momento en que
la hero deja de estar detrás del header. Y el autoscroll, el CTA del hero y
los anclas apuntan **a ese mismo punto**, así que el header **llega siempre
terminado** — nunca a medio construir.

Además: la banda y el texto cambian **juntos** (el texto de golpe, la banda en
220ms), y la zona del explorer lleva **64px de aire** (el alto del header) para
que el primer resultado no quede bajo la banda.

**La construcción tiene reloj propio, no el del scroll.** Cuando cambia el
estado, la barra, la pestaña y sus pills se materializan en ~220ms. Atar el "de
a poco" al scroll (que era como se armaba antes) es lo que obliga al usuario a
scrollear más para que el header termine — y además **es imposible de hacer
bien**: una banda clara fundiéndose sobre una foto oscura no tiene ningún
momento legible. Medido, el texto blanco sobre esa banda pasa de 20.7:1 a
**1.5:1** a medida que la banda llega a opaca, y el texto oscuro falla por el
otro lado (1.2:1 al principio): no hay ningún punto de la rampa donde un solo
color sobreviva. Por eso la banda **sólo existe sobre el contenido** y llega
terminada.

**Por qué (es el patrón estándar, no una solución ad hoc).** Un header
transparente sobre una hero tiene dos estados, no un degradado: bajarlos
juntos produce un tramo con texto claro sobre banda clara (ilegible), y bajarlos
por separado produce un cambio de color a destiempo. Los patrones que lo
resuelven (YOOtheme, Astra, el port de referencia) lo cortan **en el borde de
la hero**, y la regla que los separa de una versión naïve es la que estaba
faltando: **el destino del scroll tiene que caer en un estado completo** — es el
mismo bug reportado en Mozilla sobre una animación a medio revelar, y acá
pasaba: el autoscroll aterrizaba 64px antes de que la banda existiera, así que
el header llegaba sin banda (blanco) y había que seguir scrolleando para que
terminara de armarse.

**Medido:**

| | antes | ahora |
| --- | --- | --- |
| autoscroll | aterrizaba en 836, **sin banda** | aterriza en 900 **con la banda y el texto oscuro** |
| banda sobre la foto | translúcida → verde turbio | **no existe**: la banda aparece recién con el contenido |
| primer resultado | tapado por la banda | completo, con 64px de aire |

**Herramienta:** el conmutador `?banda=<clave>` (`s50`, `s100`, `s200`,
`s200-70`, `s200-92`, `blanco`, `oscuro`) cambia el color de la banda **sobre
la app real**, sólo en desarrollo. El preview `/preview/header` es un mock y se
confundió con la app real (daba una sombra encima de la banda); para comparar,
el conmutador es el que manda.

## Decisión: la card del explorer se rediseña (2026-10-21)

**Fecha:** 2026-10-21 (decisiones del usuario, ronda M3)

### Qué se decidió

1. **La foto es una columna a sangre**: pega al borde izquierdo de la card y
   ocupa todo el alto. Deja de ser un cuadro de 96px con la inicial (que se
   leía como avatar) y pasa a ser la **portada** del local. Los indicadores
   viven **sobre** la foto: el **encaje** (disco de vidrio, arriba a la
   izquierda), el **favorito** (disco de vidrio, arriba a la derecha) y el
   **rating con la distancia** (abajo, sobre un velo degradado).
2. **Los chips de servicio tienen TRES estados**, no dos: *lo elegiste y lo
   tiene* (lleno salvia), *lo elegiste y no lo tiene* (claro, sin borde) y *lo
   tiene pero no lo elegiste* (con borde neutro). Se distinguen por **forma**,
   no sólo por color.
3. **La Recomendada se marca con un anillo exterior** alrededor del glyph del
   encaje, **del mismo color que el glyph** (salvia 600), con una animación de
   *breath* lenta (2,4s). **Se saca el borde superior ámbar de 3px**: con la
   foto a sangre ese borde cruzaría la imagen, y eran tres marcas para decir
   una cosa (el anillo + el badge "Mejor para vos" bastan).
4. **El corazón del favorito es rojo**: `--danger` (`#B3402E`, el ladrillo que
   ya vive en la paleta), lleno cuando está guardado y en trazo cuando no. Es
   el color universal del favorito y evita que la card sea sólo salvia y
   ámbar. **No se abre un tono rosa nuevo**: sería una familia de color entera
   en la identidad por un solo elemento.
5. **El hover da vida**: la card levanta 2px y la foto hace un zoom de 1.04.
   Sólo en punteros finos y apagado con movimiento reducido.
6. **La foto es un dato, no un adorno**: el DTO de la card lleva
   `coverImageUrl` (opcional, **provisional**) y el mock lo llena con fotos de
   prueba (`public/images/mock/`, créditos ahí). Sin foto, la card cae al
   placeholder de siempre.

### Por qué se eligió

1. La foto de 96px con la inicial no era una foto: era un avatar. Una card de
   local se lee por la foto (es lo primero que uno escanea) y la portada es lo
   único que justifica una columna ancha.
2. Los tres estados de los chips son **tres hechos distintos**, y con dos
   estados ("encendido/apagado") no se distinguía "lo elegiste y no lo tienen"
   de "lo tiene pero no lo elegiste". El "apagado" anterior (borde
   transparente) se veía **roto**, no ausente.
3. El halo difuso (`box-shadow` salvia 16%) no decía nada; un aro exterior del
   color del glyph sí. Y el *breath* es lento a propósito: en una lista larga
   un pulso rápido cansa.
4. El rojo ya estaba en la paleta (`--danger`): usarlo no agrega un color,
   usa el que existe. Un rosa nuevo agregaría una familia entera.
5. El *hover* con levante y zoom es el patrón de Airbnb/Google Maps: la lista
   se lee viva sin sumar un solo elemento.

### Consecuencias

- `TenantCard` gana las props `favorita` (estado efectivo), `imagen`
  (`a-sangre` | `encuadrada`) y `onFavorito`. El atributo `data-imagen`
  permite **comparar las dos composiciones con el mismo componente** en
  `/preview/explorer`: la perdedora se borra del componente y del CSS cuando
  el usuario elige (la comparación está abierta).
- Los favoritos son **estado local, sin lógica**: un mapa de overrides en el
  `Explorer` (no persiste, no llama a la API). Cuando exista la mutación real,
  se reemplaza ese mapa.
- Los servicios elegidos se pasan **con su nombre** (`ServicioElegido`): el
  chip "lo elegiste y no lo tienen" tiene que poder nombrar el servicio, y ese
  nombre sale del catálogo global, no de la card.
- `coverImageUrl` es **provisional** en el DTO: el campo real (`Tenant.coverImageUrl`
  o una tabla de fotos) llega con su migración (ver `drafts.md`).
- El ícono del chip va **hermano** del label (como en el port): dentro del
  label, el `overflow: hidden` del label recortaba el texto (el ícono en línea
  empujaba la caja y el chip de 24px la cortaba por abajo). Ese era el
  "los chips se ven mal" del usuario.

## Decisión: la chapa contextual del estado y los cierres de la card (2026-10-22)

**Fecha:** 2026-10-22 (decisiones del usuario, ronda M3, card)

### Qué se decidió

1. **La chapa contextual**, al lado del nombre, reemplaza al punto + palabras:
   * **Sin rango de día/hora elegido** → la **respuesta del horario**, derivada
     de `businessHours` reales (patrón Google Maps —"*Open · Closes 6 PM*"):
     `Abierto · cierra 19:30` mientras está abierta, `Cerrado · abre hoy 14:00`
     / `abre mañana 09:00` / `abre <día> hh:mm` cuando no.
   * **Con rango elegido** → la **promesa de turnos**: `Turnos para vos` si el
     encaje es total, `Explorar turnos` si es parcial o nula (se fusionan: en
     "seguir explorando" no se promete nada).
2. **Sin punto de color**: la línea entera toma el color del estado —
   `sage-600` abierta, `neutral-600` cerrada (**cerrado no lleva rojo**: no es
   un error, es información). El único punto del renglón es el separador `·`
   (opacidad .45). La jerarquía interna es **por peso** (respuesta/deuda 500,
   estado 400), no por color ni por tamaño.
3. **`Explorar turnos` no se pinta de positivo** (es un "no garantizado"): va
   en `neutral-700` aunque la card esté abierta. `Turnos para vos` hereda el
   salvia.
4. **La card sólo lleva `Reservar`**: fuera el botón `WhatsApp` y fuera la
   sublabel `con cuenta`. Los dos caminos de reserva (sitio/WhatsApp) viven
   dentro del popup (M5).
5. **La foto a sangre queda decidida**: se borra la variante `encuadrada`
   (prop `imagen`, `data-imagen` y su bloque CSS). La comparación está cerrada.
6. **Glifo y cinta**: la variante `forma` del glifo queda como la definitiva
   y la cinta del favorito abraza la esquina superior derecha (asset "folded
   ribbon" de Temani Afif). Sin halo ni badge: era lo que sobró de la ronda
   anterior.
7. **Tipografía y lectura (reglas NN/g de capa)**: la dirección baja a 12px;
   el divisor del bloque título sube a 18px (título 16, chip 12, estado 12 —
   tres tamaños máximo por bloque); el nombre lleva `title` para el truncado.
8. **Responsive estable** (no en flex-wrap por accidente):
   * `<768px`: la distancia vive **junto a la dirección**, sobre la foto va
     sólo el rating (sin duplicado), y la marca RECOMENDADA se apila vertical
     (glifo arriba, palabra debajo a 12px con tracking .06em).
   * `<648px`: el estado pasa a **renglón propio** (flex-basis 100%), en vez
     de recortarse mediopalabra.

### Por qué

* El estado conviene **con el horario real** (cuánto queda) o con **la promesa
  del rango** demandado, nunca con una fila estática `Lu–Sá 9–18` (dato que
  hay que decodificar). Los competidores (Google Maps, Fresha, Booksy) muestran
  el estado derivado; el slot concreto, recién adentro del popup (de ahí la
  retirada de `nextSlot`, decisión 2026-10-19 — hoy retirada de la UI).
* La línea entera coloreada comunica sin punto extra y a distancia (Google
  Maps pinta toda la expresión —`--gmp-mat-color-positive`— del mismo modo).
* `Turnos para vos` / `Explorar turnos` separan **la promesa** de **el estado
  de apertura**: en la sección "seguir explorando" el estado sigue siendo
  verdad (abierto/cerrado real), pero lo que vende es si hay turnos en tu
  franja o si conviene verificarlo adentro.
* Quitar WhatsApp y el sublabel de la card achica la card una fila entera y
  deja una sola acción; el popup es el lugar natural para la segunda vía.
* El divisor 18px sobre nombre 16px es la "capa de pastel" de NN/g: el ojo
  parte el contenido por capas de tamaño, no por líneas.

### Consecuencias

* Nuevo modelo puro en `explorer-model.ts`: `promesaDeTurnos(turnos)` y
  `respuestaHorario(estado, businessHours, ahora)` (NOMBRE_DIA en español);
  `EstadoPromesa` recibe `{ estado, promesa?, respuesta? }` y marca
  `data-abierto` / `data-explorar`. **Es UI, no motor**: la disponibilidad
  real se resuelve en Fase 2; la respuesta horaria usa los horarios del mock
  (contrato vigente).
* `screens.md` (Minicard + Card) y `DESIGN.md` quedan actualizados con la
  chapa, la acción única y la foto a sangre; el texto obsoleto del badge
  `Top Pick` y de `próximo turno` se retira.

---

## Decisión: reorganización del cuerpo de la card, espaciado y contraste camino A (2026-10-23)

**Fecha:** 2026-10-23 (decisiones del usuario, ronda M3, segunda ronda de la card)

### Qué se decidió

1. **El nombre y la dirección comparten el renglón del título** (nombre
   primero, separador `·`, ambos ellipsis). Si la dirección **no entra**
   junto al nombre, **cae a renglón propio**: el corte lo **mide** el
   componente en vivo (`TituloDelLocal`, patrón de la fila de chips), no lo
   decide un breakpoint — el `@media 648px` que envolvía la meta se jubiló.
   El separador baja con la dirección y se esconde si bajó. El separador
   toma el **tono de la dirección** (neutro-600): el punto pertenece a su
   línea, no rema con el nombre (ajuste del mismo día). En mobile la
   distancia acompaña a la dirección (su lugar definitivo **sigue abierto**:
   vive con el rating sobre la foto en desktop, junto a la dirección en
   mobile — decisión del usuario pendiente).
2. **La chapa del estado va sola en su renglón**, debajo del título. Resuelve
   la contradicción abierta de la ronda anterior (`screens.md` decía "al lado
   del nombre", el código la ponía junto a la dirección): ahora hay una sola
   verdad. La chapa ya no compite con el nombre.
3. **Espaciado "probemos"** (el usuario valida en vivo): desktop padding
   20→14px, gap de bloque 8→12px, chips internos 6→8px; mobile padding
   16→12px y gap 10px. El alto de la card **se mantiene** (~168px desktop /
   198px mobile): lo que baja del padding lo sube el gap.
4. **Contraste sobre la foto, camino A**: el velo inferior ancla al **82%** de
   opacidad en el borde (scrim garantizado de entrada, técnica
   Facebook/Google) y el rating remata con **peso 600 + sombra de 1px**
   (`text-shadow` heredada a todo el pie). La **Recomendada** lleva el velo
   superior anclado al **65%** (la palabra es texto plano; el glifo tiene su
   filete blanco y no lo necesita). Sin cápsulas ni box/blur (prohibidos).
5. **Color de la cinta del favorito (cierre del mismo día): oro `#D4AF37`**
   (≈46°). El usuario pidió probar la familia amarilla/dorada; se sumaron
   tres candidatos (oro, dorado `#C9A227`, dorado oscuro `#8F6B0D`) al
   comparador y **eligió el oro**, el metálico clásico. **Token nuevo
   `--favorite`** en `tokens.css` + `globals.css` (el ámbar de marca es
   naranja; un dorado no era un token existente). Decorativo: banda sin
   texto, 2,1:1 con blanco es válido — la forma y la animación sostienen el
   significado; el seco `--danger`/ladrillo era interino (caía cerca del
   rojo de error, hue 11°). El tablero de `/preview/card` queda como
   registro de la comparación; los overrides `--favorito` del preview no
   cambian de mecánica.

### Por qué

* La dirección es un metadato del nombre (dónde está el local que se lee);
  separarla en su propio renglón gastaba una línea entera para 12px. El corte
  medido reemplaza el adivinaje del breakpoint: cada card decide por sí sola.
* El contraste worst-case del velo anterior (~2.4:1 sobre fotos claras) no
  garantizaba el rating: el scrim anclado lo hace independiente de la foto.
* El espaciado devolvió presencia sin agrandar la card.

### Consecuencias

* `EstadoPromesa` cambia de casa (renglón propio); su comentario de encabezado
  quedó sincronizado. `screens.md` (composición de la card) actualizada.
* Abiertos, esperando decisión del usuario: **lugar definitivo de la
  distancia** (con el rating en la foto vs junto a la dirección), y la
  inclusión en esta ronda de **H1** (el reloj del servidor en SSR de la
  chapa), **H6** (el chip `+N` mudo para lectores de pantalla) — H7
  (contradicción docs) queda **resuelto** con el punto 2.
* Con el rating viniendo de Google Maps, la **atribución** pasa a ser
  requisito (textura `Google Maps` al pie del listado, Inter 400 12px
  `#5E5E5E`, `translate="no"`; logo oficial cuando quepa) y el **rating no
  puede persistirse en BD** (política de caching de Places: solo `place_id`
   es almacenable a largo plazo) — flag para Architect en la integración de
   Fase 2.

## Decisión: la botonera de `Priorizar por` vuelve al ButtonGroup del sistema (2026-10-23)

**Fecha:** 2026-10-23 (decisiones del usuario, ronda M3, orden interna de bloques)

### Qué se decidió

1. **Se retira el camino toggle.** La primera ronda porteó los *toggle buttons*
   de la referencia (`ui/ToggleButton.tsx` + estilos en `port.css`); vista en
   la página real, el usuario pidió volver al grupo: la anatomía es el
   **asset 253** (`button-group.html`, demo *Soft colors inherit*). Se
   eliminaron `ToggleButton.tsx`, su bloque de estilos y el ícono prestado en
   `explorer-icons.tsx`; el toggle-button queda registrado en el catálogo del
   port por si algún día se necesita.
2. **Reuso del grupo sin tocar.** El estado seleccionado ya lo definió el
   sistema (*«Solid salvia: selected states»*, `DESIGN.md`): reposo
   `button--soft` salvia (`#E4EBE1`), seleccionada `button--contained` salvia
   sólida (`#4E6347`, texto blanco), `size="small"` (30px). Es la misma
   convención de los 4 usos vivos (campo `Cuándo` ×2, facet ×2): la página
   gana consistencia en vez de una pieza aparte. La geometría sale de la
   referencia, el color de Groasis (regla vigente).
3. **Se cierra la redundancia.** El toggle `Solo favoritas` (recorte duro que
   escondía bloques) duplicaba al criterio `Favoritas` del grupo. Se mantiene
   el criterio dentro de la botonera y **se quita el toggle**: si el
   escenario de «ver solo mis favoritas» aparece, se re-estudia desde
   `drafts.md` §4 (firma de query, Fase 2).
4. **Copy y orden cerrados por el usuario.** Rótulo `Priorizar por:` (con dos
   puntos), etiqueta **`Favoritos`** (alineada con el rótulo de §236, antes
   decía «Favoritas»), y **Favoritos último también visualmente**:
   `OPCIONES_ORDEN` quedó `Rating · Precio · Distancia · Favoritos`, espejo
   de la cascada default (decisión 2026-10-19, favoritas última). El criterio
   preseleccionado sigue siendo el primero de la cascada (`favoritas`): al
   abrir el explorador se ve `Favoritos` pintada sólida al final del grupo.

### Por qué

* El grupo ya vivía en producción (Cuándo, facet): portar otro control era
  sumar una segunda familia de botones para la misma página.
* El sistema ya definió el estado seleccionado; darle otra piel al toggle
  creadría una tercera convención de estados.
* El orden visual espejo de la cascada hace que la botonera se lea como el
  orden en que se combinan las claves, no como una lista arbitraria.

### Consecuencias

* La repriorización sigue siendo client-side con el mismo comparador
  (`sortWithinBlock`); el contrato de `search.ts` y sus 2 tests no cambiaron.
  La firma de query real (con `priorizarPor?`) sigue en `drafts.md` §4.
* Se retiraron los estados `soloFavoritas`/`bloquesVisibles` de `Explorer.tsx`
  junto con su estado vacío de favoritas; el criterio del grupo ahora vive
  con la lista (el DTO ya trae las favoritas marcadas).
* `screens.md` §236 ya no menciona el toggle: anota anatomía, skin y orden
  visual.
* Nota operativa (PS 5.1): reescribir `src/app/port.css` con
  `Get-Content`/`Set-Content` sin `-Encoding UTF8` **corrompe el archivo**
  (doble codificación UTF-8→ANSI). Se restauró byte-a-byte sin pérdida
  (0 × U+FFFD; el único carácter muerto fue el `?` de arranque del archivo,
  rompe-CSS, que la reversión no podía adivinar) y el archivo quedó en LF
  uniforme.

## Decisión: la zona se reparte por contenido, la barra de resultados y el foco con un solo reloj (2026-11-13)

**Fecha:** 2026-11-13 (decisiones del usuario, ronda M3, cierre del hito)

### Qué se decidió

1. **La zona: el mapa se lleva el resto y la columna de las cards lo que
   necesitan.** `grid-template-columns: minmax(420px, 1fr) minmax(0, 688px)`
   — la columna de las cards mide 688px (las 640 de la card + 24 de aire por
   lado) y el bloque de contenido va **al centro** de ella. El mapa tiene un
   piso de 420px; por debajo, la columna de las cards se encoge.
2. **La botonera deja de flotar: pasa a ser una barra de resultados.** Una
   fila arriba de la lista con **el total a la izquierda** (`9 locales`) y el
   control `Priorizar por:` **a la derecha**, cerrada por una hairline abajo
   que la separa de la primera sección. El control no cambia (sigue siendo el
   `ButtonGroup` del port, asset 253).
3. **El divisor de sección: la línea al costado.** El rótulo con su número y,
   a la derecha, la línea que **arranca justo después del texto** y corre
   hasta el borde de la columna (antes iba debajo, de ancho completo). Es
   decorativa (`aria-hidden`): el nombre real lo dan el `<h3>` y el
   `aria-label` de la sección.
4. **"No hay más locales" desaparece.** El botón apagado ocupaba espacio y
   anunciaba algo que no es una acción: `Mostrar más` existe sólo cuando hay
   más. Un `role="status"` anuncia cuántos locales se están mostrando.
5. **El foco del anillo y el velo comparten reloj.** El anillo de la card
   enfocada tenía su propio tiempo (el `transition` del `box-shadow`, 250ms
   después de que el estado se apagara) y por eso se desvanecía 300–550ms
   **después** de que el velo ya se había ido. Ahora el anillo tiene su propio
   keyframe (`explorer-foco`) con la **misma duración (1200ms) y la misma
   curva** que el velo: se enciende y se apaga al mismo tiempo. El anillo se
   **suma** a la sombra de la card en vez de pisarla (antes la card perdía su
   elevación durante el foco).
6. **El foco se dispara UNA VEZ por búsqueda** (arreglo del 2026-11-13,
   reportado por el usuario: "la card se queda siempre arriba del todo, no
   puedo scrollear porque vuelve siempre"). El efecto del foco dependía de
   `respuesta`, que es un objeto **nuevo en cada render de la page** (el
   server la corre de nuevo): con el filtro `Buscar local` puesto, **cada**
   cambio de filtro re-disparaba el efecto → el scroll volvía a la card y el
   velo se repetía. Ahora el efecto depende del **slug** del local (que se
   resuelve en el render, con `useMemo`): se dispara cuando el local elegido
   cambia y no en cada re-render. Verificado en el flujo real (abrir el panel,
   escribir el local, `Mostrar N locales`): el velo se enciende una vez
   (1,2s) y el scroll no vuelve; al volver a buscar el mismo local, se
   vuelve a destacar.

### Por qué

* **El reparto anterior dejaba un hueco muerto.** La zona era 46/54 y la
  lista se capaba a 640px **pegada a la izquierda** de su columna: el
  sobrante quedaba vacío a la derecha y crecía con la ventana (114px a 1440,
  397px a 1920). De ahí la sensación de "las cards alineadas a la izquierda".
  Con el reparto nuevo no queda hueco entre el mapa y las cards —que es lo que
  importa para la sincronía pin↔card de M4— y el sobrante es mapa.
* **Lo que dice la industria** (investigado para esta ronda): el *split view*
  es el layout óptimo de resultados y el **ancho del mapa se acota** mientras
  la columna de resultados es la flexible (una implementación real de
  referencia: `264px | minmax(0,1fr) | minmax(420px,540px)`); Baymard
  descarta el sidebar vertical de filtros junto al listado + mapa por
  apretado y recomienda la barra horizontal de filtros/orden; VA.gov
  (`Sort`) ubica el control de orden **arriba y alineado con el contenido que
  afecta**, con rótulo visible; el patrón mayoritario de escritorio es
  listado-izquierda / mapa-derecha, pero el mapa va **pegado** a las cards en
  todos los casos.
* **La línea al costado** es el patrón de la regla que sigue al rótulo
  (índice, navegación) y el `Divider` de MUI con texto; el port no lo tiene
  (sus divisores son de ancho completo) → queda como faltante en `drafts.md`.
* **Un solo reloj** evita el desfase y de paso el "rebote" de la sombra: con
  el anillo como parte de la sombra de la card, al apagarse el estado no hay
  salto.

### Consecuencias

* La **densidad de la card** sigue pendiente, pero ahora depende de la
  ventana: por debajo de ~1064px de ancho útil la columna de las cards baja de
  640px y el corte de chips cambia (3 + `+N` en vez de 4). El mapa tiene el
  piso en 420px para que no se apriete.
* En **mobile** el mapa sigue sticky arriba (40svh): la evidencia de NN/g dice
  que un mapa arriba de la lista hace scrollear mal, pero es decisión de M4.
* El anillo de la card enfocada conserva ahora la elevación de la card
  (antes la pisaba): es un cambio de un pelo, y a cambio la ida del foco es
  limpia.
* El efecto del foco **no depende de `respuesta`** (sí del slug, resuelto en el
  render): por eso no hay que marvelse de que una búsqueda no se repita con
  cada cambio de filtro. Ojo al tocarlo: si vuelve a depender de los datos,
  vuelve el bug del scroll.
* Sin componente nuevo: el divisor es el `FitDivider` con un elemento más y
  la barra es el `Explorer` con dos hijos más.


## Decisión: `Priorizar por` deja de ser un grupo de botones y pasa a ser un menú (2026-11-14)

**Fecha:** 2026-11-14 (decisiones del usuario, ronda M3)

### Qué se decidió

1. **El control de orden es un MENÚ DE ELECCIÓN ÚNICA**, no un grupo de 4
   botones. Asset: **705-selected** del port (`navigation/menu.html`): un
   trigger que muestra el valor vigente y una lista que marca el elegido.
   Se implementó como `MenuSelect` en `src/components/ui/Menu.tsx` (el
   `Menu` de acciones que ya estaba queda como estaba, es la primitiva de
   reserva de Fase 1).
2. **Las opciones llevan el MÉTODO**: `Rating (más alto)` · `Precio (más
   bajo)` · `Distancia (más cerca)` · `Favoritos (primero)`. El patrón es el
   de los sistemas que exponen el método del orden (VA.gov `Sort`: "sort
   attribute (sort method)").
3. **La cascada no se toca.** Sigue mandando la clave elegida con las otras
   desempatando (`reordenarPrioridades` + `sortWithinBlock`). Lo que cambia
   es que ahora la UI lo dice: antes el control prometía un orden y entregaba
   una cascada.
4. **La barra de resultados pierde la hairline.** La regla la pone el divisor
   de sección, que está a 32px: dos reglas del mismo alfa a esa distancia
   eran ruido. La barra se separa de la primera sección con el aire de la
   lista (el gap de 32px).
5. **La línea del divisor se queda en el 20%** (`--line-hairline`, el valor
   del port), y no baja a 16%: al sacar la hairline de la barra ya no hay dos
   reglas en carrera, así que no hace falta una jerarquía de dos pesos, y el
   divisor es una línea como cualquier otra.
6. **El rótulo sigue siendo `Priorizar por:`** (decisión del usuario), aunque
   la forma del control sea la de un select. No es incoherente: "priorizar"
   es exactamente lo que hace una cascada.

### Por qué

* **El grupo de 4 botones pesaba más que el contenido.** La salvia sólida es
  la convención de *selección* del sistema (chip activo, filtro) y el control
  no selecciona nada: el conjunto de locales no cambia, sólo el orden. Un
  filtro que no filtra, con la piel de una selección, arriba de la lista
  compite con la card RECOMENDADA, que es la protagonista.
* **La forma prometía exclusividad y el motor hacía otra cosa.** Un grupo
  excluyente lee "elegí uno y ése es el único"; elegir `Precio` no ordenaba
  por precio sino por precio-desempate-por-rating. El control no decía lo que
  hacía. El menú con el método en la etiqueta lo dice.
* **Es el patrón dominante** (Amazon, Google Maps, Booking, VA.gov `va-sort`,
  Ontario Design System) y el que menos lugar ocupa: un control quieto en vez
  de una fila de botones. Además abre la puerta a etiquetas largas, que en un
  grupo de botones no entran.
* **"Favoritos" no es un criterio de orden**: es pertenencia. No es un error
  de la cascada (sí lo es de la etiqueta), y por eso su etiqueta dice
  "(primero)": no es un orden, es "mis favoritos primero".
* **La decisión anterior (2026-10-23) no se reverses, se corrige**: el
  `ButtonGroup` del asset 253 ya estaba en el sistema y la cascada ya estaba
  decidida; lo que estaba mal era la *forma* del control y el *copy* de las
  opciones.

### Lo que se encontró implementándolo

* **`Menu.RadioItem` no cierra el menú al elegir**: la primitiva lo tiene en
  `closeOnClick: false`, porque piensa en un grupo de opciones donde se
  cambia el valor varias veces seguidas. Un control de orden es un select:
  elegir cierra. `MenuSelect` controla el estado `open` y cierra en el
  `onValueChange` (y también en el clic, para el caso de elegir la opción que
  ya estaba elegida, donde el valor no cambia).
* **El foco abría en el primer item, no en el elegido.** La primitiva no
  tiene la opción; el port sí (`autoFocusItem (selectedMenu)`). Se enfoca a
  mano al abrir. Sin esto, abrir con el teclado y tocar Enter elegía la
  primera opción y pisaba el orden vigente.
* **La semántica de elección única la da `Menu.RadioGroup`/`Menu.RadioItem`**
  (`role="menuitemradio"` + `aria-checked`), que el `role="menuitem"` del
  port no puede llevar. El atributo `data-checked` es el que usa la piel
  (elige el tinte del elegido).
* **`Menu.RadioItem` deja el foco en el item** al elegir; el `closeOnClick`
  del port no aplica a un radio. Es el comportamiento que espera un usuario
  de un menú de radio: elegir y seguir.

### Segunda vuelta del mismo día: el tamaño, la piel y la animación

**Fecha:** 2026-11-14 (segunda vuelta, mismo día)

1. **Las filas son las del SELECT del port (315), no las del menú (704).** El
   desplegable de un control de un solo valor en el port es un select, y sus
   filas miden 14px / 34px de alto con radio 6px (el `--radius-xs` que el
   sistema reserva para el ítem de menú). Con las del menú (16px / 36px) el
   desplegable se veía grande y pesado.
2. **El papel del desplegable también es el del select**: padding 4px y radio
   `--radius-md` (10px, el radio del select en el port). Antes era el del
   menú: padding 8px y radio 8px.
3. **Las filas van pegadas** (sin los 4px de separación del port): con
   etiquetas largas esos 4px abrían huecos y el desplegable quedaba más alto
   de lo que la información pide.
4. **La piel del elegido es salvia, no gris.** El `alpha(primary, 8%)` del
   port, que en Groasis es salvia: el port marca el elegido con su primary
   (un gris-azul) al 8% y el peso 500; la transposición de piel lo deja
   **salvia al 8%** (`--sage-100`) + peso 500. Con el puntero o el teclado
   encima, se **oscurece** (`--sage-200`) — el port lo aclara, y con eso el
   "elegido" deja de distinguirse.
5. **El teclado encima de una fila que no es la elegida usa la capa de foco
   del sistema** (24% sobre la superficie), no la del puntero: la del puntero
   (`sage-50`) es demasiado tenue para un indicador de foco (WCAG 2.4.7).
6. **La animación: el Grow del port (704/705), desde el botón.** El papel
   entra con `scale(0.75, 0.5625)` y opacidad 0, y el `transform-origin` está
   en **la esquina del papel más cercana al botón** (decisión del usuario,
   2026-11-14: "de arriba a la derecha" — el inferior del port lo hacía salir
   de abajo): con el papel debajo del botón, la esquina cercana es la
   SUPERIOR. La opacidad dura más que la escala (250ms contra 200ms), como en
   el port (MUI: la escala dura 2/3 del `autoHeightDuration`). El origen se
   calcula por la posición (`data-side`/`data-align` los pone la primitiva en
   el positioner), así que sirve para cualquier anclaje.
   Con `prefers-reduced-motion` no hay animación: el interruptor global
   (`globals.css`) mata la transición.

**Por qué el Grow y no un fade pelado:** es lo que pide el port, y el
`transform-origin` en el botón es lo que hace que el desplegable *salga de
ahí* en vez de aparecer en el aire. Con un fade sin escala, el papel aparece
en el medio y no se lo relaciona con el control que lo abrió.

**Segunda parte del mismo día (reclamo del usuario):** el desplegable era
muy grande y las filas **no tenían el mismo tamaño que el control cerrado**
(13px en el trigger, 14px en la lista). Las filas pasaron a 13px/20px con
padding 4px 8px — **las mismas medidas del botón**: al abrir, el texto no
cambia de tamaño y las filas tienen el alto del control (28px). El
desplegable quedó en **144×120** (venía de 180×160). Línea:
`menu-paper--opciones .text-field__menu-item { font-size: 13px;
line-height: 20px; padding: 4px 8px }`.

**Consecuencias:**

* El desplegable pasó de **180×160 a 153×144** y el texto de 16px a 14px.
* La animación vive en `.menu-paper`, o sea que también la hereda el `Menu`
  de acciones (que es la primitiva de reserva de Fase 1): es el mismo Grow
  del port.
* Verificado en navegador (Edge/CDP): el papel entra y sale desde el botón
  (frames capturados), el teclado completo, el ratón completo, y con
  `prefers-reduced-motion` la transición es 0s.

### Consecuencias

* La barra queda: `9 locales` · `Priorizar por: Rating (más alto) ▾`. El
  trigger es un botón de texto en salvia (`--sage-600`), 13px/500, radio 8px,
  con el chevron del select del port (315) que gira al abrir. El anillo de
  foco se recupera (`.button-base:focus-visible` lo saca: el port lo
  reemplaza por el ripple) — mismo patrón que el paso del spinbox.
* El `role="status"` de la lista ahora anuncia **el orden vigente** además
  de cuántos se muestran: cambiar el orden reordena la lista en el sitio y,
  sin el anuncio, un lector de pantalla no se entera.
* `ButtonGroup` sigue en el sistema: lo usan el `Cuándo` (Día y Franja) y los
  facets. No queda huérfano.
* Verificado en navegador (Edge/CDP): el menú abre, marca el elegido, cierra
  al elegir y devuelve el foco al trigger; el teclado (Enter abre, flechas
  mueven, Enter elige, Escape cierra, Tab sigue) y el anillo de foco; en
  desktop (1440) y mobile (390).


## Decisión: el CTA de la card va siempre al borde derecho (2026-11-16)

**Fecha:** 2026-11-16 (reclamo del usuario, ronda M3)

### Qué se decidió

**El botón `Reservar` está siempre al borde derecho de la card**, con precio o
sin precio. La regla es del usuario, en respuesta a la captura de las cards de
*Seguir explorando*, donde el CTA quedaba pegado al borde izquierdo.

### Por qué estaba mal (el diagnóstico)

La fila de acción (`.tenant-card__fila--accion`) usaba `justify-content:
space-between` con dos hijos: el precio y el CTA. **El precio es opcional**:
el mock sólo puede sumar los servicios elegidos que el local **ofrece**, así
que un local que no ofrece ninguno de los elegidos queda sin precio — y es
exactamente el caso de las cards *Seguir explorando* (y de las parciales sin
coincidencia). Con un solo hijo, `space-between` no reparte espacio: lo deja
en el **principio** de la fila. El botón se iba al borde izquierdo.

Medido (Edge/CDP, 1440px, `?servicios=2,4`): con el CSS anterior, las dos
cards sin precio tenían **352px de hueco** a la derecha del botón (o sea,
pegadas a la izquierda); las siete con precio, 0.

### El arreglo

* La fila empuja al final (`justify-content: flex-end`).
* El **precio** es el que se separa con `margin-right: auto`.

Así la posición del CTA no depende de que exista el precio: con precio, el
precio queda a la izquierda y el CTA a la derecha; sin precio, el CTA sigue a
la derecha. Es el mismo patrón que el resto de la card (el nombre a la
izquierda, el estado al lado).

### Consecuencias

* **El precio ausente se deja EN BLANCO** (decisión del usuario, 2026-11-16):
  se evaluó un microtexto "Precio a consultar" y no se puso — la fila queda
  con el CTA solo y el espacio vacío. No es un dato que falte: es que el local
  no ofrece ninguno de los servicios elegidos, y eso **ya lo dicen los chips**
  (los elegidos salen apagados). Lo que no se hace: inventar un precio o
  llenarlo con un texto que el usuario iba a leer como si fuera un dato.
* En **mobile (<768px)** no cambia nada: la fila se apila, el precio arriba y
  el CTA abajo a lo ancho (medido a 390px: el botón mide 222px, el ancho de la
  fila, y su borde derecho coincide con el de la fila).
* El `margin-top: auto` (el CTA anclado al borde inferior de la card) queda
  como estaba.
* No hay cambio de copy ni de markup: sólo CSS (`src/app/port.css`).

## Decisión: la densidad de la card se queda como está (2026-11-16)

**Fecha:** 2026-11-16 (decisión del usuario, ronda M3)

### Qué se decidió

**La card no se compacta.** Se queda en **168px** de alto (padding 14, gaps 12
entre bloques, CTA `medium` de 36px). La lista de 9 locales mide **1830px**: con
una ventana de 900px entran ~4 cards por pantalla.

### Por qué

* **Medido** (Edge/CDP, 1440px): card 168 × 640 · foto a sangre 176 × 168 ·
  cuerpo con padding 14 y gap 12 · filas: título 26 · estado 18 · chips 24 ·
  acción 36 (= el botón). 28 de padding + 36 de gaps + 104 de filas = 168.
* **Compactar** (gaps 12→8, padding 14→12, CTA `medium`→`small`) daba 146px
  (-27% de scroll) sin perder un dato, pero la card deja de respirar — y **el
  aire es lo que la hace una *pieza*** (ronda A: radio 16, sombra de dos capas,
  sin borde).
* **Dos niveles** (la RECOMENDADA grande + filas compactas para el resto) daba
  ~1000px, pero **rompe una regla ya cerrada** ("las cards son consistentes
  entre sí; lo que las diferencia son variables, no animaciones distintas por
  card") y la foto a sangre deja de tener sentido en una fila de 96.
* **El problema real es otro:** la pantalla izquierda está vacía porque el mapa
  es un placeholder (M4). Con el mapa real, los 9 locales se ven de un vistazo
  y la densidad deja de molestar sola.
* El usuario, después de ver las medidas: *"dejémoslo como está, me gusta"*.

### Consecuencias

* La card no se toca en M4 ni en la ronda de densidad: **168px es el estándar**.
* **Pendiente nuevo (el usuario, 2026-11-16):** ver **cuántas cards/locales se
  cargan antes de tocar "cargar más"**. Hoy el corte es de 10
  (`SEARCH_PAGE_SIZE`) pero el mock tiene **9** locales → el botón *nunca*
  aparece. La decisión de página es de la query real de Fase 2 (`limit` 1-10,
  cursor). Borrador en `drafts.md` §4.
* La fila de acción sin precio se deja **en blanco** (decisión del usuario,
  2026-11-16): sin microtexto "Precio a consultar". Ver la decisión del CTA
  (2026-11-16) más abajo.

## Decisión: la tanda de la lista es de 10 locales (2026-11-16)

**Fecha:** 2026-11-16 (decisión del usuario, ronda M3)

### Qué se decidió

**Cada tanda de la lista son 10 locales.** El `limit` del contrato de búsqueda
(`1-10`, default 10) y el corte del cliente (`SEARCH_PAGE_SIZE = 10`) dicen lo
mismo.

### Lo que hay que saber (el estado real, medido)

**El corte de hoy es POR BLOQUE, no sobre la lista entera.** En el Explorer,
`b.cards.slice(0, mostradas)` recorta cada bloque por separado: se muestran
hasta 10 de *cada* nivel de encaje. Consecuencias:

* La barra puede decir "30 locales" y no haber botón: el corte nunca pasa de
  10 **por bloque**, no de 10 en total.
* El `role="status"` ("Mostrando N de M") sigue siendo coherente con lo que
  se ve, porque cuenta las cards de todos los bloques.
* El mock tiene **9 locales en un balance deliberado 3/3/3** (3 verdes, 3
  amarillos, 3 grises) → ningún bloque pasa de 10 → **el botón `Mostrar más`
  nunca aparece**. Ni siquiera creciendo el mock: haría falta un bloque con
  más de 10 locales del mismo nivel (unos 11 verdes más).

### Lo que falta para que "10" sea verdad

1. **El corte tiene que pasar a ser sobre la lista entera** (10, 20, 30…),
   que es lo que hará la query real con cursor (Fase 2): el servidor corta la
   lista, no cada bloque. Los bloques que quedan vacíos no se pintan.
2. **Datos para verlo**: hacen falta más de 10 locales en un mismo bloque. Es
   data del mock (el terreno del Developer) y cambia el aspecto de todas las
   pantallas y los "9 locales" de la documentación.

### Por qué no va en esta rama

El punto 1 encaja mejor con la query real delante (Fase 2): el cursor ya
corta la lista entera, y el corte del cliente tiene que decir lo mismo —
hacerlo ahora y volver a hacerlo en Fase 2 es trabajo duplicado. El punto 2
es un cambio grande de datos que además mueve cada captura de la
documentación. Esta rama ya está lista para pasar por el reviewer: mezclarle
paginación ahora la mete con lo que ya se revisó.

---

## Decisión: la hora del producto es la de La Plata, en un solo lugar (2026-11-16)

**Fecha:** 2026-11-16 (decisión del usuario, review `feature/explorer-cards-m3`, D-1)

### Qué se decidió

1. **Zona horaria canónica: `America/Argentina/Buenos_Aires`** (IANA) para
   todo el producto en Fase 1. Los locales son de La Plata: el estado
   "Abierto/Cerrado" y la respuesta del horario (`cierra 19:30` /
   `abre mañana 09:00`) se calculan **siempre** con esa zona, sin importar la
   del host (en deploy, el server corre en UTC) ni la del visitante. Es la
   zona **de referencia** del producto, no una afirmación de que todas las
   piezas ya la usen: lo que sigue leyendo el reloj del host está declarado
   abajo («Deuda declarada»).
2. **Una sola proyección de zona, explícita.** `ahoraEnLaPlata(instante?: Date)`
   vive en `src/lib/dates.ts` (vocabulario de fechas/horas, sin dependencias
   de runtime, D-4) y devuelve el día del dominio (`DayOfWeek`) y los minutos
   desde medianoche **en La Plata**. Es el **único lugar que proyecta zona** y
   el **único reloj del estado y del horario de la card**: `estadoAhora` y
   `respuestaHorario` lo reciben como argumento y no tienen reloj propio (sin
   `ahora = new Date()` por defecto). Ningún componente del estado de la card
   llama `new Date()` en render. **No es el único lector de reloj del
   producto**: `todayStr` y `weekdaysInRange` siguen leyendo el del host (ver
   «Deuda declarada»).
3. **La zona por local no se implementa todavía.** La TZ de cada `location`
   del tenant queda para Fase 2, cuando el DTO pueda traerla (o el estado ya
   resuelto). `ahoraEnLaPlata` es el punto de cambio previsto: se reemplaza
   por la zona del local sin tocar la card ni el contrato de la UI.

### Por qué

* **La hora del visitante no es información del local.** Hoy `estadoAhora`
  usa el reloj de donde corre el código: en el server, el del host (UTC en
  Vercel); en cliente, el del visitante. Un local de La Plata cerrado a las
  19:30 aparece con estado incorrecto durante ~6 h por día en deploy, un
  visitante de otra zona ve su propia hora aplicada al local, y SSR (UTC) no
  coincide con la hidratación (la del visitante) → *hydration mismatch* en
  cada carga. En local no se ve porque todo corre en ART.
* **`Intl` con zona IANA ya resuelve el problema sin dependencias.** No hace
  falta una librería de fechas ni guardar offsets: la zona IANA incluye el
  historial de cambios de huso (incluida cualquier vuelta del DST), que un
  offset fijo no.
* **Fase 1 no necesita TZ por local y agregarla ahora sería prematura.** Hoy
  todos los locales son de La Plata; la TZ por `location` es real pero llega
  con el multitenancy de datos de Fase 2. La decisión fija el huso y deja el
  borde preparado, sin construir la generalidad antes de tiempo.

### Consecuencias

* `estadoAhora` y `respuestaHorario` pasan a ser funciones **puras de su
  entrada** (día/minutos explícitos): se pueden probar con un instante fijo y
  con cualquier TZ del proceso — es la evidencia que pide F-01 y el terreno de
  F-16.
* En el estado y el horario de la card, servidor y cliente calculan con la
  misma zona: desaparece el *mismatch* de hidratación y el estado deja de
  depender de dónde está el visitante.
* Fase 2: el DTO trae la TZ del local (o el estado ya resuelto) y se cambia
  sólo el helper; la card, la chapa y los textos quedan igual.
* F-01 (implementación) y F-16 (tests) quedan desbloqueados con esta decisión;
  **no se escribe código acá** — la implementación es de Frontend. `lib/dates.ts`
  lo crea la primera implementación que lo necesite (F-01); F-19 le suma el
  vocabulario de días y la conversión de minutos.

### Deuda declarada (fuera de esta rama)

`todayStr()` (`src/lib/hero-params.ts`) y `weekdaysInRange()`
(`src/lib/mock/search.ts`) **siguen leyendo el reloj del host**: ya estaban así
en `main`, no son una regresión de esta rama. En el deploy, con el server en
UTC, el preset "Hoy", el calendario y el rango de días quedan corridos hasta
~3 h por día (de 21:00 a 24:00 ART el día UTC ya es el siguiente).
`search-input.test.ts` arma sus casos con `todayStr()`, así que también hereda
esa dependencia del entorno. El arreglo es de Fase 2, con `ahoraEnLaPlata()`
como única fuente: `todayStr` deriva la fecha de `ahoraEnLaPlata()` y
`weekdaysInRange` usa `ahoraEnLaPlata().dia` (hoy la proyección devuelve día
de semana y minutos; Fase 2 le suma la fecha `yyyy-mm-dd`, o una variante, para
que `todayStr` deje de leer el reloj del host). Hasta entonces, el alcance de
esta decisión es el estado y el horario de la card; el resto del producto tiene
la zona fijada como regla, pero no migrada.

---

## Decisión: `lib/types/` es el contrato del dominio — tipos + vocabulario puro, sin dependencias (2026-11-16)

**Fecha:** 2026-11-16 (decisión de Architect, review `feature/explorer-cards-m3`, D-4)

### Qué se decidió

Se **enmienda §1.4.2** de `docs/code-quality.md` (la redacción la hace
workflow-architect en F-26, **citando esta decisión**; no con una
interpretación propia) para que `src/lib/types/<dominio>.ts` deje de definirse
como "sólo tipos" y pase a ser el **módulo de contrato del dominio**. Admite
tres categorías y una prohibición:

**Admite:**

1. **Tipos e interfaces** compartidos por ≥2 capas.
2. **Vocabulario cerrado**: constantes `as const` que definen uniones (p. ej.
   `SEARCH_PRIORITIES` → `SearchPriority`), su default y los mapas de
   etiquetas.
3. **Lógica pura sobre ese vocabulario**: derivación y ordenamiento (p. ej.
   `reordenarPrioridades`, `sortWithinBlock`, `compareByKey`) y **constantes de
   contrato del dominio** (p. ej. `SEARCH_PAGE_SIZE`).

**Prohíbe cualquier import de runtime**: Zod, mock, React, Next, Prisma,
`node:*` u otro módulo de `src/lib`. Sólo se admiten `import type` (el
compilador los borra). Prueba de bolsillo: el módulo tiene que poder importarse
desde un Server Component **y** desde un componente cliente sin arrastrar nada
al bundle.

**No es la bolsa de utilidades.** Cada cosa tiene su hogar, y no se mezclan:

| Qué | Dónde |
|---|---|
| Utilidades transversales (`cn`, `keepFocusOnMouseDown`, …) | `lib/utils.ts` |
| Formateadores de presentación (`formatPrecio`, `formatHora`, …) | `lib/format.ts` |
| Vocabulario y aritmética de fechas/horas (días de la semana, `hh:mm` → minutos, `ahoraEnLaPlata`) | `lib/dates.ts` |

**Consecuencia de implementación (la hace Frontend, no Architect):**

* **No se crea `lib/search-order.ts`**: el orden de la búsqueda se queda en
  `lib/types/search.ts`.
* **F-08:** `SEARCH_PAGE_SIZE` se define en `lib/types/search.ts` y
  `validators/search.ts` la importa de ahí (Zod deja de viajar al cliente por
  un entero).
* **F-19:** los días de la semana y la conversión `hh:mm` → minutos se
  consolidan en `lib/dates.ts`; `mock/search.ts`, `explorer-model.ts` y
  `hero-params.ts` importan de ahí. `lib/types/search.ts` **no** hospeda
  vocabulario de fechas.

### Alternativas evaluadas

| Alternativa | Veredicto |
|---|---|
| **A. Enmendar §1.4.2** ("tipos + vocabulario puro sin dependencias") | **Elegida.** Un solo hogar por dominio, cero duplicado, cero movimiento de código. |
| B. Mover el runtime a `lib/search-order.ts` | Descartada. `SearchPriority` deriva de `SEARCH_PRIORITIES`: con el valor en un módulo y el tipo en otro, hay que elegir entre que `types/` importe un módulo de runtime (invirtiendo la dirección de dependencias) o repetir la unión a mano (el *drift* que §1.4.2 existe para evitar). Además no resuelve F-08 (la página no es "orden") ni F-19 (las fechas no son "orden"). |
| C. Renombrar el módulo a `lib/search.ts` | Descartada. Mismo contenido con otro nombre, pero obliga a tocar todos los imports y deja dos nombres para el mismo dominio mientras dure la migración. No cambia ninguna garantía. |

### Por qué

* **La regla vieja era la que estaba mal, no el archivo.** La definición
  "sólo tipos" nunca se cumplió ni se podía cumplir: un vocabulario cerrado
  necesita runtime para definir su unión (`as const` + `typeof`). Fingir que
  el archivo viola el estándar enseña a ignorarlo; corregir el estándar deja
  una regla citable.
* **La razón de fondo sigue vigente.** `sortWithinBlock` vive ahí para que el
  Explorer lo importe en cliente **sin** arrastrar el mock (cifra a re-medir al
  cerrar; ver `drafts.md`, F-05). Moverlo de archivo no cambia eso: sólo agrega
  un módulo para lo mismo.
* **Sin la prohibición, "lógica pura" sería una puerta abierta.** Por eso la
  decisión acota las tres categorías, exige cero imports de runtime y deriva
  explícitamente utils, format y dates a su propio hogar.

### Consecuencias

* §1.4.2 deja de ser una promesa incumplible; F-26 la redacta con esta regla
  y el reviewer puede verificar el cumplimiento de forma objetiva (si el
  módulo importa algo de runtime, no va ahí).
* F-08 y F-19 quedan **desbloqueados con destino único**; F-24 se cierra con
  esta decisión (lo único pendiente es la edición del estándar en F-26).
* Riesgo controlado: la categoría "lógica pura" puede crecer. El freno es la
  lista cerrada de tres categorías, los hogares alternativos de la tabla y la
  revisión de cada cambio.
* No hay cambio de comportamiento: la implementación es de Frontend en F-08 y
  F-19; Architect sólo decidió y registró.

---

## Decisión: "Buscar local" es un localizador, no un filtro (2026-11-16)

**Fecha:** 2026-11-16 (decisión del usuario, review `feature/explorer-cards-m3`, D-2)

### Qué se decidió

1. **"Buscar local" busca un local por nombre; no filtra la lista.** La sección
   queda como búsqueda con `soloEleccion`: sólo un nombre real de la lista se
   acepta (lo tipeado que no está en las sugerencias se descarta). Al
   aplicarlo, la lista **deja ese local a la vista** —scroll hasta su card y un
   velo que oscurece el resto de la zona y se va solo a los ~1,2 s— y el
   **resultado NO cambia**: el local se busca entre los resultados ya
   filtrados, y si los filtros vigentes lo dejaron afuera, no hay foco (no hay
   nada que mostrar).
2. **El localizador no se comporta como filtro.** No genera chip, no lleva
   escoba y no enciende el punto de estado de la sección (el punto existe,
   apagado: no hay nada aplicado que limpiar). El "Limpiar filtros" del estado
   vacío **no lo borra**: limpia los filtros reales y conserva el local, que es
   lo que mantiene el lookup y el foco.
3. **Viaja como `local` en la URL.** Es contrato de la UI (parseo y
   serialización en `hero-params`): sobrevive a un refresh y a la hidratación,
   y **no entra en la búsqueda** del server (no viaja en `SearchInput`). En
   Fase 2 el salto pasa a ser por id del local; hoy es por nombre.

### Por qué

* **La lista no se mueve: no hay nada que "aplicar".** El usuario ya ve los
  resultados de sus filtros; lo que pide el campo es "llevame a ese local", no
  "escondé el resto". Un control que no cambia el resultado no debe
  presentarse como filtro: el chip prometía un filtrado que nunca ocurría y la
  escoba invitaba a "quitar" algo que no estaba aplicado.
* **El lookup sí sirve y no se pierde.** El salto rápido a un local conocido
  es la razón de la sección (`screens.md`, panel de filtros), así que se
  conserva y se le da la semántica correcta en vez de eliminarla.
* **El velo es feedback, no estado.** Se enciende una vez por búsqueda y se
  apaga solo con su animación; después la card es una card más. No queda un
  "local seleccionado" persistente que haya que limpiar.

### Alternativas evaluadas

| Alternativa | Veredicto |
|---|---|
| **A. Dejarlo como localizador** (lo que ya hacía y dice `screens.md`) | **Elegida.** Es lo que el control hace de verdad: scroll + velo, resultado intacto. |
| B. Convertirlo en filtro real (chip, escoba y punto de estado) | Descartada. La lista no se movía y el chip prometía un filtro aplicado que no existía; además un filtro por nombre exacto deja una sola card y no aporta al explorar. |
| C. Sacar la sección | Descartada. Se pierde el lookup (ir directo a un local conocido), que es lo único que el campo aporta. |

### Consecuencias

* "Buscar local" queda fuera del vocabulario de filtros: no genera chip, no
  entra en `use-filtros-activos` y no lo toca "Limpiar filtros" (el camino de
  recuperación del estado vacío lo conserva a propósito).
* El foco es una animación de una sola vez, no un estado seleccionado: no hay
  que limpiarlo ni deseleccionarlo, y no se re-dispara con cada re-render de
  la página.
* La semántica queda escrita acá y en `screens.md`; el código la sigue en
  `UbicacionFacet` (búsqueda con `soloEleccion`), `Explorer` (scroll + velo) y
  `hero-params` (`local` en la URL).

---

## Decisión: el CTA "Reservar" va deshabilitado con el motivo visible hasta M5 (2026-11-16)

**Fecha:** 2026-11-16 (decisión del usuario, review `feature/explorer-cards-m3`, D-3)

### Qué se decidió

1. **`Reservar` va `disabled`** en la card, con el motivo a la
   vista junto al botón: "La reserva se habilita cuando el local esté
   conectado". La nota es también la descripción accesible del botón
   (`aria-describedby`): en un control deshabilitado el `title` no aparece
   porque no recibe puntero.
2. **Sin barrido ámbar** mientras no exista el popup de reserva: el feedback
   de hover/foco del CTA no se pinta en la card hasta M5.
3. **La prop `onReservar` se retira** hasta entonces. La card no expone una
   acción de reserva que no puede cumplir; el popup (M5) la vuelve a
   introducir junto con el handler real.

### Por qué

* **Un CTA habilitado que no hace nada parece roto.** La reserva es la acción
  central del producto: presentarla activa y no responder hace dudar del
  sistema, no del estado del local. Deshabilitada con el motivo visible
  comunica lo mismo ("acá todavía no se puede reservar") sin frustrar.
* **El motivo tiene que estar a la vista.** Un `disabled` sin explicación deja
  al usuario adivinando; la nota pegada al botón dice por qué y hasta cuándo.
* **El barrido promete lo que el botón no puede hacer.** El barrido ámbar es
  el feedback de un CTA accionable; mantenerlo sobre un botón deshabilitado
  sugiere que se puede tocar. Se retira hasta que exista la acción.

### Alternativas evaluadas

| Alternativa | Veredicto |
|---|---|
| **A. `disabled` con motivo visible** | **Elegida.** Dice la verdad (todavía no hay reserva) y conserva la pieza en su lugar sin prometer una acción inexistente. |
| B. Placeholder que no hace nada (habilitado, con onClick vacío o un "próximamente") | Descartada. Hace parecer rota la acción central y agrega UI provisoria que después hay que desarmar. |
| C. Dejarlo habilitado e inerte, sin más | Descartada. Mismo problema que B, sin siquiera una explicación. |

### Consecuencias

* **Hasta M5 la card no tiene ningún CTA habilitado**: el único interactivo es
  el favorito. Es el estado aceptado de M3, no un pendiente olvidado.
* `onReservar` no existe en el contrato de la card; M5 la agrega junto con el
  popup. Hasta entonces no queda código muerto esperando un handler.
* La descripción de la card en `screens.md` quedó desactualizada por esta
  decisión y **ya se corrigió en F-31** (2026-11-16), junto con el CSS de la
  nota.

---

## Decisión: `port.css` tiene frontera PORT/PRODUCTO y una escala única de breakpoints (2026-11-16)

**Fecha:** 2026-11-16 (decisión de workflow-architect, review `feature/explorer-cards-m3`, D-5; registro de Architect en F-38)

### Qué se decidió

`src/app/port.css` deja de ser una hoja sin frontera. Mezcla **arte exportado** de
`showcase-port` con la **piel escrita a mano** del producto, no tenía escala de cortes
ni criterio para sus clases y su estado. La decisión fija cuatro cosas —la **frontera**
entre lo portado y lo propio, una **escala única** de breakpoints, la **política de
clases** y la **convención de estado**— y se registra acá porque el estándar exige que
sus excepciones vivan en este archivo. El texto normativo citable (tabla de bloques,
definición de `SOURCE` y lista de excepciones) está en `docs/code-quality.md` §8.4:
esta entrada es la decisión y su fundamento, no una segunda redacción de la regla.

1. **Frontera PORT/PRODUCTO.** El archivo se organiza en tres clases de bloque, cada
   una con apertura y cierre marcados: `SHIM` (puente de tokens del port), `PORT —
   <hoja>` (arte exportado de `showcase-port`, hoja intacta, regenerado por
   `export-component.ps1`) y `PRODUCTO` (estructura y piel de Groasis, escrita a mano,
   **bloque único al final** y subdividido por áreas). El archivo abre con un índice de
   bloques y rangos. El contenido no cruza la frontera en ninguna dirección: nada de
   producto dentro de un bloque PORT, nada de arte del export dentro de PRODUCTO. El
   orden físico (PORT primero, PRODUCTO al final) hace que un re-export agregue a su
   hoja y no pueda pisar producto.
2. **`SOURCE` mide el bloque, no la hoja (enmienda de F-36).** La cabecera de cada
   bloque PORT declara `SOURCE: <archivo>, <N> líneas`, con **N = líneas reales del
   bloque en `port.css`** (del marcador de apertura al de cierre: el mismo rango que
   publica el índice). Queda derogada la glosa "lo que mide la hoja": el bloque es la
   única medida chequeable en CI, porque `showcase-port/` vive fuera del repo y el
   guardrail mide con los propios marcadores. El conteo de la hoja original es metadata
   del export y va en su `MANIFEST`.
3. **Escala: dos cortes, `768` y `1024`, mobile-first.** `@media (min-width: 768px)` y
   `(min-width: 1024px)`; el móvil es la base y el desktop el escalón. Prohibido el
   estilo off-by-one (`max-width: 767px`) y mezclar direcciones para el mismo corte.
   Las media features de capacidad/estado (`print`, `hover:*`, `pointer:*`,
   `prefers-reduced-motion*`) no son breakpoints y siempre se permiten. Los bloques
   PORT conservan la escala de su hoja original: el 600/900 del port no se "corrige" a
   mano (regla port-primero). La escala es exigible al CSS nuevo y al bloque PRODUCTO;
   lo existente migra cuando cada pieza se reescribe, no de golpe.
4. **Excepción registrada: `1280`.** Es el único corte admitido fuera de la escala y
   dura mientras dure su fundamento, no por costumbre. No es una tercera franja
   responsive: es un cambio de **densidad del header y su panel** cuando el contenido
   llega al tope de 1280px de la fila del header (el `max-width: 1280px` de
   `.site-header__row`, discutido en la decisión del panel a ancho completo,
   2026-10-05 — son cosas distintas: aquel es un ancho máximo de contenido, esta
   excepción es el `@media (min-width: 1280px)` que reorganiza al alcanzarlo). Por
   encima del tope la fila se suelta a todo el ancho y alinea sus extremos contra él,
   la quick-bar se centra sobre la columna del medio y la grilla de facetas del panel
   pasa de 2 a 3 columnas.
5. **Colores: tokens en PRODUCTO, literales sólo en PORT.** El bloque PRODUCTO consume
   `var(--…)`; `#hex`/`rgba` crudos son legítimos únicamente dentro de un bloque PORT
   (arte exportado). Color nuevo → token en `design-system/groasis/tokens.css` +
   `globals.css` (§1.4.4).
6. **Clases muertas.** El bloque PRODUCTO no conserva clases sin referencia en `src/`.
   Las de los bloques PORT no se depuran a mano: son material generado y se actualizan
   re-exportando o en la tarea de deuda del port. El andamiaje de demo del export
   (`.ac-demo--*`, `.demo-*`) es material del port y no vuelve al bloque PRODUCTO.
7. **Estado con `data-*`, no con `is-*` nuevas.** El código nuevo marca estado con
   atributos (`data-state`, `data-orientation`, …); las clases `is-*` existentes migran
   cuando cada pieza se reescribe. Un estado no se duplica en una clase.
8. **Espejo JS de la escala.** Un corte usado en `matchMedia` sale de una constante
   nombrada (`ui-constants.ts`), nunca de un string literal repetido (§1.4.5): la
   escala tiene una sola fuente también del lado del JS.

**Registro de excepciones** (§8.4 exige que estén acá y las lista en el estándar):

| Excepción | Selectores del bloque PRODUCTO | Por qué |
|---|---|---|
| `1280` | quick-bar del header (`.site-header__quick`) y grilla de facetas del panel (`.filter-panel__facets`) | densidad del header y su panel al alcanzar el tope de contenido de 1280px; no es una franja de layout |

Es la única excepción vigente. Cualquier otro corte fuera de `768`/`1024` necesita su
`@media` **y** su fila en esta tabla antes de entrar al estándar: la excepción se
declara, no se deduce del archivo.

### Por qué

* **La hoja no tenía una regla, tenía once.** Medido al resolver (2026-11-16),
  `port.css` convivía con once anchos —420, 480, 560, 600, 640, 767, 768, 900, 1023,
  1024 y 1280—, con pares off-by-one (`max-width: 767px` ↔ `min-width: 768px`,
  `max-width: 1023px` ↔ `min-width: 1024px`) y el 600 usado en las dos direcciones.
  Sin una escala cerrada, cada pieza nueva elige su ancho y el archivo vuelve a
  derivar. El plan responsive del producto ya estaba definido en tres franjas
  (`<768` / `768–1023` / `≥1024`, en la decisión de la pantalla principal): la escala
  sólo lo vuelve exigible y fija una sola dirección.
* **La frontera no existía y por eso no se podía verificar.** Arte exportado y piel
  propia estaban entreverados: al resolver se midieron 15 secciones de producto dentro
  del bloque PORT de `autocomplete`, y un re-export podía pisar reglas escritas a mano.
  Con marcadores e índice la frontera deja de ser una convención de lectura y pasa a
  ser chequeable.
* **`SOURCE` era el único contrato de la frontera y medía dos cosas.** Declaraba líneas
  de la hoja y delimitaba el bloque en `port.css`; con la hoja fuera del repo el número
  no se podía comprobar y el marcador volvía a mentir (F-36). Medir el bloque es la
  única lectura que el CI puede verificar; el conteo de la hoja tiene su lugar natural
  en el manifiesto del export.
* **`1280` no es un breakpoint de layout, es un umbral de densidad.** El contenido del
  header tiene tope de 1280px; al alcanzarlo cambia la organización interna (quick-bar
  centrada, facetas en 3 columnas), no la franja. Meterlo en la escala obligaría a todo
  el producto a un tercer corte y prometería un layout que no existe.
* **La política de clases separa lo escrito de lo generado.** En PRODUCTO, una clase
  sin uso es deuda que se puede borrar; en PORT el archivo es una exportación, y
  editarlo a mano lo separa de su fuente (el próximo export la resucita). El andamiaje
  de demo es parte del arte exportado, no piel del producto.
* **El estado como atributo tiene una sola forma.** `data-*` no compite con las clases
  de piel ni se duplica por variante; una `is-*` nueva habría seguido creciendo en
  paralelo a los atributos. Las existentes no se renombran de golpe: migran con cada
  pieza.
* **Una regla, un hogar.** La regla citable vive en §8.4; acá quedan la decisión, el
  fundamento y el registro de excepciones. Duplicar la redacción crearía dos verdades
  que se desincronizan a la primera enmienda (el caso de F-36).

### Alternativas evaluadas

| Alternativa | Veredicto |
|---|---|
| **A. Frontera PORT/PRODUCTO con marcadores, índice y `SOURCE` medido sobre el bloque; escala 768/1024 mobile-first con excepciones registradas** | **Elegida.** Es la única forma de hacer chequeable en CI una hoja generada más piel escrita a mano, y la escala coincide con el plan responsive que el producto ya tenía. |
| B. Sin frontera: seguir agregando al final, sin marcadores ni índice | Descartada. Es el estado que produjo el problema: producto dentro de PORT, re-export que puede pisar piel propia y ningún check posible. |
| C. Partir el CSS en dos hojas (`port.css` + una de producto) | Descartada. No hace falta un segundo archivo para tener frontera: los marcadores ya la definen y el export apunta a una hoja. Sumaría un orden de importación y una cascada más que explicar. |
| D. Conservar los once anchos, o corregirlos a mano uno por uno | Descartada. Los off-by-one y las direcciones mezcladas no se arreglan de a un valor: hay que fijar la escala y la dirección. Corregir el port a mano viola port-primero. |
| E. `1280` como tercer breakpoint de la escala | Descartada. No hay un tercer layout: hay un cambio de densidad en el tope de contenido. Como breakpoint obligaría a todo el producto a un corte que no aporta. |
| F. `N` = líneas de la hoja original, con check sólo local | Descartada. Deja el guardrail sin diente en CI, que es lo que F-36/F-27 quieren evitar: el conteo de la hoja no es verificable desde el repo. |
| G. Depurar a mano las clases muertas de los bloques PORT | Descartada. Son material generado: el próximo export las repone y el archivo se separa de su fuente. Se resuelven re-exportando o en la deuda del port. |

### Consecuencias

* `port.css` queda con estructura legible y verificable: índice al inicio, bloques
  delimitados y `SOURCE` medible. El guardrail `lint:css` (checks `(a)`–`(e)`, en
  `scripts/check-css.mjs`) deriva 1:1 de estos puntos; su modo (`warn` → `error`) y el
  estado de la limpieza se siguen en `progress.md` / `drafts.md`, no acá.
* La regla es exigible **hoy al CSS nuevo y al bloque PRODUCTO**; el CSS existente migra
  con cada pieza que se reescribe. No hay barrido automático: la deuda vigente del
  bloque PRODUCTO se paga en su limpieza, no se convierte en excepción tácita.
* Todo corte fuera de `768`/`1024` exige una fila en el registro de excepciones de esta
  entrada; todo color nuevo, un token; todo estado nuevo, un atributo `data-*`. El
  reviewer verifica las tres cosas sin interpretación.
* Los bloques PORT no se editan para cumplir la escala: su deuda es del port y se paga
  re-exportando. Así un re-export nunca obliga a una migración masiva del producto.
* El índice es responsabilidad de revisión: el guardrail mide `SOURCE` y la escala, pero
  no valida los rangos del índice. Si un bloque se mueve, el índice se actualiza en el
  mismo cambio (y §8.4 ya prohíbe citar CSS por número de línea).
* Desbloquea la Tanda B de la deuda CSS: F-25 (los `N` de los `SOURCE`), F-26 (§8.4
  redactado), F-27 (guardrail), F-29 (clases muertas del PRODUCTO) y F-37 (cumplimiento
  del bloque PRODUCTO). La implementación es de Frontend y la redacción del estándar de
  workflow-architect; esta decisión no escribe código.
