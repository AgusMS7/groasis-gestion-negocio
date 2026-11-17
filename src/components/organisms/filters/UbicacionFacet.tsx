'use client';

/**
 * Groasis — Faceta DÓNDE del panel de filtros (extraída de `FilterPanel.tsx`).
 *
 * `Mi ubicación` (texto + GPS + presets de distancia, que dependen de ella).
 * La distancia vive dentro de "Mi ubicación" y no en su propia sección porque
 * necesita un centro, así que la dependencia va dentro de la misma sección (y
 * la escoba borra las dos cosas juntas).
 *
 * Y **"Buscar local"**, que vuelve a su lugar (decisión del usuario,
 * 2026-10-20): es la búsqueda de un local por nombre.
 *
 * **"Buscar local" es un LOCALIZADOR, no un filtro** (decisión D-2,
 * 2026-11-16): al elegir un local, la lista lo deja a la vista con un velo de
 * ~1,2s y el resultado NO cambia. Por eso la sección **no lleva escoba ni
 * punto de estado** (no hay nada que limpiar) y el local no genera chip: el
 * chip prometía un filtro aplicado y la lista no se movía.
 *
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
  /**
   * Los nombres de los locales que se pueden buscar (las sugerencias de
   * "Buscar local").
   *
   * **Los pasa el servidor** (`page.tsx`): el componente es cliente y no puede
   * importar el mock —su barrel arrastra el dataset entero al bundle del
   * cliente (decisión del usuario 2026-11-16, `docs/drafts.md`).
   * En Fase 2 esto pasa a ser la query real: el contrato (una lista de
   * nombres) no cambia.
   */
  nombresLocales: readonly string[];
}

export function UbicacionFacet({
  draft,
  ops,
  locationStatus,
  nombresLocales,
}: UbicacionFacetProps): React.JSX.Element {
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

      {/* El localizador: la sección dice QUÉ local se está mirando (el valor de
          la derecha), pero no es un filtro: sin escoba y con el punto en gris. */}
      <FilterSection controlId="filter-buscar" label="Buscar local" value={draft.local ?? ''}>
        <SuggestControl
          id="filter-buscar"
          label="Buscar local"
          ariaLabel="Buscar un local por nombre"
          placeholder="Nombre del local"
          listLabel="Locales sugeridos"
          value={draft.local ?? ''}
          options={nombresLocales}
          maxLength={MAX_DONDE_LENGTH}
          onPick={ops.setLocal}
          /* Sólo un local real: lo que se escribe y no está en la lista se
             descarta al perder el foco (decisión del usuario, 2026-10-20). */
          soloEleccion
        />
      </FilterSection>
    </div>
  );
}
