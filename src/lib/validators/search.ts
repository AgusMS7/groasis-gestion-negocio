import { z } from 'zod';
import { DEFAULT_PRIORITY_ORDER, SEARCH_PAGE_SIZE, SEARCH_PRIORITIES } from '@/lib/types/search';

import type { LatLng } from '@/lib/types/search';
/**
 * Groasis — Validación Zod de la BÚSQUEDA / EXPLORER (contrato draft).
 *
 * ENDPOINT propuesto:
 *   - GET /api/search
 *
 * Parámetros validados de la query (mismas reglas que la barra específica y
 * el hero de screens.md). Los BLOQUES FIJOS los decide el backend en este
 * orden (screens.md §Explorer):
 *
 *   1. Recomendada      — una sola, la primera de Coincidencias (o Parciales si no hay)
 *   2. Coincidencias    — encajan en TODO (servicios + día/hora + precio y
 *                          distancia dentro del rango elegido)
 *   3. Coincidencia parcel — falta algo (hora fuera de rango, distancia, etc.)
 *   4. Seguir explorando — alternativas (otro momento/servicio; NUNCA descartar)
 *
 * El orden DENTRO de cada bloque lo decide `priorizarPor` (lista de claves,
 * default: rating > precio > distancia > favoritas; la 1ª manda y las demás
 * desempatan). Ordenar NO mezcla bloques: una parcial barata nunca salta sobre
 * una completa.
 *
 * Paginación por CURSOR opaco (`Mostrar más`): el front NO construye la página,
 * solo amplía el cursor que devolvió la respuesta anterior.
 */

/**
 * `SEARCH_PAGE_SIZE` se **importa** de `@/lib/types/search` (constante del
 * contrato, D-4): el Explorer la usaba como valor y, al venir de este módulo,
 * se llevaba Zod y todos los schemas al bundle del cliente para leer un entero
 * (F-08). Acá sólo se usa para el `limit` del schema.
 */

/** Priorización VÁLIDA (enum de screens.md, literales en `@/lib/types/search`). */
export const prioritizationSchema = z.enum(SEARCH_PRIORITIES);

/** Orden de prioridad (lista de prioritizationSchema). Default: rating > precio > distancia > favoritas. */
export const priorizarPorSchema = z
  .array(prioritizationSchema)
  .min(1)
  .max(SEARCH_PRIORITIES.length)
  .default([...DEFAULT_PRIORITY_ORDER]);

/** Servicios elegidos (IDs del catálogo global). */
export const serviceIdsSchema = z.array(z.number().int().positive()).max(20).optional();

/** Rango de día y hora (mismas reglas que Cuándo de filters + popup). */
export const dateRangeSchema = z
  .object({
    desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (yyyy-mm-dd).'),
    hasta: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (yyyy-mm-dd).')
      .optional(), // = Sin límite
  })
  .optional();

export const timeRangeSchema = z
  .object({
    desde: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida (HH:mm).').optional(),
    hasta: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida (HH:mm).').optional(),
  })
  .optional();

/** Distancia máxima (km) desde el punto (lat/lng del usuario o texto libre). */
export const hastaKmSchema = z.number().min(0).max(200).optional();

/** Tope de precio sobre la SUMA de servicios elegidos (precio total, no unitario). */
export const hastaPrecioSchema = z.number().min(0).optional();

/** Piso de precio sobre la SUMA de servicios elegidos. */
export const desdePrecioSchema = z.number().min(0).optional();

/** Punto del usuario (Geolocation API o geocodificación del texto libre). */
export const ubicacionSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .optional();

/**
 * Firma completa de la búsqueda.
 * NOTA: los filtros "informan y no bloquean" (screens.md). El backend calcula
 * `fit` por card (encaje) y ordena dentro de bloques, pero nunca excluye:
 * una card sin fit va a "Seguir explorando" con su horario real visible.
 */
export const searchQuerySchema = z.object({
  // Sin `q`: el nombre de local no es un filtro (decisión 2026-10-19). La
  // searchbar es un lookup aparte (`findTenantsByName`) que no persiste acá.
  servicios: serviceIdsSchema,
  cuando: dateRangeSchema,
  hora: timeRangeSchema,
  ubicacion: ubicacionSchema,
  hastaKm: hastaKmSchema,
  hastaPrecio: hastaPrecioSchema,
  desdePrecio: desdePrecioSchema,
  priorizarPor: priorizarPorSchema,
  soloFavoritas: z.boolean().optional().default(false),
  /** Cursor opaco de paginación ("Mostrar más"). INDISPENSABLE escala ciudad. */
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(SEARCH_PAGE_SIZE).default(SEARCH_PAGE_SIZE),
});
export type SearchQueryInput = z.input<typeof searchQuerySchema>;
export type SearchQueryValidated = z.output<typeof searchQuerySchema>;

