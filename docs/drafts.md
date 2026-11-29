# Borradores pendientes — contratos y decisiones no aprobadas

> **Hogar único de propuestas.** Todo lo de este archivo es BORRADOR: no está aceptado,
> no hay migraciones aplicadas ni endpoints implementados. Solo existen los validators
> Zod en `src/lib/validators/` (contratos de entrada) y los mocks en `src/lib/mock/`
> (forma sin cálculo real). Nada se implementa sin aprobación del usuario (vía Planner).
> Cuando una propuesta se apruebe, sale de acá al documento vigente que corresponda
> (`architecture.md`, `decisions.md`, `data-layer.md`, schema + migración).

Origen: propuestas del Architect del 2026-09-05 para la main page redefinida
(Hero + Header + Explorer + B2B). Detalle de producto en `decisions.md` y `screens.md`.

---

## 1. Favoritas (tabla nueva propuesta)

Lista de negocios favoritos del cliente con cuenta. Usos: priorizar por favoritas (default),
filtro `Solo favoritas`, sugerencias de búsqueda y ♥ en cards.

**Modelo propuesto** (no aplicado):

```prisma
model Favorita {
  id        Int      @id @default(autoincrement())
  userId    String   // cuid → User.id (identidad GLOBAL, no scoped)
  tenantId  Int      // → Tenant.id
  createdAt DateTime @default(now())
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  @@unique([userId, tenantId])
  @@index([userId])
  @@map("favoritas")
}
```

**Decisiones propuestas:** no es tenant-scoped ni lleva RLS de tenant (el aislamiento lo da
`userId` desde la sesión, nunca del body); un solo modelo con `@@unique` (toggle por upsert);
índice líder en `userId`. Alternativa descartada: tabla con `tenantId` + RLS.

**Endpoints propuestos:** `POST /api/favorites` (toggle), `GET /api/favorites`
(`{tenantIds, total}`), filtro `favoritas=true` en `GET /api/search`. `userId` siempre
de la sesión.

**Validators:** `src/lib/validators/favorites.ts`.

**Pendientes:** favoritas de visitante (localStorage + sincronización al loguear) — evaluar
en Fase 3; ♥ display-only de la minicard consume el mismo `isFavorite`.

---

## 2. Mis reservas (contrato para usuario con cuenta)

El usuario logueado ve sus reservas y cancela las aún no atendidas.

- **`GET /api/reservas/mis-reservas`** — query: `status?` (confirmed/completed/cancelled),
  `cursor?` opaco, `limit` (default 20, máx 50). Respuesta: `ClientBookingDTO` (bookingId,
  tenant, empleado, horarios, status, source, servicios con precio/duración, total,
  `canCancel`). El backend solo recibe `status` y cursor; los filtros los conserva el
  Frontend (decisión 2026-09-05).
- **`POST /api/reservas/:id/cancelar`** — body: `reason?` (máx 500, opcional, preparado a
  futuro). Solo si `status ∈ {pending, confirmed}` y `startAt` futuro; si no, `409`.
  No borra la fila (se conserva para estadísticas) y el slot vuelve a la agenda.

Alternativas descartadas: cancelar por `PATCH` (POST de acción es más claro); permitir
cancelar `completed`/`no_show` (lo corrige el negocio desde el dashboard).

**Validators:** `src/lib/validators/bookings.ts`.

**Pendientes:** política/ventana de cancelación configurable por tenant (Fase 1, story
"modificar mi reserva").

---

## 3. Disponibilidad / slots (Fase 2, contrato GET)

El popup de reserva necesita **slots concretos** (hora de inicio) para una combinación de
servicios + día, opcionalmente un profesional.

**`GET /api/tenants/:slug/disponibilidad`** — query: `services=[ids]` (obligatorio),
`profesionalId?`, `desde=yyyy-mm-dd` (obligatorio), `hasta?` (default desde+7),
`desdeHora?`/`hastaHora?` (informativo), `incluirCercano=true` (default, materializa
"si no hay hueco: lo más cercano, nunca vacío seco"). Respuesta `SlotsResponseDTO`:
tenant, empleados que atienden la combinación, `slots[{date,time,employeeId,endTime}]`,
`closest?`, `totalDurationMinutes`, `totalPrice`.

**Reglas del motor (a implementar en Fase 2):** horario del empleado − excepciones −
turnos ocupados; la duración (Σ `timeBlocks` × granularidad 5 min) debe caber entera.
El backend resuelve la hora de inicio; el front no arma slots.

Alternativas descartadas: devolver dato crudo y que el front calcule (duplica lógica y
viola "la complejidad permanece detrás").

**Validators:** `src/lib/validators/slots.ts`.

**Pendientes:** dos servicios simultáneos en profesionales distintos; re-cálculo
automático al cancelar.

---

## 4. Búsqueda / paginación / Priorizar (firma de query)

Firma `GET /api/search` que alimenta los 4 bloques del Explorer + mapa + `Mostrar más`:
`q?`, `servicios?` (máx 20), `cuando?` (desde/hasta, null = sin límite), `hora?`,
`ubicacion?` (lat/lng), `hastaKm?` (≤200), `desdeKm?`, `hastaPrecio?` (sobre la suma de
elegidos), `desdePrecio?`, `priorizarPor?` (default favoritas/rating/precio/distancia),
`soloFavoritas?`, `cursor?` opaco, `limit?` (1–10, default 10).

> **Nota (2026-10-23):** la UI retiró el toggle `Solo favoritas` (recorte
> duro que escondía bloques): el criterio favoritas vive dentro de
> `priorizarPor` y el preseleccionado es la cabeza de la cascada.
> `soloFavoritas?` queda en este borrador por si el recorte vuelve en otra
> fase (decisión 2026-10-23 en `decisions.md`).

**Pisos (`desdeKm`/`desdePrecio`, 2026-10-07):** el panel de filtros pasó a tener piso y
techo por rango, así que la distancia y el precio se piden de a pares. Reglas ya
implementadas (parseo en `hero-params.ts`, mock en `mock/search.ts`, Zod en
`validators/search.ts`):

- **Rango invertido = se pierde el techo, no el piso** (igual que en `desde/hasta`): si
  `desde > hasta`, el tope se descarta y el piso manda.
- **Tope incumplido → `parciales`** (falta algo: es un local más caro de lo pedido).
- **Piso incumplido → `explorando`** (no es que falte algo: es otro rango). Solo se
  compara si hay `ubicacion?`; sin centro no hay distancia que medir.

**Respuesta:** `recomendada?` + `coincidencias[]` + `parciales[]` + `explorando[]` +
`nextCursor` + `total`. **Bloques fijos por `fit`; `priorizarPor` solo ordena dentro
de cada bloque** (una parcial barata nunca salta sobre una completa). `total` aproximado
para conteo en vivo. Paginación por cursor (nunca offset). Distancia por haversine en SQL.

Alternativas descartadas: paginar por bloque; sort global que mezcle bloques; scroll
infinito puro (el mapa necesita cargas finitas).

**Validators:** `src/lib/validators/search.ts`. **Mock con la misma forma:**
`src/lib/mock/search.ts`.

**Pendientes:** sugerencias del buscador (últimas/cercanas además de favoritas);
exactitud de `total`.

> **CERRADA (2026-11-16).** El usuario dice **10**: cada tanda de la lista son 10
> locales, y `SEARCH_PAGE_SIZE` (10) ya dice lo mismo que el `limit` del contrato
> (1-10, default 10). Decisión en `decisions.md` (2026-11-16), con el matiz que
> sigue. Lo que queda para otra rama (Fase 2, query real): que el corte pase a
> ser sobre la lista entera (hoy es **por bloque**: `slice(0, 10)` de cada
> bloque, así que la barra puede mostrar 30 sin que exista un botón) y que el
> mock tenga más de 10 locales en un bloque para que el botón sea observable
> (hoy son 9 en un balance 3/3/3 y ningún bloque pasa de 10).

---

## 5. Precio total (regla de cálculo y congelado)

1. En popup/card/filtro: total = **suma de `tenant_services.price`** de los elegidos
   (override `employee_services.price` si hay profesional elegido). El filtro `hastaPrecio`
   compara contra esa suma.
2. Al confirmar: `BookingService` **congela** `durationMinutes` + `price` del momento.
3. El `total` listado = `SUM(bookingServices.price)` del detalle congelado, nunca
   re-computado contra precios actuales. Los DTOs exponen `price` como number.

Alternativas descartadas: columna total derivada en `Booking` (viola 3FN); recalcular al
listar (rompe el histórico).

**Pendientes:** redondeo/formato ARS; override cuando el empleado no atiende un servicio
elegido (se excluye y se marca parcial).

---

## 6. WhatsApp sin cuenta (bloqueante del bot, no de maquetar)

Reserva por sitio exige cuenta; WhatsApp sin cuenta en web; el bot pide mínimos en el chat
(nombre/apellido/edad). Proyecto 100% gratuito como constraint.

- **Identidad:** el cliente siempre es `User`. `WhatsappContact.phoneNumber` (E.164, único)
  es el puente cross-channel. En V2 el bot crea/actualiza `User` sin credenciales y lo
  asocia; el login web posterior asocia por número.
- **`BookingSource.WHATSAPP` ya existe**; la reserva converge en la misma agenda.
  `Tenant.phone` es el destino de `wa.me` (si falta, el botón no se habilita).
- **V1 (MVP propuesto):** deep-link `wa.me/<digits>?text=<contexto>` con mensaje pre-armado
  (tenant + elegidos + rango). Costo $0, sin BSP/webhook/verificación. El front nunca arma
  URLs: usa `buildWaMeUrl` y el `waMeUrl` pre-armado por el backend.
- **V2 (futuro, no gratuito):** bot Cloud API con webhook + `chat_context` por contacto
  (tabla propuesta `whatsapp_chat_context`, a definir en Fase 5, no ahora). Solo si el costo
  se acepta o se consigue patrocinio.

Alternativas descartadas: Cloud API desde el día 1 (costo); Twilio (costo + intermediario);
formulario web previo a WhatsApp (decisión 2026-09-05: que pida el bot).

**Validators:** `src/lib/validators/whatsapp.ts` (`buildWaMeUrl`, schemas E.164/identidad/contexto).

**Decisiones a confirmar (Planner/usuario):** ¿V1 para el MVP? ¿User-sin-cuenta + matching
por teléfono? ¿`chat_context` recién en Fase 5?

> §7 (iconos Solar) cerrada 2026-09-23: la excepción aprobada vive en `decisions.md`
> (§ Iconos externos); el detalle de faltantes del port, en `docs/history/history-2026-09.md`.

---

## 10. OAuth usuarios nuevos — el paso vive en el modal, no en una página nueva (2026-10-10)

> **Propuesta del usuario, validada por Architect y cerrada 2026-10-10 con la
> opción A (popup con fallback).** El hogar canónico es `architecture.md` §5.6
> (variante modal) y `decisions.md`. Abajo se conserva el texto original como
> registro.

### El problema que resuelve

`architecture.md §5.6` manda al usuario a `/completar-registro`. Eso obliga a
diseñar una pantalla nueva con el mismo lenguaje del registro, y saca al usuario
del contexto: la home se descarga, el modal se destruye y el usuario aterriza en
otra pantalla sin explicación de por qué.

### Lo que se propone

**El modal de registro se queda** y abre solo, en el paso que falte.

| Paso | Contenido | Con OAuth | Estado en la vista |
| --- | --- | --- | --- |
| 1 · Tu cuenta | email | siempre llega | **completado**, con el email a la derecha |
| 2 · Tu nombre | nombre | siempre llega | **completado**, no editable |
| 2 · Tu nombre | apellido | **a veces** | si viene vacío, el paso **no** se completa y se pide solo ese campo |
| 3 · Sobre vos | edad + género | nunca llega | **se pide** (el único casi siempre) |

**`Atrás` se deshabilita solo**, sin regla especial: se apaga cuando no hay ningún
paso editable anterior. Si el apellido faltaba, hay uno editable antes → `Atrás`
funciona; si no, el 3 es el primero → `Atrás` apagado.

### El dato que manda en el diseño: **el apellido no es confiable**

No se puede marcar el paso 2 como completado e ineditable sin más, porque
`surname` es `NOT NULL` y **los dos proveedores lo traen vacío con frecuencia**:

- **Google**: `defaultProfile` devuelve `id/name/email/image` y **descarta**
  `given_name`/`family_name` (`architecture.md §5.6`). Hay que pedir `family_name`
  explícitamente, y aun así viene vacío en muchas cuentas (el usuario pone un
  nombre de display y nada más).
- **Facebook**: por defecto solo `id,name,email,picture`; `last_name` requiere
  pedirlo y tampoco está garantizado.

Si se completara el paso 2 en bloqueado con el apellido vacío, la cuenta no
podría crearse — **es exactamente el bug que §5.6 arregla**. Por eso el paso 2 se
completa solo cuando el apellido **viene no vacío**; si no, se pide.

### Flujo propuesto (sin página nueva)

1. Click en "Continuar con Google" dentro del modal.
2. Se abre un **popup** de Google. La página principal **no** se navega; el modal
   queda en estado cargando. (Requiere `signIn(provider, { redirect: false })` →
   `window.open(res.url)`; el polling de sesión ya existe: `leerSesion()` en
   `AuthModal` consulta `/api/auth/session`.)
3. El popup llega a `/api/auth/callback/google`. El backend —igual que hoy—
   intercepta **antes** del INSERT: guarda el perfil en la cookie pendiente
cifrada y, en vez de redirigir a `/completar-registro`, manda al popup a
  cerrarse.
4. La página principal detecta la cookie y **reabre el modal solo, en el paso que
   falte**, con 1 y 2 ya completados.
5. El usuario completa edad + género → "Crear cuenta".
6. Se **relanza el OAuth** con el mismo proveedor. Google ya tiene sesión, así que
   es un rebote de ms y el modal sigue en cargando: no se percibe. El backend
   ahora sí crea el User completo y borra la cookie.
7. El usuario queda adentro, en la home, sin haber visto nunca otra pantalla.

El paso 6 es el que sorprende: hay que "volver a pasar" por el proveedor porque la
`Account` se crea en el callback. Es el mismo relanzamiento que ya preveía §5.6
paso 4, solo que acá no hay un corte visual.

### Qué cambia el backend (Developer)

- `callbacks.signIn`: cuando no hay cuenta linkeada, **dejar de redirigir a
  `/completar-registro`**; guardar el perfil en la cookie pendiente y devolver un
  cierre/redirección del popup. La cookie debe poder distinguir dos cosas:
  **perfil pendiente** (se está por pedir el resto) y **datos ya completos**
  (listo para crear).
- La cookie ya no lleva solo `{ age, gender, surname?, callbackUrl }`: ahora lleva
  también `provider`, `email`, `name` y `surname?` para que el modal los muestre.
  Sigue sin llevar tokens OAuth.
- **No se necesita `savePendingOAuth` con la forma anterior**: el guardado y el
  relanzamiento se pueden hacer con la misma cookie de una fase y otra. Si se
  prefiere mantener la action, su input pasa a `{ provider, email, name,
  surname?, age, gender, callbackUrl? }` y su retorno sigue
  `{ ok: true } | { ok: false, error }`.
- `proxy.ts`: sin cambios (la ruta sigue siendo pública; ahora ni siquiera existe).

### Qué cambia el frontend (Frontend, después de la validación)

- Extraer el stepper del registro a un componente reutilizable
  (`components/organisms/auth/RegisterStepper.tsx`) con un modo
  `solo-lo-que-falta`: recibe qué pasos vienen completados y renderiza el resto.
  Esto resuelve además el hallazgo de review **#21** (`AuthModal` tiene 722
  líneas).
- El modal se abre solo, en el paso que falte, leyendo la cookie desde el server
  (`page.tsx` la lee y pasa el dato por props — la cookie es httpOnly, no se
  puede leer desde el cliente).
- Estados de error: `existing-account` (mensaje honesto + link a login),
  `expired` (se vuelve a mostrar el form; la cookie se renueva al enviar), ambos
  en la banda de error del modal (ya existe y no agranda el layout).

### Decisiones que faltaban confirmar — TODAS CERRADAS 2026-10-10

1. ~~¿Popup o redirect?~~ → **Popup con fallback redirect** (decisión del usuario, opción A).
2. ~~¿Logo del proveedor?~~ → **Sí, junto al email** (decisión del usuario).
3. ~~¿Apellido editable?~~ → **Sí, se pide si vino vacío** (decisión del usuario).

---

### Decisiones cerradas por el usuario (2026-10-10)

**1. Ventana emergente (popup), patrón estándar de Auth.js.** El usuario lo prefiere
explícitamente y pide "lo más estandarizado posible". El flujo del modal queda:

```
Click "Continuar con Google"      ← gesto del usuario
   ↓
window.open('', 'auth-google', 'width=500,height=600')   ← ventana VACÍA, sincrónico
   ↓
await signIn('google', { redirect: false })   → devuelve res.url
   ↓
popup.location = res.url           ← recién acá se carga
```

**El orden no es cosmético:** los navegadores bloquean los popups abiertos fuera
del gesto del click. Si el `window.open` va después del `await`, el gesto ya se
perdió y Google no abre. Por eso la ventana se abre **vacía y sincrónicamente** y
la URL se carga recién cuando llega.

**Detección (patrón estándar de Auth.js, no inventado):** `postMessage` desde la
página a la que vuelve el popup, con guarda de origen. El proyecto **ya tiene la
pieza difícil**: `leerSesion()` (`AuthModal`) consulta `/api/auth/session`.

**El popup se cierra solo:** la página a la que vuelve detecta que el marcador está
puesto (ver punto 3) y ejecuta `window.close()`. Si el usuario lo cierra a mano,
vuelve el foco a la home sin romper nada.

**2. Logo del proveedor en el paso 1 completado**, junto al email que ya se
mostraba. Los logos ya están en el producto (`GoogleIcon` / `FacebookIcon` en
`ui/icons`), no hay que traer nada nuevo.

**3. El apellido faltante se pide, y es editable.** Si `family_name` / `last_name`
viene vacío, el paso 2 **no** se completa: se abre pidiendo solo el apellido, con
el nombre ya mostrado y bloqueado. Cuando lo manda, los dos pasos quedan completos
y el único editable es el 3.

### Validación Architect (2026-10-10) — CERRADO, OPCIÓN A APROBADA

> §10 cerrado 2026-10-10: el usuario eligió la opción A (popup con fallback) con
> modal en cargando + mensajes de fallo/cancelación. El diseño vive en
> `architecture.md` §5.6 (variante modal) y `decisions.md` (decisión popup +
> decisión cookie). Se conserva arriba el texto original como registro de la
> propuesta. Detalle de aperturas 1–3 (popup vs redirect, logo, apellido
> editable): todas cerradas — popup con fallback redirect, logo junto al email,
> apellido editable si vino vacío.

