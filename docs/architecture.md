# Arquitectura de Groasis

Documento de arquitectura inicial. Describe la estructura técnica del sistema, el esquema de datos de alto nivel, los flujos clave y la estrategia de despliegue.

---

## Visión general

Groasis es un **monolito modular** construido con Next.js 15 (App Router). La arquitectura es API-first con SSR híbrido: Server Components para renderizado eficiente, Server Actions para mutaciones directas, y API Routes para endpoints consumidos por clientes externos o futuros canales.

Los canales pueden ser diferentes (plataforma web, WhatsApp, futuros), pero **la operación es una sola**. Toda interacción converge en la agenda del negocio.

---

## Diagrama conceptual de capas

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENTES / CANALES                         │
│   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌────────────────┐  │
│   │ Webapp   │   │ WhatsApp │   │  Futuros │   │  Reserva manu- │  │
│   │ (navegador)│   │  (API)   │   │  canales │   │  al (pro)      │  │
│   └────┬─────┘   └────┬─────┘   └────┬─────┘   └───────┬────────┘  │
└───────┼───────────────┼──────────────┼─────────────────┼───────────┘
        │               │              │                 │
        ▼               ▼              ▼                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS 15 — APP ROUTER                          │
│                                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────────┐  │
│  │  Middleware  │  │  Server      │  │  Server Actions            │  │
│  │  (auth,      │  │  Components  │  │  (mutaciones directas      │  │
│  │   tenant,    │  │  (SSR,       │  │   desde formularios)       │  │
│  │   RLS)       │  │   fetch)     │  │                            │  │
│  └──────┬──────┘  └──────┬───────┘  └─────────────┬─────────────┘  │
│         │                │                        │                │
│  ┌──────▼────────────────▼────────────────────────▼─────────────┐  │
│  │              API ROUTES (REST / futuras webhooks)             │  │
│  │   Auth │ Tenants │ Profesionales │ Clientes │ Servicios       │  │
│  │   Agenda │ Reservas │ Notificaciones │ Disponibilidad        │  │
│  └──────────────────────────────┬───────────────────────────────┘  │
│                                 │                                  │
│  ┌──────────────────────────────▼───────────────────────────────┐  │
│  │              TANSTACK QUERY (client-side state)               │  │
│  │         Sincronización de agenda, caché, refetch              │  │
│  └──────────────────────────────┬───────────────────────────────┘  │
│                                 │                                  │
│  ┌──────────────────────────────▼───────────────────────────────┐  │
│  │              PUSHER / ABLY (real-time)                        │  │
│  │         Canales por tenant → agenda live, notificaciones      │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   POSTGRES (Neon)       │
                    │   + Prisma ORM          │
                    │   Row-Level Security    │
                    └─────────────────────────┘
```

### Desglose de capas

**1. Canales de entrada**
- **Webapp**: SPA dentro de Next.js, navegador del usuario.
- **WhatsApp Cloud API**: webhook incoming + API outgoing para mensajes.
- **Reserva manual**: profesional crea un turno directamente desde su dashboard.
- **Futuros canales**: se agregan sin cambiar la operación interna.

**2. Next.js App Router**
- **Middleware**: autenticación, identificación de tenant, protección de rutas.
- **Server Components**: renderizado del servidor para páginas, lists, dashboards.
- **Server Actions**: mutaciones (crear reserva, actualizar disponibilidad) sin API Routes intermedias.
- **API Routes**: endpoints REST para clientes, webhooks externos (WhatsApp).

**3. Capa de cliente**
- **TanStack Query**: gestiona el estado del servidor del lado del cliente.
- **shadcn/ui + Tailwind**: componentes de UI.
- **Pusher/Ably client SDK**: escucha canales de real-time del tenant.

**4. Capa de datos**
- **PostgreSQL** (Neon serverless): base de datos relacional.
- **Prisma**: ORM con tipos generados, migraciones y acceso seguro.
- **Row-Level Security (RLS)**: aislamiento de datos por tenant a nivel de BD.

---

## Esquema de datos de alto nivel

Las entidades principales del dominio reflejan la visión: la agenda es el núcleo operativo, toda interacción converge en ella.

### Entidades principales

```
Tenant (Barbería / Negocio de estética)
├── User (Profesional / Administrador)
│   └── roles: owner | admin | professional
├── Cliente
│   └── identidad mínima + persistente跨canales
├── Servicio
│   ├── nombre, descripción, duración (minutos)
│   └── precio
├── Horario / Disponibilidad
│   ├── regla de disponibilidad por profesional
│   ├── días de la semana, horarios de apertura/cierre
│   └── bloqueos manuales
├── Reserva / Turno
│   ├── cliente, profesional, servicio
│   ├── fecha, hora, duración
│   ├── estado: pending | confirmed | completed | cancelled
│   ├── origen: webapp | whatsapp | manual
│   └── canal de comunicación asociado
└── Notificación
    ├── tipo: confirmation | reminder | exceptional
    ├── canal: email | whatsapp
    └── destino: cliente | professional
