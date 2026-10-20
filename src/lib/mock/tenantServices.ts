/**
 * Groasis — Servicios ofrecidos por cada negocio (`TenantService`).
 *
 * Fuente: prisma/schema.prisma → model TenantService.
 *   id, tenantId, serviceId, timeBlocks (int), price (decimal), active
 *
 * `timeBlocks` es la cantidad de BLOQUES de 5 min (ver granularity.ts); la
 * duración en minutos se deriva con blocksToMinutes(). El campo `price` es
 * el precio POR DEFECTO del negocio (el profesional lo puede sobre-escribir
 * en EmployeeService, no modelado acá).
 *
 * Contrato de entrada (lo que define la barbería) separado del contrato de
 * lectura (lo que la UI consume: precio formateado + duración derivada).
 */

import { blocksToMinutes } from '@/lib/mock/granularity'
import { mockServiceById } from '@/lib/mock/services'

// NOTA de tipado: `price` se modela como `number` (valores mock).
// En la BD es `runtime.Decimal` ($db.Decimal(10,2)); el front lo recibe
// serializado (string/número) del adapter — acá representamos la MV de la UI.
// El contrato de lectura (MockServiceOption) expone `number` para montos.

/** Fila real de TenantService (contrato de BD — price es Decimal en runtime). */
export interface MockTenantService {
  id: number
  tenantId: number
  serviceId: number
  timeBlocks: number
  price: number
  active: boolean
}

/** Un servicio dentro de la card de un negocio (contrato de lectura / DTO). */
export interface MockServiceOption {
  serviceId: number
  name: string
  icon: string
  price: number
  /** Duración derivada de timeBlocks × granularidad. */
  durationMinutes: number
  /** Referencia a la fila TenantService (para saber el bloque original). */
  timeBlocks: number
  active: boolean
}

/**
 * Ranking editorial de servicios por negocio (decisión 2026-10-19, 9.b
 * opción A). El dueño cura el orden de su catálogo (industria Fresha/Booksy).
 *
 * Acá es **estático en el mock** y viaja como el **orden del array** de
 * `getTenantServiceOptions` —sin campo nuevo en el DTO—: los chips de la card
 * leen `services` ya rankeado y sólo anteponen los filtrados.
 *
 * En Fase 1 CRUD lo reemplaza `tenant_services.display_order` (ver
 * `docs/schema.dbml`); el mock todavía no modela la columna.
 */
const RANKING_EDITORIAL: Record<number, readonly number[]> = {
  1: [1, 2, 4], // Corte, Barba, Color
  2: [1, 5, 3, 2], // Corte, Facial, Cejas, Barba
  3: [1, 2],
  4: [1, 2, 4],
  5: [5, 1, 3], // Facial, Corte, Cejas
  6: [1, 2],
  7: [4, 1, 5, 2], // Color, Corte, Facial, Barba
  8: [1],
  9: [4, 1, 3, 6], // Color, Corte, Cejas, Uñas
}

/** Posición de `serviceId` en el ranking del negocio (sin ranking → al final). */
function rankingPosition(tenantId: number, serviceId: number): number {
  const order = RANKING_EDITORIAL[tenantId]
  if (order === undefined) return 0
  const i = order.indexOf(serviceId)
  return i === -1 ? order.length : i
}

/**
 * Devuelve los servicios ofrecidos por un negocio, ya resueltos contra el
 * catálogo global, con duración/precio listos para mostrar y **ordenados por el
 * ranking editorial** del negocio (ver `RANKING_EDITORIAL`).
 * Firma pensada para reemplazo por query real de BD sin tocar la UI:
 * `getTenantServiceOptions(tenantId)`.
 */
export function getTenantServiceOptions(tenantId: number): MockServiceOption[] {
  // En la versión BD: SELECT ... FROM tenant_services WHERE tenant_id = ? ORDER BY display_order
  const rows = mockTenantServices.filter((ts) => ts.tenantId === tenantId && ts.active)

  return rows
    .map((ts) => {
      const svc = mockServiceById.get(ts.serviceId)
      if (!svc) return null
      return {
        serviceId: ts.serviceId,
        name: svc.name,
        icon: svc.icon,
        price: ts.price,
        durationMinutes: blocksToMinutes(ts.timeBlocks),
        timeBlocks: ts.timeBlocks,
        active: ts.active,
      } satisfies MockServiceOption
    })
    .filter((o) => o !== null)
    .sort((a, b) => rankingPosition(tenantId, a.serviceId) - rankingPosition(tenantId, b.serviceId))
}

export const mockTenantServices: MockTenantService[] = [
  { id: 1, tenantId: 1, serviceId: 1, timeBlocks: 6, price: 3500, active: true }, // Corte 30min
  { id: 2, tenantId: 1, serviceId: 2, timeBlocks: 3, price: 2000, active: true }, // Barba 15min
  { id: 3, tenantId: 1, serviceId: 4, timeBlocks: 12, price: 8000, active: true }, // Color 60min
  { id: 4, tenantId: 2, serviceId: 1, timeBlocks: 6, price: 4500, active: true }, // Corte 30min
  { id: 5, tenantId: 2, serviceId: 2, timeBlocks: 3, price: 2500, active: true }, // Barba 15min
  { id: 6, tenantId: 2, serviceId: 5, timeBlocks: 9, price: 6000, active: true }, // Facial 45min
  { id: 7, tenantId: 2, serviceId: 3, timeBlocks: 3, price: 1500, active: true }, // Cejas 15min
  { id: 8, tenantId: 3, serviceId: 1, timeBlocks: 6, price: 3000, active: true }, // Corte 30min
  { id: 9, tenantId: 3, serviceId: 2, timeBlocks: 3, price: 1800, active: true }, // Barba 15min
  { id: 10, tenantId: 4, serviceId: 1, timeBlocks: 6, price: 4000, active: true },
  { id: 11, tenantId: 4, serviceId: 2, timeBlocks: 3, price: 2200, active: true },
  { id: 12, tenantId: 4, serviceId: 4, timeBlocks: 12, price: 9000, active: true },
  { id: 13, tenantId: 5, serviceId: 1, timeBlocks: 6, price: 5000, active: true },
  { id: 14, tenantId: 5, serviceId: 5, timeBlocks: 9, price: 7000, active: true },
  { id: 15, tenantId: 5, serviceId: 3, timeBlocks: 3, price: 1800, active: true },
  { id: 16, tenantId: 6, serviceId: 1, timeBlocks: 6, price: 2800, active: true },
  { id: 17, tenantId: 6, serviceId: 2, timeBlocks: 3, price: 1600, active: true },
  { id: 18, tenantId: 7, serviceId: 1, timeBlocks: 6, price: 4800, active: true },
  { id: 19, tenantId: 7, serviceId: 2, timeBlocks: 3, price: 2600, active: true },
  { id: 20, tenantId: 7, serviceId: 4, timeBlocks: 12, price: 9500, active: true },
  { id: 21, tenantId: 7, serviceId: 5, timeBlocks: 9, price: 6500, active: true },
  { id: 22, tenantId: 8, serviceId: 1, timeBlocks: 6, price: 2500, active: true },
  { id: 23, tenantId: 9, serviceId: 1, timeBlocks: 6, price: 5200, active: true },
  { id: 24, tenantId: 9, serviceId: 4, timeBlocks: 12, price: 10000, active: true },
  { id: 25, tenantId: 9, serviceId: 3, timeBlocks: 3, price: 2000, active: true },
  { id: 26, tenantId: 9, serviceId: 6, timeBlocks: 9, price: 5500, active: true },
]