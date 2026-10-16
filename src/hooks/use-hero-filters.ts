'use client';

/**
 * Groasis — Estado compartido de filtros (M1) con borrador de panel (M2).
 *
 * La URL es la única fuente de verdad de lo APLICADO: este hook parte de los
 * `initialFilters` que la page (server) leyó de los `searchParams` —así el
 * Hero sale en el HTML inicial sin `useSearchParams` ni Suspense— y los
 * cambios se escriben con `router.replace` sin scrollear desde un ÚNICO
 * effect (merge para no pisar futuros params de M3). Cuando la URL cambia
 * por fuera (atrás/adelante, `replace` ya aplicado), la page re-renderiza
 * con nuevos `initialFilters` y el estado se sincroniza (y arrastra el
 * draft: ver abajo).
 *
 * El panel de filtros NO escribe la URL en cada tecla: edita `draft`, un
 * estado de trabajo con la MISMA familia de ops (`draftApi`), y sólo al
 * pulsar `Aplicar filtros` manda `applyDraft()` (un solo replace). De ahí
 * salen `isDirty` (draft ≠ aplicado) y el conteo del CTA, que se calcula
 * sobre el draft. `clearFiltros` limpia los DOS en un solo replace.
 *
 * Re-seed (decisión 2026-10-07): cuando cambia `initialFilters` del server
 * se setean `filters` Y `draft`. Así un cambio de pill/Hero (que sí escribe
 * URL) no deja al draft mostrando valores que ya no están aplicados.
 */

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EMPTY_HERO_FILTERS,
  MAX_BUSCAR_LENGTH,
  MAX_DISTANCIA_KM,
  MAX_DONDE_LENGTH,
  MAX_PRECIO,
  SLOT_HOURS,
  diaPresetRange,
  matchDiaPreset,
  matchSlotPreset,
  parseHeroFilters,
  serializeHeroFilters,
  type DayPreset,
  type HeroFilters,
  type SlotPreset,
} from '@/lib/hero-params';

export type LocationStatus = 'idle' | 'locating' | 'located' | 'denied' | 'unsupported';

/**
 * Familia completa de operaciones de filtro. Cada op es una actualización
 * pura sobre `HeroFilters`; hacia dónde va (URL aplicada o draft) lo decide
 * el `write` con el que se construye, así que el panel y el Hero comparten
 * exactamente la misma semántica (incluido el toggle de los presets).
 */
export interface HeroFilterOps {
  /** Reemplaza la selección completa (lo usa el Autocomplete controlado). */
  setServicios: (serviceIds: number[]) => void;
  setDonde: (donde: string) => void;
  /** Preset de día (escribe su rango; retocar quita). Rango fino: `setRangoDias`. */
  setDia: (dia: DayPreset | undefined) => void;
  /** Franja (escribe sus horas; retocar quita). Rango fino: `setRangoHoras`. */
  setFranja: (franja: SlotPreset | undefined) => void;
  /** Rango de días real (`hasta` ausente = día puntual). */
  setRangoDias: (desde: string | undefined, hasta?: string | undefined) => void;
  /** Rango horario real (iguales = hora puntual). */
  setRangoHoras: (horaDesde: string | undefined, horaHasta?: string | undefined) => void;
  /** Nombre de local específico (barra M2). Vacío = sin filtro. */
  setBuscar: (buscar: string) => void;
  /** `Desde X km`. `undefined` = sin piso. */
  setDistanciaMin: (km: number | undefined) => void;
  /** `Hasta X km`. `undefined` = sin tope. */
  setDistanciaKm: (km: number | undefined) => void;
  /** `Desde $X` sobre la suma de elegidos. `undefined` = sin piso. */
  setPrecioMin: (precio: number | undefined) => void;
  /** `Hasta $X` sobre la suma de elegidos. `undefined` = sin tope. */
  setPrecioMax: (precio: number | undefined) => void;
  requestLocation: () => void;
  clearLocation: () => void;
}

/**
 * Lo que devuelve `useHeroFilters`. **Exportado** porque los componentes que ya
 * tienen su instancia se la pasan a `useFiltrosActivos`, que arma los chips con
 * los mismos filtros y las mismas acciones en vez de abrir una copia aparte del
 * hook (que tendría su propio estado, su re-seed y su propio efecto sobre la URL).
 */
