'use client';

/**
 * Groasis — Desplegable de localidades del Dónde (extraído de `DondeField.tsx`).
 *
 * Popper con la lista de localidades sugeridas (patrón del Autocomplete del
 * port: `__popper` > `__paper` > `__listbox`/`__no-options`). Sin animación
 * propia: la visibilidad la gobiernan `open` (montado) y `visible`
 * (clase `is-visible` del Grow).
 * Comportamiento intacto: solo cambió el hogar.
 */

import type { RefObject } from 'react';
import { RippleOption } from '@/components/ui/Autocomplete';
import { PinIcon } from './hero-icons';
import { cn, keepFocusOnMouseDown } from '@/lib/utils';

interface DondePopperProps {
  open: boolean;
  visible: boolean;
  highlight: number;
  options: string[];
  popperRef: RefObject<HTMLDivElement | null>;
  onHighlight: (index: number) => void;
  onSelect: (name: string) => void;
}

export function DondePopper({
  open,
  visible,
  highlight,
  options,
  popperRef,
  onHighlight,
  onSelect,
}: DondePopperProps): React.JSX.Element | null {
  if (!open) return null;

  return (
    <div
      ref={popperRef}
      className={cn('autocomplete__popper', visible && 'is-visible')}
      hidden={!open}
      onMouseDown={keepFocusOnMouseDown}
    >
      <div className="autocomplete__paper">
        <ul
          className="autocomplete__listbox"
          id="hero-donde-listbox"
          role="listbox"
          aria-label="Localidades sugeridas"
        >
          {options.map((name, index) => (
            <RippleOption
              key={name}
              id={`hero-donde-option-${index}`}
              role="option"
              aria-selected={false}
              data-index={index}
              className={cn('autocomplete__option', index === highlight && 'is-focused')}
              onMouseMove={() => {
                if (highlight !== index) onHighlight(index);
              }}
              onClick={() => onSelect(name)}
            >
              <span
                style={{
                  display: 'inline-flex',
                  marginRight: 8,
                  color: 'var(--sage-600)',
                }}
              >
                <PinIcon />
              </span>
              <span>{name}</span>
            </RippleOption>
          ))}
        </ul>
        <p className="autocomplete__no-options" hidden={options.length > 0}>
          Sin resultados
        </p>
      </div>
    </div>
  );
}
