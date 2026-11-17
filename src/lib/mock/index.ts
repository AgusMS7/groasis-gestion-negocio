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
import { mockTenants, type TenantLookupResult } from '@/lib/mock/tenants'

/** La card de un negocio tal como la describe `screens.md`. */
export interface MockTenantCard {
  tenantId: number;
  name: string;
  slug: string;
  /** Mejor opción destacada de la card (Boloque 3). */
  isBestMatch: boolean;
  rating: number;
  ratingCount?: number;
  /** Servicios que ofrece, con precio y duración (resueltos). */
  services: MockServiceOption[];
  businessHours: MockBusinessHour[];
  /** Semáforo: green / yellow / gray (Opción 1 — valor de prueba). */
  availability: MockAvailability;
}

/**
 * Los locales mockeados, para el control de sugerencias de **"Buscar local"**
 * (la sección que vuelve al panel, decisión del usuario 2026-10-20).
 *
 * Es el mismo dato que devuelve `findTenantsByName`, pero **sin filtro**: el
 * control de sugerencias acota por lo que se escribe (igual que el de "Mi
 * ubicación"). El componente consume los locales mockeados (el índice es el
 * único punto de entrada; en Fase 2 esto pasa a ser la query real).
 */
export function listarLocales(): TenantLookupResult[] {
  return mockTenants.map((t) => ({ tenantId: t.id, name: t.name, slug: t.slug }));
}