---

## 8. Faltantes del port + pendientes M2 (registro Frontend 2026-09-23)

- **Cáscara del header custom (no es faltante bloqueante):** se revisó
  `extra/navigation-bar.html` (811–815); son navbars estáticas y ninguna cubre
  header fijo transparente→sólido con quick-access central + panel overlay +
  morph por scroll. La cáscara es composición propia; las piezas internas sí
  vienen del port (menu 704, dialog 652/653, stepper 700 dots, slider 412,
  avatar 452, chip, text-field, button-group, icon-button).
- **OAuth para usuarios NUEVOS (bloqueante de Developer, no de maquetar) — DISEÑO CERRADO por Architect 2026-10-10, ver `architecture.md` §3.3/§5.6 y `decisions.md` (decisión 2026-10-10):**
  `User.surname/gender/age` son NOT NULL sin defaults y el `PrismaAdapter`
  crea el User solo con name/email/image → el primer login Google/Facebook
  falla. Patrón elegido: **additional signup step** — `callbacks.signIn` (en `index.ts`, pre-creación) redirige a "Completá tu registro"; `profile()` custom mapea `family_name`/`last_name` → `surname`; los pendientes (edad/género/apellido) viajan en cookie firmada `groasis_oauth_pending` (JWE, httpOnly, 10-15 min, single-use) y se mergean en un wrapper de `adapter.createUser`. **La nota anterior ("evento `createUser` con defaults") queda corregida:** `events.createUser` corre post-insert y no sirve. Sin migración, sin tabla nueva. Los botones del `AuthModal` van igual.
- **`Dashboard` en el menú de perfil:** oculto hasta Fase 1 (en `/` no hay
  contexto de tenant para resolver el rol Admin).
- **`Mis reservas` / `Mi cuenta`:** van deshabilitados hasta que existan sus
  rutas (contrato en §2 de este archivo).
- **Rótulos de sección del panel sin ícono (2026-10-07, Ronda 10):** el registro en
  3 facetas usa sólo texto (`.text-label`). No es un faltante del port: el port no
  tiene un catálogo de íconos por campo de filtro y la propuesta aprobada era texto
  mínimo (el control muestra el valor, no lo describe). Si más adelante se quiere,
  el ícono va en el rótulo y no cambia el resto del renglón.
- **Layout de sección en móvil (extensión propia, 2026-10-07):** bajo 768px el rótulo
  y las acciones suben a su propia fila y el cuerpo ocupa el ancho. La propuesta cerraba
  el registro de escritorio; la versión de una columna es composición para que el renglón
  de rango (dos campos + slider) entre entero. No cerrado por el usuario: si se prefiere
  otro comportamiento en móvil, se ajusta el bloque de `.filter-section` en `port.css` y
  nada más cambia.

---

## 9. Plan de trabajo — zona pestaña + panel del header (2026-10-05)

> **Para retomar en frío:** esto es el plan, con el diagnóstico ya medido. Las decisiones
> marcadas ✅ están **aprobadas por el usuario**; el resto está medido pero sin cerrar.
> Archivos: `src/components/organisms/SiteHeader.tsx` y `src/app/port.css` (sección
> `M2 — SITE HEADER`). Verificación: harness CDP en `Temp/opencode/` (scripts de la sesión
> shape/elevation, `shape-elev-check.mjs`).

### Diagnóstico (medido en navegador, no supuesto)

| # | Síntoma | Causa raíz medida |
|---|---|---|
| B1 | La pestaña salta de posición / "se baja al hacer click" | `applyShape()` mide con `getBoundingClientRect()`, que **incluye** el transform `y: (1-morph)*8` del reveal. El `ResizeObserver` no dispara con transforms ⇒ la forma se congela en el último redibujo. Medido: barra `24..64`, forma dibujada `32..72` |
| B2 | Barra blanca vacía sobre el hero | El contenido se oculta con el morph (`opacity:0`) pero **la forma no**: `shape opacity=1` permanente |
| B3 | El panel no se cierra al subir al hero | No hay cierre en el cambio de scroll. Al bajar la barra a `32..72` con el panel en `top:64`, el panel **tapa 8px de la pestaña** (z 42 > 41) |
Línea horizontal que cruza bajo la pestaña | `.site-header` conserva `border-bottom: neutral-200` con el panel abierto, y el panel arranca en `top:100%` ⇒ el hairline queda por encima |
| B5 | No hay sombra donde se espera | `path svg height=88` vs `panel bottom=593`: la forma entra 24px en un panel de 529px. Imposible proyectar sombra abajo. Y el panel (z 42) tapa lo que sí llega |
| B6 | Ripple: círculo en las orillas / cuadrado que sobresale | El wrap del ripple es `radius:0` y recorta 640×40 **rectangular**, mientras la pestaña tiene esquinas redondeadas ⇒ la tinta entra en las esquinas y se ve sobre la banda |
| B7 | Al cerrar queda una banda gris (captura del usuario) | El `drop-shadow` está en el path, que NO se recorta con el `clip-path` del panel: la sombra sobrevive a la superficie que la proyectó |

### Decisiones cerradas por el usuario (2026-10-05)

- ✅ **Sombra = opción A**: la dibuja el panel hacia abajo, no la silueta.
- ✅ **El panel se cierra al empezar a subir hacia la hero.**
- ✅ **Click afuera cierra** (ya funcionaba vía scrim; no cambiar).
- ✅ **Radio de la pestaña 12px → 8px.** Corrige la decisión de la sesión anterior: el
  precedente más literal del port para este gesto (papel del accordion expandido) usa 8px, y
  12px era el único radio distinto en toda la banda (login, botones, presets y campos usan 8).

### Ronda 10 — el panel de filtros: borrador, registro en 3 facetas y footer (2026-10-07) — HECHA

**Qué se pidió:** la propuesta 6 del rediseño del panel M2 ("Me gustó — Implementa."), que
cambia el modelo de datos en pantalla más que la piel: el panel pasó a **editar un
borrador** y hay un CTA que lo aplica.

**Modelo borrador → aplicar.** La URL es lo aplicado. El panel edita `draft` con la misma
familia de ops que el Hero (`draftApi`), así que no hay dos semánticas: los toggles de los
presets, los recortes y el texto mínimo son los mismos en los dos lados. Sólo
`Mostrar N locales` (`applyDraft`) escribe la URL, y el conteo del CTA se calcula **sobre
el borrador** (`runMockSearch`), que es lo que el Hero ya muestra como "9 locales" en el
Paso 1 de `screens.md`. `Limpiar todo` limpia los dos en un solo replace.

**Registro en 3 facetas** (1 columna en móvil, 2 desde 768, 3 desde 1280, con hairline):
`DÓNDE` (Dónde → Distancia → Buscar local), `CUÁNDO` (Día → Hora), `QUÉ/CUÁNTO`
(Servicios → Precio). Cada sección es un renglón `rótulo 104px | controles | escoba`, y
la escoba se oculta (`visibility: hidden`, que también la saca del tab) cuando la sección
no tiene valor. Como hay una sola limpieza por sección, los controles ya no traen X
propia: el `Autocomplete` de Servicios va con `hideClear` y los campos con sugerencias no
traen escoba (el botón de GPS se queda en Dónde).

**Rangos con piso y techo.** Distancia y Precio pasaron de "hasta X" a piso+techo con
campos editables y slider. Reglas cerradas: los campos escriben literal (recortados al
dominio, mínimo en 0 = sin piso); el extremo del slider sigue siendo "sin límite"; tipear
cruzando el otro extremo ajusta el otro (gana lo tipeado); lo inválido no se commitea
(`aria-invalid` + el texto vuelve al valor al salir). El conteo y las pills refletían un
solo tope; ahora hay un pill por rango (piso, tope o ambos) y su tacho limpia el rango
entero.

**Cuatro bugs que salieron verificando (no leyendo el código), medidos con capturas a
1440/1024/768/390:**

- **B36 — el calendario se maquetaba pero no se pintaba.** El nombre `.collapse` de la
  primitiva es una utility de Tailwind (`visibility: collapse`), que está en
  `@layer utilities`: nuestra regla ganaba el `height` (sin capa) pero nadie definía
  `visibility`, así que la utility se aplicaba. Medido: toda la cadena banda → calendario
  con `visibility: collapse` y la pantalla en blanco. **Arrancaba con `display: none`**,
  o sea invisible también en el `AuthModal`, y hacía meses. Se renombró la clase a
  `.collapsible` en vez de parchear `visibility: visible`: el nombre es la causa y el
  parche depende del orden de capas.
- **B37 — el calendario salía en azul y estirado.** Dos cosas del paquete: `--rdp-accent-color`
  viene `blue` (nuestro `color` en los chevrons no ganaba porque el chevron usa `fill`), y
  nuestra regla `width: 100%` en la tabla del mes hacía que el `flex-wrap` de `.rdp-months`
  partiera los meses en dos filas de 1408px. Ahora la piel va por los tokens del paquete
  (que es su API) y la tabla toma el ancho de sus 7 celdas: cada mes mide 252px.
- **B38 — el medio del rango salía sólido.** En modo rango el paquete marca `selected` en
  **todos** los días, así que la regla de salvia sólido tapaba la banda tenue del `td` y
  además le sacaba el radio. Los extremos (y el día puntual, que no es `range_start`
  hasta que hay `hasta`) siguen siendo el círculo lleno.
- **B39 — el calendario quedaba entero por debajo del pliegue en móvil.**
  `scrollIntoView({ block: 'nearest' })` falla por dos motivos: el scrolleo real es del
  `-inner` del panel (no de la ventana) y la banda crece **después** del scroll, así que en
  el primer frame todavía mide ~0 y "entra". Ahora se observa el alto real con
  `ResizeObserver` y se scrollea el `-inner` hasta que la banda entre, con 16px de aire y sin
  quedar debajo del footer sticky.

**No verificado:** la sesión anterior dejó el ambiente en producción por el panel (se
midió en `next dev`). La piel y la interacción están medidas, pero falta una vuelta con
`next start` antes de dar el M2 por cerrado.

### Ronda 11 — el panel en 2/2/2, "Mi ubicación", y el día sin slider (2026-10-07) — HECHA

**Qué se pidió:** volver a tocar el panel ya implementado en la Ronda 10, sobre tres cosas
concretas que el usuario vio en uso real.

1. **La composición.** Las 3 facetas pasaron a **2 secciones cada una** (2/2/2): `Mi
   ubicación` + `Buscar local`, `Día` + `Hora`, `Servicios` + `Precio`. "Dónde" se
   renombró a **Mi ubicación** y absorbió la distancia: el control GPS y el campo de
   texto son la misma sección y la escoba limpia ambos.
2. **El rótulo de sección.** Barrita vertical de acento + texto arriba, escoba (o el
   chevron del calendario) a la derecha, y los controles al ancho completo abajo. Antes
   el rótulo y los controles compartían renglón (`rótulo 104px | controles`) y los
   controles quedaban en 328px de los 453.
3. **Día sin slider.** La fila de día pasa a ser `[Desde] · barra de días · [Hasta]`,
   donde la barra es **informativa**: no scrollea, no recibe interacción, muestra celdas
   fijas ancladas en el inicio del rango con degradado a la derecha y filete + sigla al
   cambiar de mes. Los presets quedan `Hoy · Mañana · Esta semana · Este mes`, repartidos
   en partes iguales, y tope de **60 días** (`MAX_RANGO_DIAS`).

**"Mi ubicación" activa el radio.** Al resolver el GPS, si el usuario no eligió piso ni
tope, el borrador toma `{ distanciaKm: 2 }`: la distancia deja de ser un filtro suelto y
pasa a ser el radio razonable alrededor del punto. El `0` del mínimo sigue siendo "sin
piso". Implementado en `buildOps` (`conRadioPorDefecto`), así que aplica a las dos
entradas de GPS (la del Hero y la del panel).

**El día, todo de dos cifras y retroalimentado.** Los campos llevan sólo el número del día
(`07`) y el mes se resuelve por contexto (el del otro extremo, o el propio) y por la barra
de días, que muestra la sigla al cambiar de mes. Presets, `+`/`−`, tipeo y calendario
escriben el mismo par y todo se refleja en los otros tres: barra, campos y calendario.
Presets exactos: Hoy, Mañana, Esta semana (7 días) y Este mes (hasta fin de mes).

**Rangos con spinbox.** Distancia, Precio y Hora comparten un renglón compuesto: presets
arriba en partes iguales y abajo `[spinbox] · barra · [spinbox]`, con el nombre del
extremo ("Desde"/"Hasta") en el **tooltip del port** (asset 519-523) en vez de placeholder
—un placeholder desaparece apenas se escribe y el rótulo tiene que estar con el campo
lleno. El `+`/`−` es un control único (`role="spinbutton"`, `aria-valuemin/max/now`) y el
afijo (`km`, `$`) va dentro de la caja.

**Bugs que sólo aparecieron midiendo (1440/1024/768/390, navegador real):**

- **B40 — las columnas `auto` del renglón se comían la barra.** La barra del medio quedó
  en **24px** en los cuatro anchos: `grid-template-columns: auto minmax(0,1fr) auto` con
  una columna `auto` se dimensiona por su max-content, y con el `input` adentro eso se
  come el ancho entero. El ancho de los extremos pasó a ser **fijo por componente**
  (`--spinbox-w`, 112px; 148px el de precio), lo que además hace que las tres filas tengan
  la misma geometría.
- **B41 — el preview del calendario pintaba un día, no el rango.** El modificador era un
  booleano por día y además se apagaba cuando no había `hasta`, o sea justo cuando se está
  armando el rango. Ahora es una función sobre el intervalo `desde` → día bajo el puntero
  (con tope de 60 días), y el puntero puede ir antes del `desde`: el preview invierte.
- **B42 — un rango invertido llegaba a la URL.** `setRangoDias` escribe literal, así que
  tipear `05` en "hasta" con `desde` = 28 del mismo mes guardaba `desde > hasta`. Ahora
  `handleDiaRange` aplica la misma regla de los otros rangos (**gana lo tipeado**: el
  extremo que difiere del borrador arrastra al otro) y recién después el tope de 60 días.
- **B43 — el tooltip se cerraba en el mismo toque que lo abría.** El `touchstart` global
  liberaba `.is-touch` en **todos** los tooltips, sin preguntar si el toque había caído
  adentro; el press-hold de 700ms nunca llegaba a abrir. Corregido como en el
  `js/tooltip.js` del asset (`if (!tip.contains(e.target))`), y `touchcancel` suelta
  también `.is-touch`.
- **B44 — error de hidratación por el popper portalizado.** Al portar el desplegable al
  `body` se lo guardó con `typeof document === 'undefined'`, que en el servidor no pinta
  nada pero en el primer render del cliente sí: el árbol no coincidía con el HTML y React
  regeneraba el subárbol (visible como "1 Issue" en el overlay de Next). El popper se
  monta **sólo mientras `open`** —arranca en `false` en los dos lados— en vez de con un
  flag de montaje.
- **B45 — `.autocomplete__popper--fixed` no ganaba.** El bloque estaba **antes** de
  `.autocomplete__popper`, que lo deja por la misma especificidad: el popper quedaba
  `absolute` anclado al `body` y a `-982px` de la ventana. Va después, anulando
  `left/right/top` de abajo.
- **B46 — los campos sin label flotante quedaban en blanco.** Con `hideFloatingLabel` el
  `placeholder` es lo único que explica qué se escribe: "Mi ubicación", "Buscar local" y
  "Servicios" aparecían como cajas vacías.
- **B47 — la barra de días no mostraba el rango.** Con celdas de 34px entraban 5 de los 7
  días de "Esta semana" y el último (el 13) quedaba fuera del degradado: la barra no
  decía el rango que los campos say. Celda a 24px + extremos a 112px entran los 7.

**Además, en angosto (≤900px y ≤560px):** los extremos se achican para que la barra no
quede en un astilla (a 1440 la barra quedó en 201px; a 390 en 158px, y la de precio en
102px), y **a ≤560px la barra de días pasa a su propia línea** a todo el ancho de la
sección: entre los dos extremos le quedaban 4 celdas, y un rango de 7 no se podía ni
leer. Sólo se mueve la caja; los tres tramos siguen siendo `[desde] · [barra] · [hasta]`.

**Sin línea de resumen:** la barra de días ya dibuja la selección en pantalla, así que el
`<output>` del rango queda como región `aria-live` oculta a la vista (los cambios se
anuncian igual). Una fila de texto abajo desbalanceaba el renglón.

**No verificado:** falta una vuelta con `next start` (esto se midió en `next dev`). No se
probó con lector de pantalla real ni con teclado de punta a punta: la semántica está
(`role="spinbutton"`, `aria-valuemin/max/now`, `aria-live`, `aria-expanded` del chevron,
`role="combobox"`/`listbox`), pero eso es código, no una sesión con tecnología de asistencia.

### Ronda 20 — revisión de calidad del header antes de que la mire el reviewer (2026-10-09) — HECHA

Pedido explícito del usuario: verificar la calidad del código y revisar todo lo trabajado en
header, entrar/registrarse y filtros. **Estado con el repo**: el último commit es `cc6205d` y
**todo** el trabajo del header sigue sin commitear (`SiteHeader`, `AuthModal`, `FilterPanel`,
`filters/`, los `ui/` nuevos, `port.css`, `use-hero-filters`); se partió de ese commit, que es lo
correcto. No se ejecutó ninguna operación Git de escritura.

**Los cinco avisos de CSS del editor.** Eran de `port.css` y los cuatro primeros decían "definí
también la propiedad estándar": la estándar ahora va **primero** y los prefijos quedan como
respaldo en los cuatro bloques que los tienen (`.icon-button`, `.chip`, el chip chico y `.radio`
—este último no declaraba ninguna). `color-adjust` a secas **no existe** como nombre propio
—el aviso lo marcaba como propiedad desconocida—: era el nombre previo al estándar, así que se
sustituyó por `print-color-adjust` con su prefijo. Y el recorte a dos líneas del error del modal
declara `line-clamp` estándar además del prefijo. Ninguno cambia el render.

**El login era el único lado de auth que no era un `<form>`.** El alta lo es desde la ronda 8
(por `Enter` en el paso 3 no dispararía el paso 1, plegado); el login era un fragmento con un
`Button` y `onClick`, o sea que `Enter` no hacía nada —el defecto anotado en `progress.md` como
"no se hizo"— y no había forma de inicio de sesión para el lector de pantalla. Ahora el bloque
de credenciales es un `<form noValidate>` con el CTA en `type="submit"`, y `submitLogin` repite
la guarda de `busy`/credenciales: el teclado no puede saltar un estado que el mouse no tiene.
El enlace "Olvidé mi contraseña" queda **dentro** del form pero es `type="button"`, así que ni
dispara el submit ni cambia el orden visual; el ritmo vertical no se mueve (medido: 16px entre
campos, 8px antes del enlace por su `margin-top`, 16px hasta el CTA, y 20px entre bloques hacia
el divisor, que es el `gap` de `.auth` + el `margin` del divisor — idéntico a antes). La regla
`.auth-form` reproduce el `gap` de 16px de adentro porque el form pasa a ser una sola caja flex.

