'use client';

/**
 * Groasis — Faceta QUÉ/CUÁNTO del panel de filtros (extraída de
 * `FilterPanel.tsx`): `Servicios` (mismo estado y control que el Qué del
 * hero) + `Precio` (piso / tope sobre la suma de los elegidos).
 * Comportamiento intacto: solo cambió el hogar.
 */

import {
  MAX_PRECIO,
  PASO_PRECIO,
  PASO_PRECIO_BARRA,
  formatPrecio,
  parsePrecioCampo,
  type HeroFilters,
} from '@/lib/hero-params';
import type { HeroFilterOps } from '@/hooks/use-hero-filters';
import { resumenPrecio, resumenServicios } from '@/lib/filter-summaries';
import { mockServices, nombreServicio } from '@/lib/mock';
import { Autocomplete, type AutocompleteOption } from '@/components/ui/Autocomplete';
import { ButtonGroup } from '@/components/ui/ButtonGroup';
import { ServiceIcon } from '@/components/ui/icons';
import { FilterSection } from './FilterSection';
import { INFINITO } from './range-model';
import { RangeControl } from './RangeControl';
import { normalizeRango } from './filter-helpers';

/** Presets de precio: tope del rango. */
const PRECIO_RAPIDA = [10000, 50000, 100000];

interface ServiciosPrecioFacetProps {
  draft: HeroFilters;
  /** Ops de escritura sobre el borrador (misma familia que las del Hero). */
  ops: HeroFilterOps;
}

export function ServiciosPrecioFacet({ draft, ops }: ServiciosPrecioFacetProps): React.JSX.Element {
  const serviceOptions: AutocompleteOption[] = mockServices
    .filter((s) => s.active && s.isBookable)
    .map((s) => ({ id: s.id, name: s.name, icon: <ServiceIcon id={s.id} /> }));

  /** Los servicios elegidos, en una línea para la fila de rótulo. El nombre sale
   *  de `nombreServicio`, el mismo que usan los chips: un filtro no puede
   *  llamarse de dos maneras. */
  const serviciosResumen = resumenServicios(draft.servicios.map(nombreServicio));

  const precioPreset =
    draft.precioMax !== undefined && PRECIO_RAPIDA.includes(draft.precioMax)
      ? String(draft.precioMax)
      : undefined;
  const handlePrecioPreset = (raw: string): void => {
    const precio = Number(raw);
    ops.setPrecioMax(draft.precioMax === precio ? undefined : precio);
    ops.setPrecioMin(undefined);
  };
  const handlePrecioRange = (next: readonly [number | undefined, number | undefined]): void => {
    ops.setPrecioMin(next[0]);
    ops.setPrecioMax(next[1]);
  };
  const clearPrecio = (): void => {
    ops.setPrecioMin(undefined);
    ops.setPrecioMax(undefined);
  };

  /** El rango de precio, en una línea para la fila de rótulo. El `$` va siempre
   *  (antes `formatPrecio` no lo ponía y el rótulo decía `hasta 10.000`). */
  const precioResumen = resumenPrecio(draft.precioMin, draft.precioMax);

  return (
    <div className="filter-panel__facet">
      <FilterSection
        controlId="filter-servicios-input"
        label="Servicios"
        value={serviciosResumen}
        hasValue={draft.servicios.length > 0}
        onClear={() => ops.setServicios([])}
      >
        <Autocomplete
          id="filter-servicios"
          label="Servicios"
          ariaLabel="Filtrar por servicios"
          /* El placeholder es la etiqueta de "vacío": con un servicio elegido estorba,
             porque convive con los chips y el campo ya no está vacío (decisión del
             usuario 2026-10-08). */
          placeholder={draft.servicios.length === 0 ? 'Todos los servicios' : undefined}
          options={serviceOptions}
          value={draft.servicios}
          onChange={ops.setServicios}
          tagSize="small"
          hideFloatingLabel
          hideClear
        />
      </FilterSection>

      <FilterSection
        controlId="filter-precio-desde"
        label="Precio"
        value={precioResumen}
        hasValue={draft.precioMin !== undefined || draft.precioMax !== undefined}
        onClear={clearPrecio}
      >
        <ButtonGroup
          options={PRECIO_RAPIDA.map((monto) => ({
            value: String(monto),
            label: `Max $${Math.round(monto / 1000)}k`,
          }))}
          value={precioPreset}
          onChange={handlePrecioPreset}
          ariaLabel="Precios máximos"
          size="small"
        />
        <RangeControl<number>
          idBase="filter-precio"
          ariaLabel="Precio en pesos"
          hints={{ desde: 'Desde', hasta: 'Hasta' }}
          stepLabels={{
            desde: { plus: 'Más caro', minus: 'Menos caro' },
            hasta: { plus: 'Más caro', minus: 'Menos caro' },
          }}
          value={[draft.precioMin, draft.precioMax]}
          baseText={['0', '']}
          baseHints={['sin piso', 'sin tope']}
          numeric={[draft.precioMin, draft.precioMax]}
          format={formatPrecio}
          parse={parsePrecioCampo}
          normalize={normalizeRango(MAX_PRECIO)}
          onRange={handlePrecioRange}
          prefix="$"
          inputMode="numeric"
          ancho
          step={PASO_PRECIO}
          base={0}
          min={0}
          max={MAX_PRECIO}
          bar={{
            min: 0,
            max: MAX_PRECIO,
            /* La barra va de $1000 en $1000 y el spinbox de $500 en $500:
               un valor tipeado puede caer entre dos pasos y el thumb se para
               ahí exacto. */
            step: PASO_PRECIO_BARRA,
            ariaLabel: 'Precio en pesos',
            format: (precio) => `$${precio}`,
            sinLimite: [`$${INFINITO}`, `$${INFINITO}`] as const,
            // Igual que en distancia: el extremo derecho de la barra es
            // $100.000 (un valor real), y el `∞` se alcanza con un paso
            // más de `+` en el extremo de fin.
            fromBar: (side, precio) => (side === 0 ? (precio <= 0 ? undefined : precio) : precio),
            toBar: (side, precio) =>
              typeof precio === 'number' ? precio : side === 0 ? 0 : MAX_PRECIO,
            onMasAlla: (side) => {
              if (side === 1) ops.setPrecioMax(undefined);
              else ops.setPrecioMin(undefined);
            },
          }}
        />
      </FilterSection>
    </div>
  );
}
