'use client';

/**
 * Groasis — Tooltip (port de `pages/data-display/tooltip.html` del showcase,
 * asset **519-523**: simple, flecha, anchos, transiciones y 12 posiciones).
 *
 * Estructura del asset intacta: wrapper `relative inline-flex` con el trigger
 * adentro y el label de Hermano (`role="tooltip"`), que aparece por
 * `hover`/`focus-within` (el CSS hace el Grow) y se posiciona con las 12
 * clases `tooltip--placement-*`. La piel (fondo, radio, tipografía) sale de los
 * tokens del port resueltos a Salvia en `port.css`.
 *
 * **Táctil.** El `js/tooltip.js` del port resuelve un problema real del
 * navegador: en touch el `:hover` queda pegado (halo + label clavados). Ahí el
 * asset usa `enterTouchDelay: 700` y `leaveTouchDelay: 1500`: press-hold abre,
 * el release lo deja 1500ms y el tap rápido no muestra nada. Acá esa lógica vive
 * en el componente (`is-touch` / `is-touch-open` son las mismas clases del
 * port) y `pointerover` de mouse real suelta el estado, como en el asset.
 *
 * Uso: envuelve el trigger. El label es **decorativo si el trigger ya tiene
 * nombre accesible** (un botón con `aria-label` no necesita que el tooltip lo
 * repita): sirve para explicar abreviaturas, como los extremos de un rango.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/** Defaults del asset (`Tooltip-TdNxTYvJ.js`, `enterTouchDelay`/`leaveTouchDelay`). */
const ENTER_TOUCH_DELAY = 700;
const LEAVE_TOUCH_DELAY = 1500;

export type TooltipPlacement =
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface TooltipProps {
  /** Texto del label. */
  label: string;
  /** Trigger: cualquier cosa enfocable o clickeable. */
  children: React.ReactNode;
  /** Posición del label respecto del trigger (default del asset: `bottom`). */
  placement?: TooltipPlacement;
  /** Flecha del asset (slot `arrow`). */
  arrow?: boolean;
  /** Ancho máximo del label (`width-500` / `width-none` del demo 521). */
  maxWidth?: 500 | 'none';
  className?: string;
}

export function Tooltip({
  label,
  children,
  placement = 'bottom',
  arrow = false,
  maxWidth,
  className,
}: TooltipProps): React.JSX.Element {
  const [isTouch, setIsTouch] = useState(false);
  const [isTouchOpen, setIsTouchOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);

  const clearTimers = useCallback((): void => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  /**
   * Tap en otro lado: libera `.is-touch` (el `:hover` emulado del navegador se
   * mudó al elemento nuevo y el viejo queda con el halo clavado). **Sólo si el
   * toque no cayó adentro** — como en el `js/tooltip.js` del asset: sin el
   * `contains` el tooltip se cerraba en el mismo `touchstart` que lo abría, y
   * el press-hold no llegaba a abrir nunca.
   */
  useEffect(() => {
    const onDocTouchStart = (event: TouchEvent): void => {
      const root = rootRef.current;
      if (root === null) return;
      const target = event.target;
      if (target instanceof Node && root.contains(target)) return;
      setIsTouch(false);
    };
    document.addEventListener('touchstart', onDocTouchStart, { passive: true });
    return () => document.removeEventListener('touchstart', onDocTouchStart);
  }, []);

  const handleTouchStart = useCallback((): void => {
    setIsTouch(true);
    clearTimers();
    setIsTouchOpen(false);
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      setIsTouchOpen(true);
    }, ENTER_TOUCH_DELAY);
  }, [clearTimers]);

  const handleTouchMove = useCallback((): void => {
    // Scrollear cancela: es el gesto de leer, no de ver la etiqueta.
    clearTimers();
    setIsTouchOpen(false);
  }, [clearTimers]);

  const handleTouchEnd = useCallback((): void => {
    clearTimers();
    if (!isTouchOpen) return;
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setIsTouchOpen(false);
    }, LEAVE_TOUCH_DELAY);
  }, [clearTimers, isTouchOpen]);

  const handleTouchCancel = useCallback((): void => {
    clearTimers();
    setIsTouchOpen(false);
    setIsTouch(false);
  }, [clearTimers]);

  // Mouse real sobre algo marcado por touch (híbridos): el `:hover` emulado ya
  // no aplica y hay que devolver el hover real.
  const handlePointerOver = useCallback(
    (event: React.PointerEvent<HTMLSpanElement>): void => {
      if (event.pointerType !== 'mouse') return;
      clearTimers();
      setIsTouch(false);
      setIsTouchOpen(false);
    },
    [clearTimers],
  );

  const classes = [
    'tooltip',
    `tooltip--placement-${placement}`,
    arrow === true ? 'tooltip--arrow' : null,
    isTouch ? 'is-touch' : null,
    isTouchOpen ? 'is-touch-open' : null,
    className,
  ]
    .filter((c): c is string => c !== null && c !== undefined)
    .join(' ');

  return (
    <span
      ref={rootRef}
      className={classes}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      onPointerOver={handlePointerOver}
    >
      {children}
      <span
        className={maxWidth === undefined ? 'tooltip__label' : `tooltip__label tooltip__label--width-${maxWidth}`}
        role="tooltip"
      >
        {label}
        {arrow === true ? <span className="tooltip__arrow" /> : null}
      </span>
    </span>
  );
}