**`useFiltrosActivos`aba abriendo una tercera copia del estado de filtros.** El hero y el header
tienen su propia instancia de `useHeroFilters` (la necesitan para otras cosas) y el hook de
chips, además, llamaba al hook por su cuenta: una tercera copia con su estado, su re-seed y su
propio efecto que escribe la URL. Funcionaba —lo único que se comparte es la **función**, que es
lo que garantiza el mismo texto y el mismo tacho— pero es estado duplicado que el reviewer
marcaría y que abre la puerta a que dos copias discrepen sobre cuál es el filtro aplicado. Ahora
recibe la instancia que el componente ya tiene (`useFiltrosActivos(hero)`) y exporta
`UseHeroFiltersResult` para eso. Medido: el tacho de una pastilla saca **sólo** ese servicio
(`?servicios=1,2` → `?servicios=2`), y `Limpiar todo` con seis filtros deja la URL vacía y los
chips en 0.

**Duplicados y sobras.** `MESES_CORTOS` estaba en `filter-summaries` y en `FilterPanel` con el
mismo propósito: ahora vive una vez en `hero-params`, al lado de `WEEKDAYS`. `nombreServicio`
estaba en el hook de chips y el panel buscaba el nombre del servicio por su cuenta —o sea, dos
lugares donde el mismo filtro podía llamarse de dos maneras—: ahora está en `src/lib/mock`
(único punto de entrada de los mocks) y lo usan los dos. Del estado de arrastre de la fila de
chips se fue el campo `eje`: se seteaba en `null` y nunca se leía ni se actualizaba. `PILLS_SLOP`
vivía dentro del componente (se recreaba en cada render) y subió a módulo.

**Dos cosas que parecían defectos y no lo eran** (anotadas para que nadie las "arregle"):
los chips de la hero aparecen **dos veces** en el DOM porque `Autocomplete` monta una fila
medidor `.autocomplete__mididor` con los nombres reales para calcular cuántos entran; es
`visibility: hidden`, `aria-hidden` y `pointer-events: none`, o sea invisible e inaccesible. Y
la fila de chips del header no responde al click hasta que el header queda `solid`, porque va
`inert` mientras no —es lo que evita que se clichee algo que todavía no se ve—; con scroll
suficiente responde normal.

**No verificado:** `next start`, lector de pantalla real, y el gesto de mantener apretado con
puntero real. Los avisos de CSS se corrigieron leyendo el archivo, no sobre el diagnostic del
editor (que se recalcula al guardar).

### Ronda 19 — `Limpiar todo` apagado con filtros puestos, y el `Cuándo` de la hero (2026-10-08) — HECHA

