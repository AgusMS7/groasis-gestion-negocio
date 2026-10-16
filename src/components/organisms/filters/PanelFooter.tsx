'use client';

/**
 * Groasis — Footer del panel de filtros (extraído de `FilterPanel.tsx`):
 * `Limpiar todo` + `Mostrar N locales` (conteo calculado sobre lo que el
 * panel va a aplicar; única acción con texto blanco).
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useMemo } from 'react';
import { diffDays, todayStr, type HeroFilters } from '@/lib/hero-params';
import { runMockSearch } from '@/lib/mock';
import { Button } from '@/components/ui/button';

interface PanelFooterProps {
  /** Borrador (todavía sin aplicar): el conteo se calcula sobre él. */
  draft: HeroFilters;
  /** `draft` ∠ aplicado: habilita el CTA. */
  isDirty: boolean;
  /** Hay filtros **aplicados**: habilita `Limpiar todo` junto con `isDirty`. */
  hayFiltros: boolean;
  /** Aplica el borrador (un solo replace) y cierra el panel (foco al sort). */
  onApply: () => void;
  /** Limpia TODOS los filtros (borrador + aplicado) en un solo replace. */
  onClear: () => void;
}

export function PanelFooter({ draft, isDirty, hayFiltros, onApply, onClear }: PanelFooterProps): React.JSX.Element {
  /** Conteo vivo sobre el DRAFT: es lo que el CTA va a aplicar. */
  const total = useMemo(() => {
    const today = todayStr();
    const dayRange =
      draft.desde === undefined
        ? undefined
        : {
            fromOffset: diffDays(today, draft.desde),
            toOffset: diffDays(today, draft.hasta ?? draft.desde),
          };
    return runMockSearch({
      serviceIds: draft.servicios,
      query: draft.buscar,
      hastaPrecio: draft.precioMax,
      desdePrecio: draft.precioMin,
      priorizarPor: 'favoritas',
      soloFavoritas: false,
      favorites: new Set<number>(),
      userLocation:
        draft.lat !== undefined && draft.lng !== undefined
          ? { lat: draft.lat, lng: draft.lng }
          : undefined,
      dayRange,
      timeRange: { from: draft.horaDesde ?? null, to: draft.horaHasta ?? null },
      hastaKm: draft.distanciaKm,
      desdeKm: draft.distanciaMin,
    }).total;
  }, [draft]);

  return (
    <div className="filter-panel__footer">
      {/* Orden de port (asset 652/653): secundaria a la izquierda, primaria
          al final y las dos a la derecha. La primaria es el único relleno.
          `Limpiar todo` va apagado y sin icono (la escoba ya está en cada
          sección): es la acción de segundo orden y no compite con el CTA. */}
      <Button
        className="filter-panel__clear"
        variant="text"
        color="inherit"
        size="small"
        /* Limpia el borrador **y** lo aplicado, así que se habilita con
           cualquiera de los dos: atado sólo a `isDirty` quedaba apagado con
           filtros ya aplicados y el borrador sin tocar, que era el reclamo
           ("no funciona siempre que quiero borrar todos los filtros"). */
        disabled={!isDirty && !hayFiltros}
        onClick={onClear}
      >
        Limpiar todo
      </Button>
      <span className="filter-panel__apply" aria-live="polite">
        <Button
          className="filter-panel__cta"
          variant="contained"
          color="amber"
          size="medium"
          disabled={!isDirty}
          onClick={onApply}
        >
          {`Mostrar ${total} ${total === 1 ? 'local' : 'locales'}`}
        </Button>
      </span>
    </div>
  );
}
