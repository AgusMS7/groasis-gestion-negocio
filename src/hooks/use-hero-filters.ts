'use client';

/**
 * Groasis — Estado compartido del Hero (M1).
 *
 * La URL es la única fuente de verdad: este hook parte de los
 * `initialFilters` que la page (server) leyó de los `searchParams` —así el
 * Hero sale en el HTML inicial sin `useSearchParams` ni Suspense— y escribe
 * los cambios con `router.replace` sin scrollear, haciendo merge para no
 * pisar futuros params de M2/M3. Cuando la URL cambia por fuera (atrás/
 * adelante, `replace` ya aplicado), la page re-renderiza con nuevos
 * `initialFilters` y el estado se sincroniza por efecto.
 */

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import {
  MAX_DONDE_LENGTH,
  serializeHeroFilters,
  type DayPreset,
  type HeroFilters,
  type SlotPreset,
} from '@/lib/hero-params';

export type LocationStatus = 'idle' | 'locating' | 'located' | 'denied' | 'unsupported';

interface UseHeroFiltersResult {
  filters: HeroFilters;
  locationStatus: LocationStatus;
  /** Reemplaza la selección completa (lo usa el Autocomplete controlado). */
  setServicios: (serviceIds: number[]) => void;
  setDonde: (donde: string) => void;
  setDia: (dia: DayPreset | undefined) => void;
  setFranja: (franja: SlotPreset | undefined) => void;
  /** Limpia día+hora en UN solo replace (dos set seguidos se pisan). */
  clearCuando: () => void;
  requestLocation: () => void;
  clearLocation: () => void;
}

export function useHeroFilters(initialFilters: HeroFilters): UseHeroFiltersResult {
  const router = useRouter();
  const pathname = usePathname();
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');

  // Estado optimista sembrado por el servidor. Si la URL cambia por fuera
  // (atrás/adelante o `replace` ya aplicado), la page re-renderiza con nuevos
  // `initialFilters` y se re-siembra en fase de render (patrón React "adjust
  // state during render", sin efecto ni `useSearchParams`). La clave canónica
  // evita reseteos por identidad nueva del objeto con el mismo contenido.
  const [prevInitial, setPrevInitial] = useState<HeroFilters>(initialFilters);
  const [filters, setFilters] = useState<HeroFilters>(initialFilters);
  const serverKey = serializeHeroFilters(initialFilters, new URLSearchParams());
  const prevKey = serializeHeroFilters(prevInitial, new URLSearchParams());
  if (prevKey !== serverKey) {
    setPrevInitial(initialFilters);
    setFilters(initialFilters);
  }

  const replace = useCallback(
    (next: HeroFilters): void => {
      setFilters(next);
      const query = serializeHeroFilters(next, new URLSearchParams(window.location.search));
      router.replace(`${pathname}${query}`, { scroll: false });
    },
    [pathname, router],
  );

  const setServicios = useCallback(
    (serviceIds: number[]): void => {
      replace({ ...filters, servicios: serviceIds.slice(0, 20) });
    },
    [filters, replace],
  );

  const setDonde = useCallback(
    (donde: string): void => {
      // Cota en el límite: la URL nunca supera MAX_DONDE_LENGTH (si el texto
      // se pasara, el parseo fail-soft descartaría el campo completo).
      replace({ ...filters, donde: donde.trim().slice(0, MAX_DONDE_LENGTH) });
    },
    [filters, replace],
  );

  const setDia = useCallback(
    (dia: DayPreset | undefined): void => {
      replace({ ...filters, dia: filters.dia === dia ? undefined : dia });
    },
    [filters, replace],
  );

  const setFranja = useCallback(
    (franja: SlotPreset | undefined): void => {
      replace({ ...filters, franja: filters.franja === franja ? undefined : franja });
    },
    [filters, replace],
  );

  const clearCuando = useCallback((): void => {
    replace({ ...filters, dia: undefined, franja: undefined });
  }, [filters, replace]);

  const requestLocation = useCallback((): void => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }
    setLocationStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationStatus('located');
        replace({
          ...filters,
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => {
        // Sin permiso: Dónde/distancia siguen con texto libre (screens.md estados).
        setLocationStatus('denied');
      },
      { timeout: 8000 },
    );
  }, [filters, replace]);

  const clearLocation = useCallback((): void => {
    setLocationStatus('idle');
    replace({ ...filters, lat: undefined, lng: undefined });
  }, [filters, replace]);

  return {
    filters,
    locationStatus,
    setServicios,
    setDonde,
    setDia,
    setFranja,
    clearCuando,
    requestLocation,
    clearLocation,
  };
}