export interface UseHeroFiltersResult {
  /** Filtros APLICADOS (viven en la URL: los reflejan el Hero y las pills). */
  filters: HeroFilters;
  /** Borrador del panel (todavía sin aplicar). */
  draft: HeroFilters;
  /** `draft` difiere de `filters` (deshabilita/ habilita el CTA del panel). */
  isDirty: boolean;
  /**
   * Hay filtros **aplicados**: hay algo que limpiar aunque el borrador no se
   * haya tocado. Distinto de `isDirty` a propósito —ver el `useMemo` de
   * `hayFiltros`—, y es lo que habilita `Limpiar todo`.
   */
  hayFiltros: boolean;
  /** Ops sobre lo APLICADO (Hero + pills: firmas sin cambios). */
  setServicios: HeroFilterOps['setServicios'];
  setDonde: HeroFilterOps['setDonde'];
  setDia: HeroFilterOps['setDia'];
  setFranja: HeroFilterOps['setFranja'];
  setRangoDias: HeroFilterOps['setRangoDias'];
  setRangoHoras: HeroFilterOps['setRangoHoras'];
  setBuscar: HeroFilterOps['setBuscar'];
  setDistanciaMin: HeroFilterOps['setDistanciaMin'];
  setDistanciaKm: HeroFilterOps['setDistanciaKm'];
  setPrecioMin: HeroFilterOps['setPrecioMin'];
  setPrecioMax: HeroFilterOps['setPrecioMax'];
  /** Limpia TODOS los filtros (draft + aplicado) en un solo replace. */
  clearFiltros: () => void;
  /** Geolocalización sobre lo APLICADO (el panel usa `draftApi.requestLocation`). */
  requestLocation: HeroFilterOps['requestLocation'];
  clearLocation: HeroFilterOps['clearLocation'];
  /** Misma familia de ops, escribiendo sobre el draft SIN tocar la URL. */
  draftApi: HeroFilterOps;
  /** Manda el draft a la URL (un solo replace) y lo deja igual de aplicado. */
  applyDraft: () => void;
  locationStatus: LocationStatus;
}

/** Entero acotado 0..max; `undefined` pasa limpio (= sin límite). */
function clampInt(value: number | undefined, max: number): number | undefined {
  return value === undefined ? undefined : Math.min(Math.max(Math.round(value), 0), max);
}

type Write = (op: (f: HeroFilters) => HeroFilters) => void;

/**
 * Radio que se arma solo al poner la ubicación (decisión del usuario
 * 2026-10-07): si el usuario puso su coordenada, un tramo de 2 km alrededor es
 * lo único que significa "cerca de mí". Se guarda **sin piso** —el `0` del
 * modelo es "sin límite"—, así que la pill queda `<2 km`.
 *
 * No pisa una elección propia: si el usuario ya eligió un rango (piso o tope),
 * su rango manda. Vive acá, y no en el panel, para que el botón de ubicación
 * del Hero haga lo mismo que el del panel.
 */
const RADIO_POR_DEFECTO_KM = 2;

/**
 * Aplica el radio por defecto si el rango de distancia está vacío.
 *
 * Corre **también cuando el usuario escribe su ubicación** (no sólo cuando
 * resuelve el GPS): el renglón de distancia del panel está desactivado hasta que
 * hay una ubicación —no hay nada de qué medir sin centro— y al elegirla arranca
 * en 2 km (decisión del usuario 2026-10-08). Bajar a un texto vacío **no** pone
 * radio: el renglón vuelve a apagarse, así que un 2 km sin origen sería un filtro
 * que no se puede ver ni cambiar.
 */
function conRadioPorDefecto(f: HeroFilters): HeroFilters {
  if (f.distanciaMin !== undefined || f.distanciaKm !== undefined) return f;
  return f.donde === '' ? f : { ...f, distanciaKm: RADIO_POR_DEFECTO_KM };
}

/**
 * Construye la familia completa de ops sobre un `write`. Es la única casa de
 * las reglas de negocio de los filtros (toggles, recortes, geolocalización):
 * aplicado y draft no pueden divergir porque salen de acá.
 */
