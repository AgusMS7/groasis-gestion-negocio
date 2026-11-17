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
 * - **La chapa es CONTEXTUAL (2026-10-22)**: el segundo segmento responde a la
 *   pregunta que el usuario puede hacer ahora mismo.
 *   · Sin rango elegido → la respuesta del HORARIO (`cierra 19:30` /
 *     `abre mañana 09:00`), el patrón Google Maps (sostiene "no descartar").
 *   · Con rango elegido → la respuesta del RANGO: `Turnos para vos` (total) o
 *     `Explorar turnos` (parcial o nulo, que son un mismo "no garantizado").
 *   Nunca los dos al mismo tiempo: debajo del nombre no hay lugar para
 *   respuestas que no hacen falta.
 * - El precio que se muestra es el MISMO que compara el filtro (D14): la suma
 *   de los servicios elegidos que el local ofrece, o el precio de entrada si
 *   no elegiste ninguno.
 */

import { formatPrecio } from '@/lib/format';
import { DIAS_SEMANA, minutosDeHHmm, type MomentoProducto } from '@/lib/dates';
import type { DayOfWeek } from '@/lib/domain';
import type { SearchPriority, ServicioElegido } from '@/lib/types/search';
import type { SearchResultCardDTO, TurnosDisponibles } from '@/lib/validators/search';

/** Nombres en español para la respuesta del horario (`abre sábado 09:00`). */
const NOMBRE_DIA: Record<DayOfWeek, string> = {
  SUN: 'domingo',
  MON: 'lunes',
  TUE: 'martes',
  WED: 'miércoles',
  THU: 'jueves',
  FRI: 'viernes',
  SAT: 'sábado',
};

/** Estado del local ahora mismo (derivado de sus horarios, nunca inventado). */
export type EstadoLocal = 'Abierto' | 'Cerrado';

/** Lo que dice la chapa sobre el rango que eligió el usuario. */
export type PromesaTurnos = 'Turnos para vos' | 'Explorar turnos';

/** La franja de horario que contiene el ahora (o `undefined` si está cerrado). */
export interface FranjaVigente {
  /** La franja que contiene el ahora (`undefined` = el local está cerrado). */
  franja: SearchResultCardDTO['businessHours'][number] | undefined;
  /** El día del ahora, en hora de La Plata (el enum del dominio). */
  dia: DayOfWeek;
  /** Minutos desde las 00:00, en hora de La Plata. */
  minutos: number;
}

/**
 * La franja vigente: **el predicado "está abierto", escrito UNA vez** (decisión
 * D-1, 2026-11-16).
 *
 * Antes estaba en dos lugares (`estadoAhora` y `respuestaHorario`), con el día
 * y los minutos recalculados en cada uno: cambiar la regla obligaba a tocar
 * los dos y era fácil que se separaran. Ahora los dos consumen esta función.
 *
 * El momento **se recibe** (`@/lib/dates` es el único que lee el reloj y lo
 * proyecta a La Plata): acá no hay reloj propio, así que la función es pura y
 * el SSR y el cliente calculan lo mismo.
 */
export function franjaActual(
  businessHours: SearchResultCardDTO['businessHours'],
  ahora: MomentoProducto,
): FranjaVigente {
  const { dia, minutos } = ahora;
  const franja = businessHours.find(
    (h) => h.days.includes(dia) && minutosDeHHmm(h.openTime) <= minutos && minutos < minutosDeHHmm(h.closeTime),
  );
  return { franja, dia, minutos };
}

/**
 * ¿Está abierto ahora? Se deriva de los horarios reales del local: nunca se
 * inventa un estado. Si el local no tiene hoy, está cerrado.
 */
export function estadoAhora(
  businessHours: SearchResultCardDTO['businessHours'],
  ahora: MomentoProducto,
): EstadoLocal {
  return franjaActual(businessHours, ahora).franja !== undefined ? 'Abierto' : 'Cerrado';
}

/**
 * La respuesta del RANGO. `undefined` = el usuario no eligió rango (ni día ni
 * hora): no hay un rango que describir, y la chapa muestra la respuesta del
 * horario (`respuestaHorario`).
 *
 * `parcial` y `ninguno` son un mismo "no garantizado" para el usuario: en los
 * dos casos le toca explorar los turnos. El mock y el motor (Fase 2) siguen
 * distinguiendo los tres por el glifo y los bloques; acá se fusionan, que es
 * lo mismo para el usuario.
 */
export function promesaDeTurnos(
  turnos: TurnosDisponibles | undefined,
): PromesaTurnos | undefined {
  if (turnos === 'total') return 'Turnos para vos';
  if (turnos === undefined) return undefined;
  return 'Explorar turnos';
}

/**
 * La respuesta del HORARIO (patrón Google Maps: `Open · Closes 6 PM`). Se
 * deriva de los horarios reales del local, nunca se inventa:
 *
 * - `Abierto` → `cierra HH:MM` (la franja que contiene el ahora).
 * - `Cerrado` → `abre hoy HH:MM` / `abre mañana HH:MM` / `abre <día> HH:MM`
 *   (la próxima apertura, buscando de hoy en adelante hasta 7 días).
 * - `undefined` → el local no tiene horarios que respondan: la chapa muestra
 *   el estado solo (`Cerrado`, sin segunda parte).
 *
 * El "ahora" **se recibe** y viene de `@/lib/dates` (hora de La Plata, D-1):
 * el local es de La Plata y el SSR y el cliente tienen que coincidir.
 */
