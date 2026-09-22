# Requisitos funcionales de Groasis

Requisitos derivados de la visión del producto y habilitados por el stack tecnológico seleccionado.

---

## Módulos del producto

| Módulo | Descripción |
|--------|------------|
| **Auth** | Autenticación de profesionales, clientes y administradores con Google OAuth, Facebook, y email (password), con roles por tenant. |
| **Tenants** | Gestión del negocio de estética: datos del local, configuración, usuarios del equipo. |
| **Profesionales** | Perfil del profesional que atiende, servicios que realiza, horarios de disponibilidad. |
| **Clientes** | Identidad mínima y persistente cross-channel del cliente. |
| **Servicios** | **Catálogo global de la plataforma** + configuración por tenant (precio, duración). El admin selecciona/activa servicios del catálogo y configura su precio/duración en su negocio. |
| **Agenda / Disponibilidad** | Núcleo operativo: rules de disponibilidad, horarios, bloqueos, generación de espacios utilizables. |
| **Reservas** | Creación, modificación, cancelación y estado de los turnos desde cualquier canal. |
| **Notificaciones** | Confirmaciones, recordatorios y alertas de situaciones extraordinarias. |
| **Dashboard / Reportes** | Métricas del profesional: ocupación, facturación, fuentes de reservas, clientes nuevos. |
| **Portal Cliente** | Pantalla principal del cliente: búsqueda, filtrado, visualización de disponibilidad y reserva. |

---

## Historias de usuario clave

### Auth

- **Como profesional**, quiero autenticarme con mi cuenta de Google, para acceder rápidamente a mi operación sin recordar credenciales adicionales.
- **Como cliente**, quiero contactar al negocio por WhatsApp sin iniciar sesión, para no tener que crear una cuenta solo para reservar. (La reserva por sitio exige cuenta básica — decisión 2026-09-05.)
- **Como administrador del negocio**, quiero asignar roles dentro del equipo, para que cada miembro tenga el acceso que necesita.

### Tenants

- **Como dueño del negocio**, quiero configurar los datos de mi barbería, para que el sistema refleje la identidad de mi negocio.
- **Como administrador**, quiero invitar a otros profesionales al negocio, para que el equipo pueda usar Groasis.

### Profesionales

- **Como profesional**, quiero registrar los servicios que realizo y su duración, para que el sistema conozca mi catálogo.
- **Como profesional**, quiero definir mis horarios de disponibilidad, para que Groasis solo ofrezca espacios que yo pueda atender.

### Clientes

- **Como cliente**, quiero que Groasis me reconozca independientemente del canal que use, para no tener que repetir mi información.
- **Como cliente**, quiero que mi identidad sea mínima y persistente, para no sentir que estoy siendo perfilado excesivamente.

> **Modelo (decidido 2026-09-03, actualizado 2026-09-05):** el cliente SIEMPRE es un `user` (identidad global). No hay tabla `clients` separada. La reserva por sitio exige cuenta básica; sin cuenta solo vía WhatsApp (el bot pide mínimos en el chat). El admin puede agregar clientes manualmente creando un `user` sin cuentas de auth.

### Servicios

- **Como profesional**, quiero que el sistema conozca el **catálogo global de servicios** (corte, barba, color, etc.) y poder **activa**r los que ofrezco con mi duración y precio, para que el sistema los ofrezca al momento de reservar.
- **Como administrador**, quiero activar o inactivar servicios (config por-tenant) y ajustar precio/duración, para controlar qué se ofrece en cada momento.

### Agenda / Disponibilidad

- **Como profesional**, quiero ver mi agenda como un calendario visual (semana/día), para tener a la vista toda mi operación.
- **Como sistema**, quiero calcular la disponibilidad real considerando el horario del profesional, la duración del servicio y las reservas existentes, para que el cliente solo vea espacios que realmente pueda utilizar.
- **Como profesional**, quiero bloquear espacios de mi agenda, para reservar tiempos que no están disponibles para atención (descansos, reuniones).
- **Como sistema**, quiero que la disponibilidad dependa del servicio solicitado (no solo del horario), para que el cliente no vea espacios que no puede usar para ese servicio específico.

### Reservas

