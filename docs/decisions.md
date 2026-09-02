# Decisiones clave del proyecto

Este documento registra las decisiones técnicas y de producto más relevantes, sus motivos, alternativas evaluadas y sus consecuencias. Toda decisión futura debe poder justificarse en relación con la visión de Groasis.

---

## Decisión de stack tecnológico

### Qué se decidió

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 15 (App Router) |
| Lenguaje | TypeScript |
| ORM / BD | Prisma + PostgreSQL |
| Auth | NextAuth.js (Google OAuth + JWT + roles por tenant) |
| UI | shadcn/ui + Tailwind CSS |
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

8. **shadcn/ui + Tailwind.** Componentes accesibles, personalizables y construidos sobre Radix UI. Permiten construir la experiencia del profesional y del cliente sin gastar tiempo en diseño base. La simplicidad visual refuerza el principio de "la complejidad debe permanecer detrás".

9. **TanStack Query.** Gestión del estado del servidor del lado del cliente. Elimina la carga manual de estados de carga, errores y caché de la agenda. El profesional ve siempre la información actualizada sin esfuerzos de sincronización manual.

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

2. **Server Components vs. Client Components.** Next.js 15 requiere decidir qué componentes son server y cuáles client. El principio aplicado: todo lo que no necesita interactividad o estado del lado del cliente es Server Component. Esto minimiza el JavaScript enviado al navegador y mejora el rendimiento.

3. **PostgreSQL serverless (Neon) vs. gestión propia.** El free tier de Neon es suficiente al inicio, pero hay límites de conexión y almacenamiento. No es la opción más barata a escala masiva, pero elimina la gestión de infraestructura de BD, que es prioridad para 1 dev.

4. **NextAuth.js vs. auth自建.** NextAuth.js es robusto y rápido de implementar, pero su flexibilidad para autenticación sin proveedor social puede requerir workarounds. Se acepta este trade-off por la velocidad que aporta.

5. **shadcn/ui como base de UI.** No es un framework de componentes "completo" como Material UI o Ant Design. Requiere construir los componentes desde una base, lo que da más control pero más trabajo inicial. Se acepta porque la experiencia de usuario de Groasis debe ser propia, no genérica.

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

**Qué se decidió:** Tres métodos de login para profesionales y administradores del negocio.

| Proveedor | Tipo | Campos que provee |
|-----------|------|-------------------|
| Google | OAuth | name, email, image |
| Facebook | OAuth | name, email, image |
| Email | Magic Link | Solo email |

**Por qué se eligió:**
1. Google y Facebook cubren la mayoría de usuarios profesionales
2. Email (Magic Link) es alternativa para quien no quiere usar redes sociales
3. Instagram no ofrece OAuth para login (limitación de Meta), se descarta
4. El nombre y apellido se auto-completan desde Google/Facebook sin pedirlos

**Flujo de registro:**
1. Profesional hace click en "Continuar con Google/Facebook"
2. Si es primera vez → se crea la cuenta automáticamente con datos del proveedor
3. Si ya tiene cuenta → se loguea directamente
4. Si usa email → recibe link mágico, hace click, se loguea

**Trade-offs:**
- Instagram como login no es posible (Meta no lo permite)
- Facebook puede requerir revisión de permisos de la app en Meta Developer Console
- Magic Link requiere proveedor de email transaccional (Resend o similar)

### Decisión de datos mínimos del usuario

**Qué se decidió:** Los usuarios (profesionales/administradores) deben proporcionar nombre y apellido obligatoriamente. Edad y género son opcionales.

| Campo | Tipo | Obligatorio | Notas |
|-------|------|-------------|-------|
| name | String | Sí | Nombre del usuario |
| surname | String | Sí | Apellido del usuario |
| age | Int | No | Edad aproximada |
| gender | String | No | Valores: male, female, other, prefer_not_to_say |