function buildOps(
  write: Write,
  setStatus: (status: LocationStatus) => void,
): HeroFilterOps {
  return {
    setServicios: (serviceIds) => write((f) => ({ ...f, servicios: serviceIds.slice(0, 20) })),
    setDonde: (donde) =>
      // Cota en el límite: la URL nunca supera MAX_DONDE_LENGTH (si el texto
      // se pasara, el parseo fail-soft descartaría el campo completo).
      write((f) =>
        conRadioPorDefecto({ ...f, donde: donde.trim().slice(0, MAX_DONDE_LENGTH) }),
      ),
    setDia: (dia) =>
      write((f) => {
        if (dia === undefined || matchDiaPreset(f.desde, f.hasta) === dia) {
          return { ...f, desde: undefined, hasta: undefined };
        }
        const r = diaPresetRange(dia);
        return { ...f, desde: r.desde, hasta: r.hasta };
      }),
    setFranja: (franja) =>
      write((f) => {
        if (franja === undefined || matchSlotPreset(f.horaDesde, f.horaHasta) === franja) {
          return { ...f, horaDesde: undefined, horaHasta: undefined };
        }
        const [a, b] = SLOT_HOURS[franja];
        return { ...f, horaDesde: a, horaHasta: b };
      }),
    setRangoDias: (desde, hasta) => write((f) => ({ ...f, desde, hasta })),
    setRangoHoras: (horaDesde, horaHasta) => write((f) => ({ ...f, horaDesde, horaHasta })),
    setBuscar: (buscar) =>
      write((f) => ({ ...f, buscar: buscar.trim().slice(0, MAX_BUSCAR_LENGTH) })),
    setDistanciaMin: (km) => write((f) => ({ ...f, distanciaMin: clampInt(km, MAX_DISTANCIA_KM) })),
    setDistanciaKm: (km) => write((f) => ({ ...f, distanciaKm: clampInt(km, MAX_DISTANCIA_KM) })),
    setPrecioMin: (precio) => write((f) => ({ ...f, precioMin: clampInt(precio, MAX_PRECIO) })),
    setPrecioMax: (precio) => write((f) => ({ ...f, precioMax: clampInt(precio, MAX_PRECIO) })),
    requestLocation: (): void => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setStatus('unsupported');
        return;
      }
      setStatus('locating');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setStatus('located');
          write((f) =>
            conRadioPorDefecto({
              ...f,
              lat: Number(pos.coords.latitude.toFixed(5)),
              lng: Number(pos.coords.longitude.toFixed(5)),
            }),
          );
        },
        () => {
          // Sin permiso: Dónde/distancia siguen con texto libre (screens.md estados).
          setStatus('denied');
        },
        { timeout: 8000 },
      );
    },
    clearLocation: () => write((f) => ({ ...f, lat: undefined, lng: undefined })),
  };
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
  const [draft, setDraft] = useState<HeroFilters>(initialFilters);
  const serverKey = serializeHeroFilters(initialFilters, new URLSearchParams());
  const prevKey = serializeHeroFilters(prevInitial, new URLSearchParams());
  if (prevKey !== serverKey) {
    setPrevInitial(initialFilters);
    setFilters(initialFilters);
    // Re-seed del draft: lo aplicado manda (pills/Hero escriben URL).
    setDraft(initialFilters);
  }

  // Escritura sobre lo APLICADO: funcional sobre `filters` (la URL la
  // escribe el effect de abajo). Al ser funcional, SIEMPRE ve el último
  // estado: dos writes encadenados en el mismo handler o un callback
  // asíncrono como el de geolocation no se pisan entre sí, y no hace falta
  // ningún ref.
  const writeApplied = useCallback<Write>((op) => setFilters((f) => op(f)), []);
  const writeDraft = useCallback<Write>((op) => setDraft((d) => op(d)), []);

  const applied = useMemo(() => buildOps(writeApplied, setLocationStatus), [writeApplied]);
  const draftApi = useMemo(() => buildOps(writeDraft, setLocationStatus), [writeDraft]);

  // La URL es derivada de lo APLICADO: UN solo lugar la escribe, después
  // del commit. La comparación es semántica (clave canónica de lo que hay
  // en la URL vs. la de lo aplicado), así que un mount ya sincronizado no
  // dispara navegación y un op que no cambia nada tampoco.
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const urlKey = serializeHeroFilters(parseHeroFilters(search), new URLSearchParams());
    const appliedKey = serializeHeroFilters(filters, new URLSearchParams());
    if (urlKey === appliedKey) return;
    const query = serializeHeroFilters(filters, search);
    router.replace(`${pathname}${query}`, { scroll: false });
  }, [filters, pathname, router]);

  // Comparación barata y total: la misma serialización que decide la URL.
  const isDirty = useMemo(
    () =>
      serializeHeroFilters(draft, new URLSearchParams()) !==
      serializeHeroFilters(filters, new URLSearchParams()),
    [draft, filters],
  );

  /**
   * Hay **algo aplicado** que limpiar (reclamo del usuario 2026-10-08:
   * "Limpiar todo no funciona siempre que quiero borrar todos los filtros").
   * No es lo mismo que `isDirty`: con filtros ya aplicados y el borrador sin
   * tocar, `isDirty` es `false` —no hay nada nuevo que aplicar— y con el botón
   * atado a `isDirty` **no había forma de limpiarlos desde el panel**: quedaba
   * apagado con tres filtros puestos. `Limpiar todo` se habilita con
   * `isDirty || hayFiltros`; el CTA de aplicar sigue con `isDirty` solo, que es
   * lo que le corresponde.
   */
  const hayFiltros = useMemo(
    () => serializeHeroFilters(filters, new URLSearchParams()) !== '',
    [filters],
  );

  // Aplicar y limpiar son writes de estado: la URL sale en el effect de
  // arriba (ambos setters se batchean → un solo replace).
  const applyDraft = useCallback((): void => {
    setFilters(draft);
  }, [draft]);

  const clearFiltros = useCallback((): void => {
    setDraft({ ...EMPTY_HERO_FILTERS });
    setFilters({ ...EMPTY_HERO_FILTERS });
  }, []);

  return {
    filters,
    draft,
    isDirty,
    hayFiltros,
    setServicios: applied.setServicios,
    setDonde: applied.setDonde,
    setDia: applied.setDia,
    setFranja: applied.setFranja,
    setRangoDias: applied.setRangoDias,
    setRangoHoras: applied.setRangoHoras,
    setBuscar: applied.setBuscar,
    setDistanciaMin: applied.setDistanciaMin,
    setDistanciaKm: applied.setDistanciaKm,
    setPrecioMin: applied.setPrecioMin,
    setPrecioMax: applied.setPrecioMax,
    clearFiltros,
    draftApi,
    applyDraft,
    locationStatus,
    requestLocation: applied.requestLocation,
    clearLocation: applied.clearLocation,
  };
}
