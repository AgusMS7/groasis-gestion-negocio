'use client';

/**
 * Groasis — El corte de una fila de chips que no entra (compartido).
 *
 * Más que recortar es medir: se toma el ancho de la fila y el de cada chip y
 * se corta donde deja de entrar. Sin breakpoint: la medición es la decisión.
 * Si hay chips que quedaron afuera, se reserva el espacio de un chip `+N` y
 * se vuelve a cortar, para que el `+N` no tape a un chip visible.
 *
 * Los usan la fila de servicios de la card grande y la de la minicard
 * (decisión del usuario, 2026-10-23: la minicard muestra, en el mismo orden
 * que la card, sólo los chips que entran, y después `+N`). Cada una pasa su
 * reserva de `+N`: 56px la card, 40px la minicard — su `+N` es más chico, y
 * la reserva generosa le cortaba chips que sí entraban.
 *
 * El ancho de la minicard también lo determina acá (misma decisión): su
 * mínimo tiene que dejar entrar **dos chips y el `+N`** — la fila calcula
 * ese contenido (`anchoContenido`) y la contenedora arranca en su propio
 * mínimo y se ensancha si la fila pide más.
 *
 * El patrón es estable en los dos estados: `offsetWidth` devuelve el ancho
 * mientras estén ocultos por el corte (no como `scrollWidth` de un texto), y
 * el `ResizeObserver` re-mide cuando la caja cambia.
 */

import { useLayoutEffect, useRef, useState } from 'react';

/** El gap de las dos filas que usan el corte (card y minicard). */
const GAP_FILA = 8;

/** El ancho de reserva del chip `+N` de la card grande (`+3` con su padding,
 *  medido con margen). La minicard pasa el suyo: su chip `+N` es más chico. */
const RESERVA_MAS = 56;

/**
 * Genérico en el elemento de la fila: la card grande usa un `div` (su fila
 * vive en un artículo) y la minicard un `span` (dentro de un button el
 * contenido tiene que ser phrasing). Cada caller elige el suyo.
 */
export function useCorteDeFila<T extends HTMLElement = HTMLElement>(
  total: number,
  reservaMas = RESERVA_MAS,
): {
  ref: React.RefObject<T | null>;
  visibles: number;
  /** El contenido mínimo que la fila necesita para garantizar su piso:
   *  los DOS primeros chips (en el orden de la fila) y — si hay más — el
   *  espacio del chip `+N`. La contenedora (card/minicard) suma su padding
   *  y arranca desde su mínimo: la fila puede ENSANCHARLA, nunca encogerla. */
  anchoContenido: number;
} {
  const filaRef = useRef<T | null>(null);
  const anchosRef = useRef<number[]>([]);
  const [visibles, setVisibles] = useState(total);
  const [anchoContenido, setAnchoContenido] = useState(0);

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
          const w = ancho + GAP_FILA;
          if (usado + w + reserva > disponibles && n > 0) break;
          usado += w;
          n += 1;
        }
        return n;
      };
      let n = calcular(0);
      if (n < anchosRef.current.length) n = calcular(reservaMas);
      // El piso de la fila: los dos primeros chips de su orden y, si hay
      // más, el hueco del `+N` (con su gap). Definen el mínimo de la
      // contenedora — son los elementos que SIEMPRE tienen que entrar.
      const enPiso = Math.min(2, anchosRef.current.length);
      let minimo = 0;
      for (let i = 0; i < enPiso; i += 1) {
        minimo += (i > 0 ? GAP_FILA : 0) + anchosRef.current[i];
      }
      if (anchosRef.current.length > enPiso) minimo += GAP_FILA + reservaMas;
      setVisibles(Math.max(1, n));
      setAnchoContenido(minimo);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(fila);
    return () => ro.disconnect();
  }, [total, reservaMas]);

  return { ref: filaRef, visibles, anchoContenido };
}