export function respuestaHorario(
  estado: EstadoLocal,
  businessHours: SearchResultCardDTO['businessHours'],
  ahora: MomentoProducto,
): string | undefined {
  const { franja, minutos, dia } = franjaActual(businessHours, ahora);
  if (estado === 'Abierto') {
    return franja === undefined ? undefined : `cierra ${franja.closeTime}`;
  }
  const indiceHoy = DIAS_SEMANA.indexOf(dia);
  for (let offset = 0; offset < 7; offset += 1) {
    const diaEnum = DIAS_SEMANA[(indiceHoy + offset) % 7];
    const apertura = businessHours
      .filter(
        (h) =>
          h.days.includes(diaEnum) &&
          (offset > 0 || minutosDeHHmm(h.openTime) > minutos),
      )
      .sort((a, b) => minutosDeHHmm(a.openTime) - minutosDeHHmm(b.openTime))[0];
    if (apertura !== undefined) {
      const prefijo = offset === 0 ? 'hoy' : offset === 1 ? 'mañana' : NOMBRE_DIA[diaEnum];
      return `abre ${prefijo} ${apertura.openTime}`;
    }
  }
  return undefined;
}

/** `1.2` → `1,2 km` (coma decimal, como el resto de la app). */
export function formatoDistancia(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/**
 * La línea de ubicación: la calle si la hay; si no, ciudad y provincia (el
 * caso borde del mock: un local cargado sin dirección).
 *
 * La **distancia NO va acá**: desde la ronda del 2026-10-21 la distancia vive
 * sobre la foto (con el rating), que es donde se escanea de un vistazo.
 */
export function lineaDireccion(card: SearchResultCardDTO): string {
  const direccion = card.address;
  const calle = direccion?.street
    ? [direccion.street, direccion.streetNumber].filter(Boolean).join(' ')
    : undefined;
  const ciudad = [direccion?.city, direccion?.state].filter(Boolean).join(' · ');
  const partes = [calle ?? ciudad].filter((p) => p !== '');
  return partes.join(' · ');
}

/**
 * La distancia al local, sobre la foto. Sin GPS del usuario no hay distancia
 * (`undefined`): no se inventa ni se pone "0 km".
 */
export function lineaDistancia(card: SearchResultCardDTO): string | undefined {
  return card.distanceKm !== undefined ? formatoDistancia(card.distanceKm) : undefined;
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
  /**
   * Los TRES estados que el chip tiene que distinguir (decisión del usuario,
   * 2026-10-21): no alcanza con "encendido/apagado", hay que decir tres cosas
   * distintas.
   * - `elegido`: lo pediste **y** el local lo tiene → el más fuerte.
   * - `falta`: lo pediste **y** el local no lo tiene → ausente (no roto).
   * - `extra`: el local lo tiene, pero no lo pediste → informativo.
   */
  estado: 'elegido' | 'falta' | 'extra';
}

/**
 * Los chips de servicios de la card: primero los que el usuario eligió (en su
 * orden), después el resto en el orden editorial del local.
 *
 * El nombre del servicio elegido sale de `s.nombre` (el catálogo global): si
 * el local no lo tiene, igual hay que poder decir cuál es.
 */
export function chipsDeServicios(
  card: SearchResultCardDTO,
  serviciosElegidos: ServicioElegido[],
): ChipServicio[] {
  const offered = new Set(card.services.map((s) => s.serviceId));
  const elegidos = serviciosElegidos.map((s) => {
    const svc = card.services.find((x) => x.serviceId === s.id);
    return {
      serviceId: s.id,
      nombre: svc?.name ?? s.nombre,
      icon: svc?.icon ?? 'scissors',
      estado: offered.has(s.id) ? ('elegido' as const) : ('falta' as const),
    };
  });
  const restantes = card.services
    .filter((s) => !serviciosElegidos.some((e) => e.id === s.serviceId))
    .map((s) => ({
      serviceId: s.serviceId,
      nombre: s.name,
      icon: s.icon,
      estado: 'extra' as const,
    }));
  return [...elegidos, ...restantes];
}

/** Un bloque de la lista con su rótulo. */
export interface BloqueLista {
  clave: 'total' | 'parcial' | 'explorando';
  titulo: string;
  cards: SearchResultCardDTO[];
}

/**
 * Las opciones del control `Priorizar por:` (`screens.md` §236), en el
 * mismo orden que la cascada default (`DEFAULT_PRIORITY_ORDER`: Rating /
 * Precio / Distancia / Favoritos — así se lee el orden en que se combinan).
 *
 * **La etiqueta lleva el MÉTODO** (decisión del usuario, 2026-11-14): el
 * control ordena por una *cascada* (la clave elegida al frente, las otras
 * desempatan), así que un sustantivo solo ("Distancia") promete más de lo
 * que hace y no deja ver si va de cerca a lejos o al revés. El patrón es el
 * de los sistemas que exponen el método del orden (VA.gov `Sort`: "sort
 * attribute (sort method)").
 *
 * "Favoritos (primero)": los favoritos no son una magnitud sino una
 * pertenencia — no es un orden, es "mis favoritos primero".
 */
export const OPCIONES_ORDEN: ReadonlyArray<{ clave: SearchPriority; etiqueta: string }> = [
  { clave: 'rating', etiqueta: 'Rating (más alto)' },
  { clave: 'precio', etiqueta: 'Precio (más bajo)' },
  { clave: 'distancia', etiqueta: 'Distancia (más cerca)' },
  { clave: 'favoritas', etiqueta: 'Favoritos (primero)' },
];

/**
 * La etiqueta del criterio vigente. La usan el trigger del menú (que muestra
 * el valor) y el `role="status"` de la lista (que anuncia el orden): una sola
 * fuente, para que no puedan divergir.
 */
export function etiquetaOrden(clave: SearchPriority): string {
  return OPCIONES_ORDEN.find((o) => o.clave === clave)?.etiqueta ?? OPCIONES_ORDEN[0].etiqueta;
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
