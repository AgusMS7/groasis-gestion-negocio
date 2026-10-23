'use client';

/**
 * Groasis â€” La card de un local (M3).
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
 * no se inventan links muertos. Los únicos interactivos son el favorito y el
 * CTA de reservar.
 */

import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { Button } from '@/components/ui/button';
import { ServiceIcon } from '@/components/ui/service-icons';
import { StarIcon } from '@/components/ui/icons';
import { Tooltip } from '@/components/ui/Tooltip';
import { GlifoEncaje, type VarianteGlifo } from './GlifoEncaje';
import { CintaFavorito } from './CintaFavorito';
import { EstadoPromesa } from './EstadoPromesa';
import {
  chipsDeServicios,
  estadoAhora,
  formatoPrecioCard,
  lineaDireccion,
  lineaDistancia,
  lineaRating,
  promesaDeTurnos,
  respuestaHorario,
  type ChipServicio,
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
  onReservar?: (card: SearchResultCardDTO) => void;
  onFavorito?: (card: SearchResultCardDTO) => void;
}

/** La clase del chip según su estado (los tres del port, sin inventar uno). */
function claseChip(estado: ChipServicio['estado']): string {
  if (estado === 'elegido') return 'chip--filled chip--color-primary';
  if (estado === 'falta') return 'chip--outlined chip--disabled';
  return 'chip--outlined chip--color-default';
}

/**
 * El renglón del título: el nombre y la dirección comparten línea (decisión
 * del usuario, 2026-10-23) y ambos se recortan con ellipsis. Cuando la
 * dirección **no entra** junto al nombre, cae a renglón propio. El corte se
 * **mide** (el mismo patrón de la fila de chips): sin breakpoint — el
 * `@media 648px` que envolvía por regla fija se jubiló con esta decisión.
 *
 * La medición es estable en los dos estados (no oscila): `scrollWidth`
 * devuelve el ancho natural del contenido aunque esté recortado, así que
 * comparo `nombre + gap + dirección` contra el ancho de la fila en crudo,
 * sin importar cómo esté acomodada la línea en ese momento.
 */
function TituloDelLocal({
  nombre,
  direccion,
  distancia,
}: {
  nombre: string;
  direccion: string;
  distancia?: string;
}): React.JSX.Element {
  const filaRef = useRef<HTMLDivElement | null>(null);
  const [envuelta, setEnvuelta] = useState(false);

  useLayoutEffect(() => {
    const fila = filaRef.current;
    if (fila === null) return;
    const nombreEl = fila.querySelector<HTMLElement>('[data-nombre-titulo]');
    const metaEl = fila.querySelector<HTMLElement>('[data-meta-titulo]');
    if (nombreEl === null || metaEl === null) return;
    const medir = (): void => {
      const usado = nombreEl.scrollWidth + metaEl.scrollWidth + 8; // el gap de la fila
      setEnvuelta(usado > fila.clientWidth + 1);
    };
    medir();
    // El canje de fuente (Inter) cambia los anchos después del primer
    // pintado: el `ready` de `document.fonts` vuelve a medir.
    document.fonts?.ready.then(() => {
      medir();
    });
    const ro = new ResizeObserver(medir);
    ro.observe(fila);
    return () => ro.disconnect();
  }, [nombre, direccion, distancia]);

  return (
    <div
      ref={filaRef}
      className="tenant-card__fila tenant-card__fila--titulo"
      data-envuelta={envuelta ? 'si' : undefined}
    >
      <h3 className="tenant-card__nombre" data-nombre-titulo title={nombre}>
        {nombre}
      </h3>
      <span className="tenant-card__meta-titulo" data-meta-titulo title={direccion}>
        {/* El separador viaja con la dirección: si ella baja, él baja y el
            CSS lo esconde (nada de un `·` viudo al comienzo del renglón). */}
        <span className="tenant-card__meta-sep" aria-hidden="true">
          ·
        </span>
        <span className="tenant-card__direccion">{direccion}</span>
        {/* La distancia en mobile acompaña a la dirección (decisión
            2026-10-22; su lugar definitivo sigue abierto). En desktop la
            muestra la foto, así que acá no se pinta. */}
        {distancia !== undefined && (
          <span className="tenant-card__distancia-cuerpo"> · {distancia}</span>
        )}
      </span>
    </div>
  );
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
  favorita = false,
  varianteGlifo = 'forma',
  onReservar,
  onFavorito,
}: TenantCardProps): React.JSX.Element {
  const estado = estadoAhora(card.businessHours);
  const promesa = promesaDeTurnos(card.turnos);
  const respuesta = respuestaHorario(estado, card.businessHours);
  const direccion = lineaDireccion(card);
  const distancia = lineaDistancia(card);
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
