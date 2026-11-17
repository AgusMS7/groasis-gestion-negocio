'use client';

/**
 * Groasis ‐ Panel de filtros específicos (M2, desplegable del header).
 *
 * Registro en 3 facetas (`filters/UbicacionFacet`, `filters/CuandoFacet`,
 * `filters/ServiciosPrecioFacet`, 2 secciones cada una) + `filters/PanelFooter`
 * (`Limpiar todo` + `Mostrar N locales`). Parsers y ejes de los renglones en
 * `filters/filter-helpers`. Acá solo quedan el contrato (props) y la
 * composición:
 *
 * **Por qué el radio vive dentro de "Mi ubicación" y no en su propia sección:**
 * el radio necesita un centro, así que la dependencia va dentro de la misma
 * sección (y la escoba borra las dos cosas juntas). Fusionadas, además, las
 * facetas quedan en 2/2/2 y la barra del rango conserva el ancho entero de la
 * columna en vez de repartirse con otro rótulo al lado.
 *
 * El panel NO escribe la URL: edita el `draft` con `ops` (la familia
 * `draftApi` del hook) y sólo `Mostrar N locales` dispara `onApply`
 * (`applyDraft`, un solo replace). `isDirty` decide si el CTA está
 * habilitado y el conteo se calcula sobre el draft con `runMockSearch`
 * (misma forma del contrato M3, así lo que se muestra es lo que se aplica).
 * `onClear` (`clearFiltros`) limpia draft y aplicado en un solo replace.
 *
 * Texto mínimo: el control MUESTRA el valor, no lo describe ‐ por eso los
 * campos llevan `hideFloatingLabel` y el rótulo vive arriba en la sección.
 *
 * Favoritas/últimas/cercanas en sugerencias: display pendiente de Fase 2/3
 * (ver `docs/drafts.md` §1); hoy sugiere por nombre del mock.
 */

import type { HeroFilters } from '@/lib/hero-params';
import type { HeroFilterOps, LocationStatus } from '@/hooks/use-hero-filters';
import { UbicacionFacet } from './filters/UbicacionFacet';
import { CuandoFacet } from './filters/CuandoFacet';
import { ServiciosPrecioFacet } from './filters/ServiciosPrecioFacet';
import { PanelFooter } from './filters/PanelFooter';

export interface FilterPanelProps {
  /** Borrador (todavía sin aplicar): lo que el panel edita. */
  draft: HeroFilters;
  /** Ops de escritura sobre el borrador (misma familia que las del Hero). */
  ops: HeroFilterOps;
  /** `draft` ∠ aplicado: habilita el CTA. */
  isDirty: boolean;
  /** Hay filtros **aplicados**: es lo que habilita `Limpiar todo` (no es lo
   *  mismo que `isDirty` — con filtros aplicados y el borrador sin tocar no hay
   *  nada que aplicar, pero sí mucho que limpiar). */
  hayFiltros: boolean;
  locationStatus: LocationStatus;
  /**
   * Los nombres de los locales que sugiere "Buscar local" (los pasa el
   * servidor: el panel es cliente y no puede importar el mock).
   */
  nombresLocales: readonly string[];
  /** Aplica el borrador (un solo replace) y cierra el panel (foco al sort). */
  onApply: () => void;
  /** Limpia TODOS los filtros (borrador + aplicado) en un solo replace. */
  onClear: () => void;
}

export default function FilterPanel({
  draft,
  ops,
  isDirty,
  hayFiltros,
  locationStatus,
  nombresLocales,
  onApply,
  onClear,
}: FilterPanelProps): React.JSX.Element {
  return (
    <div className="filter-panel" role="group" aria-label="Filtros específicos">
      <div className="filter-panel__facets">
        {/* DÓNDE */}
        <UbicacionFacet
          draft={draft}
          ops={ops}
          locationStatus={locationStatus}
          nombresLocales={nombresLocales}
        />
        {/* CUÁNDO */}
        <CuandoFacet draft={draft} ops={ops} />
        {/* QUÉ/CUÁNTO */}
        <ServiciosPrecioFacet draft={draft} ops={ops} />
      </div>

      <PanelFooter
        draft={draft}
        isDirty={isDirty}
        hayFiltros={hayFiltros}
        onApply={onApply}
        onClear={onClear}
      />
    </div>
  );
}