**`Limpiar todo` estaba atado a la señal equivocada.** El botón se habilitaba con `isDirty`, que
es `draft ≠ aplicado`: dice "hay algo nuevo que **aplicar**". Con tres filtros ya aplicados y el
borrador sin tocar, `isDirty` es `false` y el botón quedaba **apagado con filtros puestos** — no
había forma de borrarlos todos desde el panel (reclamo del usuario; reproducido: con
`?servicios=1,2&donde=Palermo&distancia=25` el botón nasce `disabled` y el click no borra nada). La
señal correcta es "hay algo que limpiar", que es `isDirty || hay filtros aplicados". El hook
expone ahora `hayFiltros` (la misma serialización canónica que decide la URL, así que no puede
divergir de lo que hay efectivamente en la barra). **El CTA de aplicar sigue con `isDirty` solo**,
que es lo que le corresponde: sin cambios que aplicar, no hay nada que hacer. Medido: con filtros
aplicados el botón nasce encendido y el click deja la URL vacía y los chips en 0; con el borrador
sucio también; y se apaga solo cuando ya no queda nada.

**El `Cuándo` de la hero tenía el bug de foco del resto**, y con un agravante: el input es
`readOnly`, así que ni siquiera es focusable por click. El mismo `preventDefault()` en el
`pointerdown` del control, después del guard de los botones. Medido punto por punto (con
`aria-expanded` leído antes y después, que es la señal real): padding izquierdo, medio del campo,
etiqueta del chip, input y chevron **abren**; el tacho del chip borra el día y no abre el popper
(`?desde=…` sale de la URL); el segundo click sobre el campo deja el popper abierto (es lo
acordado: tocar el campo abierto no alterna) y el chevron lo cierra.

Con esto, los **cuatro** controles que abren un desplegable con click (Qué, Dónde y Cuándo de la
hero; Mi ubicación y Buscar local del panel) tienen el mismo arreglo y el mismo comportamiento.

**No verificado:** `next start`, una sesión con lector de pantalla, y el bug de mantener apretado
con puntero real.

### Ronda 18 — un solo lugar donde vive el texto de un filtro (2026-10-08) — HECHA

**El click del desplegable: la causa era el foco, no el evento.** Abrían con `pointerdown` sobre
el control, así que debería funcionar siempre, y no: un click en el **padding del campo** o en la
**etiqueta de un chip** no es focusable, y el navegador **roba el foco** (al body), el input
dispara `blur` y el popper se cierra 195ms después de haberse abierto. Medido punto por punto en
Servicios: el padding izquierdo, el medio y el derecho, y la etiqueta de un chip, **no abrían**;
sólo abría sobre el input, que es el único punto focusable. El arreglo es un `preventDefault()` en
ese `pointerdown`, **después** del guard de los botones para no quitarles el click a los tachos, al
X y al chevron. Aplicado en los tres controles que repetían el patrón: `Autocomplete`, el
`SuggestControl` del panel (Mi ubicación / Buscar local) y el campo Dónde de la hero — que tenía el
mismo bug, como avisó el usuario. Verificado: los diez puntos del campo abren; el chevron sigue
alternando; el tacho de un chip sigue borrando (10 → 8 chips).

**El footer tenía 1px de aire abajo.** Medido: 16px arriba y **4px abajo**
(`padding: 12px … 1px`). Con `padding-bottom: 13px` los dos lados quedan en **16** (los 3px de
diferencia con el padding son de la caja de los botones, no del footer). Verificado a 1440 y a 390.

**El arrastre de la fila de chips: margen de 8px y eje fijado.** Con 4px cualquier temblor de la
mano al ir a borrar un chip corría la fila y el click terminaba en otro chip; ahora hacen falta
**8px**, y el **eje se fija una vez**: si el primer movimiento es vertical el gesto se abandona y la
página scrollea normal (una fila que scrollea no compite con el scroll de la página). El puntero se
pone en `grabbing` recién cuando el gesto arrancó, no mientras se apretó. Y hay un **pointer
capture que se toma cuando arranca el arrastre, no en el `pointerdown`**: capturar desde el
principio haría que el `pointerup` de un click limpio cayera en la fila, el `click` se despacharía
al ancestro común y **el tacho de cada chip dejaría de funcionar**. Medido: horizontal 260px →
`scrollLeft` 0 → 260 → 520; vertical (60px lateral, 200px abajo) → **no scrollea**; 5px → no cuenta
y el click no borra nada.

**El texto de un filtro pasa a vivir en un solo lugar.** Es el cambio de fondo de la ronda: los
chips de la barra rápida y los de la hero los armaba cada superficie por su cuenta, con
formateadores propios, y el mismo filtro se leía de tres maneras —`Palermo desde 1 km` en el rótulo
del panel, `Palermo <25 km` en el chip de la barra, `Palermo` en el de la hero; `Tarde` en la hero y
`09:00 – 18:00` en el panel; `$10k` en el chip y `hasta 10.000` en el rótulo (sin `$`)—. Ahora:

- `src/lib/filter-summaries.ts` es la **fuente única** del texto: `resumenUbicacion`,
  `resumenDia`, `resumenHora`, `resumenPrecio`, `resumenServicios`. La usan la línea de rótulo del
  panel, los chips de la barra y los de la hero, así que no pueden separarse.
- `src/hooks/use-filtros-activos.ts` arma **la lista de chips una sola vez** desde los filtros
  **aplicados** (los de la URL, no el borrador): un chip por sección, en el orden del panel, con la
  acción de limpiar de esa sección. La excepción declarada es **Servicios**, que sí genera un chip
  por servicio.
- El header y la hero llaman a ese hook y sólo le ponen el ícono y el dibujo de su superficie: el
  chip del header es un `Chip` del sistema, el de la hero el patrón de chip dentro del campo
  (asset 525). Lo que se comparte es la lógica, no el dibujo.

Los dos ajustes de texto que pidió el usuario caen solos: la ubicación ahora **siempre** dice el
operador (`Palermo ≥ 1 km`, `Palermo ≤ 25 km`, `Palermo 1–30 km`) —antes el rótulo decía `desde
1 km` para el piso y no decía nada para el tope— y el precio **siempre** lleva `$` (`Hasta
$10.000`). Medido con las tres superficies cargadas a la vez: rótulos `Palermo ≤ 25 km` · `peña` ·
`08 oct – 20 oct` · `09:00 – 18:00` · `Corte +1` · `Hasta $10.000`; barra `Corte` · `Barba` ·
`Palermo ≤ 25 km` · `“peña”` · `08 oct – 20 oct` · `09:00 – 18:00` · `Hasta $10.000`; hero
`Corte` · `Barba` · `Palermo ≤ 25 km` · `08 oct` · `09:00 – 18:00`.

> **Consecuencia a decidir:** el chip del día pasó de `Hoy` a `08 oct`, porque ahora toma el texto
> del rótulo del panel (que siempre mostró la fecha). Es lo que pediste —"el chip con el mismo texto
> que la línea de título"— y si preferís que diga `Hoy`/`Esta semana` hay que cambiar **el rótulo**,
> no el chip, para que sigan coincidiendo.

29 tests nuevos (`filter-summaries.test.ts` y `use-filtros-activos.test.ts`) fijan el texto de cada
sección y **qué limpia cada tacho**, que es donde dos listas distintas se disfrazaban de iguales.

**No verificado:** `next start`, una sesión con lector de pantalla, y el bug de mantener apretado
con puntero real.

### Ronda 17 — los `−` que no estaban apagados, los thumbs que no se separaban y la pestaña a lo ancho (2026-10-08) — HECHA

**El mismo `pointerdown` de la Ronda 16, ahora en los límites.** El guard que se puso en los
botones miraba la prop `disabled`, pero hay dos motivos para que una flecha no haga nada: la
prop, y **el estado en el límite** (`!masVivo` / `!menosVivo`). Con el guard solo en la prop, el
`−` del hasta del día —extremo en `∞`, flecha apagada— saltaba a `06 dic` (reclamo del usuario,
reproducido). Ahora los cuatro handlers (`pointerdown` y `click` de `+` y de `−`) cortan por el
**estado efectivo**. Verificado: la URL sigue vacía y el campo queda en `∞`; el `+` del inicio
sigue llevando a hoy (`08`).

**Los thumbs ya no se pueden superponer.** El tope de cada uno era el valor del otro
(`clamp(…, min, value[1])`), así que llevándolos al mismo punto quedaban pegados **sin forma de
separarlos**: el del `hasta` topaba en `value[1] − step < value[0]`, o sea nunca podía pasar
(decisión del usuario: siempre un step de diferencia). Ahora el tope de cada uno baja/sube un
step, y si el dominio entero no entra en un step cae al extremo del dominio. El `aria-valuemin`/
`max` y la tecla `End` usan los mismos topes, que si no el teclado podía saltar a la posición
prohibida. Medido con precio real: con `desde` en 0, el `hasta` frena en **1.000**; con el
`hasta` en 100.000, el `desde` frena en **99.000**.

**El value-label dice que está en `∞`.** El extremo del riel es el máximo real y `∞` cae en el
**mismo punto**, así que la barra no los distinguía y el thumb decía `50 km` estando sin tope. El
texto del estado sin límite lo declara **cada barra**, porque lleva la unidad: `∞ km` en
distancia, `∞` en hora, `$∞` en precio. También alimenta el `aria-valuetext`.

**El desplegable del campo de texto abría a veces y a veces no.** Abría con `onFocus`, y un click
en un input **que ya tiene el foco no vuelve a disparar `focus`**: el click se lo comía el
navegador sin ninguna acción de la nuestra (reclamo del usuario). Ahora hay `onClick` en los dos
controles (`SuggestControl` de Mi ubicación/Buscar local y `Autocomplete` de Servicios) —
idempotente con el foco, no interfiere con el blur diferido. Verificado: 1er y 2do click abren en
ambos.

**La pestaña ahora sí es la columna del medio.** Su ancho es `calc((100% − 2·pad-x − 2·gap) / 3)`
y ese `100%` era el de `.site-header__row`, que tiene `max-width: 1280`: a 1440 la fila mide 1248
y la pestaña salía **más angosta que la columna** (que mide el viewport). El tope de 1280 se
muda a los hijos con `margin` (`max(16px, (100% − 1280px)/2 + 16px)`), con lo que la fila mide el
viewport y la marca y el login quedan **exactamente donde estaban** (medido: 96px en 1440, 336px
en 1920, login a 1344 y a 1584). Medido: pestaña y columna coinciden al pixel en 1440 (443) y en
1920 (603). En 1100 (layout angosto) no se toca nada.

> **Lo que casi se rompe:** el primer intento fue `position: static` en la fila, para que su
> bloque contenedor fuera el header. **La fila entera deja de pintarse** —el logo, los chips y el
> login desaparecen—, y no es un artefacto de la captura: se comprobó revirtiendo y voltando a
> capturar. Por eso el tope se mudó a los hijos y la fila sigue posicionada.

**Los chips de la pestaña: difuminado y arrastre.** El scrolleo ya era el nativo (la fila tiene
`overflow-x: auto` sin barra), así que con rueda y dedo se veía; faltaba que el borde **anunciara**
que había más y que con mouse se pudiera llegar. El difuminado es un `mask-image` (no un
degradado superpuesto: así no tapa nada y no hay que calcular el fondo) y su lado depende de
`data-borde`, medido en JS porque "hay más a la derecha" depende del ancho real, que cambia con
cada chip y con cada resize: `inicio` difumina la derecha, `fin` la izquierda, `medio` las dos,
y `nada` —sin desborde— no difumina. El **arrastre con mouse** mueve el `scrollLeft` con umbral
de 4px: por debajo es un click (borrar el chip), por encima es arrastre, y en ese caso el click
que llega después se intercepta para **no borrar nada**. Sólo arranca si la fila realmente
desborda, así que con pocos chips el click del tacho nunca se pierde. Verificado: arrastre de
120px + click → no borra; arrastre de 3px + click → borra; click limpio → borra; `scrollLeft`
0 → 319 → 0; y el cursor pasa a `grab`/`grabbing`.

**No verificado:** `next start`, una sesión con lector de pantalla, y el bug de mantener apretado
con puntero real.

### Ronda 16 — el desl no andaba con `disabled`, la hora sin NaN y la cinta sin arrastre (2026-10-08) — HECHA

**Lo desl no andaba con `disabled`, y la causa es de la plataforma.** Un `<button disabled>` no
recibe `click`, pero **sí `pointerdown`**: el evento lo dispara un `<path>` del SVG de la flecha,
que es descendiente del botón, y React lo sintetiza igual —con `disabled` en el DOM y todo
(`disabled: true`, atributo presente)—. Medido: con el renglón sin ubicación, un click en `+`
llevaba la distancia de `0` a `1`. Por eso el `disabled` solo no alcanzan: se corta en **dos
capas**, `pointer-events: none` sobre el renglón (y sobre el `ButtonGroup` de los presets) y un
`if (disabled) return` en los handlers. Con eso, tras intentar todo —`+`, el centro de la barra
y un preset— los valores quedan en `0` / vacío y la URL sin cambios. Y ahora **desactiva el
componente entero**, presets incluidos (decisión del usuario): sin ubicación no hay de qué medir,
y con los presets vivos se podía filtrar por distancia sin origen.

**La barra de hora mezclaba horas y minutos.** `toBar(1, undefined)` devolvía
`HORA_MAX * 60 + 45` —1425, en minutos— en una barra cuya unidad es la hora (0–23): el thumb
quedaba en 1425 contra un máximo de 23, el riel se salía de la caja (medido: el segundo thumb
en x=235 con un slider de 199) y al arrastrar escribía `hasta=1425:00` en el borrador, que
`hhmmAMin` no parsea → **los dos extremos del día pasaban a mostrar `NaN:NaN`** (la captura del
usuario). Ahora `toBar` devuelve horas en los dos casos.

**El máximo se alcanza y el infinito es un paso más allá.** El extremo del riel es el **máximo
real** (50 km, $100.000, 23:00) y **arrastrar más allá de ese extremo** lleva al estado sin
límite (`onMasAlla`): es el paso final que faltaba, y ahora existe en las tres barras. Medido:
click en el extremo derecho → `50`; arrastre pasado el extremo → `∞`. Para que el máximo fuera
alcanzable en la hora hubo que **sacar el auto-clear de la ventana completa**: `00:00–23:00` ya
no se borra solo, así que elegir el día entero **sí** deja un filtro visible (aunque no cambie
el resultado). Es una línea para volver atrás si no lo quieren así.

**La barra de fechas no se arrastra más** (decisión del usuario): se fue el `pointerdown`/
`pointermove`/`pointerup`, el estado `arrastrando`, el umbral de 4px y el `suprimirClick`. Queda
el scrolleo nativo (rueda y dedo), que no necesita código. **El click alterna** el calendario —
abre y cierra—: para eso el `pointerdown` de afuera del popover tenía que **ignorar la cinta**,
porque si no cerraba primero, el `click` de después la volvía a abrir y el segundo click no
cerraba nada (medido: 1º abre, 2º cerraba, 3º abre).

**El placeholder de Servicios es la etiqueta de "vacío"**: `Todos los servicios` sólo cuando no
hay chips elegidos; con uno elegido desaparece (convivía con los chips en un campo que ya no
estaba vacío).

**Los tres outlines miden lo mismo** (decisión del usuario, verificado): base `1px neutral-400`,
hover `1px neutral-900`, seleccionado `2px neutral-900`, radio 8px, 36px, en el campo de texto,
el spinbox y la cinta. Lo que se veía "raro" en la captura del usuario era el **desborde de la
barra de hora tapando el borde del extremo** (arreglado arriba), no los outlines.

**No verificado:** `next start`, una sesión con lector de pantalla, y el bug de mantener apretado
con puntero real.

### Ronda 15 — la línea al borde, el radio con centro, la cinta blanca y los chips por ancho (2026-10-08) — HECHA

**La línea llega al borde.** La escoba estaba en `visibility: hidden`, que **deja su hueco**: los
28px del botón quedaban entre la regla y el borde, y el valor vacío se comía otros 8 de `gap`.
Medido: la regla terminaba en 451 con la sección en 467. Ahora la escoba (y el valor vacío) se
apagan con `display: none` —`:empty` en CSS—, la regla es `flex: 1 1 auto` y se estira hasta el
borde de la sección (medido: regla 467 = borde 467), y se acorta sola con su `gap` de 8px
cuando aparece un filtro. La escoba tampoco hace falta como elemento oculto en el árbol.

**El valor en itálica y más apagado**, con el corte real: `globals.css` pasa a
`Inter:ital,wght@0,400;0,500;1,400;1,500`. Antes, `font-style: italic` con `wght@400;500` daba
una inclinación **sintética** (faux italic), que es lo que una identidad tipográfica no quiere.
El valor queda en `neutral-600` itálico: el rótulo manda (sage-700 con filtro) y el valor
acompaña.

**El radio necesita un centro: el renglón se desactiva sin ubicación.** Los dos extremos, el
slider (`aria-disabled` y `tabIndex: -1` en los thumbs) y el input quedan apagados, con la
misma forma atenuada para que la fila no baile, y el `title` del renglón explica por qué. Los
**presets quedan vivos** (decisión del usuario: esto sólo aplica a Mi ubicación). Al elegir la
ubicación —por texto **o** por GPS— `conRadioPorDefecto` pone **2 km**, que antes sólo pasaba
por el GPS; y bajar el texto a vacío **no** pone radio, porque el renglón vuelve a apagarse.
Medido: con `Recoleta` escrita y confirmada, el renglón se activa, el preset `≤2 km` queda
marcado y el título dice `Recoleta 2 km`.

**El `−` del hasta del día ya no está apagado siempre**: se apaga sólo en su mínimo —el día de
inicio— y se activa en cuanto se aleja. Con las dos propiedades del espejo juntas (`finEspejo`,
que reemplaza a `topeEsElMaximo`): su `+` se frena en el tope y su `−` no baja desde el estado
sin límite, porque `undefined` ahí significa "lo mismo que el inicio" y no "sin tope" (bajar
daría "un día" con el inicio en `∞`, un filtro que no se puede leer).

**La cinta es la misma caja que el resto.** Deja el `neutral-50` de fondo y toma **blanco +
borde `neutral-400` + radio `--control-radius`**, igual que el spinbox; las celdas ya usaban
los tres tonos del calendario desplegado (blanco / `sage-100` / `sage-600`) y se dejan. Los
**tres estados del outline** (base / hover `neutral-900` / seleccionado `neutral-900` 2px, los
del `TextField` del port) van al **spinbox y a la cinta**: el foco dejó de ser un `outline: 2px`
por fuera del borde, que se veía como un segundo contorno.

**Los chips entran por ancho, no por un número.** `limitTags` queda como **tope** y el límite
real lo calcula una fila espejo invisible (`.autocomplete__mididor`) que renderiza los chips con
los nombres reales —con `max-width: none` y `white-space: nowrap`, para que midan su ancho
natural— y se recalcula con un `ResizeObserver` sobre el control. Al armar el límite se reserva
el ancho del `+N` y 56px para el input. Medido con 6 servicios: 1440 → **4 chips + `+2`** (antes
2 + `+4`), 1024 → 6 sin `+N`, 768 → 6, 390 → **3 + `+3`**, sin desbordar en ninguno. El `+N`
lleva `title` con los nombres que quedan afuera. Aplicado al **Hero** también.

**Las secciones se alinean arriba y el aire queda abajo.** El grid pasó a la **faceta**
(`grid-template-rows: var(--label-h) 1fr var(--label-h) 1fr`) con `.filter-section` en
`display: contents`: así las cuatro filas de rótulo del panel son filas del mismo grid y los
seis rótulos caen en el mismo `y`. Antes quedaban en escalera: los de abajo estaban en **y=324,
y=281 y y=233** en las tres columnas; ahora los tres de arriba en y=80 y los tres de abajo en
y=272. Los `1fr` reparten el alto entre las dos secciones y el sobrante cae **abajo** del body,
así que el borde inferior del panel es una línea recta (las tres columnas cierran en y=450).

**El aire del panel es parejo.** Medido antes: 16px arriba contra 0 abajo (el `margin` de 14px
del pie cancelaba el padding del panel). Ahora el pie lleva `margin-top: var(--pad-t)` (16px) y
`padding: 12px … 1px`: 16 arriba, 16 abajo.

**La pestaña es la columna del medio.** La fila del header está tope en 1280px y la pestaña era
un `flex: 1 1 auto` con `margin: 0 auto` y `max-width: 640px`: se centraba en el aire que
dejaban el logo y el login —**no** en el centro de la ventana— y era más ancha que la columna.
Medido: arrancaba 108px antes en 1920, 188px en 1440 y **214px en 1280**, con de 37 a 251px de
más de ancho. Ahora es `position: absolute` centrada en el header con el ancho exacto de una
columna `(100% − 2·pad-x − 2·gap) / 3`: en 1280 y 1281 el desfasaje es **0px** y el ancho
**0px de diferencia**. Por encima de 1280 la columna crece con el viewport y la pestaña no (el
contenedor de ella es la fila, tope en 1280), así que queda **más angosta que la columna pero
centrada sobre ella** —que era lo que se veía asimétrico—. Para que fuera exacta también arriba
de 1440 hay que sacar la pestaña de la fila, que es un cambio estructural del header (el pedazo
que dibuja la silueta del despliegue).

**El bug de mantener apretado.** No se reproduce con eventos sintéticos: la repetición acelera
bien (0 → $10.000 en 1,2s de保持; 0 → 21 km). Lo que se cortaba era el **seguimiento del
puntero**: el botón mide 24×18px, así que un desvío de un píxel dispara `pointerleave` y frena
la repetición, y había que soltar y volver a apretar. Los dos botones-taking `setPointerCapture`
en `pointerdown` (+ `onLostPointerCapture` como red de seguridad), así que el puntero se queda
con el botón aunque se desvíe.

**El tooltip del spinbox va abajo** (`placement="bottom"`): arriba chocaba con la fila de presets.

**Pendiente de este ronda:** el paquete `design-system/groasis/` sigue documentando Inter como
400/500 **sin itálica** (`DESIGN.md` §tipografía y el `@import` de `tokens.css`), así que la
carga de la app y la del paquete **difieren**: hay que llevar el corte itálico al paquete o la
próxima pasada lo va a "arreglar" de vuelta.

**No verificado:** `next start` (todo medido en `next dev`), una sesión real con **puntero de
verdad** para el bug de mantener apretado (el diagnóstico es por código, no reproducido con un
mouse) y una sesión con lector de pantalla.

### Ronda 14 — los extremos bien compuestos, el día espejo, y el rótulo que dice qué se filtra (2026-10-08) — HECHA

**Qué se pidió**: el valor centrado y la unidad a la izquierda; que bajar desde el estado sin
límite arranque en el máximo; el día con su propio estado (inicio en `∞`, fin espejo);
que a la barra le falte el paso previo al `∞`; **el alto de los text fields**; y una
titulación sin íconos, con el mismo espacio que los controles.

**El diagnóstico del alto, medido en 14 anchos (1600→360).** Todo medía 36px salvo la
botonera de Día, que **crecía a 52px** en 1280, 834, 768, 390 y 360: con `flex: 1 1 0`
(cada preset una cuarta parte exacta) las etiquetas se partían en dos líneas. El campo de
texto no bajaba de 36 —la botonera subía a 52— y por eso se veía "más bajo". Con
`flex: 1 1 auto` + `white-space: nowrap` (el ancho de contenido como **mínimo**, el
sobrante repartido por igual) la fila sigue llena, los tres rangos con la misma geometría y
**no se quita ni una palabra**: las cuatro etiquetas de Día necesitan 278px de texto y la
faceta más angosta del panel tiene 328px. Medido: 36px en los cuatro anchos, y en los
catorce. Los presets de distancia pasaron a `≤2 km` (de `Max 2 km`), que es lo único que
hacía falta para que los cuatro de distancia entren a 360px y 768px.

**El `padding` del campo era 9px, no 6px** (medido): la regla del port
`.text-field--outlined .text-field__control--adorned-end` tiene **tres** clases y le ganaba
a la del panel. Ahora el panel repite el selector con tres clases: campo y extremos entran
por la misma línea.

**El campo no se pintaba a sí mismo, y por eso "medía menos".** En el port el `TextField` no
tiene borde propio: lo dibuja un `<fieldset>` **absoluto** (`top: -5px`), que es el truco de
la **muesca** que abre el label flotante. En el panel no hay label flotante
(`hideFloatingLabel`), así que la muesca no se usa —pero el `fieldset` sigue siendo quien
dibuja la caja, con su propio `top`—, y eso es exactamente lo que se veía en la captura del
usuario: **el borde de arriba del campo más abajo que el de la botonera de al lado, y las
bases parejo**. En el panel el borde y el radio pasan al **control** (`box-sizing:
border-box`, 36px con el borde incluido) y el `fieldset` se apaga, con el hover y el focus
que el port hacía en él copiados al control (borde `neutral-900`, 2px en focus). Ahora la
caja pintada **es** la caja de layout, igual que en el spinbox y en la botonera, y no hay
nada que pueda desalinearse. Hit-test a 1440: campo 116→152, botonera 116→152, `fieldset`
en 0px.

**La fila de rótulo pasa a medir lo mismo que un control** (`--label-h: var(--control-h)`,
36px). Con 20px el rótulo ocupaba menos espacio que lo que rotula, y por eso el ícono
tenía que desbordar (`margin-block: -2px`) y la escoba salía `position: absolute`
—medido: el `IconButton size="small"` del port mide 28px y en una fila de 20px se salía 4px
por arriba y por abajo y **se comía clicks del aire**—. Con 36px los dos vuelven a estar
en flujo. Coste: el panel pasó de 347 a 411px de alto.

**Sin ícono: punto de estado + regla + valor (D1 + D3).** Los ícones por sección (Ronda 13)
no convencían, y el punto es lo mismo en 6px: `neutral-300` con la sección vacía,
`salia-600` con filtro. El **valor a la derecha** es lo que el ícono no llegaba a decir —qué
se está filtrando— (`Palermo`, `8 – 11 oct`, `hasta 23:45`, `Corte +2`), con la regla como
el aire libre entre rótulo y valor: hace de separadora contra los controles, así que no
hizo falta un hairline aparte. El rótulo es el `list-subheader` del catálogo (asset **513**):
14px/500 en `neutral-600`, que es el `palette-text-secondary` del port. Se borró
`filter-section-icons.tsx`. El `aria-live` del día, que era un `<output>` oculto debajo de
los controles, pasó al valor de la fila (misma información, un solo lugar).

**Dentro del spinbox: `prefijo · valor · unidad`, con el valor centrado en los dos ejes.**
`align-items: baseline` dejaba el input **8px arriba del centro** de la caja (medido: 28,4
contra 36,3). Ahora es `center`, y el valor se centra con `margin-inline: auto` en el
espacio libre, con la unidad a su derecha y el texto pegado al número. El `∞` dejó de ser un
afijo más: **ocupa el lugar del valor**, con el input detrás (absoluto, transparente pero
enfocable y tipeable) para que el click y el foco sigan llegando a él. El `$` del precio
queda a la izquierda: es afijo, no valor, y los cuatro extremos tienen la misma anatomia.

**Caja ancha para el precio (116px).** `100.000` mide 49,4px y con su `$` y el aire de los
dos lados necesita 73,4 de los 74 que deja una caja de 100: **0,6px de margen**, que es
donde el texto se veía recortado en pantalla. El día también la usa (por `28 oct` y
`∞ oct`), así que la excepción de ancho dejó de ser "la del día" y pasó a ser "la del
campo cuyo valor no entra": `--control-w-ancho`. Km y hora siguen en 100px.

**Bajar desde el estado sin límite da el máximo —sólo en el extremo de fin.** El paso
"anterior al límite" es el **tope**, no el piso: `−` desde `∞` en km daba 0 km ("hasta 0 km",
un filtro que no muestra nada) y había que apretar 50 veces para llegar a 50. Ahora
`∞ --−--> 50 km --+--> ∞`, y lo mismo en precio (`100.000`) y hora (`23:45`). El de inicio
no cambia: `0 --+--> 1`, `−` apagada en el 0 (sin negatividad).

**El `∞` de la barra va un paso más allá del tope.** El extremo derecho de la barra de
distancia y de precio mapeaba a `undefined`, así que **el último valor real no existía**:
arrastrando el thumb se pasaba de 49 a `∞` de un salto, y 50 km no aparecía nunca. Ahora el
extremo derecho **es** 50 km / $100.000, y el `∞` se alcanza apretando `+` una vez más. La
barra llena sin filtro **se queda como está**: `0` e `∞` son los estados base de los dos
extremos, así que llena es la lectura correcta. Lo mismo con la barra de hora, cuyo tope es
el fin del día: su `−` desde `∞` da 23:45.

**El día: el de fin es espejo del de inicio.** El inicio arranca en `∞` (su estado base) y
su primer `+` da **hoy** —no mañana: hoy es el primer día real del calendario—, y bajar
desde hoy lo devuelve a `∞`. El fin **muestra lo mismo que el inicio** mientras no se toque
(así el filtro es siempre un día puntual hasta que se lo extiende), su `−` está apagada
siempre porque nunca puede ser anterior al de inicio, y no se puede tocar antes que él: con
el inicio en `∞` los dos extremos están en `∞`. Su `+` se frena en el tope (60 días) en vez
de dar `∞`, porque ahí `undefined` significa "el mismo día que el de inicio", no "sin tope"
(prop `topeEsElMaximo`). El espejo es **de pantalla**: `hasta` sigue siendo `undefined` (= el
mismo día que `desde`), así que la URL y el conteo del CTA no cambian.

**No verificado:** `next start` (todo medido en `next dev`) y una sesión real con lector de
pantalla y teclado. El `role="spinbutton"`, los `aria-valuetext` de los estados base y el
`aria-live` del valor de la fila son contrato, no comprobación.

### Ronda 13 — el panel afina medidas, los extremos tienen estado, y aparece el slide (2026-10-08) — HECHA

**Qué se pidió** (sobre lo de la Ronda 12): el adorno verde de los rótulos no convence; los
text fields se ven angostos; el campo de servicios se ve raro (los chips sobresalen y la
animación "espera un texto"); el extremo de los sliders necesita unidad antes de las flechas,
ripple y mantener apretado, con pasos propios; el día quiere el mes de dos cifras; la cinta
necesita una animación de slide y el calendario también al cambiar de mes; click afuera debe
cerrar sólo el calendario; y el pie pide CTA con texto blanco, "Limpiar todo" más discreto y
los márgenes revisados.

**El adorno del rótulo pasa a ser un ícono, y el ícono informa estado.** La barrita de 3px de
salvia era decorativa: decía "esto es un rótulo" en las seis secciones y nada del estado. Ahora
cada sección lleva su ícono (Solar/480, el mismo trazo 1.5 que los de servicio) en `neutral-400`
con la sección vacía y en **salvia cuando tiene filtro**, así que de un vistazo se ve qué está
filtrando. De paso el rótulo bajó de 600 a **500** de peso: `DESIGN.md §3` sólo admite 400 y
500 en Inter. Se descartó la variante de hairline horizontal: es una línea divisoria abajo, que
era justo lo que no quería.

**Los rótulos de una faceta se alinean, y el panel no crece por ello.** `--label-h` (20px) fija
las dos filas de rótulo de cada faceta en el mismo `grid-template-rows`, así que las dos
secciones de una columna arrancan en la misma línea base (antes: Día en y=86 y Hora en y=230).
Alinear las seis en una sola línea habría costado +32px; esto cuesta 0. **Es reversible**: está
todo en `grid-template-rows` + `--label-h` + `min-height`, y hay tres reglas para dar vuelta
en el comentario del CSS. La escoba del port mide 28px contra los 20px de la fila, así que va
**absoluta y centrada**: en flujo se salía 4px por arriba y por abajo y se comía clicks del
aire.

**El estado base de los extremos es `0` y `∞`, no un hueco.** El inicio muestra `0` (= sin piso)
y el fin `∞` (= sin techo, un **estado**, no un valor tipeable). Consecuencias, todas
medidas: no hay negatividad, así que `−` en el 0 no hace nada y el botón queda deshabilitado; el
primer `+` da **siempre el primer step** (1 km · 15 min · $500 · mañana), sin saltar a un
"valor por defecto" arbitrario; y en el tope del extremo de **fin** un `+` más da el `∞`, que es
lo simétrico de que `−` desde `∞` baje al tope. Con teclado no hay repetición: un paso por
pulsación.

**El afijo va entre el número y las flechas, y las flechas quedan solas.** `[12 km | ⌃⌄]`,
`[$ 10.000 | ⌃⌄]`, `[09:00 hs | ⌃⌄]`, `[09 OCT | ⌃⌄]`. El input dejó de llenar la caja y su texto
va a la derecha, para que el número quede pegado a su unidad en vez de flotar con 50px de aire
(medido en la captura). El día lleva **el mes en sigla de tres letras** (`OCT`, entra con
holgura en los 100px) con el mismo peso que `km` y `hs`; y el eje del campo pasó a ser **días
desde hoy** en vez del día del mes, que es lo que hace que el tope sea el del calendario y que
`+` desde la base sea "mañana".

**Dos familias de pasos, deliberadamente distintas.** El spinbox es precisión y va fino
(1 km · 1 día · 15 min · $500); la barra del medio es recorrido y va gruesa (1 km · 1 h · $1000).
La barra **acepta posiciones entre pasos**: el thumb se para exacto en el valor que le llega
del spinbox y sólo redondea lo que el usuario arrastra. Y los topes cambiaron: hora de 8–23 a
**0–23** y precio de 50.000 a **100.000** (que es lo que habilita el preset "Max $100k"). Los
presets pasaron a ser topes con nombre: `Max 2 / 10 / 25 / 50 km` y `Max $10k / $50k / $100k`.

**Mantener apretado sigue la convención del stepper de macOS** (`NSStepper`, y el
`UpDownButtons` de Windows con `Accelerate`): un paso en `pointerdown`, **450ms** de espera y
después repetición cada vez más corta (110ms → 35ms, −20% por paso). Lo que **no** se copia es
el multiplicador de paso: los nuestros ya son gruesos ($500) y multiplicarlos los vuelve inútiles.

**El slide de la cinta es una rueda que busca el valor.** Antes no había slide posible: las
celdas se dibujaban alrededor del día elegido y el scrollee lo llevaba al borde izquierdo, así
que el inicio del rango **siempre** quedaba en el borde y la distancia a recorrer era siempre 0.
Ahora la ventana es **fija** alrededor de hoy —21 días atrás, 60 adelante— y el scrolleo lleva
el inicio del rango a **una celda del borde izquierdo**, con el difuminado empezando ahí para
que las dos puntas se lean igual. La curva es un `easeOut` que **se pasa 6% del destino y vuelve**
(medido: 832 → 843 → 836 → 832). Con `prefers-reduced-motion` es un salto seco.

**El calendario desliza al cambiar de mes, con la animación del catálogo.** `react-day-picker`
v10 ya trae la prop `animate`, que pone los estados (la grilla entra y sale deslizándose, la
etiqueta se desvanece); lo único que había que darle era la piel del port: `--rdp-animation_duration:
--transition-duration-complex` (375ms) y `--rdp-animation_timing: cubic-bezier(0.35, 0.8, 0.4, 1)`
— los mismos valores de `.dp-slide__*`. **Sin cambiar el funcionamiento de las flechas.**

**Click afuera cierra el calendario y sólo el calendario.** Antes el `pointerdown` de `document`
también alcanzaba a cerrar el panel. Ahora lo único que no lo cierra es el propio popover (que
vive en un portal al `body`): tocar otra sección lo cierra y deja el panel abierto (medido).

**El pie: la primaria con texto blanco, y el aire repartido.** Blanco sobre `#D97706` da 3.2:1
y no pasa; la variante documentada de la identidad es fondo `#B45F05` (`--amber-700`) con blanco,
4.6:1. `Limpiar todo` va 13px en `neutral-600`, sin icono (la escoba ya está en cada sección) y
deshabilitado cuando no hay nada que limpiar. El `--pad-x` del panel sube a 24px desde 1280, y
el padding de abajo **pasó del panel al pie**: con el padding abajo, el `margin-bottom` negativo
del pie se cancelaba solo (un margen negativo del último hijo flex achica el contenedor, no lo
corre) y quedaban 17px muertos bajo el CTA contra 12px arriba. Medido ahora: 14px arriba de la
línea, 1px (el borde) abajo.

