/**
 * Groasis — Vocabulario compartido de búsqueda y filtros (hogar único,
 * `code-quality.md` §1.4.2: tipos usados en ≥2 capas viven en
 * `src/lib/types/`).
 *
 * Tres capas describen los mismos filtros y debían mantenerse sincronizadas
 * a mano (ya hubo drift entre largos de texto):
 *
 * - URL/borrador (`@/lib/hero-params` `HeroFilters`): vocabulario plano de
 *   querystring (`distanciaKm`, `precioMin`, `precioMax`,
 *   `lat`/`lng`, `servicios`, `desde`/`hasta`, `horaDesde`/`horaHasta`).
 *   Mantiene sus nombres porque son el contrato de la URL (renombrarlos
 *   rompería `parseHeroFilters`/serialización y sus tests). Mapa:
 *   `distanciaKm`→`hastaKm`,
 *   `precioMin`→`desdePrecio`, `precioMax`→`hastaPrecio`,
 *   `lat`/`lng`→`LatLng`, `servicios`→serviceIds.
 * - API (`@/lib/validators/search.ts`, Zod, fuente runtime): usa estos tipos
 *   para el enum de priorización y el punto del DTO; los schemas siguen
 *   siendo la fuente de validación.
 * - Mock (`@/lib/mock/search.ts`): `MockSearchInput` extiende los bounds.
 *
 * Regla: un literal o una forma que ya existe acá no se redeclara en las
 * capas — se importa.
 */

/** Punto geográfico (usuario o local). */
export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Prioridades de ordenamiento (enum de `screens.md`): el orden DENTRO de cada
 * bloque fijo. Ordenar NO mezcla bloques.
 */
export const SEARCH_PRIORITIES = ['favoritas', 'rating', 'precio', 'distancia'] as const;

/**
 * Cuántas cards devuelve una página (para pinear progresivo en el mapa).
 *
 * Vive acá (D-4/F-08, 2026-11-16): es una **constante de contrato del dominio**.
 * Cuando estaba en `validators/search`, el Explorer la importaba como valor y
 * se llevaba **Zod y todos los schemas** al bundle del cliente para leer un
 * entero. `validators/search` la importa de acá.
 */
export const SEARCH_PAGE_SIZE = 10;

/** Una de las prioridades de `SEARCH_PRIORITIES`. */
export type SearchPriority = (typeof SEARCH_PRIORITIES)[number];

/**
 * Cascada de orden por defecto (decisión del usuario 2026-10-19): rating alto >
 * precio bajo > distancia corta > favoritas. El front reordena esta lista
 * moviendo la clave elegida al frente; el mock aplica el orden **lexicográfico**
 * de la lista (la 1ª clave manda, la 2ª desempata, etc.). Ordenar NO mezcla
 * bloques (`fit > priorizar`).
 */
export const DEFAULT_PRIORITY_ORDER: readonly SearchPriority[] = [
  'rating',
  'precio',
  'distancia',
  'favoritas',
];

/**
 * La cascada con la clave elegida al frente (decisión del usuario 2026-10-19:
 * "el front reordena la lista moviendo la clave elegida al frente"). La 1ª
 * clave manda y las siguientes desempatan en su orden relativo. Si la clave
 * ya es la primera (`rating`), devuelve la cascada default tal cual.
 */
export function reordenarPrioridades(clave: SearchPriority): SearchPriority[] {
  return [clave, ...DEFAULT_PRIORITY_ORDER.filter((c) => c !== clave)];
}

/**
 * Lo mínimo que el orden necesita de una card. Es **estructural** (no el
 * DTO): así el comparador vive en esta capa sin importar el contrato de la
 * búsqueda, y el mock y la UI pueden ordenarse con la MISMA función.
 */
export interface TarjetaOrdenable {
  readonly isFavorite: boolean;
  readonly rating?: number;
  readonly ratingCount?: number;
  readonly precio?: number;
  readonly distanceKm?: number;
}

/**
 * El orden dentro de un bloque, según la cascada.
 *
 * **Vive acá y no en el mock** (2026-11-16): la usan los dos lados — el mock
 * (al aplicar la cascada) y el Explorer (al re-priorizar en cliente). Cuando
 * estaba en `@/lib/mock`, el import del Explorer arrastraba **todo el mock**
 * (locales, horarios, precios) al bundle del cliente de la home: 58 kB
 * gzipped de datos que ningún visitante necesita (medido en el build de
 * producción). Acá sólo hay tipos: el bundle se queda con la función.
 *
 * Cero duplicado: si mañana cambia la semántica de una clave, UI y mock
 * cambian juntos.
 */
export function sortWithinBlock<T extends TarjetaOrdenable>(
  cards: T[],
  order: SearchPriority[],
): T[] {
  // `Array.prototype.sort` es estable (ES2019): a igual comparación se conserva
  // el orden original, así que el resultado es determinista.
  return [...cards].sort((a, b) => {
    for (const key of order) {
      const c = compareByKey(a, b, key);
      if (c !== 0) return c;
    }
    return 0;
  });
}

/** Una clave de la cascada: `Array.sort` (negativo = `a` primero). */
function compareByKey(a: TarjetaOrdenable, b: TarjetaOrdenable, key: SearchPriority): number {
  switch (key) {
    case 'favoritas':
      return Number(b.isFavorite) - Number(a.isFavorite);
    case 'rating':
      // Rating unidireccional (alto primero) con desempate por cantidad de
      // reseñas. Sin rating = último del bloque: `undefined` nunca se trata
      // como 0, así que un rating real 0 no se confunde con ausencia.
      if (a.rating === undefined && b.rating === undefined) {
        return (b.ratingCount ?? 0) - (a.ratingCount ?? 0);
      }
      if (a.rating === undefined) return 1;
      if (b.rating === undefined) return -1;
      return b.rating - a.rating || (b.ratingCount ?? 0) - (a.ratingCount ?? 0);
    case 'precio':
      return (a.precio ?? Number.MAX_SAFE_INTEGER) - (b.precio ?? Number.MAX_SAFE_INTEGER);
    case 'distancia':
      return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER);
  }
}

/**
 * Tope (`≤`, "a X km o menos") de distancia en km. Ausente = sin filtro.
 * La distancia es un radio desde un centro: no tiene piso (decisión
 * 2026-10-19, se retiró `desdeKm`).
 */
export interface DistanceBounds {
  hastaKm?: number;
}

/**
 * Piso y tope de precio sobre la SUMA de los servicios elegidos
 * (precio total, no unitario). Ausente = sin filtro.
 */
export interface PriceBounds {
  desdePrecio?: number;
  hastaPrecio?: number;
}

/**
 * Un servicio que el usuario eligió, **con su nombre**.
 *
 * Por qué con nombre: la card tiene que poder decir "elegiste Cejas y este
 * local NO lo tiene" (el chip apagado), y ese nombre no está en la card (que
 * sólo trae los servicios del local) sino en el catálogo global. La UI no
 * puede inventarlo: se lo pasan las capas de arriba.
 */
export interface ServicioElegido {
  id: number;
  nombre: string;
}
