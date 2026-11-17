/**
 * Groasis — Adaptador de los filtros de la URL a la entrada del mock de
 * búsqueda.
 *
 * Vive acá (y no en el componente) porque lo usan **dos** lugares: la page
 * (que corre la búsqueda en el servidor y pasa el resultado) y la ruta de
 * preview. La UI nunca ve el mock: ve el DTO.
 *
 * Cuando la búsqueda sea la query real de Fase 2, este archivo es lo único
 * que cambia (la misma forma de entrada, otro origen).
 */

import { diffDays, todayStr, type HeroFilters } from '@/lib/hero-params';
import { DEFAULT_PRIORITY_ORDER } from '@/lib/types/search';
import type { MockSearchInput } from '@/lib/mock/search';

export function aEntradaMock(filtros: HeroFilters): MockSearchInput {
  const hoy = todayStr();
  const desde = filtros.desde !== undefined ? diffDays(hoy, filtros.desde) : undefined;
  const hasta = filtros.hasta !== undefined ? diffDays(hoy, filtros.hasta) : undefined;
  const dayRange =
    desde !== undefined
      ? { fromOffset: Math.max(0, desde), toOffset: hasta !== undefined ? Math.max(0, hasta) : null }
      : undefined;
  const timeRange =
    filtros.horaDesde !== undefined || filtros.horaHasta !== undefined
      ? { from: filtros.horaDesde ?? null, to: filtros.horaHasta ?? null }
      : undefined;
  return {
    serviceIds: filtros.servicios,
    priorizarPor: [...DEFAULT_PRIORITY_ORDER],
    soloFavoritas: false,
    favorites: new Set<number>(),
    userLocation:
      filtros.lat !== undefined && filtros.lng !== undefined
        ? { lat: filtros.lat, lng: filtros.lng }
        : undefined,
    dayRange,
    timeRange,
    hastaKm: filtros.distanciaKm,
    hastaPrecio: filtros.precioMax,
    desdePrecio: filtros.precioMin,
  };
}