**Los chips de Servicios usan el chip chico del catálogo** (`.autocomplete__chip--small`,
24px, radio 8px) con una sola línea y `+N`: el mediano (32px) **desbordaba 8px por abajo** del
control de 36px. `limitTags` a 1 y `nowrap` con ellipsis.

**Ocho bugs que sólo aparecieron midiendo** (§9): el notch del `TextField` se abría sobre un
`legend` vacío en los cinco campos sin label (partía el borde superior); el auto-repeat usaba el
`bump` viejo en cada tick (el valor se congelaba) y guardaba el paso **sin signo** (mantener `−`
subía); `typeof window.matchMedia('…').matches` se parsea como `typeof (…)` y devolvía
`"boolean"` — truthy—, así que el slide **nunca** se animó; el layout efecto positioning se
adelantaba al animado y lo anulaba; el índice de la ventana no incluía `DIAS_ANTES` y la cinta se
iba al principio a ver agosto; el regex de `07 OCT` leía un `20` a secas como día 2 del mes 0;
el `parse` de la hora leía minutos como horas (`+` en 00:00 daba 15:00); y el día llevaba el mes
en el texto **y** de afijo (`09 OCT OCT`).

**No verificado:** `next start` (todo medido en `next dev`) y una sesión real con lector de
pantalla y teclado. El `role="spinbutton"` de los extremos y el `aria-valuetext` de los estados
base (`sin piso`, `sin tope`, `hoy, 08 de mes`) son contrato, no comprobación.

### Ronda 12 — controles del panel a una sola medida, y el día como cinta (2026-10-07) — HECHA

**Qué se pidió**, sobre lo ya implementado en la Ronda 11: los text fields estaban
demasiado altos, el outline de los extremos no era el de los text fields, quedaban
placeholders que no debían estar, las flechas no hacían nada con el campo vacío, el
divisor vertical entre columnas no convencía, y la barra de días era un enjambre de
círculos sin hover, sin arrastre y con el calendario abriendo el panel de más.

**Una sola medida para todos los controles.** El panel tenía tres alturas medidas:
`TextField` **56px**, spinbox **34px** y preset `size="small"` **30px** — de ahí que
los text fields se vieran enormes al lado de los extremos. Ahora todo mide
`--control-h: 36px` (el alto compacto habitual de un filtro denso), con
`--control-radius` y `--control-w: 100px` como las otras dos medidas del panel. El
borde del spinbox pasó a `--neutral-400`, que es lo que usa el `fieldset` del
`TextField` del port: **el outline de los dos es ahora el mismo**, sin haber tocado
el port. La densidad del `TextField` va **scopada al panel** (`.filter-panel
.text-field`), porque el Hero y el modal de auth los quieren a 56px.

**Sin placeholder en los extremos; el nombre vive en el tooltip.** Un placeholder
desaparece apenas se escribe y además robaba ancho. `+`/`−` sí se quedan: son el
control. Con el extremo vacío, `+` arranca en el primer valor del dominio (km 2,
precio $10.000, 8h, hoy) para poder llegar, apretar y filtrar; `−` queda deshabilitado
porque no hay nada de qué bajar, y deshabilitado lo dice en vez de dejar un botón
apretable sin efecto.

**El divisor de columnas sale.** Era un `border-left: 1px` de `--neutral-200`: a 1px y
con ese tono no se leía como separador sino como borde de la caja. Las columnas se
separan sólo con aire (32px). En 2 columnas, la tercera pasa abajo con el hairline
horizontal, que ahí sí corresponde.

**La barra de días pasa a cinta, y es un control.** Deja de ser 11 fichas con círculo:
es **un rectángulo redondeado** (el mismo radio de los controles laterales) que
scrollea, con el rango como **banda continua** —los días en rango se tocan y sólo los
extremos llevan el salvia macizo, que es la relación del calendario
(`.rdp-range_middle` + extremos). Pasa a ser interactiva:

- **Abre el calendario con un click** (se fue el chevron de la sección Día), con hover
  que levanta la cinta del fondo y `cursor: pointer`.
- **Cinta deslizable**: 121 celdas (60 a cada lado del ancla) en un `overflow-x: auto`,
  con el **ancla pegada al borde izquierdo**; al cambiar la selección se desliza con
  `scrollTo({behavior: 'smooth'})`. Se arrastra con el mouse (umbral de 4px: más abajo
  es un click) y con el dedo lo da el scrolleo nativo; la rueda también.
- Teclado: `Enter`/`Espacio` abren, flechas desplazan un día, `Home` vuelve al ancla.