**Por qué se eligió:**
1. Nombre y apellido son necesarios para que el barbero sepa quién agenda
2. Edad y género son útiles para estadísticas pero no son esenciales
3. Los campos se auto-completan desde Google/Facebook cuando están disponibles
4. El usuario puede completar o editar después desde su perfil

**Nota:** Estos datos pertenecen al USER (profesional/admin). Los datos del CLIENTE (quien reserva) se definirán en la Fase 3.

### Decisiones pendientes

Las siguientes decisiones quedan abiertas y se abordarán en las fases correspondientes:

| Decisión | Contexto | Fase estimada |
|----------|---------|---------------|
| Proveedor real-time exacto (Pusher vs. Ably) | Ambos ofrecen free tier y canales por tenant. Se evaluará según precio, SDK y estabilidad. | Fase 4 |
| WhatsApp Cloud API vs. Twilio para mensajería | La visión menciona WhatsApp como canal principal. Hay que definir si se usa WhatsApp Cloud API directa (Meta) o un intermediario como Twilio. | Fase 5 |
| Estrategia de identidad del cliente cross-channel | Cómo vincular un cliente de WhatsApp con uno de la webapp. Se necesitará un mecanismo de matching mínimo. | Fase 3-5 |
| Esquema de precios de servicios | ¿Cómo se asocian precios a servicios y cómo se reflejan en la disponibilidad? | Fase 1 |
| Proveedor de email para confirmaciones | Resend, SendGrid, o servicio similar para confirmaciones de reservas por email. | Fase 3 |
| Estrategia de rating externo | Cómo integrar valoraciones de plataformas de mapas sin construir un sistema de reseñas propio. | Fase 6 |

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

El diseño detallado de la pantalla principal se encuentra en `docs/design.md`.

---

## Decisión de paleta de colores

### Qué se decidió

Paleta oficial de 12 colores para Groasis:

| HEX | Color | Rol |
|---|---|---|
| `#144b53` | Teal oscuro | Primary / background dark |
| `#227883` | Teal medio | Primary |
| `#5ec0a3` | Menta claro | Accent / disponible |
| `#96d5c9` | Menta suave | Surface |
| `#baded5` | Menta muy claro | Background light |
| `#a0f9f9` | Cian brillante | Highlight |
| `#ff8d42` | Naranja cálido | Accent / dorado |
| `#ffc89a` | Durazno claro | Surface cálido |
| `#593c3c` | Marrón oscuro | Texto principal |
| `#ea1717` | Rojo | Error / destructive |
| `#f1a600` | Dorado/ámbar | Accent premium |
| `#27b32b` | Verde | Success / disponible |

### Por qué se eligió

1. **Teal = oasis.** Los tonos teal evocan agua, calma y frescura — conecta directamente con el nombre "Groasis" (oasis donde convergen canales).

2. **Naranja/dorado = barbería.** El naranja cálido y el dorado transmiten elegancia, calidez y sofisticación — cualidades asociadas a las barberías de calidad.

3. **Menta = modernidad.** Los tonos de menta dan un feel fresco, limpio y actual — sin ser genérico como el azul de muchas startups.