// ---------------------------------------------------------------------------
// Respuesta (Wire/DTO) — los BLOQUES FIJOS + paginación con cursor
// ---------------------------------------------------------------------------

/** Categoría de encaje (glifo ●/◐/○ de screens.md). */
export type SearchFit = 'full' | 'partial' | 'exploring';

/**
 * Disponibilidad **en el rango horario que eligió el usuario** (eje temporal).
 *
 * Es un eje DISTINTO del `fit` global (que mezcla servicios + precio + distancia
 * + día + hora): un local puede encajar en todo y estar cerrado el día que
 * pediste, o al revés. La chapa de la card muestra este valor, no el `fit`.
 *
 * - `total`: en el rango pedido hay cobertura completa de la franja.
 * - `parcial`: hay disponibilidad en parte del rango pedido.
 * - `ninguno`: no hay disponibilidad en el rango pedido.
 *
 * `undefined` = el usuario no eligió rango (día ni hora) → la card NO muestra
 * este eje: la chapa muestra la respuesta del horario real
 * (`Abierto · cierra 19:30` / `Cerrado · abre mañana 09:00`).
 */
export type TurnosDisponibles = 'total' | 'parcial' | 'ninguno';

/** Dirección del local (para la línea de ubicación de la card). */
export interface SearchAddress {
  street?: string;
  streetNumber?: string;
  city?: string;
  state?: string;
}

/** Una card lista para renderizar. */
export interface SearchResultCardDTO {
  tenantId: number;
  slug: string;
  name: string;
  /** Rating de MapsInfo (solo la barbería; el barbero NO tiene rating).
   *  `undefined` = sin rating: al priorizar por rating va último del bloque. */
  rating?: number;
  ratingCount?: number;
  /** Servicios ofrecidos (para la card, destacar los filtrados). */
  services: Array<{
    serviceId: number;
    name: string;
    icon: string;
    price: number;
    durationMinutes: number;
  }>;
  /** Horario real (abre/cierra) para "nunca descartar". */
  businessHours: Array<{ openTime: string; closeTime: string; days: string[] }>;
  /** Distancia (km) calculada con haversine desde Address.lat/lng. */
  distanceKm?: number;
  /**
   * Precio que muestra la card (`Desde $X`) y que usa el filtro de precio:
   * la **suma** de los servicios elegidos que el local ofrece; si no elegiste
   * ninguno, el **precio de entrada** (el más barato de su carta). Es el mismo
   * número en los dos lados: si no, el filtro vuelve a no decir nada.
   * `undefined` = el local no ofrece ninguno de los servicios elegidos.
   */
  precio?: number;
  /** Dirección (la línea de ubicación). Puede faltar la calle (caso borde). */
  address?: SearchAddress;
  /**
   * Foto de portada del local. `undefined` = el local no tiene foto: la card
   * cae al placeholder (la inicial).
   *
   * PROVISIONAL (2026-10-21): el campo real (`coverImageUrl`) llega con la
   * tabla de fotos; hoy lo llena el mock con imágenes de prueba
   * (`public/images/mock/`) para poder evaluar la card con fotos de verdad.
   * Optional para que la query de Fase 2 pueda devolverlo o no.
   */
  coverImageUrl?: string;
  /**
   * Disponibilidad en el rango horario elegido (eje temporal, independiente
   * del `fit` global). `undefined` = no se eligió rango.
   */
  turnos?: TurnosDisponibles;
  // `nextSlot` (próximo turno) se retiró del contrato (decisión 2026-10-19): la
  // hora de apertura del mock no era un turno real. Vuelve en Fase 2/5 con el
  // motor de disponibilidad; el mock no lo simula.
  /** Encaje para glifo y bloque. */
  fit: SearchFit;
  /** true si está en favoritas del user (para ♥ y para "Solo favoritas"). */
  isFavorite: boolean;
  /** Punto para el pin del mapa (Leaflet). */
  location: LatLng;
}

/** Respuesta paginada: bloques fijos + cursor para "Mostrar más". */
export interface SearchResponseDTO {
  /** Bloque 1 — Recomendada (una sola). */
  recomendada?: SearchResultCardDTO;
  /** Bloque 2 — Coincidencias (encajan en todo). */
  coincidencias: SearchResultCardDTO[];
  /** Bloque 3 — Coincidencia parcial. */
  parciales: SearchResultCardDTO[];
  /** Bloque 4 — Seguir explorando. */
  explorando: SearchResultCardDTO[];
  /** Cursor para la próxima página ("Mostrar más"). null = no hay más. */
  nextCursor: string | null;
  /** Conteo total (para "conteo en vivo" de los filtros). */
  total: number;
}