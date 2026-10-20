/**
 * Groasis — La chapa de la card (M3).
 *
 * Un solo pill con DOS segmentos (decisión del usuario, 2026-10-20):
 *  1. el estado AHORA del local → `Abierto` / `Cerrado`;
 *  2. la disponibilidad en el **rango que eligió el usuario** → `Turnos para
 *     vos` / `Con turnos` / `Sin turnos`.
 *
 * El segmento 2 NO es el fit global: un local puede encajar en servicios y
 * precio y estar cerrado el día que pediste. Por eso el mock calcula `turnos`
 * aparte (eje temporal) y la card lo muestra tal cual.
 *
 * El color es salvia (el pill de availability de `DESIGN.md` §5): el ámbar
 * queda para lo destacado, no para 9 chapas repetidas.
 */

import type { EstadoLocal, PromesaTurnos } from './explorer-model';

interface EstadoPromesaProps {
  estado: EstadoLocal;
  promesa: PromesaTurnos;
}

export function EstadoPromesa({ estado, promesa }: EstadoPromesaProps): React.JSX.Element {
  return (
    <span className="estado-promesa">
      <span className="estado-promesa__estado" data-cerrado={estado === 'Cerrado' ? 'si' : undefined}>
        {estado}
      </span>
      <span className="estado-promesa__promesa">{promesa}</span>
    </span>
  );
}