El control es un `div` con `role="button"` y no un `<button>` que envuelva al scroller:
un botón real no puede contener al contenedor que scrollea sin que el click y el
arrastre peleen por el mismo gesto. El `aria-label` dice las fechas ("7 de octubre a
13 de octubre, 7 días. Elegir días"), no "celda 4".

**El calendario deja de ser banda y pasa a ser flotante.** Era una banda dentro de la
caja scrolleable del panel: abrirla corría el footer sticky y había que scrollear el
panel para que no quedara debajo. Ahora es un popover en un portal al `body`,
anclado a la cinta (que es lo que se apretó), centrado sobre ella y recortado contra
la ventana con 16px de margen; si no entra abajo, sube. Cierra con click afuera o
`Esc` y devuelve el foco a la cinta. **Medido: el panel no cambia de alto** al abrirlo
(374px en 1440, 624px en 390, igual antes y después). Va **plano con borde**, no con
sombra: la identidad es plano-por-default y los papers del port ya anulan su sombra
(`box-shadow: none`), así que la separación la hace el borde, igual que en el
desplegable del campo.

**Bugs que sólo aparecieron midiendo:**

- **B48 — el popover se medía invisible.** Se ocultaba con `hidden` hasta tener
  posición, pero `hidden` es `display: none` y `offsetWidth` daba **0**: el popover se
  posicionaba sin ancho y en 390 se iba **81px** fuera de la ventana. Ahora se oculta
  con `visibility: hidden`, que conserva el layout y deja medir.
- **B49 — la banda marcaba todo lo que seguía al día.** Con `hasta` ausente
  (`iso <= hasta` con `hasta` indefinido) daba verdadero para todo el resto de la
  cinta: al elegir un día puntual se pintaban 64 celdas. Ahora un día puntual pinta
  una sola celda.
- **B50 — el flag de "este click venía de un arrastre" quedaba puesto.** Se ponía en
  el `pointerup` y no se limpiaba, así que **después del primer arrastre el click
  limpio dejaba de abrir el calendario**. Se reinicia en cada `pointerdown`.
- **B51 — la cinta dejó de desplazarse al cambiar el rango.** Al agregarle el `id` a
  la cinta, el `ref` quedó en el `div` exterior (que no scrollea) y no en el track:
  `children[indice]` devolvía el track, `offsetLeft` 0, `scrollLeft` 0. La cinta
  arrancaba 60 días antes de la fecha.
- **B52 — `Get-Content`/`Set-Content` de PowerShell 5.1 dañó la codificación.** Los
  reemplazos con `-replace` leyeron los archivos UTF-8 como CP1252 y los reescribieron
doble-codificados: 118 caracteres rotos en `FilterPanel.tsx` (los rótulos de las
  secciones se veían en pantalla con la "ó" de *ubicación* doble-codificada) y 2 en
  `port.css`. **Lo reversé con Node**, que sí maneja UTF-8. Regla para el futuro: en
  este repo, las ediciones de texto van con la herramienta de edición, no con
  `Get-Content | Set-Content`.

**No verificado:** falta una vuelta con `next start` (esto se midió en `next dev`) y
una sesión real con lector de pantalla y teclado. El `role="button"` de la cinta y el
`role="dialog"` del calendario son contrato, no comprobación.

**Ronda 9e — el hilo tiene que llegar al ícono, sin pegarse al punto (2026-10-07) — HECHA**

La 9d había sacar el riel y el usuario siguió viendo la línea mal. Y tenía razón
por dos razones que no eran la misma:

1. **El conector del asset NO toca los círculos, y está bien que no los toque.** Va
   entre dos rótulos con `padding: 8px 0` y su línea queda con ~5px de aire arriba y
   ~8px abajo. Se intentó al revés —comer ese padding con márgenes negativos para
   que la línea entrara 3px en el círculo— y se leyó **pegada**: *"quedó pegado al
   punto 2 y 3, antes tenía un margin que lo hacía ver bien"*. La separación del
   port es lo que hace que un punto con línea se lea como tal. **Conector sin
   márgenes negativos.**
2. **Con el contenido del paso en el medio, el conector no PUEDE llegar al ícono
   de su propio paso.** El orden del asset es `label 0 → contenido 0 → conector →
   label 1`: el conector 1 queda debajo de los campos, a 212px del ícono 0
   (medido). Ese tramo es el riel, y no es opcional: es el único que puede unir el
   ícono con el contenido de su paso.

O sea: el riel no era una invención (9d se equivocó al sacarlo), pero en la 9b y la
9c estaba mal implementado y por eso en vez de "unir" cortaba en tres lugares. Lo
que lo arregla es geométrico, y son dos cosas:

- **El riel termina en el borde inferior de la caja, no antes.** Los botones están
  **dentro** de la caja y alineados con los campos (9c/9d), así que el riel baja por
  el costado izquierdo del paso entero y sale por abajo, **justo donde arranca el
  conector** (medido: riel↔conector = 0px, sin aire). En la 9b el riel moría en el
  borde superior del CTA y en la 9c a 24px de él: los dos cortes eran culpa de
  dónde terminaba la caja, no del riel.
- **Una costura de 13px** (`.step-content::before`) cose el riel con el ícono: son
  los 8px del `margin-top` de la caja más los ~5 que deja el `padding` inferior del
  rótulo. Entra **3px** en el círculo, y esa superposición **sí** se quiere: es lo
  que hace que la línea **nazca** del punto en vez de cortarse al lado. La
  diferencia con el conector es que acá la unión es del mismo paso (ícono + su
  contenido) y del otro lado es entre dos puntos, que tienen que respirar.

Medido en los tres pasos, volviendo atrás y a 390: `costura↔ícono -3px` (nace del
círculo) · `costura↔riel 0` · `riel↔conector 0` (continuo) · `conector↔círculo
siguiente 6px` (respira) · todo en el mismo `x` (el centro del ícono, 515+12=527).
Sin scroll interno ni desborde.

**Lo que queda del 9d:** fuera el riel no era correcto, pero sí lo eran los
botones dentro de la caja alineados con los campos, y en `size="medium"`. La 9c
queda superada.

### Ronda 9d — el riel era una invención nuestra: fuera (2026-10-07) — SUPERADA por la 9e

El usuario volvió a marcar la línea ("se sigue viendo cortada") y preguntó por los
botones. Las dos cosas tenían la misma raíz, y es el hallazgo de la ronda:

**El 698 del port NO tiene riel.** En su `js/stepper.js`, el `.step-content` se
crea pero **nunca se cuelga** (la variable queda sin uso; al DOM va el
`.step-collapse`), así que su `border-left` nunca llegó a verse. La única línea
del stepper del asset son los **conectores** entre rótulos. El riel lo agregó el
producto para "unir" los tres pasos, y una línea de 1px que arranca y termina en
el aire se lee como una línea **cortada**: hubo que pelearla tres rondas
(pegada al CTA → separada 24px → pegada de nuevo) y en las tres el usuario la
vió mal. **Una adición visual que hay que sostener ronda tras ronda es una adición
que probablemente no debía estar.** Fuera el `border-left`; se conserva la
geometría de la caja (`margin-left: 12` + `padding-left: 20` = 32), que sí sirve:
los campos cuelgan de su rótulo y alinean con su texto.

Con el riel fuera, los botones volvieron **dentro** de la caja, así que heredan su
alineación: `alineadoCampoBoton: true` y `alineadoCampoDer: true` a 1440, 768 y
390. Antes had que perseguirlos con `--step-rail-x`; ese token desaparece.

**Los botones bajan a `size="medium"` (36px, 14px).** Con `large` eran 48px de
alto y 15px de cuerpo: en un dialog de 444 la fila pesaba más que los campos. Es
el tamaño de los controles del 698 — el `makeButton` del port no pasa `size`— y
además los deja iguales entre sí. **Ojo con el trade-off:** 36px es el valor del
port y queda por debajo del objetivo táctil de 44px que recomiendan las guías de
mobile; si se decide priorizar el táctil, el salto del port es `large` (48) y no
hay un tamaño intermedio en su escala.

**El aire entre campos y botonera lo da el `gap` de la columna (16px), no un
margen.** Con el `margin-top: 24px` del port (`.stepper-controls`) **sumado** al
gap de la caja daba 40px de vacío: el margen del port existe para una caja sin
gap, que es el caso de su demo.

**Gates:** verdes. Medido a 1440 / 768 / 390: `rielBorde: 0px`, los 2
conectores en el `x` del centro del icono, rótulo↔campos con desfase 0, botones
alineados con los campos en ambos bordes, gap 12, los dos de 36px, sin scroll
interno ni desborde horizontal.

**Ronda 9c — el pie del paso: dos botones en una fila (2026-10-07) — SUPERADA por la 9d**

La 9b había dejado dos cosas que el usuario vio en la captura y pidió cambiar:

1. **La línea no tenía separación con los botones.** Con el aire de 24px puesto
   **adentro** de la caja (`padding-bottom`), el riel bajaba hasta el borde
   superior del CTA y lo tocaba. El aire vuelve a ser **separación**: margen del
   bloque de botones, no relleno de la caja — así el riel **termina** 24px antes
   y se lee como una línea, no como algo que empuja el botón.
2. **Los dos botones, uno al lado del otro, arrancando en la línea** (no al
   borde del contenido: eso los desalineaba de todo lo demás). `margin-left`
   con `--step-rail-x`, que es el `x` del riel (`margin-left: 12px` +
   `border-left: 1px` del port). Repetir el 13 a mano en dos lugares era
   garantizar que se desalinee en cuanto el port mueva el riel.

**Qué lado para cada uno (elegido, no consultado): secundario a la izquierda,
CTA a la derecha.** Es la convención de los formularios —cancelar/volver a la
izquierda del enviar— y encaja con la dirección de lectura: la acción principal
cierra la línea y el bloque pesado ancla la composición a la derecha, mientras
el texto quieto a la izquierda no compite con él. Ojo que el 698 del port pone
[Continue][Back]: es el orden de su demo, no una regla.

**El reparto del ancho va desde el primario**: `.auth-cta { flex: 1 1 0 }` con
`width: auto`. Con el `width: 100%` que viene de la versión de ancho completo, el
`flex-basis` sería el ancho entero de la fila y el secundario quedaría
estrujado ("Ya tengo cuenta" necesita 147px).

**Los dos en `size="large"`.** Con el secundario en `medium` la fila quedaba
36 contra 48 y se leía como un error de alto, no como una intención.

Medido a 1440 / 768 / 390: separación 24px, botones arrancando en el riel
(`botonesLleganAlRiel: true`), gap 12px, los dos de 48px, el CTA siempre
terminando en el mismo borde derecho que los campos, sin scroll interno ni
desborde. El resto del recorrido intacto: gesto del collapse (284→0 y 0→200 en
~300ms, sin bulge), `Enter` avanzando con 3 submits en el DOM, `Atrás` conservando
los valores y llevando el foco al campo, y con `prefers-reduced-motion` el alto ya
en su valor final a los 30ms.

**Ronda 9b — el gesto y la composición del paso (2026-10-07) — HECHA**

El usuario vio el resultado y pidió tres cosas concretas:

1. **La animación del 698, tal cual.** El contenido de cada paso cuelga de **su**
   rótulo (orden del asset: `label 0 → contenido 0 → conector → label 1 → …`) y se
   pliega con el `StepCollapse` del port: `.step-collapse` + el `setCollapse` de
   `js/stepper.js`, con la **duración automática por altura** de MUI copiada
   (`autoHeightDuration`) y `cubic-bezier(0.4, 0, 0.2, 1)`. Medido muestreando
   frame a frame: el paso 1 va 284 → 0 y el 2 va 0 → 260 en **~300ms**, que es
   justo lo que da la fórmula para 260px. El alto máximo del dialog durante el
   gesto es el de partida (518px): **no hay bulge**, porque mientras uno se pliega
   el otro se despliega y el paso entrante siempre es más bajo.
2. **Dos textos fuera**: la nota del rótulo ("Son los datos que necesita el
   profesional…") y el "Podés no especificar." Debajo del rótulo ya está el campo;
   dos renglones de explicación antes de elegir el género eran ruido.
3. **Los botones al borde izquierdo, con el riel hasta arriba de ellos.** El CTA
   y el secundario salen de la caja del riel a un hermano (`.step-actions`) y
   llegan al borde izquierdo del contenido, igual que el CTA del login. El aire
   de 24px entre campos y botones va **adentro** de la caja (`padding-bottom`), no
   como margen del bloque de botones: si fuera margen, el riel cortaría 24px antes
   de la botonera y la línea se abriría en el medio. Verificado: borde inferior
   del riel == borde superior del CTA, a 1440 y a 390.

**Consecuencia que hubo que resolver: `Enter`.** Con los tres pasos en el DOM (el
pliegue del port es `display: none`, no unmount) el form tiene **tres** botones
`submit`, así que el "botón por defecto" del navegador es el del paso 1: con la
presentación implícita, `Enter` en el paso 3 dispararía el paso equivocado. Se
intercepta el `keydown` y se avanza contra el paso activo. Verificado: `Enter` en
el paso 2 avanza al 3 con el foco en `auth-age`, sin salto de scroll y sin navegar.

**El port y sus dos rarezas, copiadas igual:** los pasos plegados quedan en
`display: none` al terminar el gesto (eso los saca del recorrido del teclado, que
es lo que hay que querer) y el **primer render no anima** —el asset anima en el
arranque porque su demo se carga con la página; acá la vista aparece dentro de un
modal que ya se está animando, y arrancar con los tres pasos a su altura completa
para plegarlos después es un fogonazo—. Del primer render en adelante el gesto es
el del asset. Con `prefers-reduced-motion` el alto salta (medido: a los 30ms ya
está en su valor final).

**Ojo con esto al medir:** `.auth-cta` existe tres veces en el DOM. Cualquier
medición o test que lo busque por clase pega en el del paso 1, que plegado es
0×0. Hay que anclarlo (`.step-collapse--open .auth-cta`).

### Ronda 9 — el registro vuelve a ser un recorrido (2026-10-07) — HECHA

**Qué pidió el usuario:** "adaptar la idea del 698, no copiarlo tal cual" y "no me
gusta que aparezca info de golpe"; para el género, el radio **404** del port.

**Lo que estaba mal, medido.** El problema nunca fue el indicador de dos renglones
(`.auth-step`, ya fuera): era que el bloque 2 aparecía **entero en un solo frame**
al completarse correo y contraseña — rótulo, párrafo, 4 campos, género y CTA. Con
ese criterio el 698 no se descarta: es exactamente lo contrario (un paso abierto,
el resto plegado). El 698 ya colapsa los pasos no activos; lo que le faltaba era
que **el paso terminado dijera qué se puso** (`step-value`). Sin eso, colapsar
esconde lo que el usuario ya hizo y lo obliga a reabrirlo para verificarlo.

**Decisiones cerradas (usuario, 2026-10-07):** 3 pasos (Tu cuenta → Tu nombre →
Sobre vos), secundario `Ya tengo cuenta` en el paso 1 (vuelve al login) y `Atrás`
en los otros dos, y género en 2 columnas con 1 columna bajo 420px.

**Tres desviaciones al 698, todas declaradas:** el paso terminado muestra su
valor; el copy y los botones son del modal (`Continuar`/`Atrás`/`Crear cuenta`, y
el "Last step" del demo no existe); y **fuera `role="tablist"`** — el port se lo
pone al `ol`, pero esto no son tabs: nada es activable con flechas ni con Enter.
Queda `<ol>` + `<li>` + `aria-current="step"`.

**Descarte con motivo — avance automático.** Que el paso se pliegue solo al quedar
válido es más lindo en teoría, pero al borrar **un** caracter de la contraseña el
panel se recoge bajo las manos del usuario: la validación en vivo no puede
distinguir "terminó" de "todavía no". El avance es con botón.

**Lo que sí se aggregates al producto:** el alta es un `<form onSubmit>` real (el
CTA es `type="submit"`), así que `Enter` avanza o crea la cuenta; el foco se mueve
al primer campo del paso nuevo en un efecto (el botón que tenía el foco se
desmonta y el teclado se queda sin contexto); y si el servidor rechaza el alta se
vuelve al **paso 1** con foco en el correo, porque el único rechazo que el cliente
no puede anticipar es el correo repetido.

**Cuatro bugs que salieron verificando (no leyendo el código):**

- **B32 — el riel del stepper no se dibujaba.** `border-left: 1px solid
  var(--palette-grey-400)` con `--palette-grey-400` **ausente** de la lista de
  herencia computaba `border-left-width: 0px; border-left-style: none`. Sin error
  ni aviso: una custom property sin definir vuelve inválida la declaración en
  tiempo de cómputo. La lista tenía 300/500/600/800 y el port también usa la 400.
  → agregada (`neutral-300`, el mismo tono claro del `#c4cdd5` del port). **Regla
  nueva: poner el root en la lista no alcanza; hay que revisar cada `--palette-*`
  que el CSS del port usa.** Es la extensión de la del Popover (B30).
- **B33 — el radio no mostraba foco con teclado.** El `focus` nativo no burbujea,
  así que el listener del root (el `<span>`) no veía el foco del `<input>` que
  tiene `opacity: 0` y `z-index: 1`: `:focus-visible` era `true` y la tinta de
  foco era 0. Ahora los listeners de `focus`/`blur` van **en captura**, y
  `onFocus` consulta el `:focus-visible` del root **y** del elemento realmente
  enfocado. Regresión controlada: en botones y links el pulsate sigue = 1.
- **B34 — `useRipple` mataba el toggle nativo del radio.** Su `keydown` hace
  `preventDefault()` en Space y el `keyup` dispara `click()`: sobre un `<span>`
  que envuelve un `<input type="radio">` eso anula Space/Enter. El port lo tiene
  decidido en su `radio.js` ("SIN el teclado de ButtonBase") → `useRipple` acepta
  `keyboard: false`. Medido: Space marca el radio y la página no navega.
- **B35 — el ícono se iba al medio del rótulo.** El port centra el ícono contra
  el body (`.step-label` es `align-items: center`) y con el `optional` corto del
  demo ("Last step") no se nota; con la nota real, que parte en dos líneas, el
  círculo quedaba al lado de la segunda línea. Arriba + −2px de compensación.
  Sólo se ve mirando la captura: la medición decía que todo estaba bien.

**Contraste del paso pendiente.** El port usa `text.disabled` = `#919EAB` y el
número va en blanco encima: 2.4:1, ilegible. Acá `--palette-text-disabled` es
`neutral-500` (4.5:1 con el blanco) — el número chico sigue siendo una cifra.

**Estado al cerrar:** gates verdes (`type-check`, `lint`, **107 tests**, `build`).
Medido a 1440 / 768 / 390 y con `prefers-reduced-motion`: 3 pasos y 2 conectores,
`hiloUnico` (riel y conectores en el mismo `x`), desfase 0 entre rótulos y campos,
el valor del paso terminado termina donde termina el campo, panel sin scroll
interno y sin desborde horizontal, foco movido en cada avance y tras el error,
banda de error que **no** agranda el popup (616 → 518 px al volver al paso 1),
género en 2 columnas a 1440/768 y 1 a 390 sin partir ninguna etiqueta.

**Pendiente que no se hizo a propósito:** el login también es un `<form>` y `Enter`
no le hace nada (mismo tema). No se tocó para no mezclar alcances.

### Ola 1 — que no esté roto (B1, B2, B3, B4, B6 + radio) — **HECHA 2026-10-05**

1. **Desacoplar la forma del transform.** El `motion.div` medido pasó a ser un `div` plano y
   el reveal (`opacity` + `y`) pasó a un hijo interno (`.site-header__quick-inner`). Así
   `getBoundingClientRect()` mide la caja real y `morph:0` y `morph:1` dan la **misma** `d`.
   El `ResizeObserver` sigue sosteniendo el ancho variable de la pestaña. Efecto colateral
   aceptado: el texto deja de moverse 8px al hacer scroll.
2. **La forma se oculta con la banda.** `opacity` del `<svg>` escrita en el handler de scroll,
   en el mismo canal que `morph` (arranca en 0 por CSS ⇒ sin blob sobre el hero).
   **No se pudo con `motion.svg`:** `motion` no actualiza el `opacity` de un elemento SVG y
   queda clavado en el valor inicial. Va por DOM.
3. **Cierre automático.** Efecto que observa `morph`: si el panel está abierto y `morph < 0.15`
   (`HERO_CLOSE_MORPH`), cierra. Se usa `morph` (la misma señal del reveal), no `scrollY`.
4. **El hairline desaparece con el panel abierto**, vía `:has(.is-open)`.
5. **Ripple recortado por la forma**: `border-radius: var(--radius-sm) var(--radius-sm) 0 0` en
   `.site-header__quick`; el wrap del ripple lo hereda vía `border-radius: inherit`. El
   `inherit` del port ya estaba — lo que faltaba era que la barra declarara radio.
6. **Radio de la pestaña 12px → 8px** (`TAB_R` en `SiteHeader.tsx` + el radio de la barra).

### Ola 2 — sombra (B5 + B7), opción A — **HECHA 2026-10-05**

- **Quitado el `drop-shadow` del path** (arregla B7) y **sin `overflow: hidden`** en el panel.
- El `clip-path` + blanco + borde pasaron a `.site-header__panel-inner`; `.site-header__panel`
  quedó como caja transparente de alto completo, con la sombra en `::after`:
  `top: calc(100% - 14px); height: 32px; background: var(--shadow-soft-color);
  filter: blur(var(--shadow-soft-blur)); z-index: -1`.
- El rect arranca **14px antes** del borde inferior a propósito: si arrancara en `top:100%`
  la densidad subiría hacia el medio de la banda y la sombra leía como un bloque gris plano.
  Verificado por captura: ahora la densidad está en el borde y decae.
- **Ojo:** `clip-path` recorta el `box-shadow` del propio elemento (spec). Por eso la sombra
  va en un `::after` hermano del elemento clipado, no en su `box-shadow`.
- **Tokens nuevos** (`globals.css`, documentados en `DESIGN.md` §10):
  `--shadow-soft-color: rgb(26 31 26 / 22%)` y `--shadow-soft-blur: 12px`.
- `clip-path` default del inner = **visible** (`inset(0 0 0%)`), no 100%: `clearClip()` saca el
  clip inline al terminar de abrir y con default 100% el panel desaparecería.

### Ola 4 — el bulto de la boca, la línea, y la sombra que se mueve (2026-10-05) — HECHA

El usuario mandó un frame del morph y señaló tres cosas: el costado "como un círculo metido",
la línea de abajo, y que **todo** cierre del panel tiene que ser animado. Salió un bug más
de lo que seemed y una decisión que cambia la sombra.

**B8 — el bulto de la boca (`silhouettePath`).** `yJoin` usaba `FLARE_Y` fijo mientras `ry`
interpolaba 0→18. SVG **escala los radios de un arco que no alcanzan para cerrar su cuerda**,
así que para todo `t < 0.5` el navegador corregía solo. Medido, el ancho que pintaba el
renderer daba `0 → 25.5 → 28.2 → 32.5 → 35.6 → 34.3 → 34.9 → 39.8 → 44` para `t = 0…1`:
subía, se achicaba y volvía a crecer. Un bulto, no una interpolación.

**El arreglo definitivo no es "atar `yJoin` a `ry`": es que sólo haya UNA cantidad que
interpola.** Con `ry` fijo en `FLARE_Y` y `yJoin` fijo en `yPanel - FLARE_Y`, la cuerda
siempre mide `FLARE_Y` y el radio siempre la alcanza holgadamente. La única variable es `rx`
(el ancho). Medido con el código final: el ancho renderizado es **exactamente `rx`** en los
9 pasos muestreados, y monótono. `rx = 0` es un arco degenerado, que SVG dibuja como línea
recta: las formas final y cerrada no cambian.

**B9 — la línea de abajo.** La banda perdió su `border-bottom: 1px`. La sustituye la sombra,
que es más coherente con la idea de "una sola superficie" (§Elevation).

**B10 — la sombra ahora la lleva el header y SE MUEVE.** `SiteHeader` publica `--panel-h` al
montar el panel y lo pone a 0 al cerrar; el CSS transiciona el `top` de
`.site-header::after`. Es **una sola sombra** para los dos estados: cerrada marca el borde
de la banda, abierta baja hasta el borde del panel. No es un crossfade entre dos sombras.
Verificado: `606 = 620−14` en 390px, `730 = 744−14` en 768px, `579 = 593−14` en 1440px.

**B11 — el cierre siempre animado.** Encontré que al mover el clip al inner (Ola 2) **el JS
seguía animando el `outer`**: dos recortes, el del CSS en el inner y el inline en el panel.
Con eso, la sombra del panel quedaba dentro del elemento clipado y saltaba al terminar el
gesto. Corregido con un segundo ref (`panelClipRef`) que apunta al inner. Ahora `outer
clip = none` siempre y hay un solo recorte.

**Guard mecánico — `src/lib/header-silhouette.test.ts` (13 tests).** La geometría se mudó a
`src/lib/header-silhouette.ts` para que sea testeable, y el test afirma el invariante sobre
el `d` **real**. Probado a propósito: reintroduce el bug de las tres formas posibles (`ry`
interpolando, `yJoin` moviéndose con `open`, `yJoin` atado a `ry`) y las tres lo hacen fallar.
**El primer intento del guard no funcionaba** —_computaba el invariante en vez de leerlo del
`d`— y pasó las tres. Un guard que no falla es peor que ninguno: da confianza falsa.

### Ronda 8 — el desplegable pasa a Popover, y el registro en una pantalla (2026-10-05) — HECHA

**El Popover (asset 714) es el desplegable de perfil**, no un saludo: el pedido era usar su
efecto y su viñeta tal cual para las opciones. `side=bottom` + `align=end` — la posición `top-*`
del asset. Medido: `popover right = 1344 = avatar right`, y debajo del avatar.

Se exportó el asset (`surfaces/popover.html`, demos 712-715) y se portó el componente
**`src/components/ui/Popover.tsx`** con `trigger` propio. Los items conservan el `menu-item` del
port, con `role="menu"`/`role="menuitem"` y los dos pendientes `disabled` + `aria-disabled`.

**B30 — el popover salió sin fondo.** Los wrappers del port resuelven `--palette-*` en la raíz del
componente, y `.popover-root` no estaba en esa lista (sí `.menu-popover`, `.dialog-paper`,
`.slider`, `.avatar`). `--palette-background-paper` quedaba indefinido y el texto flotaba sobre
la foto. **Regla: un componente nuevo del port tiene que entrar en la lista de herencia de
tokens, no sólo traer sus propias reglas.**

**Registro: UNA pantalla con revelado progresivo.** El bloque "Tus datos" aparece cuando correo y
contraseña quedan completos; sin navegación, sin stepper, sin vista aparte. Indicador: dos
renglones numerados. ~~Se descartó el stepper vertical **698**~~ — **SUPERADO por la Ronda 9
(2026-10-07): el registro volvió a ser un recorrido de 3 pasos con el 698.** El motivo de este
descarte era el de la altura del renglón, no el de la información de golpe: eso lo arregla el
stepper, no una lista de dos renglones. El vertical 698 se descartó **por altura** porque en un
dialog de 444px —y más a 390— la columna con conector come altura antes de mostrar un campo, y
con dos secciones el número no dice nada que el rótulo no diga.

Orden de campos: **Correo → Contraseña → Nombre → Apellido → Edad → Género** (los demográficos
al final). Copy nuevo para el bloque 2: *"Son los datos que necesita el profesional para saber con
quién reserva"*.

**Pendiente de decisión del usuario:** `src/components/ui/Menu.tsx` quedó sin uso (y con él
`.menu-popover` / `.menu-paper`). No se borró — es una primitiva del port y eliminarla no era
necesario para esta tarea.

### Ronda 7 — el modal de auth, rediseñado (2026-10-05) — HECHA

**B23 — el stepper del modal era un problema de concepto.** No un contador mal calibrado: el
modal tenía **una** estructura de 3 pasos para **dos** recorridos, y el login **se saltaba el
paso 2**. Anunciaba "Paso 1 de 3" para algo que se resuelve en una pantalla, y contaba "Listo"
como paso — una confirmación no es un paso. Con dos pantallas, el progreso lo dicen el contenido
y el botón "Volver". **Fuera el stepper** (y con él `Stepper.tsx` + su CSS, que quedaron
huérfanos). El estado pasó a ser `AuthView` (`login | register | profile | forgot | done`), no un
índice de paso: entrar y registrarse no comparten recorrido.

**B24 — el título del dialog nunca cambiaba.** `title="Entrar a Groasis"` hardcodeado: en la
vista de registro seguía diciendo "Entrar". El estado de vista vive ahora en el padre
precisamente para que el `Dialog` —que es el dueño del título— reciba el nombre correcto de cada
vista. Y como el usuario decidió **no mostrar título**, `hideTitle` lo deja sólo en la capa de
accesibilidad: el dialog sigue teniendo nombre para el lector de pantalla sin ocupar vista.

**B25 — al ocultar el título se rompió el padding del paper y la X quedó encima del campo.** El
`padding: 24px` superior lo daba `.dialog-title`. Con dos reglas de la misma especificidad
peleándose (`.dialog-title + .dialog-content { padding-top: 0 }` y la nueva), ganó la última del
archivo: el orden decidió. La regla quedó **después**, y con 48px (alto de la X 32 + su
`top: 8` + aire).

**B26 — el header no reflejaba la sesión hasta cerrar el modal.** Reportado por el usuario: se
llega a la pantalla de "Listo" y el header sigue diciendo "Entrar / Crear cuenta", lo que se lee
como que la cuenta no se creó. La causa no era el login ni el refresh —el cookie de sesión sí se
guarda y el refresh sí corre— sino **cuándo**: `router.refresh()` vivía solo en `close()`, así que
el header se quedaba stale durante toda la vista de "Listo". Ahora `onSuccess` refresca en el
momento del login, y el modal (que es estado de cliente) ni se cierra ni se interrumpe: el avatar
queda listo detrás y el cierre sólo confirma. Medido: header = avatar ya en el paso 1.

**B27 — `signIn` podía "tener éxito" sin dejar sesión, y además lanzaba sobre un login correcto.**
El más difícil, porque ningún test lo detectaba. Con `redirect: false`, `next-auth@5.0.0-beta.32`
**no manda `redirect` en el body**: lo desestructura y activa la cabecera
`X-Auth-Return-Redirect: 1`, que hace que el server responda JSON en vez de redirigir. Ese path
fallaba de **dos** formas, ambas medidas:

1. `200` **sin `Set-Cookie`** → el modal llegaba a "Listo", el header no cambiaba y no había cookie
   `authjs.session-token`.
2. Con la sesión ya creada, `signIn` evalúa `new URL(data.url)` sobre un `data.url` `null` y
   **lanza `TypeError`** → el `catch` mostraba *"No se pudo entrar"* sobre un login que sí había
   funcionado. **Este era el mensaje que veía el usuario**, y por eso el diagnóstico costó: el
   síntoma parecía de autenticación cuando el bug era de la librería.

**Solución:** sacar `redirect: false`. El login usa el default, que responde `302` con el
`Set-Cookie` (verificado en crudo) y deja que el navegador navegue. Se caen la vista de "Listo",
el `router.refresh()` y el estado `done`. Verificado: login → 1 navegación → cookie
`authjs.session-token` → `/api/auth/session` devuelve el usuario → header con avatar → logout
vuelve al estado deslogueado.

**B28 — el login fallido se llevaba el modal y lo echaba a una página en inglés.** Al cambiar a
redirect (para que la cookie se escribiera siempre), un login **mal** navega a
`/api/auth/error?error=CredentialsSignin` — la página de error por defecto de Auth.js, en
inglés, sin modal y sin forma de volver al formulario. Ese modo da buena cookie pero **destruye
el formulario al fallar**; el otro modo da buenos errores pero no garantiza la cookie. Se
encadenaron: primero en modo modal y, sólo si la sesión **de verdad** quedó, se repite por el
path del redirect.

**Dos trampas de `signIn`/`session` que costaron un mensaje falso:**
- `res.ok` es el **status HTTP**, y el server responde `200` también cuando el login falla: el
  error va en el body y `res.url` queda `null`. El discriminante real es **`res.error`**. Con
  `res.ok` solo, un login fallido se tomaba por exitoso y se navegaba igual.
- **`/api/auth/session` devuelve `null`, no `{}`, sin sesión.** Leer `.user` sobre ese `null`
  revienta con `TypeError` y caía al `catch` genérico: "No se pudo entrar" en vez de "Email o
  contraseña incorrectos".

Verificado en los tres casos: **OK** → navega a `/`, cookie `authjs.session-token`, header con
avatar. **Clave mala** y **mail inexistente** → el modal **sigue abierto**, error
"Email o contraseña incorrectos", sin página de error.

**Guarda de segundo paso:** el error vive en la banda de la X (`position: absolute`), no como
primer renglón del contenido — así el popup **no se agranda** según el mensaje, y el texto se
recorta a 2 líneas como red de seguridad.

**Diseño:** sin título visible, con X; orden de la industria (credenciales → CTA full-width →
divider → OAuth apiladas full-width con logo a la izquierda → enlace de registro al pie);
`Continuar` pasó a **`Entrar`** ("continuar" prometía un paso siguiente inexistente); CTA y
OAuth a ancho completo; y el color de marca en el **logo** (`632-social-icons` del port, a
color) con el botón **`outlined` neutro**. El divider dice sólo **"o"**: los botones ya dicen
"Continuar con…", y "o continuá con" repetía la palabra y apretaba las líneas.

**Links dentro de un texto: convención del port (asset 701).** Heredan el color del texto y **no**
se subrayan; el subrayado sale al hover. Estaba al revés (salvia + subrayado siempre), que además
le hacía competir al pie con el CTA. El foco lo cubre el ripple pulsante del port, así que quitar
el subrayado no cuesta accesibilidad.

**Aire de cierre:** el `.dialog-content` sólo trae el padding lateral; el cierre normalmente lo
cierra `.dialog-actions`, y el modal de auth no tiene botonera. Sin el `padding-bottom: 24px` que
sumó el bloque `.auth`, el último renglón quedaba pegado al borde inferior en mobile.

**Faltante declarado:** "Olvidé mi contraseña" queda **diseñado, no implementado** (decisión del
usuario). No hay proveedor de email, ni `AUTH_RESEND_KEY`, ni acción `forgotPassword`. La vista
existe y el aviso es explícito. Para implementarlo falta: proveedor (Resend o similar), key,
server action con `VerificationToken` y una ruta de reset. **Registrado acá para que no se
pierda.**

**Verificado** a 1440 y 390: los cinco estados con su nombre accesible correcto, colores de los
sociales, la X cierra, y el aviso de recuperación.

### Ronda 6 — los modales de auth y el seed de pruebas (2026-10-05) — HECHA

**B21 — el modal de auth aparecía ABAJO de la página.** No era un problema de posición: el port
define **tres** clases (`dialog-backdrop` + `dialog-container` > `dialog-paper`) y `Dialog.tsx`
sólo renderizaba backdrop y paper. El `dialog-container` es el que centra
(`position: fixed; inset: 0; display: flex; align-items: center`); sin él, el paper —que es
`position: relative`— queda en flujo normal al final del `<body>`. También le daba al paper la
altura de referencia que necesita su `max-height`. **Agregado el wrapper.** Medido: top/bottom
197/197, centro vertical 450 = mitad de 900.

**B22 — el menú de perfil no funcionaba.** Tres fallos encadenados, todos medidos: abría en la
esquina (x=5, a 1300px del avatar); con el positioner a 0×0 el popup colapsaba a 16×16 y sus
items quedaban **sin click** —"Cerrar sesión" no cerraba nada—; y con `align="end"` se salía de
la ventana. La causa de fondo: **el popup en `absolute` sale de flujo, así que el positioner no
puede medirlo** y ni la alineación ni la anti-colisión funcionan. Con el paper en `relative`, el
positioner lo envuelve (134×124) y la primitiva resuelve sola. Además `align="end"` (el trigger
está en la esquina derecha) y los límites de tamaño en `vw`/`vh` en vez de `%` —un
`calc(100% - 32px)` sobre un ancestro que shrink-wrap al popup se auto-referencia—.

**Lo que resultó NO estar roto:** el modal de auth estaba completo y bien conectado
(`signIn('credentials')` + server action `register`, con la ruta de NextAuth): 3 pasos, submit en
`.dialog-actions`, busy, error de credenciales y validación del servidor. No se tocó. El
`router.refresh()` corre al **cerrar** el modal (`onClose(true)`), no en el paso 3 — por eso
el header recién refleja la sesión al cerrar, y en una primera verificación eso parecía un bug de
login.

**Seed de pruebas** (`scripts/seed-admin.ts`, `npm run db:seed`). Idempotente, mismo costo de
bcrypt que el registro real (12). Dos restricciones que conviene tener anotadas: el **login no
exige mínimo de contraseña** (`registerSchema` pide 8, pero `authorize()` sólo hace
`bcrypt.compare`), así que la cuenta de pruebas usa una contraseña corta que el formulario de
alta jamás aceptaría; y el **email se compara exacto**, sin normalizar a minúsculas, así que hay
que sembrarlo y escribirlo en minúscula.

**Verificado end-to-end** (1440px): modal centrado → login → header con avatar → menú anclado
al avatar y alineado a la derecha → clic externo cierra → logout. También a 390px.

### Ronda 5 — la pestaña deja de ser control, y el ícono deja de esperar (2026-10-05) — HECHA

**B18 — el ripple de la pestaña no era el del port.** Era `useBarRipple`: un segundo
comportamiento de feedback con su propio DOM, su ciclo de vida y su recorte de radio, hecho a
mano. El port ya define cómo se siente el feedback de un control; duplicarlo en una superficie
produce el detalle que después hay que defender. **Fuera** (usuario). Los botones de la barra
—chips y sort— **conservan** el ripple del port, que sí es el estándar.

**B19 — el fondo de la pestaña abría el panel, y era un bug de accesibilidad.** El `onClick`
estaba en un `div` sin rol ni teclado: se podía abrir con un clic, con un toque y con un click
sintético, pero no con el teclado. Además `cursor: pointer` prometía la acción. El usuario pidió
que **sólo el botón sort** despliegue; de paso el `div` dejó de ser un control falso.
`useBarRipple` quedó huérfano → eliminado de `Ripple.tsx` (con el `z-index: 1` del inner y el
`border-radius` que solo existían para recortar la tinta).

**B20 — el ícono al cerrar SÍ esperaba, y era el bug espejo del de la apertura.** La ronda 4
arregló la apertura (`panelOpen` cambia de inmediato al abrir) y por eso el cierre quedó con el
mismo error sin que se notara: `panelOpen` responde "¿está montado el panel?" y al cerrar sigue
en `true` los **300ms** del pliegue — se desarma en el `setTimeout` de fin de gesto. El ícono
leía ese estado, así que **no rotaba hasta que el accordion había terminado**.

La causa no era la curva esta vez: era **el estado equivocado**. `expanded` ("¿desplegado?") ya
existía para el `d` de la silueta y cambia en el primer frame del clic en ambas direcciones.
Pasarlo a gobernar el ícono no inventó un estado: **reconcilió dos que discrepaban** — antes la
forma se plegaba mientras el ícono seguía apuntando arriba. También pasó a gobernar
`aria-expanded` y la etiqueta: un `aria-expanded` que tarda 300ms en bajarse le miente a un
lector de pantalla.

Medido desde `pointerdown`: primer cambio visible **49ms** (ya va **132° de 180°**), 0° a los
**216ms**. Termina **antes** de que el panel se desmonte (300ms).

### Ronda 4 — la sombra bajo la superficie, y el feedback inmediato (2026-10-05) — HECHA

**B15 — la sombra seguía asomando por arriba, y era estructural.** Quitar el `-14px` no
alcanzaba: aunque el rect arrancara en el borde, **`filter: blur()` sangra hacia arriba por
diseño**, y el `::after` se pinta por encima del fondo del propio header. Un hijo —aunque sea
un pseudo— **nunca** puede quedar por debajo del fondo de su padre. No es un problema de
ajustar un valor: es de orden de pintado.

Arreglo: la banda pasó a su propia capa, `.site-header::before` (z 41), y la sombra se quedó en
`::after` (z 40). Verificado: `header backgroundColor = transparent`, banda z41 > sombra z40.
El sangrado del blur ahora cae debajo de la banda y no se ve. La opacidad de la banda viaja por
`--band-a`.

**Bug encontrado verificando lo anterior (B16):** con la opacidad de la banda en el `style` de
`motion`, **`motion` no actualiza custom properties en los renders siguientes** — las escribe
en el primer render y quedan clavadas. Con `prefers-reduced-motion` la banda quedaba
**invisible**: `is-solid` puesto y `--band-a` en `0`. Ahora `--band-a` se escribe por DOM en el
handler de scroll, igual que la opacidad de la forma. Verificado en reduced-motion y touch:
`--band-a = 1.000`, banda `rgb(228 235 225)` ✓.

**Perfil de la sombra, elegido del sistema.** No es un token nuevo inventado: replica la
geometría de `--elev-float` (port `customShadows-z8`, la que usa el port para lo que flota: FAB,
toast, barra sticky, accordion expandido) — pico a ~10px del borde, apagado a ~28px. Vive como
`--shadow-soft-*` y no como `--elev-float` porque aquél lleva `box-shadow` con offset y acá hace
falta un rect difuminado (§10). Valores: alpha `18%`, `blur(14px)`, rect de 18px.

**B17 — el feedback del botón giraba "esperando" al panel. Medido: no había delay.** Icono y
clip arrancan en el **mismo frame** (t=94ms). Lo que pasaba es la curva: con
`transform 225ms ease-in-out`, a los 105ms el icono había girado **18.2° de 180°** — el primer
frame es imperceptible y se lee como vacilación. Con `--ease-feedback` (el `easeOut` del port) a
los 110ms ya va **79.5°**. El icono termina antes que el panel (277ms vs 370ms), que es lo
correcto: el feedback precede al contenedor, no lo espera.

**Regla escrita en `DESIGN.md` §11 (nueva) para que no se arrastre:** el feedback de un control
arranca en el primer frame y con curva `easeOut`; `easeInOut` es para movimientos simétricos de
contenedor. Más: **nunca condicionar el feedback de un control a una animación de layout**, y
ante de sospechar un delay, sospechar la curva.

Tokens: `--feedback-dur: 200ms` y `--ease-feedback` (en `.site-header__row`, replicables).
Aplicado al sort del header y a `.rotate-icon` (flechas de desplegables del panel), que tenían
el mismo `ease-in-out`.

### Ronda 3 — sombra interior, altura de la pestaña, panel a ancho completo (2026-10-05) — HECHA

**B12 — la sombra era interior.** El rect arrancaba 14px **antes** del borde (para poner la
densidad en el borde) y el `::after` (z 40) se pinta **por encima del fondo del propio header**
(z 50 lo crea, pero dentro de su contexto el `::after` va después del fondo). Resultado: un
degradado oscuro sobre los últimos 14px de la banda. Diagnóstico del usuario: "la sombra quedó
por delante del resto del header pero detrás de la pestaña" — exacto.

Arreglo: el rect arranca **justo en el borde** (`100% + --panel-h`). Una sombra proyectada por
una superficie cae hacia abajo; nada del rect puede quedar arriba del borde. Para que igual se
lea como sombra y no como franja, la caída es más larga y suave: alpha `22% → 18%`, blur
`12 → 14px`, alto `32 → 28px`.

**B13 — la pestaña sube a la línea del botón.** El alto de la pestaña se **deriva** del alto
del login: `--tab-top: calc((100% - var(--btn-h)) / 2)` y `height: calc(100% - var(--tab-top))`.
El botón está centrado en la fila, así que su borde superior está a `(100% - btn-h)/2` del
techo, y la pestaña va de ahí hasta abajo de la fila: los bordes superiores alinean solos.
`--btn-h` baja a 30px en mobile **junto con el login** (si no, la pestaña se alinea contra una
posición que ya no existe — medido: 3px de desvío).

**B14 — el panel a ancho completo.** Sacado el `max-width: 1280px` del inner. **Esto destapó un
problema que no estaba en la lista**: con el contenido capado, el campo **Servicios** quedaba
fuera de la grilla (empujado a una columna que no existía) y no se veía. Con el ancho completo
aparece en la primera fila, junto a Día y Hora.

**Consecuencia a decidir (usuario avisado):** el contenido del panel ahora empieza en `x=16`
mientras la fila del header arranca en `x=80` (su contenedor de 1280). **Ya no alinean.** La
alternativa es devolver el `max-width: 1280` al inner y que el panel vuelva a alinearse con la
fila de arriba. Es una línea; se decide con el usuario.

### Ola 3 — gusto (PENDIENTE)

- Duración y curva del gesto. Problemas medidos: el clip está en **porcentajes del alto del
  panel**, así que la velocidad cambia con el alto (529px acá) ⇒ gesto no reproducible; la
  boca interpola sus radios linealmente (se abre de golpe y se estanca); `PANEL_EASE` es
  simétrica (`cubic-bezier(.4,0,.2,1)`) ⇒ se frena en los dos extremos.
- **Sin cerrar:** qué números. La banda gris queSaw el usuario en la captura era B7 (ya
  corregido), no un problema de curva. Falta que describa cómo se siente el cierre.

### Radios medidos con el panel abierto (para decidir coherencia)

`8px`: login, botones del panel, presets de día, campos · `50%`: días del calendario, thumbs
de slider, sort · `16px`: chips con filtros (pastilla de 32px) · `12px`: pestaña ← el único
distinto · `0`: panel (a sangre).

---

## Faltantes del catálogo (implementados sin asset, a la espera de decisión)

### Mapa de la zona Explorer (2026-10-21)

- **Necesidad:** la columna izquierda de la zona Explorer (el mapa se lleva el
  resto del ancho en desktop desde el 2026-11-13) es el **mapa** — el
  diferenciador del producto (`decisions.md` #3):
  pins chicos, minicard al hacer click y sincronía hover card↔pin. Hoy esa
  columna es un **placeholder** con la geometría real (sticky + alto de
  ventana) para que la lista de cards se mida contra la columna que le va a
  tocar.
- **IDs del catálogo revisados:** el `README.md` de `showcase-port` dice
  explícitamente *"No porteados: plantillas de páginas completas (dashboards,
  mail, kanban), **Map**, Markdown y otros extras que requieren red"*. No hay
  demo, clase ni asset de mapa en las 814 demos. Como referencia de layout
  se pudieron mirar `foundation/grid.html` (626-627) y `data-display/list.html`
  (508-513), pero ninguno aporta el mapa.
- **Por qué no sirve:** el port es un kit de componentes sin red; un mapa
  necesita tiles, panes y estado de interacción propios.
- **Propuesta aplicada (placeholder):** `.explorer-zona__mapa` con la caja real
  (sticky, `100dvh - 64px`, fondo `neutral-100`, hairline a la derecha) y una
  nota chica "Mapa · M4". **Sin asset, sin export.**
- **Decisión pendiente del usuario (M4):**Leaflet + OSM con el pin de la
  identidad (`DESIGN.md` §5: pin salvia normal, pin ámbar recomendado) y la
  minicard que ya existe (`TenantMinicard`). Queda abierta la interacción del
  pin: si se hace click sobre el pin o sobre la minicard, y si el mapa se
  puede arrastrar fuera del área de resultados ("buscar en esta zona").

### La cinta del favorito (banda con pliegue) (2026-10-21)

- **Necesidad:** el favorito de la card es **una banda de cinta** pegada al
  borde superior derecho de la card que **sobresale por fuera** (como una
  cinta de tela sobre el papel), con el **pliegue** abajo a la derecha —el
  triángulo más oscuro es el reverso de la cinta, que se ve porque está
  doblada—. Sin texto: es el botón, no una etiqueta.
- **IDs del catálogo revisados:** las 814 demos del port y `assets/icons/`. Lo
  único cercano es el `Label` de MUI (`extra/label.html`, 803-807: filled /
  outlined / soft / invertida / con ícono), que es **un contenedor con
  fondo** — justo lo que la card dejó de usar ("parecía hecha con IA"). En los
  iconos hay un `solar/flag-bold.svg` suelto, pero es un ícono, no una cinta.
  **No hay ninguna cinta, banderín ni marcapáginas en el port.**
- **Por qué no sirve:** el port es un kit de controles; una cinta física (una
  pieza pegada que sobresale y se dobla) no es un control del catálogo.
- **Propuesta aplicada (construcción propia, en CSS):** la banda es un
  `clip-path` (la esquina inferior derecha cortada) + el pliegue (un triángulo
  más oscuro que ocupa esa esquina) + la sombra. Sin asset, sin export. Se
  registra como **faltante del catálogo** y no como aproximación silenciosa.
- **Referencias para mirar (fuera del port)** — la familia "marcapáginas
  colgando del borde superior", que es la que buscamos:
  - **CodeFronts** (MIT, 20 cintas, con el código y un playground):
    - **#11 Hanging Ribbon Bookmark** — la que cae + balanceo de péndula
      (portada): <https://codefronts.com/snippets/css-ribbons/hanging-ribbon-bookmark/>
    - **#17 Hover Unfold Animated Ribbon** — la **forma** se anima (un
      `@property` registrado dentro del `clip-path`):
      <https://codefronts.com/snippets/css-ribbons/hover-unfold-animated-ribbon/>
    - **#10 Bookmark Flag Tag with Notched Edge** — el marcapáginas "en una
      baranda" + una etiqueta con agujero perforado (`mask-composite`):
      <https://codefronts.com/snippets/css-ribbons/bookmark-flag-tag-with-notched-edge/>
    - **#20 Clip-Path Polygon Ribbon** — el playground de referencia: tres
      arquetipos (banner, corner, **bookmark**) con coordenadas registradas en
      `@property` y sliders para ver la forma exacta:
      <https://codefronts.com/snippets/css-ribbons/clip-path-polygon-ribbon/>
    - **Ribbon & Banner Folds** (pricing tables) — el bookmark que **cae** con
      el easing de overshoot:
      <https://codefronts.com/components/css-pricing-tables/ribbon-banner-folds/>
  - **Bookmark Strap (s11a)** — un marcapáginas de **satín dibujado entero en
    SVG** (cola en horquilla, brillo longitudinal, bordes plegados, sombra de
    papel). Es un componente instalable: `npx s11a`:
    <https://ui.shreshtharora.com/components/bookmark-strap>
  - **Animorio · The bookmark tabs (GSAP)** — la física más lograda: la cinta
    se enrolla, se desliza y cae con `back.out` + `elastic.out`:
    <https://animorio.com/en/animations/bookmark-tabs/>
  - **Frontend Horse · Buttons that Spark Joy** — el botón de marcapáginas con
    el *flip* (MorphSVG), sobre un diseño de Dribbble:
    <https://frontend.horse/articles/buttons-that-spark-joy/>
  - **taimurtools · 05 Vertical Bookmark Ribbon** — el más simple, con las
    proporciones ya resueltas (46×64, `top: -4px`, `right: 18px`):
    <https://taimurtools.com/css/ribbons/>
  - **CodeShack · Interactive Bookmark Ribbon** — el mismo `clip-path` con la
    muesca + un `scaleY` con resorte:
    <https://codeshack.io/interactive-bookmark-ribbon-animation-js/>
  - **CodePen (kellishaver) · CSS Bookmark Ribbon**:
    <https://codepen.io/kellishaver/pen/ndWzKE>
  - Colección general (las diagonales, las de esquina, las 3D, las de coupon):
    <https://freefrontend.com/css-ribbons/> · <https://codefronts.com/snippets/css-ribbons/>
  - Generador con los tres arquetipos (incluido el bookmark) y la muesca
    regulable: <https://nrtechstudio.com/tools/css-ribbon/>
- **Decisión tomada (2026-10-21):** la forma es el asset "folded ribbon to
  the corner" (Temani Afif) y los valores quedaron en **24px de ancho, 16px de
  alto en reposo y 28px guardada, el pliegue de 4px de alto por 6px de ancho
  (desacoplado: el asset ata las dos cosas) y el corte de 6px**. En reposo
  gris, al guardar ladrillo; la caída **baja, se pasa 4px y vuelve** (keyframes
  con tres tramos, 340ms) y al desguardar hace el camino inverso; con menos
  movimiento salta al estado final. Las partículas salen con el **clic** (no con
  el estado) y el tooltip ("Agregar a favoritos" / "Quitar de favoritos",
  `top` con la viñeta) es **sólo al pasar el mouse**. Vive en el producto
  (`port.css`, `.cinta`).

### La foto del local: `coverImageUrl` (2026-10-21)

- **Necesidad:** la card del explorer muestra la **portada** del local (columna a
  sangre, 176px). Hoy no hay fotos: el mock las presta (`public/images/mock/`,
  10 fotos de prueba con créditos) y el DTO de la card lleva `coverImageUrl`
  **opcional y provisional**. En la base no existe ningún campo de foto: hace
  falta una migración.
- **Qué habría que decidir (Developer + Architect):**
  1. **Dónde vive la foto**: un `coverImageUrl` (string) en `Tenant`, o una
     tabla `TenantPhoto` (orden, varias fotos, la miniatura que se usa en la
     card y en el mapa). La card y el pin del mapa (M4) necesitan **la misma
     imagen**: con una tabla de fotos hay que definir cuál es la de portada.
  2. **Dónde se guarda el archivo**: hoy las fotos del mock son locales
     (`/public`). En producción, ¿subida a un bucket (S3/R2/Neon) con la URL en
     la base, o el binario en la base? Eso define el tipo del campo y quién lo
     sube (¿el barbero desde el panel?).
  3. **El fallback**: sin foto, la card cae al placeholder con la inicial (ya
     implementado). Hay que decidir si se genera una portada automática (por
     ejemplo, la primera foto de la galería de Instagram) o si la sube el
     local.
- **Por qué no se decide acá:** es un cambio de esquema de datos (migración +
  RLS) y de almacenamiento: es del Developer y del Architect, no del Frontend.
  El Frontend ya consume el dato (`coverImageUrl`) y no depende de cómo se
  guarde.
- **Mientras tanto:** las fotos de prueba (`public/images/mock/`) son material
  de diseño, no contenido: se sustituyen solas cuando el campo real exista.

### Campo `readOnly` en el `TextField` (2026-10-10)

- **Necesidad:** el alta por OAuth muestra el paso "Tu nombre" con el nombre **ya
  escrito y bloqueado** (`locked.name`) cuando el apellido es lo único que falta
  (`architecture.md` §5.6 / §10). Sin estado visual, ese campo se ve idéntico a
  uno editable y el usuario lo edita sin que pase nada.
- **IDs del catálogo revisados:** `inputs/text-field.html` (299-370: outlined,
  filled, standard; adornos, helper, tipos, tamaños, selects, multilínea).
  **No hay demo ni clase de `readOnly`** en el port.
- **Por qué no sirve:** el `TextField` del port no contempla el estado; habría
  que inventar el asset, y la identidad no define un color para "no editable".
- **Propuesta aplicada (mínima, con tokens):** `.text-field__input[readonly]` con
  `color: var(--neutral-600)` (el secundario canónico, ver `globals.css`) y
  `cursor: default`. No cambia borde ni fondo: el campo sigue legible y no
  compite con los que sí se llenan. Está en `port.css`, junto al bloque del
  `TextField`.
- **Decisión pendiente del usuario:** si el "no editable" debería además bajar el
  borde a `neutral-300` o llevar un sufijo ("viene de Google") en el rótulo. La
  opción de hoy es la más discreta porque el dato bloqueado es *información*, no
  una acción.

### El divisor de sección con la línea al costado (2026-11-13)

- **Necesidad:** el divisor de los bloques de la lista (`Coincidencia total` ·
  `Coincidencia parcial` · `Seguir explorando`) tiene que ser el rótulo con su
  número y, **a la derecha, la línea que arranca justo después del texto** y
  corre hasta el borde de la columna (decisión del usuario, 2026-11-13: antes
  la línea iba debajo, de ancho completo). Es el patrón de la regla que sigue
  al rótulo (índice, navegación).
- **IDs del catálogo revisados:** las 814 demos del port. Los divisores que
  hay son **todos de ancho completo**: el `Divider` de MUI sin texto dentro
  del `List` (`data-display/list.html`, 508-513: `.list-divider`), el del menú
  (`navigation/mega-menu.html`, 808-810: `.mm-divider`) y el del diálogo
  (`dialog-divider`). El `ListSubheader` del port es sólo un rótulo, sin
  línea. **No hay ningún divider con texto ni una regla que siga al rótulo.**
- **Por qué no sirve:** el `Divider` de MUI con texto (`textAlign="left"`)
  parte la línea en dos (el texto va en el medio, con línea a la izquierda y a
  la derecha); lo que se pidió es la regla **al costado** del rótulo, con el
  texto siempre alineado al borde izquierdo de la columna.
- **Propuesta aplicada (con tokens):** `.fit-divider` en flex — el rótulo y su
  número en un bloque (`align-items: baseline`) y una regla `flex: 1` con
  `border-top: 1px solid var(--line-hairline)` (la línea alfa del DESIGN §5,
  nunca un paso sólido). La regla es decorativa (`aria-hidden`): el nombre real
  de la sección lo dan el `<h3>` y el `aria-label` de la sección.
- **CERRADA (2026-11-14, `decisions.md`):** la regla se queda en el **20%**
  (`--line-hairline`, el valor del port) y **no** baja a 16%. La pregunta
  original ("¿el mismo tono que la hairline de la barra o un alfa menor?")
  era porque la barra de resultados **también** tenía una hairline: dos reglas
  del mismo alfa a 32px eran ruido. La barra perdió su hairline (decisión del
  usuario, 2026-11-14), así que ya no hay dos reglas en carrera y el divisor
  es una línea como cualquier otra: el 20% del port. Si alguna vez vuelve a
  haber dos reglas en la misma zona, la jerarquía de dos pesos (20% / 16%)
  vuelve a tener sentido.

---


## Deuda técnica: el mock de datos viaja al bundle del cliente (actualizado 2026-11-16)

**Hallazgo de la revisión de la rama `feature/explorer-cards-m3` (2026-11-16).**
El tema tiene dos partes con origen distinto y no conviene mezclarlas:

- **Regresión de esta rama, ya cerrada por F-04:** `UbicacionFacet.tsx` (un
  archivo `'use client'`) importaba el mock. Lo introdujo esta rama en
  `f50e16f`; no venía de `main`.
- **Deuda pre-existente en `main`, de Fase 2:** el pie del panel y los servicios
  del panel (más los nombres de servicio de los chips) siguen pidiendo datos al
  mock desde el cliente.

### Qué pasa

El barrel `@/lib/mock` reexporta TODO el mock (`mockTenants`, `mockServices`,
`runMockSearch`, empleados, disponibilidad, …). **Importar un solo símbolo de
ahí arrastra el grafo completo** al bundle del cliente: locales con horarios,
servicios con precios y la disponibilidad de los empleados son datos que ningún
visitante usa, y viajan a todos los clientes por el simple hecho de importar
`nombreServicio` o `runMockSearch` desde el barrel.

> **Sobre la cifra:** este pasaje no fija un tamaño de bundle: los bytes
> dependen del build final y ya hubo dos números distintos para el mismo hecho.
> Si hace falta un número, se mide en el build de producción **al cerrar la
> rama** y se anota con el método; la medición que hoy vive en el docstring de
> `sortWithinBlock` (`src/lib/types/search.ts`) corresponde a un build previo y
> debe re-medirse, no copiarse.

### Regresión de esta rama (cerrada por F-04)

`components/organisms/filters/UbicacionFacet.tsx` importaba `listarLocales` de
`@/lib/mock` y lo ejecutaba en el módulo:
`const NOMBRES_LOCALES = listarLocales().map(…)`. **Lo introdujo esta rama, en
`f50e16f`**: en `main` ese archivo no importa el mock. **F-04 lo cerró:** el
server (`src/app/page.tsx`) resuelve `listarLocales()` y pasa `nombresLocales`
como prop por `SiteHeader` → `PanelRegion` → `FilterPanel` → `UbicacionFacet`;
el archivo `'use client'` ya no importa `@/lib/mock`.

Evidencia del origen
(`git show f50e16f -- src/components/organisms/filters/UbicacionFacet.tsx`):

```
+import { listarLocales } from '@/lib/mock';
+const NOMBRES_LOCALES: readonly string[] = listarLocales().map((l) => l.name);
```

y de que `main` estaba limpio
(`git show main:src/components/organisms/filters/UbicacionFacet.tsx | grep lib/mock`
→ sin resultados).

### Deuda pre-existente en `main` (Fase 2)

Estos archivos **ya importaban `@/lib/mock` en `main`** y siguen importándolo;
no son de esta rama. Todos son client-side, así que el mock viaja igual al
bundle. El conteo del pie y los servicios del panel tienen que venir del server.

| Archivo | Qué importa | Origen |
|---|---|---|
| `components/organisms/filters/PanelFooter.tsx` | `runMockSearch` (conteo "Mostrar N locales") | `main` |
| `components/organisms/filters/ServiciosPrecioFacet.tsx` | `mockServices`, `nombreServicio` | `main` |
| `components/organisms/hero/QueField.tsx` | `mockServices` (la lista de "Qué") | `main` |
| `hooks/use-filtros-activos.ts` | `nombreServicio` (nombres de servicio de los chips) | `main` |

Evidencia (`git show main:<archivo> | grep lib/mock`):

- `PanelFooter.tsx`: `import { runMockSearch } from '@/lib/mock';`
- `ServiciosPrecioFacet.tsx`: `import { mockServices, nombreServicio } from '@/lib/mock';`
- `QueField.tsx`: `import { mockServices } from '@/lib/mock';`
- `use-filtros-activos.ts`: `import { nombreServicio } from '@/lib/mock';`

### Por qué importa

La **regla 1:1** (mock → query real de Fase 2 sin tocar la UI) se cumple en la
búsqueda, pero no en estos puntos: cuando la query real exista, la UI seguirá
pidiendo datos al mock desde el cliente. Cada uno necesita un contrato nuevo (o
un prop del server).

### El arreglo (Fase 2; no se aplica en esta rama)

Que el **server** pase lo que la UI muestra:

1. La lista de servicios (nombre + precio de entrada) al hero y al facet.
2. La lista de locales sugeridos al `UbicacionFacet` — **ya hecho en esta rama**
   (F-04: `listarLocales()` en `page.tsx`, prop `nombresLocales`).
3. El conteo de resultados al `PanelFooter` (o un `total` en la respuesta).

Con eso, ningún cliente de `src/` importa `@/lib/mock` y el mock desaparece del
bundle. Es un trabajo de Fase 2: **cambia el flujo de datos de la zona de
filtros, no una línea de estilo.**

### Lo que sí se hizo en esta rama (2026-11-16)

El `Explorer` (cliente) importaba `sortWithinBlock` de `@/lib/mock` para
re-priorizar en cliente → arrastraba el mock entero. **El comparador se mudó a
`@/lib/types/search`** (`sortWithinBlock` + `compareByKey`, sobre el tipo
estructural `TarjetaOrdenable`), que es donde ya vivían la cascada
(`DEFAULT_PRIORITY_ORDER`) y `reordenarPrioridades`. El mock lo importa desde
ahí: **una sola implementación**, y el Explorer ya no depende del mock.
Con tests nuevos (`src/lib/types/search.test.ts`).

## Habilitación (checklist cuando se apruebe una propuesta)

1. Actualizar `docs/schema.dbml` → `prisma/schema.prisma` → migración (branch preview Neon
   + RLS check, ver `docs/workflow.md`).
2. RLS: tablas scoped nuevas según `data-layer.md` §3; `Favorita` valida aislamiento por
   `userId` de sesión.
3. Re-importar tipos desde `src/lib/domain`.
4. `lint` + `type-check` + `test` + `build`.
5. Mover la propuesta aprobada a su documento vigente y quitarla de acá.

---

## Nota — Dark mode y tokens (diferido 2026-10-16)

El código relacionado con dark mode (`ThemeToggle`, `use-theme`, `theme.ts`, `[data-theme='dark']` en `globals.css`) fue eliminado del working tree en esta ronda por decisión del usuario (`.review/ui-m0-m2-...md` hallazgo #12, `diferido`). Se retoma en ronda posterior con la identidad oscura completa: tokens de color invertidos (`design-system/groasis/tokens.css`), sombras ajustadas (`DESIGN.md` §10), contraste verificado (`danger-soft`/`danger-text`) y toggle funcional (`SiteHeader`).

**Lo que ya está decidido para cuando vuelva** (decisión del usuario, 2026-10-21):

- **La banda del header en oscuro es salvia 900 (`#202A1E`) al 80% con `blur(6px)`** — la "opción 6" del preview `/preview/header`. Es la variante que el usuario descartó para el modo claro por ser demasiado rotunda, y es justo la que corresponde al modo oscuro: el header pasa a texto claro (logo, botón "Entrar", icono de orden) y la pestaña blanca —la silueta— popa sobre el fondo oscuro.
- **El anillo de foco del header tiene que dar la vuelta**: hoy es `neutral-700` (para la banda clara salvia-200, 6.52:1); sobre la banda oscura necesita un tono claro.
- La elipse de sombra y el hairline se mantienen igual (ya son "de la referencia").

La comparación completa (6 variantes de la banda, con la pestaña y el contenido reales) queda en `/preview/header`, que sigue viva para cuando se retome. La documentación (`docs/progress.md`, `docs/decisions.md`) registra que pertenece a otra ronda; no es un hallazgo bloqueante del cierre de esta revisión.

---

## 11. Reserva rápida vinculada al perfil (idea, 2026-11-29)

**Estado:** IDEA, no aprobada ni implementada. No hay contrato, tabla, endpoint ni
UI. Surge de la conversación con el usuario del 2026-11-29 mientras se define el
popup de reserva (M5). Este archivo es el hogar de la propuesta hasta que se
apruebe.

**Qué es.** Un cliente con perfil puede configurar una **reserva rápida** que
abre el popup de reserva **pre-configurado** con lo que suele elegir: local, día,
hora, profesional y servicio. La reserva rápida no es un flujo nuevo: es el
mismo popup de reserva, con los campos ya cargados.

**Mecánica propuesta.**

1. El cliente ve su reserva rápida en el perfil (o en el home, a definir).
2. Al activarla, se abre el popup de reserva con local, servicio, profesional,
   día y hora habituales pre-cargados.
3. Si todo está disponible, confirmar es un paso mínimo.
4. Si un dato no está disponible (normalmente el día o la hora) o no está
   definido (por ejemplo, el profesional), ese campo queda a elección del
   cliente, con sugerencias (mismo profesional si se puede, próximo horario
   disponible, etc.).
5. Todos los campos son editables.
6. Groasis recuerda la elección para la próxima reserva rápida.

**Alcance.** Disponible para **todos los clientes**, no solo los frecuentes.
Cualquier cliente puede configurarla.

**Por qué.** El cliente frecuente ya tiene una relación con el local y con su
profesional. Groasis no tiene que enseñarle nada: tiene que darle la opción de
hacer lo mismo, más rápido. La reserva rápida es la versión digital de
"escribirle a Juan y decirle 'el de siempre'". El objetivo es quitarle clicks y
que sienta que Groasis está pensado para él.

**Norte de experiencia.** Groasis tiene que sentirse como un **gestor** para el
cliente y para el local: alguien que se ocupa, que recuerda, que avisa, que
resuelve, sin ponerse en el medio. "Aprende de sus gustos" no se define ahora;
se resuelve con el uso.

**Preguntas abiertas.**

- ¿La reserva rápida se muestra en el perfil, en el home, o en ambos?
- ¿Qué pasa si el cliente tiene historial en varios locales?
- ¿Cómo se maneja si el profesional ya no trabaja en el local?
- ¿Qué sugerencias se muestran cuando el día/hora habitual no está disponible?
- ¿La reserva rápida se apoya en la última reserva o en un patrón de frecuencia?