```

### Relaciones clave

- Un **Tenant** tiene muchos **Users**, **Servicios**, **Horarios** y **Clientes**.
- Un **User** (profesional) pertenece a un **Tenant** y tiene **Horarios** de disponibilidad.
- Una **Reserva** pertenece a un **Tenant**, un **Cliente**, un **Profesional** y un **Servicio**.
- Un **Servicio** tiene una **duración** que influye en la disponibilidad.
- Una **Reserva** se crea sobre un espacio de **Disponibilidad** que satisface: horario del profesional + duración del servicio + reglas de bloqueo.

### Principio de diseño del esquema

El esquema refleja que **la disponibilidad no es solo "horario vacío"** sino que depende de:

- El horario del profesional.
- La duración del servicio solicitado.
- Los servicios que el profesional puede realizar.
- Las reservas existentes.
- Los espacios bloqueados.
- Las reglas del negocio.

---

## Flujo de autenticación

```
Usuario → Página protegida → Middleware verifica sesión → NextAuth.js
                                                                   │
                                          ┌────────────────────────┤
                                          │                        │
                                     Google OAuth              JWT session
                                     (redirect)                (roles + tenant)
                                          │                        │
                                          ▼                        ▼
                                   Callback Google          Usuario autenticado
                                   + verificación tenant     + rol + tenantId
                                          │                        │
                                          └────────────────────────┘
                                          │
                                          ▼
                                   Redirige a dashboard
                                   del tenant correcto
