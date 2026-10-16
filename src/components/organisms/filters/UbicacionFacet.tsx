'use client';

/**
 * Groasis — Faceta DÓNDE del panel de filtros (extraída de `FilterPanel.tsx`).
 *
 * `Mi ubicación` (texto + GPS + el radio de distancia, que depende de ella)
 * + `Buscar local`. El radio vive dentro de "Mi ubicación" y no en su propia
 * sección porque necesita un centro, así que la dependencia va dentro de la
 * misma sección (y la escoba borra las dos cosas juntas).
 * Comportamiento intacto: solo cambió el hogar.
 */

import {
  MAX_BUSCAR_LENGTH,
  MAX_DISTANCIA_KM,
  MAX_DONDE_LENGTH,
  PASO_DISTANCIA_BARRA_KM,
  PASO_DISTANCIA_KM,
  parseKmCampo,
  type HeroFilters,
} from '@/lib/hero-params';
import type { HeroFilterOps, LocationStatus } from '@/hooks/use-hero-filters';
import { LOCALITIES } from '@/lib/localities';
import { resumenUbicacion } from '@/lib/filter-summaries';
import { mockTenants } from '@/lib/mock';
import { SuggestControl } from '@/components/ui/SuggestControl';
import { ButtonGroup } from '@/components/ui/ButtonGroup';
import { FilterSection } from './FilterSection';
import { INFINITO } from './range-model';
import { RangeControl } from './RangeControl';
import { normalizeRango } from './filter-helpers';

const TENANT_NAMES: readonly string[] = [...new Set(mockTenants.map((t) => t.name))];

/** Presets de distancia: tope del rango ("a 2 km" o menos). */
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
 * maneras (`Palermo desde 1 km` en el panel, `Palermo >1 km` en el chip, sin
 * `≤` en ninguno de los dos lados). Con `resumenUbicacion` el piso es `≥`, el
 * tope es `≤` y los dos extremos conviven en el mismo formato. */
  const ubicacionResumen = resumenUbicacion(
    draft.donde !== '' ? draft.donde : isLocated ? 'Tu ubicación' : '',
  draft.distanciaMin,
    draft.distanciaKm,
  );

  /** La escoba de la sección borra las dos cosas: son un filtro solo. */
  const clearUbicacion = (): void => {
    ops.setDonde('');
    ops.clearLocation();
    ops.setDistanciaMin(undefined);
    ops.setDistanciaKm(undefined);
  };

  const distanciaPreset =
    draft.distanciaKm !== undefined && DISTANCIA_RAPIDA.includes(draft.distanciaKm)
      ? String(draft.distanciaKm)
      : undefined;
  const handleDistanciaPreset = (raw: string): void => {
    const km = Number(raw);
    // Retocar el preset activo apaga el rango completo (min y max juntos).
    ops.setDistanciaKm(draft.distanciaKm === km ? undefined : km);
    ops.setDistanciaMin(undefined);
  };
  const handleDistanciaRange = (next: readonly [number | undefined, number | undefined]): void => {
    ops.setDistanciaMin(next[0]);
    ops.setDistanciaKm(next[1]);
  };

  return (
    <div className="filter-panel__facet">
      <FilterSection
        controlId="filter-donde"
        label="Mi ubicación"
        value={ubicacionResumen}
        hasValue={draft.donde !== '' || isLocated || draft.distanciaMin !== undefined || draft.distanciaKm !== undefined}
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
          /* Toda la distancia necesita un centro: sin ubicación, presets y
             renglón van apagados (decisión del usuario 2026-10-08). */
          disabled={sinUbicacion}
        />
        <RangeControl<number>
          idBase="filter-distancia"
          ariaLabel="Distancia en kilómetros"
          hints={{ desde: 'Desde', hasta: 'Hasta' }}
          /* El renglón no sirve sin un centro del que medir: queda
             desactivado mientras no haya ubicación (decisión del usuario
             2026-10-08), y al elegirla el radio arranca en 2 km
             (`conRadioPorDefecto`). Misma forma atenuada, para que la fila
             no baile al activarse. */
          disabled={sinUbicacion}
          disabledHint="Elegí una ubicación primero"
          stepLabels={{
            desde: { plus: 'Un kilómetro más', minus: 'Un kilómetro menos' },
            hasta: { plus: 'Un kilómetro más', minus: 'Un kilómetro menos' },
          }}
          value={[draft.distanciaMin, draft.distanciaKm]}
          /* Estado base: `0` es "sin piso" y `∞` "sin techo". */
          baseText={['0', '']}
          baseHints={['sin piso', 'sin tope']}
          numeric={[draft.distanciaMin, draft.distanciaKm]}
          format={(km) => String(km)}
          parse={parseKmCampo}
          normalize={normalizeRango(MAX_DISTANCIA_KM)}
          onRange={handleDistanciaRange}
          suffix="km"
          inputMode="numeric"
          step={PASO_DISTANCIA_KM}
          base={0}
          min={0}
          max={MAX_DISTANCIA_KM}
          bar={{
            min: 0,
            max: MAX_DISTANCIA_KM,
            step: PASO_DISTANCIA_BARRA_KM,
            ariaLabel: 'Distancia en kilómetros',
            format: (km) => `${km} km`,
            // El value-label del estado sin límite lleva la unidad de la barra.
            sinLimite: [`${INFINITO} km`, `${INFINITO} km`] as const,
            // El **tope de la barra es el máximo real** (decisión del
            // usuario 2026-10-08): arrastrar hasta el extremo derecho da
            // 50 km, no `∞`. Antes el extremo derecho mapeaba a `∞` y el
            // último valor real no existía (49 → `∞` de un salto). El `∞`
            // se alcanza con un paso más de `+` en el extremo de fin.
            fromBar: (side, km) => (side === 0 ? (km <= 0 ? undefined : km) : km),
            toBar: (side, km) => (typeof km === 'number' ? km : side === 0 ? 0 : MAX_DISTANCIA_KM),
            onMasAlla: (side) => {
              if (side === 1) ops.setDistanciaKm(undefined);
              else ops.setDistanciaMin(undefined);
            },
          }}
        />
      </FilterSection>

      <FilterSection
        controlId="filter-buscar"
        label="Buscar local"
        clearLabel="Limpiar búsqueda"
        value={draft.buscar}
        hasValue={draft.buscar !== ''}
        onClear={() => ops.setBuscar('')}
      >
        <SuggestControl
          id="filter-buscar"
          label="Buscar local"
          ariaLabel="Buscar un local por nombre"
          placeholder="Nombre del local"
          listLabel="Locales sugeridos"
          value={draft.buscar}
          options={TENANT_NAMES}
          maxLength={MAX_BUSCAR_LENGTH}
          onPick={ops.setBuscar}
        />
      </FilterSection>
    </div>
  );
}
