/**
 * Groasis — Índice de datos mock (punto único de import) + DTO de card.
 *
 * POR QUÉ EXISTE:
 *  - Ser el ÚNICO lugar desde el que la UI consume datos de la pantalla `/`.
 *  - Si mañana la UI quiere datos REALES de BD, se reemplaza la implementación
 *    de los accessores (`getTenantServiceOptions`, `getEmployeesByTenant`,
 *    `getAvailability`) o de este índice, SIN tocar ningún componente.
 *
 * ESTE archivo NO es un "orquestador de negocio": solo agrega los DTO que la
 * pantalla consume (la card de `screens.md`).
 */

export * from '@/lib/mock/granularity'
export * from '@/lib/mock/services'
export * from '@/lib/mock/tenants'
export * from '@/lib/mock/tenantServices'
export * from '@/lib/mock/employees'
export * from '@/lib/mock/availability'
export * from '@/lib/mock/search'

// ---------------------------------------------------------------- screens.md
// DTO CONSAGRADO por `docs/screens.md` (Card de barberías, §Cards).
// Es el CONTRATO de la card: nombre, rating, servicios, horario, badge,
// disponibilidad. La disponibilidad bien formada por availability.ts.
import type { MockAvailability } from '@/lib/mock/availability'
import type { MockBusinessHour } from '@/lib/mock/tenants'
import type { MockServiceOption } from '@/lib/mock/tenantServices'

/** La card de un negocio tal como la describe `screens.md`. */
export interface MockTenantCard {
  tenantId: number
  name: string
  slug: string
  /** Mejor opción destacada de la card (Boloque 3). */
  isBestMatch: boolean
  rating: number
  ratingCount?: number
  /** Servicios que ofrece, con precio y duración (resueltos). */
  services: MockServiceOption[]
  businessHours: MockBusinessHour[]
  /** Semáforo: green / yellow / gray (Opción 1 — valor de prueba). */
  availability: MockAvailability
}