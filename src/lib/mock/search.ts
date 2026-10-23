/**
 * Groasis — Adaptador mock de búsqueda del explorer (`GET /api/search` futuro).
 *
 * Implementa la MISMA forma que `src/lib/validators/search.ts`:
 * bloques fijos (recomendada / coincidencias / parciales / explorando),
 * `fit` por card, orden dentro del bloque por `priorizarPor` y paginación
 * por conteo ("Mostrar más"). Los datos son de prueba; el cálculo real
 * (disponibilidad Fase 2) reemplaza esta función sin tocar la UI.
 *
 * Reglas aplicadas (screens.md):
 * - El filtro informa y nunca excluye: lo no ajustado va a "explorando".
 * - Precio = suma de los elegidos disponibles vs `hastaPrecio`/`desdePrecio`
 *   (el máximo manda para degradar a parcial; el piso manda para bajar a
 *   explorando: está lejos, no "falta algo").
 * - Distancia = solo tope (`hastaKm`): es un radio desde un centro, no tiene
 *   piso (decisión 2026-10-19).
 *
 * El nombre de local **ya no es un filtro** (decisión 2026-10-19): la searchbar
 * es un lookup aparte (`findTenantsByName`), así que este adaptador no degrada
 * por texto.
 */

import { getAvailability } from '@/lib/mock/availability'
import { getTenantServiceOptions } from '@/lib/mock/tenantServices'
import { mockTenants } from '@/lib/mock/tenants'
import type { MockBusinessHour } from '@/lib/mock/tenants'
import type { DayOfWeek } from '@/lib/domain'
import type { SearchFit, SearchResultCardDTO, TurnosDisponibles } from '@/lib/validators/search'
import type { DistanceBounds, LatLng, PriceBounds, SearchPriority } from '@/lib/types/search'

/**
 * Entrada del mock. Los bounds vienen de `@/lib/types/search` (fuente única);
 * la semántica de degradación vive acá: precio por debajo del piso o
 * distancia por encima del tope → "explorando" (nunca se excluye).
 */
export interface MockSearchInput extends DistanceBounds, PriceBounds {
  serviceIds: number[]
  /**
   * Cascada de orden DENTRO de cada bloque (decisión 2026-10-19): la 1ª clave
   * manda y las siguientes desempatan (lexicográfico). El default del contrato
   * es `DEFAULT_PRIORITY_ORDER` (`rating > precio > distancia > favoritas`).
   */
  priorizarPor: SearchPriority[]
  soloFavoritas: boolean
  favorites: Set<number>
  userLocation?: LatLng
  /** Rango de día por offsets desde hoy (toOffset null = sin límite, tope 13). */
  dayRange?: { fromOffset: number; toOffset: number | null }
  /** Rango horario HH:mm (null = abierto). */
  timeRange?: { from: string | null; to: string | null }
}

export interface MockSearchResponse {
  recomendada?: SearchResultCardDTO
  coincidencias: SearchResultCardDTO[]
  parciales: SearchResultCardDTO[]
  explorando: SearchResultCardDTO[]
  total: number
  /** Misma forma que `SearchResponseDTO` (contrato de M3): el mock corta
   *  client-side con `total`, por eso el cursor queda siempre null. */
  nextCursor: string | null
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180
  const earthKm = 6371
  const dLat = toRad(bLat - aLat)
  const dLng = toRad(bLng - aLng)
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return 2 * earthKm * Math.asin(Math.sqrt(h))
}

/**
 * El precio que muestra la card (`Desde $X`) y que usa el filtro de precio:
 * **la misma cifra en los dos lados** (si difieren, el filtro vuelve a no
 * decir nada — el problema de Fresha, que filtra por el precio de cada
 * servicio y no por lo que vas a pagar).
 * - Con servicios elegidos: la SUMA de los que el local ofrece.
 * - Sin servicios elegidos: el precio de ENTRADA (el más barato de su carta),
 *   que es lo que el filtro puede comparar ("locales que tienen algo bajo $X").
 * `undefined` = el local no ofrece ninguno de los servicios elegidos.
 */
function sumaDeElegidos(tenantId: number, serviceIds: number[]): number | undefined {
  if (serviceIds.length === 0) return undefined
  const offered = getTenantServiceOptions(tenantId)
  let sum = 0
  let matched = 0
  for (const id of serviceIds) {
    const opt = offered.find((o) => o.serviceId === id)
    if (opt) {
      sum += opt.price
      matched += 1
    }
  }
  return matched > 0 ? sum : undefined
}

