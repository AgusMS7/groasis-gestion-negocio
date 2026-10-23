'use client';

/**
 * Groasis — La minicard de un local (M3; la consumirá el mapa en M4).
 *
 * Es **la mitad superior de la card menos lo interactivo** (regla 2.a): el
 * mismo nombre, la misma chapa, el mismo glyph y la distancia. Sin rating (no
 * es lo que se compara en un preview), sin botón de favorito (se favoratea
 * desde la card, donde el corazón es grande) y **sin foto** (a 180–300px de
 * ancho una miniatura se-come el espacio del nombre).
 *
 * **Entera = un botón**: un preview de pin se abre con un click, no con un
 * botón adentro de otro botón (inválido) ni con un target chico.
 */

import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { ServiceIcon } from '@/components/ui/service-icons';
import { GlifoEncaje } from './GlifoEncaje';
import { EstadoPromesa } from './EstadoPromesa';
import {
  chipsDeServicios,
  estadoAhora,
  formatoDistancia,
  promesaDeTurnos,
  respuestaHorario,
} from './explorer-model';

interface TenantMinicardProps {
  card: SearchResultCardDTO;
  /** Los servicios que el usuario eligió (los que se muestran). */
  serviciosElegidos: ServicioElegido[];
  onSelect?: (card: SearchResultCardDTO) => void;
}

export function TenantMinicard({
  card,
  serviciosElegidos,
  onSelect,
}: TenantMinicardProps): React.JSX.Element {
  const estado = estadoAhora(card.businessHours);
  const promesa = promesaDeTurnos(card.turnos);
  const respuesta = respuestaHorario(estado, card.businessHours);
  // En la minicard van **sólo los servicios elegidos** (los que el local no
  // ofrece van apagados: no se descartan).
  const chips = chipsDeServicios(card, serviciosElegidos).filter(
    (c) => serviciosElegidos.some((s) => s.id === c.serviceId),
  );

  return (
    <button
      type="button"
      className="tenant-minicard"
      data-testid="tenant-minicard"
      onClick={() => onSelect?.(card)}
    >
      <span className="tenant-minicard__fila">
        <GlifoEncaje fit={card.fit} size={16} />
        <span className="tenant-minicard__nombre">{card.name}</span>
      </span>
      <EstadoPromesa estado={estado} promesa={promesa} respuesta={respuesta} />
      {card.distanceKm !== undefined && (
        <span className="tenant-minicard__distancia">{formatoDistancia(card.distanceKm)}</span>
      )}
      {chips.length > 0 && (
        <span className="tenant-minicard__servicios">
          {chips.map((chip) => (
            <span
              key={chip.serviceId}
              className="tenant-minicard__chip"
              data-estado={chip.estado}
            >
              <ServiceIcon id={chip.serviceId} />
              {chip.nombre}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
