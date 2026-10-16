/**
 * Los filtros activos como lista de chips, **una vez sola** para toda la
 * interfaz (decisión del usuario 2026-10-08).
 *
 * Antes cada superficie armaba la suya: la barra rápida del header con
 * `formatDistanciaPill` / `formatPrecioPill` (que no coincidían con el texto del
 * panel: `Palermo <25 km` sin `≤`, `$10k` en vez de `$10.000`) y la hero con
 * chips sueltos por campo. Con dos listas, el mismo filtro se leía de dos
 * maneras y no había un solo lugar donde corregirlo.
 *
 * Ahora el texto sale de `resumenesParaChips` —el mismo que la línea de rótulo
 * del panel— y **cada chip sabe cómo limpiar exactamente su sección**, así que
 * el chip del header y el de la hero son el mismo dato con el mismo efecto.
 *
 * Sólo se listan los filtros **aplicados** (los que están en la URL), no el
 * borrador del panel: un chip promete un filtro que ya está activo.
 */

import { useMemo } from 'react';
import { nombreServicio } from '@/lib/mock';
import { resumenesParaChips, type ResumenesInput } from '@/lib/filter-summaries';
import type { UseHeroFiltersResult } from '@/hooks/use-hero-filters';
import type { HeroFilters } from '@/lib/hero-params';

/** A qué sección del panel pertenece un chip (define el ícono y el tacho). */
export type SeccionFiltro = 'ubicacion' | 'buscar' | 'dia' | 'hora' | 'servicios' | 'precio';

export interface FiltroActivo {
  /** Estable entre renders: la key de React. */
  key: string;
  seccion: SeccionFiltro;
  label: string;
  /** Limpia **sólo** lo de esta sección (o el servicio, en Servicios). */
  clear: () => void;
}

/**
 * Lo mínimo que necesita la lista para armar los `clear`. Deliberadamente
 * acotado (y no el `HeroFilterOps` entero) para que la función sea probable sin
 * React y para que quede claro qué escribe cada chip.
 */
export interface FiltrosActivosOps {
  setServicios: (serviceIds: number[]) => void;
  setDonde: (donde: string) => void;
  setDistanciaMin: (km: number | undefined) => void;
  setDistanciaKm: (km: number | undefined) => void;
  setRangoDias: (desde: string | undefined, hasta?: string | undefined) => void;
  setRangoHoras: (desde: string | undefined, hasta: string | undefined) => void;
  setPrecioMin: (precio: number | undefined) => void;
  setPrecioMax: (precio: number | undefined) => void;
  setBuscar: (texto: string) => void;
  clearLocation: () => void;
}

/**
 * Los chips del estado actual, en el orden del panel. Puro: recibe los filtros
 * y las acciones, y devuelve la lista. Es lo que comparten el header y la hero,
 * y lo que se prueba sin React.
 */
