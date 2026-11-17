'use client';

/**
 * Groasis — La fila de chips de servicios de la card.
 *
 * Los chips que entran en el ancho disponible; los que sobran se van a un
 * `+N`. El corte se **mide**, no es un número fijo: la medición vive en
 * `useCorteDeFila`, el mismo hook de la minicard (decisión 2026-10-23).
 *
 * Los tres estados del chip (decisión 2026-10-21): lleno salvia = lo elegiste
 * y lo tiene · claro sin borde = lo elegiste y no lo tiene · con borde = lo
 * tiene pero no lo elegiste.
 */

import { ServiceIcon } from '@/components/ui/service-icons';
import { firmaDeChips, useCorteDeFila } from './use-corte-de-fila';
import type { ChipServicio } from './explorer-model';

/** La clase del chip según su estado (los tres del port, sin inventar uno). */
function claseChip(estado: ChipServicio['estado']): string {
  if (estado === 'elegido') return 'chip--filled chip--color-primary';
  if (estado === 'falta') return 'chip--outlined chip--disabled';
  return 'chip--outlined chip--color-default';
}

export function ChipsServicios({ chips }: { chips: ChipServicio[] }): React.JSX.Element {
  // La firma del contenido invalida el cache de anchos: con la misma cantidad
  // de chips y otros textos, el `+N` se recalcula (arreglo 2026-11-16).
  const { ref: filaRef, visibles } = useCorteDeFila<HTMLDivElement>(
    chips.length,
    firmaDeChips(chips),
  );

  const ocultos = chips.length - visibles;

  return (
    <div className="tenant-card__servicios" ref={filaRef}>
      {chips.map((chip, i) => (
        <span
          key={chip.serviceId}
          data-chip
          className={`chip chip--size-small tenant-card__chip ${claseChip(chip.estado)}`}
          data-estado={chip.estado}
          data-oculto={i >= visibles ? 'si' : undefined}
          aria-hidden={i >= visibles ? true : undefined}
        >
          <span className="chip__icon">
            <ServiceIcon id={chip.serviceId} />
          </span>
          <span className="chip__label">{chip.nombre}</span>
        </span>
      ))}
      {ocultos > 0 && (
        <span
          className="chip chip--outlined chip--color-default chip--size-small tenant-card__chip"
          data-mas="si"
        >
          <span className="chip__label">+{ocultos}</span>
        </span>
      )}
    </div>
  );
}
