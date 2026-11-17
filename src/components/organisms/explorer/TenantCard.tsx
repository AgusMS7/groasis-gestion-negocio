'use client';

/**
 * Groasis — La card de un local (M3).
 *
 * Composición (decisiones del usuario, 2026-10-21):
 *  1. **la foto a la izquierda, a sangre**: la columna de la foto pega al
 *     borde izquierdo de la card y ocupa todo el alto. Es la portada del
 *     local y es donde viven los tres indicadores que se escanean de un
 *     vistazo: el **encaje** (el glifo, arriba a la izquierda), la
 *     **recomendada** (la palabra, al lado del glifo) y el **favorito** (la
 *     cinta, arriba a la derecha). Abajo, sobre un velo, el **rating con la
 *     distancia**.
 *  2. el nombre y la dirección comparten el renglón del título (nombre
 *     primero, ambos ellipsis; decisión 2026-10-23)
 *  3. la chapa de estado, **sola** en su renglón (la línea toma el color
 *     del estado, sin punto de color: el separador `·` es el único punto
 *     del renglón del título)
 *  4. los chips de servicios, en **tres estados**: lo elegiste y está · lo
 *     elegiste y no lo tienen · lo tiene pero no lo elegiste
 *  5. precio (`Desde $X`, el mismo número que usa el filtro) + CTA
 *
 * NO lleva: total, precios por servicio, duraciones, fila de horarios (esa
 * va al popup) ni línea de "por qué" (la chapa y el divisor ya lo dicen).
 *
 * **Sin cápsulas**: no hay disco de vidrio, ni pastilla de estado, ni badge.
 * Lo que se marca sobre la foto son **figuras y palabras**, y el contraste
 * lo garantiza el filete blanco del glifo y los dos velos (arriba y abajo).
 *
 * La imagen: el sistema todavía no soporta fotos (no hay campo en el schema;
 * `coverImageUrl` es provisional), así que el mock llena una foto de prueba y
 * la card cae al **placeholder** (la inicial) cuando no hay. Cuando exista el
 * campo real, se cambia el dato y nada más: la card no se reacomoda.
 *
 * La card NO es un link: en M3 no hay página del local (el popup es de M5), y
 * no se inventan links muertos. El único interactivo es el favorito: el CTA de
 * reservar abre el popup en M5, así que **hoy va deshabilitado con el motivo a
 * la vista** (decisión D-3, 2026-11-16) — un botón habilitado que no hace nada
 * hace parecer rota la acción central del producto.
 */

import { useId } from 'react';
import Image from 'next/image';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { ahoraEnLaPlata } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { StarIcon } from '@/components/ui/icons';
import { Tooltip } from '@/components/ui/Tooltip';
import { GlifoEncaje, type VarianteGlifo } from './GlifoEncaje';
import { CintaFavorito } from './CintaFavorito';
import { EstadoPromesa } from './EstadoPromesa';
import { ChipsServicios } from './ChipsServicios';
import { TituloDelLocal } from './TituloDelLocal';
import {
  chipsDeServicios,
  estadoAhora,
  formatoPrecioCard,
  lineaDireccion,
  lineaDistancia,
  lineaRating,
  promesaDeTurnos,
  respuestaHorario,
} from './explorer-model';

interface TenantCardProps {
  card: SearchResultCardDTO;
  /** Es la Recomendada: el glifo va en ámbar y lleva la palabra al lado. */
  destacada: boolean;
  /** Los servicios que el usuario eligió (para el orden y los tres estados). */
  serviciosElegidos: ServicioElegido[];
  /** La card que está siendo enfocada por el filtro "Buscar local". */
  enfocada?: boolean;
  /** Estado efectivo del favorito (lo resuelve el padre: mock + override local). */
  favorita?: boolean;
  /** Cómo se trata el glifo del encaje (se comparan en `/preview/card`). */
  varianteGlifo?: VarianteGlifo;
  onFavorito?: (card: SearchResultCardDTO) => void;
}

