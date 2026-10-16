'use client';

/**
 * Groasis — Colapso de alto automático (primitiva).
 *
 * Port del `StepContent` colapsable del stepper del port (`.step-collapse` de
 * `css/stepper.css` + el `setCollapse` de `js/stepper.js`): el contenido
 * desplegado mide su alto real y se anima de 0 a ese alto, y al plegarse vuelve
 * a 0 y queda `display: none` (fuera del recorrido del teclado, como en el
 * asset). Primera casa en el producto: el stepper del `AuthModal`. Segunda: la
 * banda del calendario del panel de filtros.
 *
 * El gesto va **inline** (transición + `setTimeout`), no con `motion`: es lo
 * que hace el port y depende de una medición, no de un variant.
 *
 * Dos diferencias, ambas forzadas por React:
 *  - **El primer render no anima.** El port anima en el arranque porque su demo
 *    se carga con la página; acá el contenido aparece dentro de un modal/panel
 *    que ya se está animando, y arrancar a altura completa para plegarlo después
 *    se ve como un fogonazo. El primer `useLayoutEffect` deja el estado final;
 *    de ahí en más cada cambio usa el gesto del asset.
 *  - **`useLayoutEffect`**: medir y dejar `height: 0` tiene que ocurrir antes
 *    del primer paint, que es lo que hace el `void node.offsetHeight` del asset.
 *
 * Con `prefers-reduced-motion` el alto salta. El `transition` inline del asset
 * vencería siempre al CSS, y el resto del producto (`dialog-*`, `site-header`)
 * corta sus transiciones en ese modo.
 */

import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * Duración automática del alto —fórmula de MUI, la del `js/stepper.js` del
 * port copiada tal cual: el gesto escala con la altura que tiene que recorrer,
 * para que un bloque chico no se sienta lento y uno grande no se sienta
 * instantáneo.
 */
function autoHeightDuration(height: number): number {
  if (!height) return 0;
  const constant = height / 36;
  return Math.min(Math.round((4 + 15 * Math.pow(constant, 0.25) + constant / 5) * 10), 3000);
}

/** La curva del collapse del asset (`cubic-bezier(0.4, 0, 0.2, 1)` = easeInOut). */
const COLLAPSE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

interface CollapseProps {
  /** ¿Desplegado? Cerrar y volver a abrir usa el gesto completo del asset. */
  open: boolean;
  children: React.ReactNode;
  /** Clase extra del nodo raíz (piel/variante; la base es `.collapsible`). */
  className?: string;
}

export function Collapse({ open, children, className }: CollapseProps): React.JSX.Element {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const firstRun = useRef(true);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const node = nodeRef.current;
    const inner = innerRef.current;
    if (node === null || inner === null) return;

    if (firstRun.current) {
      firstRun.current = false;
      if (open) {
        node.classList.add('collapsible--open');
        node.style.height = '';
      } else {
        node.style.display = 'none';
      }
      return;
    }

    const transition = (duration: number): string =>
      reduceMotion === true ? 'none' : `height ${duration}ms ${COLLAPSE_EASE}`;
    let timer = 0;

    if (open) {
      node.style.display = '';
      const height = inner.offsetHeight;
      const duration = autoHeightDuration(height);
      node.style.transition = 'none';
      node.style.height = '0px';
      void node.offsetHeight; // reflow: commitea el 0 antes de transicionar
      node.style.transition = transition(duration);
      node.style.height = `${height}px`;
      timer = window.setTimeout(() => {
        node.style.height = '';
        node.classList.add('collapsible--open');
      }, duration);
    } else {
      const current = inner.offsetHeight;
      const duration = autoHeightDuration(current);
      node.classList.remove('collapsible--open');
      node.style.transition = 'none';
      node.style.height = `${current}px`;
      void node.offsetHeight;
      node.style.transition = transition(duration);
      node.style.height = '0px';
      timer = window.setTimeout(() => {
        node.style.display = 'none';
        node.style.height = '';
      }, duration);
    }

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, reduceMotion]);

  return (
    <div ref={nodeRef} className={className === undefined ? 'collapsible' : `collapsible ${className}`}>
      <div ref={innerRef} className="collapsible__inner">
        {children}
      </div>
    </div>
  );
}