/** El servicio más barato de la carta del local (el precio de entrada). */
function precioDeEntrada(tenantId: number): number | undefined {
  const offered = getTenantServiceOptions(tenantId)
  if (offered.length === 0) return undefined
  return Math.min(...offered.map((o) => o.price))
}

function baseFit(tenantId: number): SearchFit {
  const availability = getAvailability(tenantId)
  if (availability === 'green') return 'full'
  if (availability === 'yellow') return 'partial'
  return 'exploring'
}

function sortWithinBlock(cards: SearchResultCardDTO[], order: SearchPriority[]): SearchResultCardDTO[] {
  // `Array.prototype.sort` es estable (ES2019): a igual comparación se conserva
  // el orden original del mock, así que el resultado es determinista.
  return [...cards].sort((a, b) => {
    for (const key of order) {
      const c = compareByKey(a, b, key)
      if (c !== 0) return c
    }
    return 0
  })
}

/** Una clave de la cascada: `Array.sort` (negativo = `a` primero). */
function compareByKey(a: SearchResultCardDTO, b: SearchResultCardDTO, key: SearchPriority): number {
  switch (key) {
    case 'favoritas':
      return Number(b.isFavorite) - Number(a.isFavorite)
    case 'rating':
      // Rating unidireccional (alto primero) con desempate por cantidad de
      // reseñas. Sin rating = último del bloque: `undefined` nunca se trata
      // como 0, así que un rating real 0 no se confunde con ausencia.
      if (a.rating === undefined && b.rating === undefined) {
        return (b.ratingCount ?? 0) - (a.ratingCount ?? 0)
      }
      if (a.rating === undefined) return 1
      if (b.rating === undefined) return -1
      return b.rating - a.rating || (b.ratingCount ?? 0) - (a.ratingCount ?? 0)
    case 'precio':
      return (a.precio ?? Number.MAX_SAFE_INTEGER) - (b.precio ?? Number.MAX_SAFE_INTEGER)
    case 'distancia':
      return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
  }
}

const WEEKDAYS_SUN_FIRST: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

