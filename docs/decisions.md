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
| Socket.io自建 | Requeriría infraestructura propia de WebSocket. Pusher/Ably son servicios gestionados que eliminan esa carga. |
| Astro / Qwik | No ofrecen el ecosistema de Server Actions, SSR híbrido y middleware que Next.js provee para este caso de uso. |

### Trade-offs clave

1. **Monolito vs. microservicios.** Se eligió monolito modular a cambio de simplicidad operativa. El costo es que a medida que el proyecto crezca, las fronteras entre módulos necesitarán disciplina estricta (packages internos, límites claros de responsabilidad). Esto es manejable mientras sea 1 dev.

2. **Server Components vs. Client Components.** Next.js 16 requiere decidir qué componentes son server y cuáles client. El principio aplicado: todo lo que no necesita interactividad o estado del lado del cliente es Server Component. Esto minimiza el JavaScript enviado al navegador y mejora el rendimiento.

3. **PostgreSQL serverless (Neon) vs. gestión propia.** El free tier de Neon es suficiente al inicio, pero hay límites de conexión y almacenamiento. No es la opción más barata a escala masiva, pero elimina la gestión de infraestructura de BD, que es prioridad para 1 dev.

4. **NextAuth.js vs. auth自建.** NextAuth.js es robusto y rápido de implementar, pero su flexibilidad para autenticación sin proveedor social puede requerir workarounds. Se acepta este trade-off por la velocidad que aporta.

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
| Header `x-tenant-id` (ID numérico) | El proxy (Edge) no puede resolver slug→ID (sin DB). El header携带 slug, el server resuelve. |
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
| Navegación a nueva página para reserva | Rompe el contexto y增加了 fricción |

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

**Qué se decidió:** aprobar el uso de iconos SOLAR (Solar Icons, CC BY 4.0) que no existen en `showcase-port` para el Hero: `solar:gps-linear`, tijeras, espejo, ojo, palette, cosmetic, más `public/images/brush.svg`. Se registra como excepción en `docs/drafts.md` con licencia y obligación de atribución.

**Por qué:** los iconos del port no cubren las necesidades específicas del Hero (GPS, herramientas de estética). SOLAR es open-source con licencia clara (CC BY 4.0 = obligación de atribución, no comercial restrictivo).

**Alternativas evaluadas:**
1. Aprobar con atribución diferida a M6 (elegida) — footer con créditos de iconos.
2. Rechazar — buscar alternativas del port (puede no existir equivalente).
3. Aprobar sin atribución — viola la licencia CC BY 4.0.

**Consecuencias:**
- `docs/drafts.md` registra la excepción con IDs, licencia y motivo.
- **M6** incluye sección de créditos en el footer (atribución de iconos SOLAR).
- Si el usuario rechaza después, se buscan alternativas del port para los 6 iconos.
- **Tarea para Frontend:** agregar la sección a `docs/drafts.md`.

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
por qué. Detalle histórico en `docs/history-2026-09.md`. Lo que sobrevive de esta época es
únicamente el UX (`docs/screens.md`), no la piel.
