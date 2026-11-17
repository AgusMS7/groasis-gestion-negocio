'use client';

/**
 * Groasis — La pestaña central del header (pills + botón sort).
 *
 * Extraída de `SiteHeader.tsx` (F-23, 2026-11-16) sin cambiar markup, clases ni
 * comportamiento. La caja de afuera (`site-header__quick`) es **superficie, no
 * control**: no abre nada (decisión del usuario 2026-10-05) — sólo el botón
 * sort despliega el panel. Antes la caja tenía un `onClick` que además era un
 * problema de accesibilidad (un `div` clickeable sin rol ni teclado), y
 * `cursor: pointer` prometería una acción que ya no existe.
 */

import type { RefObject } from 'react';
import { motion } from 'motion/react';
import type { FiltroActivo } from '@/hooks/use-filtros-activos';
import { PillsRow } from './PillsRow';
import { SortToggle } from './SortToggle';

interface HeaderQuickProps {
  /** La caja que se mide para dibujar la silueta (la pestaña). */
  quickRef: RefObject<HTMLDivElement | null>;
  /** Progreso del morph 0..1: el reveal de la pestaña. */
  morph: number;
  /** El header está armado (banda sólida): la pestaña existe. */
  solid: boolean;
  /** Los chips de filtros activos (la lista compartida con el hero). */
  activos: FiltroActivo[];
  /** El panel está desplegado (rota el ícono del sort). */
  expanded: boolean;
  /** Desktop sin movimiento reducido: transición suave. */
  smooth: boolean;
  onToggle: () => void;
  /** El botón sort (destino del foco al cerrar el panel). */
  sortRef: RefObject<HTMLButtonElement | null>;
}

export function HeaderQuick({
  quickRef,
  morph,
  solid,
  activos,
  expanded,
  smooth,
  onToggle,
  sortRef,
}: HeaderQuickProps): React.JSX.Element {
  return (
    <div ref={quickRef} className="site-header__quick" aria-hidden={!solid} inert={!solid}>
      {/* El reveal del scroll va en un hijo INTERNO a propósito: la caja de
          afuera es la que se mide para dibujar la silueta, y si llevara el
          transform, `getBoundingClientRect()` devolvería una caja desplazada y
          la forma quedaría 8px desfasada del texto (el `ResizeObserver` no se
          dispara con transforms, así que no se corregía sola). */}
      <motion.div
        className="site-header__quick-inner"
        style={{ opacity: morph, y: (1 - morph) * 8 }}
      >
        <PillsRow activos={activos} />
        <SortToggle expanded={expanded} smooth={smooth} onToggle={onToggle} buttonRef={sortRef} />
      </motion.div>
    </div>
  );
}
