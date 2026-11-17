'use client';

/**
 * Groasis — Región del panel de filtros + scrim (extraída de `SiteHeader.tsx`).
 *
 * El panel monta solo abierto (`panelOpen`); el reveal por `clip-path` vive
 * en `.site-header__panel-inner`. El scrim cierra sin devolver el foco.
 * `onApply` compone el único replace del borrador + el pliegue con foco al
 * sort. Comportamiento intacto: solo cambió el hogar.
 */

import type { RefObject } from 'react';
import type { HeroFilters } from '@/lib/hero-params';
import type { HeroFilterOps, LocationStatus } from '@/hooks/use-hero-filters';
import FilterPanel from '../FilterPanel';

interface PanelRegionProps {
  panelOpen: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  panelClipRef: RefObject<HTMLDivElement | null>;
  draft: HeroFilters;
  ops: HeroFilterOps;
  isDirty: boolean;
  hayFiltros: boolean;
  locationStatus: LocationStatus;
  /** Los nombres que sugiere "Buscar local" (los pasa el servidor). */
  nombresLocales: readonly string[];
  onApply: () => void;
  onClear: () => void;
  onScrimClose: () => void;
}

export function PanelRegion({
  panelOpen,
  panelRef,
  panelClipRef,
  draft,
  ops,
  isDirty,
  hayFiltros,
  locationStatus,
  nombresLocales,
  onApply,
  onClear,
  onScrimClose,
}: PanelRegionProps): React.JSX.Element {
  if (!panelOpen) return <></>;

  return (
    <>
      <div
        ref={panelRef}
        id="filter-panel"
        className="site-header__panel"
        role="region"
        aria-label="Filtros específicos"
      >
        <div className="site-header__panel-inner" ref={panelClipRef}>
          <FilterPanel
            draft={draft}
            ops={ops}
            isDirty={isDirty}
            hayFiltros={hayFiltros}
            locationStatus={locationStatus}
            nombresLocales={nombresLocales}
            onApply={onApply}
            onClear={onClear}
          />
        </div>
      </div>

      <div
        className="site-header__scrim"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          onScrimClose();
        }}
      />
    </>
  );
}