```

### Detalles

1. **NextAuth.js** gestiona el flujo de OAuth con Google como proveedor social principal.
2. La **sesión JWT** contiene: `userId`, `tenantId`, `role` (owner | admin | professional | client).
3. El **Middleware de Next.js** verifica la sesión y el rol en cada request.
4. El **RLS de PostgreSQL** complementa la verificación a nivel de BD, asegurando que cada tenant solo acceda a sus datos.
5. Los **roles por tenant** permiten que un mismo usuario tenga diferentes permisos según el negocio al que pertenezca.

---

## Estrategia de multitenancy

**Enfoque**: row-level security (RLS) en PostgreSQL + middleware de tenant en Next.js.

### Capa de aplicación (Next.js)

- El **Middleware** extrae el `tenantId` del JWT o del subdominio/ruta.
- Cada request se etiqueta con el tenant antes de llegar a los resolvers.
- Prisma incluye el `tenantId` en todas las queries por defecto.

### Capa de datos (PostgreSQL RLS)

- Las políticas RLS filtran filas por `tenantId` en cada tabla que lo requiera.
- Incluso si un query olvidara incluir el `tenantId` en el código, la BD lo impondría.
- Esto es una red de seguridad crítica: la agenda debe ser confiable y los datos deben estar aislados.

### Beneficio

- **Aislamiento garantizado**: los datos de un negocio nunca se mezclan con los de otro.
- **Escalabilidad**: agregar un nuevo tenant es crear un nuevo registro de Tenant, no una nueva base de datos ni una nueva aplicación.
- **Seguridad**: RLS actúa como capa definitiva, independientemente de la calidad del código de la aplicación.

---

## Integración real-time

### Proveedor

Pusher o Ably (decisión pendiente de selección exacta). Ambos ofrecen:

- Free tier suficiente para el inicio.
- Canales con permisos.
- SDKs para cliente y servidor.
- Fiabilidad y escalabilidad gestionadas.

### Arquitectura de canales

```
┌─────────────────────────────────────────────────────┐
│              CANALES POR TENANT                      │
│                                                     │
│  tenant:123:agenda      →  cambios en disponibilidad │
│  tenant:123:notifications → notificaciones nuevas   │
│  tenant:123:reservations → reservas creadas/modificadas │
│  tenant:123:whatsapp    → mensajes entrantes        │
│                                                     │
│  Todos los canales llevan el tenantId como prefijo. │
└─────────────────────────────────────────────────────┘
```

### Flujos de real-time

1. **Agenda en vivo**: cuando se crea, modifica o cancela una reserva, se publica un evento en el canal `tenant:{id}:agenda`. Los clientes suscritos (profesional y, en futuro, el cliente) ven el cambio inmediatamente.

2. **Notificaciones**: cuando Groasis genera una confirmación o detecta una situación extraordinaria, publica en `tenant:{id}:notifications`.

3. **WhatsApp incoming**: cuando llega un mensaje por WhatsApp, se publica en `tenant:{id}:whatsapp` para que el sistema lo procese (posible creación de reserva o consulta de disponibilidad).

### Principio

El real-time refuerza **"automatizar lo normal y hacer visible lo extraordinario"**: lo normal se actualiza en vivo sin intervención; lo extraordinario se notifica de forma clara y oportuna.

---

## Despliegue

### Infraestructura

| Componente | Servicio | Role |
|-----------|----------|------|
| Hosting frontend + API | Vercel | Despliegue automático desde Git, SSR, Edge Functions |
| Base de datos | Neon (Postgres serverless) | Datos del producto con RLS |
| Real-time | Pusher o Ably | Canales de actualización en vivo |
| Email (futuro) | Resend o similar | Confirmaciones de reservas |
| Dominio | Vercel DNS + custom domain | Un dominio para el producto |

### Variables de entorno clave

```
# Next.js
NEXTAUTH_URL
NEXTAUTH_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET

# Database
DATABASE_URL

# Real-time
PUSHER_APP_ID
PUSHER_KEY
PUSHER_SECRET
PUSHER_CLUSTER
# o
ABLY_APP_ID
ABLY_API_KEY

# WhatsApp (fase 5)
WHATSAPP_PHONE_NUMBER_ID
WHATSAPP_TOKEN

# Environment
NODE_ENV
```

### Pipeline

1. Push a `main` → Vercel despliega automáticamente.
2. Prisma migraciones se ejecutan como parte del build o vía `vercel postbuild`.
3. Cada tenant se identifica por `tenantId`, no por base de datos ni instancia separada.

### Consideraciones

- Vercel soporta Middleware de Next.js en el Edge, lo que permite verificar auth y tenant antes de servir cualquier página.
- Neon serverless se conecta desde Vercel Functions sin infraestructura de red a configurar.
- El monolito modular se despliega como una sola aplicación: simplifica CI/CD para 1 dev.

---

## Principios arquitectónicos

1. **API-first**: cualquier funcionalidad se accede primero como API. Los Server Actions son una extensión para el frontend; las API Routes son el contrato para canales externos.

2. **Server Components por defecto**: minimiza JavaScript del cliente. Solo interactividad real = Client Component.

3. **Tipos compartidos**: Prisma genera tipos TypeScript que se usan en servidor y (donde sea seguro) en cliente.

4. **Multitenancy desde el primer request**: no hay migración posterior. Cada feature se construye pensando en aislamiento de tenant.

5. **La agenda es el estado central**: toda mutación pasa por la lógica de disponibilidad. No se puede crear una reserva sin validar que hay espacio real para ese servicio en ese horario.

6. **Los canales son puertas, no fines**: toda entrada converge en la misma operación interna.

7. **Seguridad por defecto**: RLS + middleware + validación Zod en cada entrada.
