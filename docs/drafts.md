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
`ubicacion?` (lat/lng), `hastaKm?` (≤200), `hastaPrecio?` (sobre la suma de elegidos),
`priorizarPor?` (default favoritas/rating/precio/distancia), `soloFavoritas?`,
`cursor?` opaco, `limit?` (1–10, default 10).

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

## 7. Iconos externos Solar como faltante del port (excepción APROBADA 2026-09-22)

El Hero de `/` usa iconos SVG inline. Los que existen en el port se trajeron
verbatim de ahí (catálogo `showcase-port/README.md`, página `icons.html`,
demos 638/640/643 + template `js/autocomplete.js` §Iconos): `eva:search-fill`,
`mingcute:location-fill`, `solar:calendar-date-bold`, `solar:clock-circle-bold`,
`eva:smiling-face-fill` (chip Facial), X/chevron/delete del template.

**Faltantes verificados** (grep en `showcase-port`, set solar del port ~119 svg,
sin `gps` ni `mirror` en ningún set; sin `scissors`/`cosmetic` lineales):

- GPS (`solar:gps-linear`, botón "usar mi ubicación"): inexistente en el port.
- Chips de servicio en estilo linear 1.5: `solar:scissors-linear` (Corte),
  `solar:mirror-linear` (Barba), `solar:cosmetic-linear` (Uñas). `eye-linear`
  (Cejas) y `palette-linear` (Color) existen en el port **solo** en estilo
  bold/duotone (`eye-bold.svg`, `palette-bold.svg` y variantes), incompatible
  con el set linear 1.5 de los chips — se trajeron en linear por coherencia.
- Caso aparte (no es faltante del port ni Solar): `public/images/brush.svg`,
  asset aportado por el usuario para el resaltado del H1 (ya en Ámbar 600).

**Decisión del usuario (2026-09-22, opción (a)):** si un icono no está en el
port, se descarga de **Iconify Solar** (librería Solar/480 Design, licencia
**CC BY 4.0**), inline en el componente con comentario de origen + licencia
(ya aplicado en `src/components/organisms/Hero.tsx`). Sin atribución visible
en el sitio por ahora (opción (c) no elegida). Al cierre, esta excepción pasa
a `docs/decisions.md` (vía Planner).

---

## Habilitación (checklist cuando se apruebe una propuesta)

1. Actualizar `docs/schema.dbml` → `prisma/schema.prisma` → migración (branch preview Neon
   + RLS check, ver `docs/workflow.md`).
2. RLS: tablas scoped nuevas según `data-layer.md` §3; `Favorita` valida aislamiento por
   `userId` de sesión.
3. Re-importar tipos desde `src/lib/domain`.
4. `lint` + `type-check` + `test` + `build`.
5. Mover la propuesta aprobada a su documento vigente y quitarla de acá.