- **Como cliente**, quiero reservar un turno seleccionando servicio, profesional y horario disponible, para confirmar mi asistencia.
- **Como profesional**, quiero crear una reserva manualmente (cliente llega al local), para que se integre a la misma agenda que las reservas digitales.
- **Como cliente**, quiero recibir confirmación automática al reservar, para tener seguridad de que mi turno está grabado.
- **Como sistema**, quiero gestionar el ciclo de vida de la reserva (pending → confirmed → completed/cancelled), para mantener la agenda confiable.
- **Como cliente**, quiero cancelar o modificar mi reserva, para que el profesional pueda reutilizar ese espacio.

### Notificaciones

- **Como profesional**, quiero recibir notificación cuando llegue una reserva nueva, para estar al tanto de la operación.
- **Como sistema**, quiero enviar confirmaciones por email al cliente, para reducir la fricción de la comunicación.
- **Como sistema**, quiero notificar al profesional cuando una situación requiera decisión humana, para hacer visible lo extraordinario.

### Dashboard / Reportes

- **Como profesional**, quiero ver cuántos clientes atendí y cuántos turnos tuve hoy, para comprender cómo fue mi jornada.
- **Como profesional**, quiero ver cuánto facturé y de qué servicios, para tomar decisiones sobre mi negocio.
- **Como profesional**, quiero saber de dónde llegaron las reservas (webapp, WhatsApp, manual), para entender mis fuentes de clientes.

### Portal Cliente

- **Como cliente**, quiero ver las barberías cercanas que tienen turnos disponibles para los servicios que necesito, para encontrar opciones rápidamente.
- **Como cliente**, quiero filtrar por servicios y rango de día/horario, para ver solo lo que me interesa.
- **Como cliente**, quiero ver indicadores de encaje sin texto excesivo (glifo + secciones), para entender de un vistazo qué opciones son mejores.
- **Como cliente**, quiero ver qué servicios ofrece cada barbería y cuáles coinciden con mi selección, para saber si puedo reservar lo que necesito.
- **Como cliente**, quiero reservar por el sitio con mi cuenta o por WhatsApp sin cuenta, para elegir el camino que prefiera.
- **Como cliente**, quiero marcar favoritas y priorizar por rating/precio/distancia/favoritas, para decidir sin revisar todas las opciones.
- **Como cliente**, quiero buscar un local específico con sugerencias (favoritas, últimas, cercanas), para sacar turno donde siempre.
- **Como cliente**, quiero que mis filtros se conserven si tengo que loguearme a mitad de la reserva, para no perder lo elegido.

> **Cambio (2026-09-05):** la reserva por sitio **exige cuenta básica**; WhatsApp no pide cuenta (el bot pide mínimos en chat). El filtro nunca bloquea: las no ajustadas se muestran en `Seguir explorando` y el popup propone lo más cercano.

---

## Criterios de aceptación mínimos por módulo

### Auth

- Dado que un administrador inicia sesión → entonces el sistema le asigna su rol y tenant → y lo redirige a su dashboard.
- Dado que un usuario no autenticado intenta ver la agenda → entonces se le redirige al flujo de login.
- Dado que un miembro del equipo tiene el rol "admin" dentro del tenant → entonces puede invitar y asignar roles a otros miembros del equipo.

### Tenants

- Dado que el Developer crea un tenant → entonces el sistema configura el negocio con sus datos básicos → y se asigna un **Admin** al tenant (no existe rol OWNER por-tenant; el "dueño" se representa como Admin).
- Dado que un admin invita a un profesional por email → entonces el profesional recibe una invitación → y puede unirse al negocio con su cuenta de Google.

### Agenda / Disponibilidad

- Dado que un cliente busca un servicio → entonces el sistema muestra solo los horarios donde cabe ese servicio → considerando el horario del profesional, la duración del servicio y las reservas existentes.
- Dado que un profesional bloquea un espacio → entonces ese espacio no aparece como disponible para nadie.
- Dado que el sistema calcula disponibilidad → entonces responde a esta pregunta: "¿Este horario puede utilizarse para este servicio?" y no solo "¿Este horario está vacío?".

### Reservas

- Dado que un cliente selecciona un horario disponible para un servicio → entonces al confirmar la reserva → el sistema crea el turno con estado "confirmed" → notifica al profesional → y actualiza la agenda en real-time.
- Dado que un profesional crea una reserva manual → entonces el turno se origina como "manual" → pero aparece en la misma agenda que las reservas digitales.
- Dado que una reserva se cancela → entonces el espacio vuelve a estar disponible → y el cliente recibe una confirmación de cancelación.

