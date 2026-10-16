'use client';

/**
 * Groasis — Botón sort de la barra rápida (extraído de `SiteHeader.tsx`).
 *
 * Es el control accesible por teclado que despliega el panel (el fondo de la
 * pestaña es superficie, no control: no abre nada). El ícono rota 180° con
 * transición de feedback.
 * Comportamiento intacto: solo cambió el hogar.
 */

import type { RefObject } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { ICON_SORT_D } from './header-icons';

interface SortToggleProps {
  expanded: boolean;
  /** Sin gesto suave (touch/reduced-motion): la rotación va sin transición. */
  smooth: boolean;
  onToggle: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

export function SortToggle({ expanded, smooth, onToggle, buttonRef }: SortToggleProps): React.JSX.Element {
  return (
    <IconButton
      ref={buttonRef}
      /* El ícono y la silueta se mueven con `expanded`, NO con
         `panelOpen`. `panelOpen` es "¿está montado el panel?", y al
         cerrar sigue en `true` los 300ms que dura el pliegue: el
         ícono recién rotaba cuando el accordion ya había terminado,
         que es justo la espera que reportó el usuario. `expanded`
         significa "¿desplegado?" y cambia en el primer frame del clic
         en las DOS direcciones. Además deja el ícono y la silueta
         diciendo lo mismo en el mismo instante —antes la forma ya se
         estaba plegando y el ícono seguía apuntando hacia arriba—.
         El montaje del panel sigue usando `panelOpen`: eso sí es
         "¿montado?". */
      label={expanded ? 'Ocultar filtros' : 'Mostrar filtros'}
      aria-expanded={expanded}
      aria-controls="filter-panel"
      size="small"
      onClick={onToggle}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        aria-hidden="true"
        focusable="false"
        style={{
          transform: expanded ? 'rotate(180deg)' : undefined,
          // Curva y duración de FEEDBACK, no de contenedor: la rotación
          // reacciona al primer frame. Con `ease-in-out` el primer frame
          // era imperceptible y se leía como que el botón esperaba al
          // panel. `DESIGN.md` §11.
          transition: smooth ? 'transform var(--feedback-dur) var(--ease-feedback)' : undefined,
        }}
      >
        <path fill="currentColor" fillRule="evenodd" d={ICON_SORT_D} />
      </svg>
    </IconButton>
  );
}
