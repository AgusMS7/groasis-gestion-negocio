/**
 * Groasis — Catálogo GLOBAL de servicios (modelo `Service`).
 *
 * Estos son los servicios que la PLATAFORMA ofrece (corte, barba, cejas...).
 * Son GLOBALES: un negocio NO crea los suyos, elige cuáles ofrece y define su
 * precio/duración en `TenantService` (ver tenantServices.ts).
 *
 * Contrato fiel a prisma/schema.prisma → model Service:
 *   id, name, description?, isBookable, active
 */

import type { ServicioElegido } from '@/lib/types/search';

export interface MockService {
  id: number
  name: string
  description?: string
  isBookable: boolean
  active: boolean
}

/** Icono del catálogo de servicios (UX, no en BD).
 *  Se mantiene acá como dato de presentación ligado al catálogo; al renderizar se
 *  mapea al SVG inline correspondiente (los iconos vienen de showcase-port, nunca
 *  de una librería npm de iconos). */
export interface MockServiceWithIcon extends MockService {
  /** Nombre semántico del icono (sin prefijo). */
  icon: string
}

export const mockServices: MockServiceWithIcon[] = [
  { id: 1, name: 'Corte', description: 'Corte de pelo clásico o moderno', isBookable: true, active: true, icon: 'content_cut' },
  { id: 2, name: 'Barba', description: 'Perfilado y arreglo de barba', isBookable: true, active: true, icon: 'razor' },
  { id: 3, name: 'Cejas', description: 'Diseño y perfilado de cejas', isBookable: true, active: true, icon: 'eyebrow' },
  { id: 4, name: 'Color', description: 'Tintura y tratamiento de color', isBookable: true, active: true, icon: 'palette' },
  { id: 5, name: 'Facial', description: 'Limpieza y tratamiento facial', isBookable: true, active: true, icon: 'spa' },
  { id: 6, name: 'Uñas', description: 'Manicura y pedicura', isBookable: true, active: true, icon: 'hands' },
]

/** Devuelve un catálogo de servicios por id (p.ej. para resolver FK en mocks). */
export const mockServiceById = new Map<number, MockServiceWithIcon>(
  mockServices.map((s) => [s.id, s]),
)
/**
 * El nombre de un servicio por id, con el mismo respaldo para los ids que no
 * están en el mock (`#12`). **Una sola definición**: la usan los chips de filtros
 * activos y el rótulo de la sección Servicios del panel, que si no muestran
 * nombres distintos para el mismo filtro.
 */
export function nombreServicio(id: number): string {
  return mockServices.find((s) => s.id === id)?.name ?? `#${id}`;
}

/**
 * Los servicios elegidos **con su nombre**, que es lo que necesitan las cards:
 * el chip "lo elegiste y este local NO lo tiene" tiene que poder nombrar el
 * servicio, y ese nombre sale del catálogo global (no de la card).
 */
export function serviciosElegidosDe(ids: number[]): ServicioElegido[] {
  return ids.map((id) => ({ id, nombre: nombreServicio(id) }));
}
