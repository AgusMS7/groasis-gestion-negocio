/**
 * Groasis — Negocios (tenants) mock para la pantalla pública `/`.
 *
 * Modela un negocio tal como se consume en la card / mapa de `screens.md`,
 * reuniendo datos de varios modelos reales de Prisma:
 *   - `Tenant`      → id, name, slug, timezone, description
 *   - `Address`     → street, streetNumber, city, state, latitude, longitude
 *   - `MapsInfo`    → rating, ratingCount
 *   - `BusinessHour`+`BusinessHourDay` → horario general por día (open/close)
 *
 * Nota: la disponibilidad (semáforo verde/amarillo/gris) NO vive acá; se modela
 * por separado en availability.ts (Opción 1: contrato completo, valor de prueba).
 */

import type { DayOfWeek } from '@/lib/domain'

/** Rango horario + días en que aplica (fuente: BusinessHour + BusinessHourDay). */
export interface MockBusinessHour {
  id: number
  openTime: string // "HH:mm"
  closeTime: string // "HH:mm"
  days: DayOfWeek[]
}

/** Ubicación + rating (fuente: Address + MapsInfo). */
export interface MockTenantLocation {
  street?: string
  streetNumber?: string
  city?: string
  state?: string
  latitude?: number
  longitude?: number
  /** Rating de Google Maps cacheado (MapsInfo.rating). Nullable en BD. */
  rating?: number
  ratingCount?: number
}

/** Un negocio, tal como lo consume la UI pública. */
export interface MockTenant {
  id: number
  name: string
  slug: string
  timezone: string
  description?: string
  /**
   * Foto de portada (ruta de `/public`). **Es de prueba**: son imágenes de
   * muestra para poder evaluar la card con fotos reales (créditos en
   * `public/images/mock/CREDITS.md`). Cuando exista `coverImageUrl` en la base,
   * la foto del local la reemplaza y esto deja de usarse.
   */
  coverImage?: string
  location: MockTenantLocation
  businessHours: MockBusinessHour[]
}

/**
 * Negocios de ejemplo.
 * Slugs y distritos de Buenos Aires; los precios/horarios son de prueba y
 * NO determinan nada real — solo dan forma (contrato) a la pantalla.
 */
