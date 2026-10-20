/**
 * Groasis — Modelo del Explorer (M3): el contenido de la card, en funciones
 * puras.
 *
 * Por qué un archivo aparte: la card es de presentation, pero las reglas de
 * contenido (qué texto va, qué caso, qué orden) son lógica y hay que poder
 * probarlas sin React. Acá vive el texto; los componentes solo lo pintan.
 *
 * Reglas de la ronda (usuario, 2026-10-20):
 * - La card NO es un resumen de compra: sin total, sin precios por servicio,
 *   sin duraciones, sin fila de horarios (esa va al popup).
 * - La chapa tiene dos segmentos: el estado AHORA (`Abierto`/`Cerrado`) y la
 *   disponibilidad en el RANGO que eligió el usuario (`Turnos para vos` /
 *   `Con turnos` / `Sin turnos`).
 * - El precio que se muestra es el MISMO que compara el filtro (D14): la suma
 *   de los servicios elegidos que el local ofrece, o el precio de entrada si
 *   no elegiste ninguno.
 */

import { formatPrecio } from '@/lib/hero-params';
import type { DayOfWeek } from '@/lib/domain';
import type { SearchResultCardDTO, TurnosDisponibles } from '@/lib/validators/search';

/** Días de la semana en el orden del enum del dominio. */
const DIAS_SEMANA: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** Estado del local ahora mismo (derivado de sus horarios, nunca inventado). */
export type EstadoLocal = 'Abierto' | 'Cerrado';

/** Lo que dice la chapa sobre el rango que eligió el usuario. */
export type PromesaTurnos = 'Turnos para vos' | 'Con turnos' | 'Sin turnos';

function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/**
 * ¿Está abierto ahora? Se deriva de los horarios reales del local: nunca se
 * inventa un estado. Si el local no tiene hoy, está cerrado.
 */
export function estadoAhora(
  businessHours: SearchResultCardDTO['businessHours'],
  ahora: Date = new Date(),
): EstadoLocal {
  const dia = DIAS_SEMANA[ahora.getDay()];
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  const abierto = businessHours.some(
    (h) => h.days.includes(dia) && aMinutos(h.openTime) <= minutos && minutos < aMinutos(h.closeTime),
  );
  return abierto ? 'Abierto' : 'Cerrado';
}

/**
 * La segunda parte de la chapa. `undefined` = el usuario no eligió rango
 * (ni día ni hora): no hay un rango que describir, y el local tiene horarios
 * → `Con turnos`.
 */
export function promesaDeTurnos(turnos: TurnosDisponibles | undefined): PromesaTurnos {
  if (turnos === 'total') return 'Turnos para vos';
  if (turnos === 'parcial') return 'Con turnos';
  if (turnos === 'ninguno') return 'Sin turnos';
  return 'Con turnos';
}

/** `1.2` → `1,2 km` (coma decimal, como el resto de la app). */
export function formatoDistancia(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/**
 * La línea de ubicación: la calle si la hay; si no, ciudad y provincia (el
 * caso borde del mock: un local cargado sin dirección). La distancia solo
 * aparece si el usuario tiene ubicación (sin GPS no hay `distanceKm`).
 */
export function lineaDireccion(card: SearchResultCardDTO): string {
  const direccion = card.address;
  const calle = direccion?.street
    ? [direccion.street, direccion.streetNumber].filter(Boolean).join(' ')
    : undefined;
  const ciudad = [direccion?.city, direccion?.state].filter(Boolean).join(' · ');
  const partes = [calle ?? ciudad].filter((p) => p !== '');
  if (card.distanceKm !== undefined) partes.push(formatoDistancia(card.distanceKm));
  return partes.join(' · ');
}

/** `4.8 (124)` o `Sin reseñas` (un local sin reseñas no es "0"). */
export function lineaRating(card: SearchResultCardDTO): string {
  if (card.rating === undefined) return 'Sin reseñas';
  const estrellas = Number.isInteger(card.rating) ? card.rating.toFixed(1) : String(card.rating);
  return card.ratingCount !== undefined ? `${estrellas} (${card.ratingCount})` : estrellas;
}

/** `$5.500` (el mismo formato de precio que el panel y el hero). */
export function formatoPrecioCard(precio: number): string {
  return `$${formatPrecio(precio)}`;
}

/** Un chip de servicio de la card. */
export interface ChipServicio {
  serviceId: number;
  nombre: string;
  icon: string;
  /** El local NO lo ofrece: se muestra apagado (no se descarta: "no descartar"). */
  apagado: boolean;
}

/**
 * Los chips de servicios de la card: primero los que el usuario eligió
 * (apagados los que el local no tiene), después el resto en el orden editorial
 * del local. Si no eligió ninguno, se muestran los del local (los primeros,
 * que los recorta el ancho de la fila).
 */
export function chipsDeServicios(
  card: SearchResultCardDTO,
  serviciosElegidos: number[],
): ChipServicio[] {
  const offered = new Set(card.services.map((s) => s.serviceId));
  const elegidos = serviciosElegidos.map((id) => {
    const svc = card.services.find((s) => s.serviceId === id);
    return {
      serviceId: id,
      nombre: svc?.name ?? `#${id}`,
      icon: svc?.icon ?? 'scissors',
      apagado: !offered.has(id),
    };
  });
  const restantes = card.services
    .filter((s) => !serviciosElegidos.includes(s.serviceId))
    .map((s) => ({ serviceId: s.serviceId, nombre: s.name, icon: s.icon, apagado: false }));
  return [...elegidos, ...restantes];
}

/** Un bloque de la lista con su rótulo. */
export interface BloqueLista {
  clave: 'total' | 'parcial' | 'explorando';
  titulo: string;
  cards: SearchResultCardDTO[];
}

/**
 * La lista, con los divisores. La Recomendada **no es un tramo propio**: es
 * la primera card de su bloque, distinguida por el halo y el badge (si fuera
 * un tramo arriba, una parcial quedaría por encima de las completas y se
 * rompería la regla `fit > priorizar`).
 */
export function bloquesDeLista(respuesta: {
  coincidencias: SearchResultCardDTO[];
  parciales: SearchResultCardDTO[];
  explorando: SearchResultCardDTO[];
}): BloqueLista[] {
  const bloques: BloqueLista[] = [];
  if (respuesta.coincidencias.length > 0) {
    bloques.push({ clave: 'total', titulo: 'Coincidencia total', cards: respuesta.coincidencias });
  }
  if (respuesta.parciales.length > 0) {
    bloques.push({ clave: 'parcial', titulo: 'Coincidencia parcial', cards: respuesta.parciales });
  }
  if (respuesta.explorando.length > 0) {
    bloques.push({ clave: 'explorando', titulo: 'Seguir explorando', cards: respuesta.explorando });
  }
  return bloques;
}