/** Weekdays cubiertos por el rango (tope 14 días). */
function weekdaysInRange(fromOffset: number, toOffset: number | null): Set<DayOfWeek> {
  const days = new Set<DayOfWeek>()
  const end = toOffset ?? 13
  const today = new Date().getDay()
  for (let offset = fromOffset; offset <= Math.min(end, 13); offset += 1) {
    const weekday = WEEKDAYS_SUN_FIRST[(today + offset) % 7]
    if (weekday !== undefined) days.add(weekday)
  }
  return days
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

const TODOS_LOS_DIAS: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

/**
 * Disponibilidad **en el rango que eligió el usuario** (eje temporal, aparte
 * del `fit` global): una card puede encajar en servicios y precio y estar
 * cerrada el día que pediste.
 *
 * - Rango de DÍAS = alternativas ("cualquiera de estos días"): si el local abre
 *   en alguno, la cobertura es `total`.
 * - Franja HORARIA = ventana estricta: `total` si algún bloque la cubre
 *   entera, `parcial` si solo la toca.
 * - `undefined` = no se eligió rango (ni día ni hora) → la card no muestra
 *   este eje: la chapa muestra la respuesta del horario real
 *   (`Abierto · cierra 19:30` / `Cerrado · abre mañana 09:00`).
 */
function turnosEnRango(
  businessHours: MockBusinessHour[],
  dayRange: { fromOffset: number; toOffset: number | null } | undefined,
  timeRange: { from: string | null; to: string | null } | undefined,
): TurnosDisponibles | undefined {
  if (dayRange === undefined && timeRange === undefined) return undefined
  const dias =
    dayRange !== undefined ? weekdaysInRange(dayRange.fromOffset, dayRange.toOffset) : new Set(TODOS_LOS_DIAS)
  const from = timeRange?.from ?? null
  const to = timeRange?.to ?? null
  const fromMin = from !== null ? toMinutes(from) : 0
  const toMin = to !== null ? toMinutes(to) : 24 * 60

  let mejor: TurnosDisponibles = 'ninguno'
  for (const dia of dias) {
    const bloques = businessHours.filter((h) => h.days.includes(dia))
    if (bloques.length === 0) continue
    if (from === null && to === null) {
      // Sólo pidió día: con que el local abra ese día, la cobertura es total.
      return 'total'
    }
    const toca = bloques.some((h) => toMinutes(h.openTime) < toMin && toMinutes(h.closeTime) > fromMin)
    if (!toca) continue
    const cubreTodo = bloques.some(
      (h) => toMinutes(h.openTime) <= fromMin && toMinutes(h.closeTime) >= toMin,
    )
    if (cubreTodo) return 'total'
    mejor = 'parcial'
  }
  return mejor
}

/**
 * Ejecuta la búsqueda mock y devuelve los 4 bloques ordenados.
 * La Recomendada es la primera de Coincidencias (o de Parciales si no hay).
 */
export function runMockSearch(input: MockSearchInput): MockSearchResponse {
  const cards: SearchResultCardDTO[] = mockTenants.map((tenant) => {
    const services = getTenantServiceOptions(tenant.id)
    const offeredIds = new Set(services.map((s) => s.serviceId))
    const matchedCount = input.serviceIds.filter((id) => offeredIds.has(id)).length

    let fit: SearchFit = baseFit(tenant.id)
    if (input.serviceIds.length > 0) {
      if (matchedCount === input.serviceIds.length) fit = 'full'
      else if (matchedCount > 0) fit = 'partial'
      else fit = 'exploring'
    }

    const suma = sumaDeElegidos(tenant.id, input.serviceIds)
    const precio = suma ?? (input.serviceIds.length === 0 ? precioDeEntrada(tenant.id) : undefined)
    // Techo: compara el MISMO número que muestra la card (la suma del pedido o,
    // sin pedido, el precio de entrada) → el filtro siempre dice algo.
    if (fit === 'full' && input.hastaPrecio !== undefined && precio !== undefined && precio > input.hastaPrecio) {
      fit = 'partial'
    }
    // Piso: solo compara el pedido (la suma). Sin servicios elegidos no hay
    // "pedido" que pueda quedar por debajo del mínimo → el piso no degrada.
    if (fit !== 'exploring' && input.desdePrecio !== undefined && suma !== undefined && suma < input.desdePrecio) {
      fit = 'exploring'
    }

    const lat = tenant.location.latitude ?? 0
    const lng = tenant.location.longitude ?? 0
    const distanceKm =
      input.userLocation !== undefined && lat !== 0 && lng !== 0
        ? haversineKm(input.userLocation.lat, input.userLocation.lng, lat, lng)
        : undefined
    if (fit !== 'exploring' && input.hastaKm !== undefined && distanceKm !== undefined && distanceKm > input.hastaKm) {
      fit = 'exploring'
    }

    // Eje temporal: el MISMO dato que muestra la chapa de la card (una sola
    // verdad). 'ninguno' → no hay turnos en el rango pedido; 'parcial' → los
    // hay pero no cubren la franja entera.
    const turnos = turnosEnRango(tenant.businessHours, input.dayRange, input.timeRange)
    if (fit !== 'exploring' && turnos !== undefined) {
      if (turnos === 'ninguno') fit = 'exploring'
      else if (turnos === 'parcial' && fit === 'full') fit = 'partial'
    }

    return {
      tenantId: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      rating: tenant.location.rating,
      ratingCount: tenant.location.ratingCount,
      services: services.map((s) => ({
        serviceId: s.serviceId,
        name: s.name,
        icon: s.icon,
        price: s.price,
        durationMinutes: s.durationMinutes,
      })),
      businessHours: tenant.businessHours.map((h) => ({
        openTime: h.openTime,
        closeTime: h.closeTime,
        days: [...h.days],
      })),
      distanceKm,
      precio,
      address: {
        street: tenant.location.street,
        streetNumber: tenant.location.streetNumber,
        city: tenant.location.city,
        state: tenant.location.state,
      },
      turnos,
      fit,
      isFavorite: input.favorites.has(tenant.id),
      coverImageUrl: tenant.coverImage,
      location: { lat, lng },
    }
  })

  const visible = input.soloFavoritas ? cards.filter((c) => c.isFavorite) : cards
  const coincidencias = sortWithinBlock(
    visible.filter((c) => c.fit === 'full'),
    input.priorizarPor,
  )
  const parciales = sortWithinBlock(
    visible.filter((c) => c.fit === 'partial'),
    input.priorizarPor,
  )
  const explorando = sortWithinBlock(
    visible.filter((c) => c.fit === 'exploring'),
    input.priorizarPor,
  )
  const recomendada = coincidencias[0] ?? parciales[0]

  return {
    recomendada,
    coincidencias,
    parciales,
    explorando,
    total: visible.length,
    nextCursor: null,
  }
}
