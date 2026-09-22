/**
 * Groasis — Profesionales (staff) por negocio, para el popup de reserva.
 *
 * Fuente: prisma/schema.prisma → model Employee (+ UserTenant + User).
 *   Employee: id, tenantId, active
 *   User:     name (via UserTenant.user)
 *   UserTenant: role (StaffRole)
 *
 * DECISIÓN DE DISEÑO (FINAL): EL PROFESIONAL NO TIENE RATING.
 * Solo la barbería tiene rating (fuente: `MapsInfo`, del negocio). No se puede
 * obtener el rating de un barbero vía Google Maps, por lo que no se modela ni
 * se muestra rating por profesional en NINGUNA parte del proyecto.
 */

import type { StaffRole } from '@/lib/domain'

/** Un profesional que atiende en un negocio (contrato de popup de reserva). */
export interface MockEmployee {
  id: number
  tenantId: number
  name: string
  role: StaffRole
  active: boolean
}

export const mockEmployees: MockEmployee[] = [
  { id: 1, tenantId: 1, name: 'Juan', role: 'PROFESSIONAL', active: true },
  { id: 2, tenantId: 1, name: 'Pedro', role: 'PROFESSIONAL', active: true },
  { id: 3, tenantId: 2, name: 'Lucía', role: 'ADMIN', active: true },
  { id: 4, tenantId: 2, name: 'Martín', role: 'PROFESSIONAL', active: true },
  { id: 5, tenantId: 4, name: 'Sofía', role: 'PROFESSIONAL', active: true },
  { id: 6, tenantId: 5, name: 'Diego', role: 'PROFESSIONAL', active: true },
  { id: 7, tenantId: 7, name: 'Valentina', role: 'ADMIN', active: true },
  { id: 8, tenantId: 7, name: 'Santiago', role: 'PROFESSIONAL', active: true },
  { id: 9, tenantId: 9, name: 'Camila', role: 'PROFESSIONAL', active: true },
]

/**
 * Devuelve los profesionales activos de un negocio (firma reemplazable por BD:
 * `getEmployeesByTenant(tenantId)`).
 */
export function getEmployeesByTenant(tenantId: number): MockEmployee[] {
  return mockEmployees.filter((e) => e.tenantId === tenantId && e.active)
}