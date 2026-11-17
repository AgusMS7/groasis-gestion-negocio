'use client';

/**
 * Groasis — La barra de resultados de la lista (M3).
 *
 * El techo de la lista: **el total a la izquierda** (`9 locales`) y el
 * **control de orden a la derecha**. Es el patrón de las listas de
 * resultados: el orden va arriba a la derecha (VA.gov `Sort`, Amazon,
 * Google Maps).
 *
 * El control es un **menú de elección única** (asset 705 del port,
 * `ui/Menu.tsx`): el trigger muestra el valor vigente y la lista marca el
 * elegido. Antes era un grupo de 4 botones, y pesaba más que el contenido:
 * un grupo excluyente lee "elegí uno", y lo que hace el control es
 * **ordenar**, no filtrar (el conjunto de locales no cambia).
 *
 * La opción activa NO lleva la salvia sólida: esa es la convención de
 * *selección* del sistema (chip activo, filtro) y acá no se selecciona nada —
 * sólo se ordena.
 *
 * El filtro duro "Solo favoritas" se retiró (dos mecanismos para favoritas
 * eran redundantes: puede volver en Fase 2 con la query real, queda en
 * `drafts.md`).
 *
 * El orden visual de las opciones = cascada default
 * (`DEFAULT_PRIORITY_ORDER`, favoritos al final por decisión 2026-10-19); el
 * default visible es `Rating` (la 1ª clave).
 */

import { useMemo } from 'react';
import type { SearchPriority } from '@/lib/types/search';
import { MenuSelect } from '@/components/ui/Menu';
import { OPCIONES_ORDEN } from './explorer-model';

interface BarraResultadosProps {
  /** Cuántos locales hay en total (no los que se ven: el corte es aparte). */
  total: number;
  /** La clave elegida de la cascada. */
  criterio: SearchPriority;
  onCriterio: (criterio: SearchPriority) => void;
}

export function BarraResultados({
  total,
  criterio,
  onCriterio,
}: BarraResultadosProps): React.JSX.Element {
  /** La etiqueta del criterio vigente: la muestra el trigger. */
  const opcionActual = useMemo(
    () => OPCIONES_ORDEN.find((o) => o.clave === criterio) ?? OPCIONES_ORDEN[0],
    [criterio],
  );

  return (
    <div className="explorer__orden">
      <span className="explorer__orden-total">
        {total} {total === 1 ? 'local' : 'locales'}
      </span>
      <div className="explorer__orden-control">
        <span className="explorer__orden-rotulo">Priorizar por:</span>
        <MenuSelect
          value={criterio}
          onChange={onCriterio}
          options={OPCIONES_ORDEN.map(({ clave, etiqueta }) => ({
            value: clave,
            label: etiqueta,
          }))}
          triggerLabel={`Priorizar por: ${opcionActual.etiqueta}`}
          triggerClassName="explorer__orden-trigger"
          id="explorer-orden"
          trigger={
            <>
              <span className="explorer__orden-valor">{opcionActual.etiqueta}</span>
              {/* El chevron del select del port (315): el mismo path,
                  y gira 180° cuando el menú está abierto. */}
              <svg
                className="explorer__orden-chevron"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
                focusable="false"
              >
                <path fill="currentColor" d="M7 10l5 5 5-5z" />
              </svg>
            </>
          }
        />
      </div>
    </div>
  );
}