export function TenantCard({
  card,
  destacada,
  serviciosElegidos,
  enfocada = false,
  favorita = false,
  varianteGlifo = 'forma',
  onFavorito,
}: TenantCardProps): React.JSX.Element {
  const ahora = ahoraEnLaPlata();
  const estado = estadoAhora(card.businessHours, ahora);
  const promesa = promesaDeTurnos(card.turnos);
  const respuesta = respuestaHorario(estado, card.businessHours, ahora);
  const direccion = lineaDireccion(card);
  const distancia = lineaDistancia(card);
  const rating = lineaRating(card);
  const chips = chipsDeServicios(card, serviciosElegidos);
  const inicial = card.name.trim().charAt(0).toUpperCase();
  /**
   * El id de la nota del CTA (el motivo del `disabled` y su descripción
   * accesible).
   *
   * **`useId()` y no el id del local**: la misma card puede estar renderizada
   * más de una vez en el documento (en `/preview/explorer` la misma respuesta
   * se pinta en tres bloques) y un id por tenant se repetía → HTML inválido y
   * `aria-describedby` resolviendo a la primera coincidencia.
   */
  const notaReservaId = useId();

  return (
    <article
      className="tenant-card"
      data-fit={card.fit}
      data-slug={card.slug}
      data-destacada={destacada ? 'si' : undefined}
      data-enfocada={enfocada ? 'si' : undefined}
      data-testid="tenant-card"
    >
      <div className="tenant-card__foto">
        {card.coverImageUrl !== undefined ? (
          <Image
            className="tenant-card__imagen"
            src={card.coverImageUrl}
            alt=""
            fill
            sizes="(max-width: 767px) 112px, 176px"
          />
        ) : (
          <span className="tenant-card__inicial">{inicial}</span>
        )}

        {/* Los dos velos: sin ellos, lo que vive sobre la foto no se lee
            sobre cualquier imagen. Arriba para el glifo y la cinta; abajo
            para el rating. */}
        <span className="tenant-card__velo tenant-card__velo--arriba" aria-hidden="true" />
        <span className="tenant-card__velo tenant-card__velo--abajo" aria-hidden="true" />

        <div className="tenant-card__superior">
          {/* El encaje y, al lado, la palabra de la Recomendada. */}
          <span className="tenant-card__glifo">
            <GlifoEncaje fit={card.fit} destacada={destacada} variante={varianteGlifo} />
            {destacada && <span className="tenant-card__recomendada">Recomendada</span>}
          </span>
        </div>

        <div className="tenant-card__pie">
          <span className="tenant-card__rating">
            {card.rating !== undefined && <StarIcon size={13} />}
            {rating}
          </span>
          {distancia !== undefined && <span className="tenant-card__distancia">{distancia}</span>}
        </div>
      </div>

      {/* La cinta: el favorito. Va al nivel de la card (no de la foto) porque
          sobresale por fuera del borde, como una cinta pegada sobre el papel. */}
      <Tooltip
        label={favorita ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        placement="top"
        arrow
        className="cinta-slot tooltip--solo-hover"
      >
        <CintaFavorito
          guardada={favorita}
          nombre={card.name}
          onToggle={() => onFavorito?.(card)}
        />
      </Tooltip>

      <div className="tenant-card__cuerpo">
        {/* El renglón del título: nombre primero, dirección al lado (decisión
            2026-10-23); si la dirección no entra, cae a renglón propio. */}
        <TituloDelLocal nombre={card.name} direccion={direccion} distancia={distancia} />

        {/* La chapa va SOLA en su renglón (decisión 2026-10-23): ya no
            compite con el nombre ni con la dirección. */}
        <div className="tenant-card__fila tenant-card__fila--estado">
          <EstadoPromesa estado={estado} promesa={promesa} respuesta={respuesta} />
        </div>

        {chips.length > 0 && <ChipsServicios chips={chips} />}

        <div className="tenant-card__fila tenant-card__fila--accion">
          {card.precio !== undefined && (
            <span className="tenant-card__precio">
              <span className="tenant-card__precio-desde">Desde</span>{' '}
              {formatoPrecioCard(card.precio)}
            </span>
          )}
          {/* El motivo, a la vista y pegado al CTA (decisión D-3, 2026-11-16):
              un `disabled` sin motivo deja al usuario adivinando. Es también la
              descripción accesible del botón (`aria-describedby`), porque en un
              control deshabilitado el `title` no aparece (no recibe el hover). */}
          <span id={notaReservaId} className="text-caption tenant-card__nota-reserva">
            La reserva se habilita cuando el local esté conectado
          </span>
          <Button
            variant="outlined"
            color="inherit"
            size="medium"
            disabled
            aria-describedby={notaReservaId}
          >
            Reservar
          </Button>
        </div>
      </div>
    </article>
  );
}