export function filtrosActivos(filters: HeroFilters, ops: FiltrosActivosOps): FiltroActivo[] {
  const base: ResumenesInput = {
    // Sin texto escrito, la coordenada del GPS es una ubicación igual: se
    // rotula `Tu ubicación` (mismo texto que la línea de rótulo del panel).
    donde: filters.donde !== '' ? filters.donde : filters.lat !== undefined ? 'Tu ubicación' : '',
    distanciaMin: filters.distanciaMin,
    distanciaKm: filters.distanciaKm,
    desde: filters.desde,
    hasta: filters.hasta,
    horaDesde: filters.horaDesde,
    horaHasta: filters.horaHasta,
    servicios: filters.servicios.map(nombreServicio),
    precioMin: filters.precioMin,
    precioMax: filters.precioMax,
  };
  const r = resumenesParaChips(base);
  const chips: FiltroActivo[] = [];

  /* Servicios: la excepción. Es una selección múltiple, así que va un chip por
     servicio elegido y el tacho saca sólo ese. */
  for (const id of filters.servicios) {
    chips.push({
      key: `servicio-${id}`,
      seccion: 'servicios',
      label: nombreServicio(id),
      clear: () => ops.setServicios(filters.servicios.filter((v) => v !== id)),
    });
  }

  /* Una línea por sección, en el orden en que están en el panel. */
  if (r.ubicacion !== '') {
    chips.push({
      key: 'ubicacion',
      seccion: 'ubicacion',
      label: r.ubicacion,
      /* El tacho de la ubicación limpia el lugar, **su radio y la coordenada**:
         son un solo filtro (sin origen no hay búsqueda por distancia). Son tres
         escrituras encadenadas y `writeApplied` es funcional, así que se
         acumulan sin pisarse. El orden importa: `setDonde('')` no pisa el radio
         (no lo agrega), sólo lo deja como estaba. */
      clear: () => {
        ops.setDonde('');
        ops.setDistanciaMin(undefined);
        ops.setDistanciaKm(undefined);
        ops.clearLocation();
      },
    });
  }
  /* Buscar local: sección propia del panel, pero no es un rango —no tiene
     línea de valor—, así que su chip conserva su texto entre comillas. Va
     junto a Mi ubicación porque son las dos secciones de esa columna. */
  if (filters.buscar !== '') {
    chips.push({
      key: 'buscar',
      seccion: 'buscar',
      label: `“${filters.buscar}”`,
      clear: () => ops.setBuscar(''),
    });
  }
  if (r.dia !== '') {
    chips.push({
      key: 'dia',
      seccion: 'dia',
      label: r.dia,
      clear: () => ops.setRangoDias(undefined, undefined),
    });
  }
  if (r.hora !== '') {
    chips.push({
      key: 'hora',
      seccion: 'hora',
      label: r.hora,
      clear: () => ops.setRangoHoras(undefined, undefined),
    });
  }
  if (r.precio !== '') {
    chips.push({
      key: 'precio',
      seccion: 'precio',
      label: r.precio,
      clear: () => {
        ops.setPrecioMin(undefined);
        ops.setPrecioMax(undefined);
      },
    });
  }
  return chips;
}

/**
 * Los chips de la instancia de filtros que le pase el componente.
 *
 * **Recibe** el resultado de `useHeroFilters` en vez de llamar al hook: cada
 * componente ya tiene el suyo (el hero y el header, que se necesitan para otras
 * cosas), y una tercera copia del mismo estado —con su propio estado, su propio
 * re-seed y su propio efecto que escribe la URL— no agrega nada y abre la puerta
 * a que dos copias discrepen sobre cuál es el filtro aplicado. Compartir la
 * **función** es lo que garantiza el mismo texto y el mismo tacho; el estado
 * sigue siendo el de cada componente, que es una y la misma URL.
 */
export function useFiltrosActivos(hero: UseHeroFiltersResult): FiltroActivo[] {
  const { filters } = hero;
  return useMemo(
    () =>
      filtrosActivos(filters, {
        setServicios: hero.setServicios,
        setDonde: hero.setDonde,
        setDistanciaMin: hero.setDistanciaMin,
        setDistanciaKm: hero.setDistanciaKm,
        setRangoDias: hero.setRangoDias,
        setRangoHoras: hero.setRangoHoras,
        setPrecioMin: hero.setPrecioMin,
        setPrecioMax: hero.setPrecioMax,
        setBuscar: hero.setBuscar,
        clearLocation: hero.clearLocation,
      }),
    // `hero` es un objeto nuevo en cada render; las deps son las funciones
    // (estables: todas salen de `useMemo`/`useCallback` con deps vacías) más
    // `filters`, que cambia cuando cambia la URL.
    [filters, hero.setServicios, hero.setDonde, hero.setDistanciaMin, hero.setDistanciaKm, hero.setRangoDias, hero.setRangoHoras, hero.setPrecioMin, hero.setPrecioMax, hero.setBuscar, hero.clearLocation],
  );
}