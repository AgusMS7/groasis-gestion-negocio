'use client';

/**
 * Groasis — La card de un local (M3).
 *
 * Composición (decisiones del usuario, 2026-10-20):
 *  1. glyph · nombre · badge (solo la destacada, al lado del glyph) · rating
 *     · favorito
 *  2. la chapa (estado ahora + turnos en el rango elegido)
 *  3. dirección (+ distancia si hay GPS)
 *  4. los chips de servicios (los mismos del hero; los que el local no ofrece,
 *     apagados — no se descarta)
 *  5. precio (`Desde $X`, el mismo número que usa el filtro) + CTA
 *
 * NO lleva: total, precios por servicio, duraciones, fila de horarios (esa
 * va al popup) ni línea de "por qué" (la chapa y el divisor ya lo dicen).
 *
 * La imagen: el sistema todavía no soporta fotos (no hay campo en el schema),
 * así que va un **placeholder** con la inicial del local. Cuando exista el
 * campo `coverImageUrl` (tarea abierta con el Developer), se cambia el
 * placeholder por la foto y nada más: la card no se reacomoda.
 *
 * La card NO es un link: en M3 no hay página del local (el popup es de M5), y
 * no se inventan links muertos. Los únicos interactivos son el favorito y el
 * CTA de reservar.
 */

import { useLayoutEffect, useRef, useState } from 'react';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/IconButton';
import { ServiceIcon } from '@/components/ui/service-icons';
import { HeartIcon, StarIcon } from '@/components/ui/icons';
import { FitGlyph } from './FitGlyph';
import { EstadoPromesa } from './EstadoPromesa';
import {
  chipsDeServicios,
  estadoAhora,
  formatoPrecioCard,
  lineaDireccion,
  lineaRating,
  promesaDeTurnos,
  type ChipServicio,
} from './explorer-model';

interface TenantCardProps {
  card: SearchResultCardDTO;
  /** Es la Recomendada: lleva halo, badge y borde ámbar. */
  destacada: boolean;
  /** Los servicios que el usuario eligió (para el orden y los apagados). */
  serviciosElegidos: number[];
  /** La card que está siendo enfocada por el filtro "Buscar local". */
  enfocada?: boolean;
  onReservar?: (card: SearchResultCardDTO) => void;
  onFavorito?: (card: SearchResultCardDTO) => void;
}

/**
 * Los chips que entran en el ancho disponible; los que sobran se van a un
 * `+N`. El corte se **mide** (no es un número fijo): se toma el ancho de la
 * fila y el de cada chip, y se corta donde deja de entrar.
 */
function ChipsServicios({ chips }: { chips: ChipServicio[] }): React.JSX.Element {
  const filaRef = useRef<HTMLDivElement | null>(null);
  const anchosRef = useRef<number[]>([]);
  const [visibles, setVisibles] = useState(chips.length);

  useLayoutEffect(() => {
    const fila = filaRef.current;
    if (fila === null) return;
    const medir = (): void => {
      const hijos = Array.from(fila.querySelectorAll<HTMLElement>('[data-chip]'));
      if (anchosRef.current.length !== hijos.length) {
        anchosRef.current = hijos.map((h) => h.offsetWidth);
      }
      const disponibles = fila.clientWidth;
      // Cuántos chips entran: primero sin reservar (cabe todo), y si sobra
      // alguno, se reserva el espacio del chip `+N` y se vuelve a cortar.
      const calcular = (reserva: number): number => {
        let usado = 0;
        let n = 0;
        for (const ancho of anchosRef.current) {
          const w = ancho + 8; // el gap de la fila
          if (usado + w + reserva > disponibles && n > 0) break;
          usado += w;
          n += 1;
        }
        return n;
      };
      let n = calcular(0);
      if (n < anchosRef.current.length) n = calcular(56);
      setVisibles(Math.max(1, n));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(fila);
    return () => ro.disconnect();
  }, [chips.length]);

  const ocultos = chips.length - visibles;

  return (
    <div className="tenant-card__servicios" ref={filaRef}>
      {chips.map((chip, i) => (
        <span
          key={chip.serviceId}
          data-chip
          className="chip chip--outlined chip--color-default chip--size-small tenant-card__chip"
          data-apagada={chip.apagado ? 'si' : undefined}
          data-oculto={i >= visibles ? 'si' : undefined}
          aria-hidden={i >= visibles ? true : undefined}
        >
          <span className="chip__label">
            <ServiceIcon id={chip.serviceId} />
            {chip.nombre}
          </span>
        </span>
      ))}
      {ocultos > 0 && (
        <span className="chip chip--outlined chip--color-default chip--size-small tenant-card__chip" data-mas="si">
          <span className="chip__label">+{ocultos}</span>
        </span>
      )}
    </div>
  );
}

export function TenantCard({
  card,
  destacada,
  serviciosElegidos,
  enfocada = false,
  onReservar,
  onFavorito,
}: TenantCardProps): React.JSX.Element {
  const estado = estadoAhora(card.businessHours);
  const promesa = promesaDeTurnos(card.turnos);
  const direccion = lineaDireccion(card);
  const rating = lineaRating(card);
  const chips = chipsDeServicios(card, serviciosElegidos);
  const inicial = card.name.trim().charAt(0).toUpperCase();

  return (
    <article
      className="tenant-card"
      data-fit={card.fit}
      data-slug={card.slug}
      data-destacada={destacada ? 'si' : undefined}
      data-enfocada={enfocada ? 'si' : undefined}
      data-testid="tenant-card"
    >
      <div className="tenant-card__foto" aria-hidden="true">
        <span className="tenant-card__inicial">{inicial}</span>
      </div>

      <div className="tenant-card__cuerpo">
        <div className="tenant-card__fila tenant-card__fila--titulo">
          <FitGlyph fit={card.fit} halo={destacada} />
          {destacada && <span className="tenant-card__badge">Mejor para vos</span>}
          <h3 className="tenant-card__nombre">{card.name}</h3>
          <span className="tenant-card__rating">
            <StarIcon size={13} />
            {rating}
          </span>
          <IconButton
            className="tenant-card__fav"
            color="default"
            size="small"
            label={card.isFavorite ? `Quitar ${card.name} de favoritas` : `Guardar ${card.name} en favoritas`}
            aria-pressed={card.isFavorite}
            onClick={() => onFavorito?.(card)}
          >
            <HeartIcon size={16} />
          </IconButton>
        </div>

        <div className="tenant-card__fila">
          <EstadoPromesa estado={estado} promesa={promesa} />
        </div>

        {direccion !== '' && <div className="tenant-card__fila tenant-card__direccion">{direccion}</div>}

        {chips.length > 0 && <ChipsServicios chips={chips} />}

        <div className="tenant-card__fila tenant-card__fila--accion">
          {card.precio !== undefined && (
            <span className="tenant-card__precio">Desde {formatoPrecioCard(card.precio)}</span>
          )}
          <Button
            variant="outlined"
            color="inherit"
            size="medium"
            className="button--sweep"
            onClick={() => onReservar?.(card)}
          >
            {/* El label va en su propio span: el barrido invierte el color del
                texto con un degradado que se mueve con la pintura (si el texto
                fuera un nodo suelto no se podría pintar). Ver `port.css`. */}
            <span className="button--sweep__label">Reservar</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