4. **Marrón oscuro = texto cálido.** En lugar de negro puro, el marrón oscuro (#593c3c) da calidez a la interfaz y mantiene buena legibilidad.

5. **Combinación única.** La mezcla de teal + naranja/dorado es inconfundible y memorable. No se parece a ninguna app de gestión genérica.

### Alternativas evaluadas

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Paleta azul genérica (Tailwind blue) | No transmite oasis, ni barbería, ni elegancia. Demasiado "tech startup". |
| Paleta verde puro | Podría funcionar para "oasis" pero pierde la elegancia de la barbería. |
| Paleta oscura con dorado | Demasiado formal, no transmite calma ni frescura. |

### Consecuencias

**Diseño:**
- La paleta define la identidad visual completa de la app
- Los colores de disponibilidad (verde/ámbar/rojo) están integrados en la paleta
- El dark mode usará los tonos teal oscuro como base
- El light mode usará los tonos de menta como superficies

**shadcn/ui:**
- El style "New York" con esta paleta dará una UI elegante y moderna
- Los colores primarios serán los tonos teal
- Los accent serán los tonos naranja/dorado

**Tailwind:**
- Los colores se mapean directamente a la config de Tailwind
- Se pueden generar escalas completas (50-950) a partir de estos colores base

### Decisión de dark mode

**Qué se decidió:** Paleta dark mode de 13 colores derivada de la paleta light usando principios de teoría del color.

**Principios aplicados:**
1. **Sin negro puro.** Background `#0a1a1a` con tinte teal, no #000000
2. **Texto off-white.** `#e0e0e0` en lugar de #ffffff para reducir fatiga visual
3. **Elevación por luminosidad.** Superficies más altas = más claras
4. **Aumento de saturación.** Colores de disponibilidad más brillantes en dark
5. **Superficies con tinte.** Superficies dark mantienen tinte teal de la marca
6. **Contraste WCAG.** Todos los pares pasan AA (4.5:1 mínimo)

**Colores dark generados:**

| HEX | Rol | Equivalente light |
|---|---|---|
| `#0a1a1a` | Background | `#baded5` |
| `#0f2424` | Card | `#ffffff` |
| `#153030` | Surface 2 | `#f8f8f8` |
| `#1a3a3a` | Border | `#dcdeDA` |
| `#e0e0e0` | Texto principal | `#593c3c` |
| `#a0a0a0` | Texto secundario | `#7a7a7a` |
| `#70e0b0` | Accent disponible | `#5ec0a3` |
| `#88c8a8` | Surface teal | `#96d5c9` |
| `#ffb866` | Accent dorado | `#ff8d42` |
| `#ffc080` | Surface cálido | `#ffc89a` |
| `#ff5555` | Error | `#ea1717` |
| `#ffcc33` | Accent premium | `#f1a600` |
| `#55dd55` | Success | `#27b32b` |

**Por qué se aplicaron estos principios:**
- El negro puro (#000000) causa fatiga visual y problemas en OLED
- El blanco puro (#ffffff) sobre fondo oscuro genera "halation" (el texto parece brillar)
- Los colores saturados se ven más intensos en fondos oscuros, por eso se aumenta brillo
- Las superiores con tinte teal mantienen la identidad de marca en ambos modos

### Decisión de paleta del logo

**Qué se decidió:** Paleta de 4 colores para el logo, derivada de la paleta oficial.

| HEX | Color | Elemento |
|---|---|---|
| `#686766` | Gris metal | Navajas — acero, herramientas, barbería |
| `#227883` | Teal | Oasis — agua, calma, corazón de la marca |
| `#429b6e` | Verde | Planta — naturaleza, crecimiento, frescura |
| `#282f32` | Gris oscuro | Borde/texto — legible, profesional, marco del logo |

**Por qué se eligió:**

1. **Gris metal para navajas.** Acero real, herramientas de barbero. Neutral pero preciso.

2. **Teal para oasis.** Es el color central de la marca. Agua, calma, el corazón de Groasis. Mismo color que la UI.

3. **Verde para planta.** Naturaleza, crecimiento. Contraste claro con el teal (verde vs azul-verde).

4. **Gris oscuro para borde/texto.** Marco sólido, legible, profesional.

**Alternativas evaluadas:**

| Alternativa | Razón de descarte |
|-------------|-------------------|
| Azul `#2e80b7` para oasis | No es teal — desconectado de la identidad de marca |
| Marrón `#593c3c` para navajas | El usuario prefirió gris metálico (acero real) |
| Dorado `#c9a96e` para navajas | El usuario prefirió gris neutro |

---

## Decisiones futuras por tomar

Se irán documentando conforme se tomen. El criterio para documentar una decisión: si afecta la arquitectura, la experiencia de usuario o la estructura del código, merece registro aquí.

Cualquier decisión debe poder responder:

> ¿Esto hace que Groasis sea mejor gestionando y automatizando la relación entre el negocio y sus clientes, o estamos construyendo otra cosa?
