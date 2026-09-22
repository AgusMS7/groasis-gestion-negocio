'use client';

/**
 * Groasis — Chip (port de `pages/data-display/chip.html` de showcase-port).
 *
 * Estructura y comportamiento del port intactos (`chip chip--* chip--color-*
 * chip--clickable button-base`, slot `chip__label`), con la piel Groasis en
 * `port.css`:
 *  - seleccionado = `filled primary` (salvia sólida + texto blanco, DESIGN §5
 *    "active filter chip"), sin seleccionar = `outlined default` (neutro).
 * El chip del port no trae estado "selected" (MUI no lo tiene): el toggle de
 * filtro se expresa con `aria-pressed` + el par filled/outlined (decisión de
 * producto alineada al port, sin inventar clases nuevas).
 */

import { forwardRef, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRipple } from '@/components/ui/Ripple';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** true = chip de filtro activo (filled salvia); false = outlined neutro. */
  selected?: boolean;
  size?: 'small' | 'medium';
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected = false, size = 'medium', className, children, ...props },
  ref,
) {
  const innerRef = useRef<HTMLButtonElement | null>(null);
  useRipple(ref as React.RefObject<HTMLButtonElement | null> ?? innerRef);

  return (
    <button
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref !== null) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }}
      type="button"
      aria-pressed={selected}
      className={cn(
        'chip',
        selected ? 'chip--filled chip--color-primary' : 'chip--outlined chip--color-default',
        'chip--clickable',
        'button-base',
        size !== 'medium' && `chip--size-${size}`,
        props.disabled === true && 'is-disabled',
        className,
      )}
      {...props}
    >
      <span className="chip__label">{children}</span>
    </button>
  );
});