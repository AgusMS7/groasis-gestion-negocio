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
