/**
 * Los filtros activos, en una línea por sección. **Fuente única del texto**:
 * la usan la línea de rótulo del panel y los chips de la barra rápida (y los de
 * la hero), así que el chip no puede dejar de coincidir con el título.
 *
 * Por qué vive acá y no en el panel: la barra rápida es del header y la hero es
 * de otra sección, y las tres necesitan **el mismo** texto y **las mismas**
 * acciones. Lo que se replica es la lógica; el dibujo es de cada superficie
 * (el chip del header es un `Chip`, el de la hero usa el patrón de chip dentro
 * del campo).
 *
 * Reglas de formato:
 * - Mayúscula inicial, porque el texto aparece suelto en un chip (y pegado al
 *   rótulo en el panel, donde también se lee bien: `Precio · Hasta $10.000`).
 * - La unidad va siempre: los precios con `$` y las distancias con `km`. Antes
 *   el precio salía sin `$` en el panel (`hasta 10.000`) y el chip de distancia
 *   sin `≤`, así que el mismo filtro se leía de dos maneras.
 * - Una línea por sección y `''` cuando la sección está vacía: sin valor no hay
 *   chip. La excepción es **Servicios**, que sí genera un chip por servicio
 *   elegido (es una selección múltiple, no un rango).
 */

import { MESES_CORTOS } from '@/lib/hero-params';

/** Primera letra en mayúscula; el resto intacto (`≤`, `$` y cifras no cambian). */
function capitaliza(texto: string): string {
  if (texto === '') return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** `$` con miles es-AR: `10000` → `$10.000`. */
const PRECIO_FMT = new Intl.NumberFormat('es-AR');

/**
 * Mi ubicación + radio. `base` es la localidad o `Tu ubicación`.
 * Sin radio devuelve sólo la base. Con los dos, `1–30 km`; con uno, `≥`/`≤`.
 */
export function resumenUbicacion(
  base: string,
  min: number | undefined,
  max: number | undefined,
): string {
  if (base === '') return '';
  if (min !== undefined && max !== undefined) return `${base} ${min}–${max} km`;
  if (min !== undefined) return `${base} ≥ ${min} km`;
  if (max !== undefined) return `${base} ≤ ${max} km`;
  return base;
}

/** `08 oct`, o el rango `08 oct – 20 oct` (el espejo del fin es un solo día). */
export function resumenDia(desde: string | undefined, hasta: string | undefined): string {
  if (desde === undefined) return '';
  const dia = (iso: string): string => iso.slice(8, 10);
  const mes = (iso: string): string => MESES_CORTOS[Number(iso.slice(5, 7)) - 1] ?? '';
  return hasta === undefined || hasta === desde
    ? `${dia(desde)} ${mes(desde)}`
    : `${dia(desde)} ${mes(desde)} – ${dia(hasta)} ${mes(hasta)}`;
}

/**
 * La franja tal cual, `HH:MM` (es lo que muestran los campos). Sin los dos
 * extremos, `Desde`/`Hasta`; con los dos iguales, la hora puntual.
 */
export function resumenHora(desde: string | undefined, hasta: string | undefined): string {
  if (desde === undefined && hasta === undefined) return '';
  if (desde !== undefined && hasta !== undefined) {
    return desde === hasta ? desde : `${desde} – ${hasta}`;
  }
  return desde !== undefined ? `Desde ${desde}` : `Hasta ${hasta ?? ''}`;
}

/** `$1.000 – $50.000`, `Desde $1.000` o `Hasta $10.000`. Siempre con `$`. */
export function resumenPrecio(min: number | undefined, max: number | undefined): string {
  if (min === undefined && max === undefined) return '';
  const money = (n: number): string => `$${PRECIO_FMT.format(n)}`;
  if (min !== undefined && max !== undefined) {
    return min === max ? money(min) : `${money(min)} – ${money(max)}`;
  }
  return min !== undefined ? `Desde ${money(min)}` : `Hasta ${money(max ?? 0)}`;
}

/**
 * La línea de cada sección tal como la muestra el panel, ya capitalizada.
 * Es la función que consumen las tres superficies, para que el chip y el rótulo
 * no puedan separarse: el panel pasa el **borrador** (lo que se está por
 * aplicar) y las barras de chips los **aplicados**.
 */
export interface ResumenesSecciones {
  ubicacion: string;
  dia: string;
  hora: string;
  servicios: string;
  precio: string;
}

export interface ResumenesInput {
  /** Localidad escrita o `Tu ubicación`; vacío si no hay ninguna. */
  donde: string;
  distanciaMin: number | undefined;
  distanciaKm: number | undefined;
  desde: string | undefined;
  hasta: string | undefined;
  horaDesde: string | undefined;
  horaHasta: string | undefined;
  /** Nombres de los servicios elegidos, en orden. */
  servicios: readonly string[];
  precioMin: number | undefined;
  precioMax: number | undefined;
}

/**
 * Los servicios elegidos: el primero y cuántos quedan (`Corte +2`). Es la
 * selección múltiple, así que **no** es un rango, pero la línea de rótulo y el
 * chip usan el mismo texto (el `+N` se calcula por ancho en el control, que es
 * otra cosa: ahí el `+N` cuenta los que **no entran**).
 */
export function resumenServicios(nombres: readonly string[]): string {
  if (nombres.length === 0) return '';
  if (nombres.length === 1) return nombres[0];
  return `${nombres[0]} +${nombres.length - 1}`;
}

export function resumenesSecciones(input: ResumenesInput): ResumenesSecciones {
  const { donde, distanciaMin, distanciaKm, desde, hasta, horaDesde, horaHasta, servicios, precioMin, precioMax } = input;
  return {
    ubicacion: resumenUbicacion(donde, distanciaMin, distanciaKm),
    dia: resumenDia(desde, hasta),
    hora: resumenHora(horaDesde, horaHasta),
    servicios: resumenServicios(servicios),
    precio: resumenPrecio(precioMin, precioMax),
  };
}

/** Los cinco textos de las secciones, capitalizados para el chip suelto. */
export function resumenesParaChips(input: ResumenesInput): ResumenesSecciones {
  const r = resumenesSecciones(input);
  return {
    ubicacion: capitaliza(r.ubicacion),
    dia: capitaliza(r.dia),
    hora: capitaliza(r.hora),
    servicios: capitaliza(r.servicios),
    precio: capitaliza(r.precio),
  };
}