### Notificaciones

- Dado que se crea una reserva → entonces el profesional recibe una notificación → y el cliente recibe una confirmación por email.
- Dado que el sistema detecta una situación extraordinaria → entonces notifica al profesional de forma clara y oportuna.

### Dashboard

- Dado que el profesional abre su dashboard → entonces ve métricas del día: turnos atendidos, ocupación, facturación aproximada → sin cargas de datos lentas.

### Portal Cliente

- Dado que el cliente entra a la pantalla principal → entonces ve hero (Qué/Dónde/Cuándo) + explorer (mapa + secciones) → sin necesidad de cuenta para explorar.
- Dado que el cliente selecciona servicios → entonces el mapa y las cards se actualizan mostrando encaje por secciones → con glifo de plenitud + Recomendada.
- Dado que el cliente ajusta día/horario/distancia/precio → entonces los resultados se filtran/ordenan dentro de cada bloque → en tiempo real con conteo.
- Dado que el cliente toca "Reservar" en una card → entonces se abre el popup con servicios pre-seleccionados y slot más cercano → sin navegar a otra página.
- Dado que el cliente toca "Confirmar" sin sesión → entonces el mismo popup pasa a estado auth → al volver conserva filtros y elecciones.
- Dado que el cliente toca "WhatsApp" → entonces (interino) ve aviso "en desarrollo"; futuro: abre `wa.me` con mensaje pre-armado con contexto → sin pedir cuenta en web.
- Dado que hay más locales que una página → entonces ve `Mostrar más` que agrega cards + pins progresivamente.

---

## Requisitos no funcionales

### Performance

- **Agenda cargada en < 1 segundo** en la conexión del profesional.
- **Disponibilidad calculada en < 500ms** al abrir el selector de turnos.
- **Real-time < 500ms** de latencia en la actualización de la agenda.
- **SSR híbrido**: páginas públicas y del dashboard renderizadas en servidor para velocidad inicial.

### Seguridad

- **Row-Level Security (RLS)** en PostgreSQL: cada tenant solo ve sus datos a nivel de base de datos.
- **Validación con Zod** en cada entrada: todos los inputs del usuario se validan antes de procesarse.
- **Middleware de Next.js**: autenticación y autorización verificadas antes de servir cualquier recurso.
- **Roles por tenant**: cada acción se verifica contra el rol del usuario dentro del tenant.
- **JWT seguro**: sesiones firmadas con `AUTH_SECRET`, cookies con atributos de seguridad.

### Accesibilidad (a11y)

- **Componentes sobre la primitiva accesible `@base-ui/react`** (accesibilidad de base) + patrones a11y propios (`focus-visible`, ARIA en checkbox/slider/toggle): accesibilidad garantizada por defecto.
- **Navegación por teclado** funcional en toda la aplicación.
- **Contraste adecuado** según estándares WCAG.
- **Screen reader compatible**: semántica HTML correcta en todas las páginas.

### SEO

- **Server Components** para páginas que necesitan indexación (futuro descubrimiento de negocios).
- **Meta tags dinámicos** generados por servidor para cada página relevante.
- **Renderizado rápido** mediante SSR híbrido para que los motores de búsqueda puedan leer el contenido.

### Confiabilidad

- **La agenda debe ser confiable**: toda automatización depende de que la información sobre disponibilidad y reservas sea coherente.
- **Migraciones de Prisma versionadas**: cualquier cambio de esquema es rastreable y reversible.
- **Tipos de TypeScript compartidos**: minimizan errores en tiempo de ejecución.

### Mantenibilidad

- **Monolito modular**: cada módulo tiene responsabilidad clara, pero se despliega como un todo.
- **Documentación de decisiones** actualizada en `docs/decisions.md`.
- **Roadmap visible** en `docs/roadmap.md` para mantener el foco.

### Escalabilidad inicial

- **Neon serverless**: escala automáticamente sin configuración.
- **Vercel**: despliega automáticamente con cada push.
- **Pusher/Ably**: gestiona conexiones real-time sin infraestructura propia.
- **Multitenancy**: agregar un nuevo negocio no requiere nueva infraestructura.