export const mockTenants: MockTenant[] = [
  {
    id: 1,
    name: 'Barbería El Cuchillo',
    slug: 'el-cuchillo',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Corte clásico y barba con navaja.',
    coverImage: '/images/mock/local-04.jpg',
    location: {
      street: 'Av. Corrientes',
      streetNumber: '1245',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.6037,
      longitude: -58.3832,
      rating: 4.8,
      ratingCount: 124,
    },
    businessHours: [
      { id: 11, openTime: '09:00', closeTime: '18:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI'] },
      { id: 12, openTime: '10:00', closeTime: '15:00', days: ['SAT'] },
    ],
  },
  {
    id: 2,
    name: 'La Cuchilla',
    slug: 'la-cuchilla',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Estética de autor y cuidados botánicos.',
    coverImage: '/images/mock/local-01.jpg',
    location: {
      street: 'Calle Florida',
      streetNumber: '890',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.603,
      longitude: -58.3801,
      rating: 4.9,
      ratingCount: 210,
    },
    businessHours: [
      { id: 21, openTime: '08:00', closeTime: '20:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
  {
    id: 3,
    name: 'Bigote Fino',
    slug: 'bigote-fino',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Barbería de barrio, trato cercano.',
    coverImage: '/images/mock/local-03.jpg',
    location: {
      street: 'Av. de Mayo',
      streetNumber: '560',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.6082,
      longitude: -58.3911,
      rating: 4.5,
      ratingCount: 58,
    },
    businessHours: [
      { id: 31, openTime: '10:00', closeTime: '19:00', days: ['TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
  {
    id: 4,
    name: 'Navaja de Oro',
    slug: 'navaja-de-oro',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Corte de precisión y afeitado clásico.',
    coverImage: '/images/mock/local-06.jpg',
    location: {
      street: 'Av. Santa Fe',
      streetNumber: '3250',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.593,
      longitude: -58.41,
      rating: 4.7,
      ratingCount: 89,
    },
    businessHours: [
      { id: 41, openTime: '09:00', closeTime: '20:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
  {
    id: 5,
    name: 'El Espejo',
    slug: 'el-espejo',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Estética integral y cuidado facial.',
    coverImage: '/images/mock/local-08.jpg',
    location: {
      street: 'Av. Callao',
      streetNumber: '1100',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.599,
      longitude: -58.392,
      rating: 4.6,
      ratingCount: 203,
    },
    businessHours: [
      { id: 51, openTime: '10:00', closeTime: '19:00', days: ['TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
  {
    id: 6,
    name: 'Don Bigote',
    slug: 'don-bigote',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'La barbería de siempre, precios de barrio.',
    coverImage: '/images/mock/local-05.jpg',
    location: {
      // Sin calle: negocio cargado sin dirección (caso borde del mock,
      // decisión 2026-10-19). La card debe caer a ciudad/Zona, no a un hueco.
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.617,
      longitude: -58.373,
      rating: 4.4,
      ratingCount: 41,
    },
    businessHours: [
      { id: 61, openTime: '09:00', closeTime: '17:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI'] },
    ],
  },
  {
    id: 7,
    name: 'Corte & Cultura',
    slug: 'corte-cultura',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Tendencias, color y diseño capilar.',
    coverImage: '/images/mock/local-09.jpg',
    location: {
      street: 'Av. Rivadavia',
      streetNumber: '4200',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.61,
      longitude: -58.43,
      rating: 4.9,
      ratingCount: 312,
    },
    businessHours: [
      { id: 71, openTime: '08:00', closeTime: '21:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
  {
    id: 8,
    name: 'La Barbería del Sur',
    slug: 'barberia-del-sur',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Atención tranquila, sin turno previo apurado.',
    coverImage: '/images/mock/local-02.jpg',
    location: {
      street: 'Av. Montes de Oca',
      streetNumber: '650',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.63,
      longitude: -58.375,
      // Sin rating: negocio nuevo sin reseñas (caso borde del mock,
      // decisión 2026-10-19). La card debe mostrar "sin rating", no 0.
    },
    businessHours: [
      { id: 81, openTime: '10:00', closeTime: '18:00', days: ['WED', 'THU', 'FRI', 'SAT', 'SUN'] },
    ],
  },
  {
    id: 9,
    name: 'Atelier Capelli',
    slug: 'atelier-capelli',
    timezone: 'America/Argentina/Buenos_Aires',
    description: 'Color, forma y detalle de autor.',
    coverImage: '/images/mock/local-10.jpg',
    location: {
      street: 'Av. Cabildo',
      streetNumber: '2100',
      city: 'Buenos Aires',
      state: 'Ciudad Autónoma de Buenos Aires',
      latitude: -34.565,
      longitude: -58.455,
      rating: 4.8,
      ratingCount: 156,
    },
    businessHours: [
      { id: 91, openTime: '09:00', closeTime: '20:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] },
    ],
  },
]

/**
 * Resultado del lookup de la searchbar: lo mínimo para listar coincidencias y
 * abrir el local (no es un filtro; la lista de cards no depende de esto).
 */
export interface TenantLookupResult {
  tenantId: number
  name: string
  slug: string
}

/**
 * Busca locales por nombre (substring, sin distinguir mayúsculas). Es lo que
 * alimenta la searchbar de la barra rápida (decisión 2026-10-19): el nombre de
 * local **no** filtra la lista —eso lo quitó el mock—, así que sin
 * coincidencias devuelve `[]` y las cards quedan intactas.
 */
export function findTenantsByName(query: string): TenantLookupResult[] {
  const q = query.trim().toLowerCase()
  if (q === '') return []
  return mockTenants
    .filter((t) => t.name.toLowerCase().includes(q))
    .map((t) => ({ tenantId: t.id, name: t.name, slug: t.slug }))
}