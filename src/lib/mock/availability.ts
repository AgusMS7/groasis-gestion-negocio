/**
 * Groasis — Disponibilidad (semáforo) por negocio.
 *
 * `screens.md` define el semáforo de la pantalla principal:
 *   - green  → cumple TODOS los requisitos (servicios + horario en rango)
 *   - yellow → cumple parcialmente (tiene horario pero no todos los servicios)
 *   - gray   → no coincide (se muestra igual por si no hay opciones)
 *
 * OPCIÓN 1 (confirmada): se modela el CONTRATO COMPLETO acá, con valores de
 * prueba. El cálculo REAL lo hará el motor de disponibilidad de Fase 2; este
 * archivo solo da la FORMA del dato (y será reemplazado por la query que
 * rellene `availability`). La UI ya consume el campo sin depender de Fase 2.
 */

/** Estados del semáforo de disponibilidad (verde/amarillo/gris). */
export type MockAvailability = 'green' | 'yellow' | 'gray'

export interface MockAvailabilityEntry {
  tenantId: number
  availability: MockAvailability
}

export const mockAvailability: MockAvailabilityEntry[] = [
  { tenantId: 1, availability: 'green' },
  { tenantId: 2, availability: 'yellow' },
  { tenantId: 3, availability: 'gray' },
  { tenantId: 4, availability: 'green' },
  { tenantId: 5, availability: 'yellow' },
  { tenantId: 6, availability: 'gray' },
  { tenantId: 7, availability: 'green' },
  { tenantId: 8, availability: 'yellow' },
  { tenantId: 9, availability: 'gray' },
]

/**
 * Devuelve la disponibilidad de un negocio (firma reemplazable por la query
 * del motor de disponibilidad de Fase 2). Por defecto 'gray' si no hay fila.
 */
export function getAvailability(tenantId: number): MockAvailability {
  return mockAvailability.find((a) => a.tenantId === tenantId)?.availability ?? 'gray'
}