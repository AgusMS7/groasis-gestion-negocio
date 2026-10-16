/**
 * Groasis — Vocabulario compartido de búsqueda y filtros (hogar único,
 * `code-quality.md` §1.4.2: tipos usados en ≥2 capas viven en
 * `src/lib/types/`).
 *
 * Tres capas describen los mismos filtros y debían mantenerse sincronizadas
 * a mano (ya hubo drift: `MAX_DONDE_LENGTH` vs `MAX_BUSCAR_LENGTH`):
 *
 * - URL/borrador (`@/lib/hero-params` `HeroFilters`): vocabulario plano de
 *   querystring (`distanciaMin`, `distanciaKm`, `precioMin`, `precioMax`,
 *   `lat`/`lng`, `buscar`, `servicios`, `desde`/`hasta`, `horaDesde`/`horaHasta`).
 *   Mantiene sus nombres porque son el contrato de la URL (renombrarlos
 *   rompería `parseHeroFilters`/serialización y sus tests). Mapa:
 *   `distanciaMin`→`desdeKm`, `distanciaKm`→`hastaKm`,
 *   `precioMin`→`desdePrecio`, `precioMax`→`hastaPrecio`,
 *   `lat`/`lng`→`LatLng`, `buscar`→query, `servicios`→serviceIds.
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

/** Una de las prioridades de `SEARCH_PRIORITIES`. */
export type SearchPriority = (typeof SEARCH_PRIORITIES)[number];

/**
 * Piso (`≥`, "a X km o más") y tope (`≤`) de distancia en km.
 * Ausente = sin filtro.
 */
export interface DistanceBounds {
  desdeKm?: number;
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
