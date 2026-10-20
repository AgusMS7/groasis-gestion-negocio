'use client';

/**
 * Groasis — Faceta DÓNDE del panel de filtros (extraída de `FilterPanel.tsx`).
 *
 * `Mi ubicación` (texto + GPS + presets de distancia, que dependen de ella).
 * La distancia vive dentro de "Mi ubicación" y no en su propia sección porque
 * necesita un centro, así que la dependencia va dentro de la misma sección (y
 * la escoba borra las dos cosas juntas). El nombre de local ya no vive acá:
 * es la searchbar de la barra rápida, no un filtro (decisión 2026-10-19).
 * La fila de rango `Hasta X km` + slider se retiró junto con el piso
 * (`desdeKm`, decisión 2026-10-19); su recomposición queda a cargo de Frontend
 * en `feature/explorer-cards-m3`.
 */

import { MAX_DONDE_LENGTH, type HeroFilters } from '@/lib/hero-params';
import type { HeroFilterOps, LocationStatus } from '@/hooks/use-hero-filters';
import { LOCALITIES } from '@/lib/localities';
import { resumenUbicacion } from '@/lib/filter-summaries';
import { SuggestControl } from '@/components/ui/SuggestControl';
import { ButtonGroup } from '@/components/ui/ButtonGroup';
import { FilterSection } from './FilterSection';

/** Presets de distancia: tope del radio ("a 2 km" o menos). */
const DISTANCIA_RAPIDA = [2, 10, 25, 50];

interface UbicacionFacetProps {
  draft: HeroFilters;
  /** Ops de escritura sobre el borrador (misma familia que las del Hero). */
  ops: HeroFilterOps;
  locationStatus: LocationStatus;
}

export function UbicacionFacet({ draft, ops, locationStatus }: UbicacionFacetProps): React.JSX.Element {
  const isLocated = draft.lat !== undefined && draft.lng !== undefined;

  /**
   * Toda la distancia depende de un centro: sin ubicación (ni texto ni GPS) los
   * presets y el renglón van apagados (decisión del usuario 2026-10-08).
   */
  const sinUbicacion = draft.donde === '' && !isLocated;

/** La ubicación y su radio, en una línea para la fila de rótulo.
 *
 * El texto sale de `filter-summaries`, que es la **misma** fuente que usan los
 * chips de la barra rápida y los de la hero (decisión del usuario 2026-10-08):
 * antes cada superficie tenía su formateador y el mismo filtro se leía de dos
 * maneras. Con `resumenUbicacion` el tope se lee `≤`. */
  const ubicacionResumen = resumenUbicacion(
    draft.donde !== '' ? draft.donde : isLocated ? 'Tu ubicación' : '',
    draft.distanciaKm,
  );

  /** La escoba de la sección borra las dos cosas: son un filtro solo. */
  const clearUbicacion = (): void => {
    ops.setDonde('');
    ops.clearLocation();
    ops.setDistanciaKm(undefined);
  };

  const distanciaPreset =
    draft.distanciaKm !== undefined && DISTANCIA_RAPIDA.includes(draft.distanciaKm)
      ? String(draft.distanciaKm)
      : undefined;
  const handleDistanciaPreset = (raw: string): void => {
    const km = Number(raw);
    ops.setDistanciaKm(draft.distanciaKm === km ? undefined : km);
  };

  return (
    <div className="filter-panel__facet">
      <FilterSection
        controlId="filter-donde"
        label="Mi ubicación"
        value={ubicacionResumen}
        hasValue={draft.donde !== '' || isLocated || draft.distanciaKm !== undefined}
        onClear={clearUbicacion}
      >
        <SuggestControl
          id="filter-donde"
          label="Mi ubicación"
          ariaLabel="Mi ubicación: barrio o dirección"
          placeholder="Barrio o ciudad"
          listLabel="Localidades sugeridas"
          value={draft.donde}
          options={LOCALITIES}
          maxLength={MAX_DONDE_LENGTH}
          onPick={ops.setDonde}
          gps={{
            status: locationStatus,
            isActive: isLocated,
            onToggle: () => {
              if (isLocated) ops.clearLocation();
              else ops.requestLocation();
            },
          }}
        />
        <ButtonGroup
          options={DISTANCIA_RAPIDA.map((km) => ({ value: String(km), label: `≤${km} km` }))}
          value={distanciaPreset}
          onChange={handleDistanciaPreset}
          ariaLabel="Distancias máximas"
          size="small"
          /* Toda la distancia necesita un centro: sin ubicación, los presets
             van apagados (decisión del usuario 2026-10-08). */
          disabled={sinUbicacion}
        />
      </FilterSection>
    </div>
  );
}
