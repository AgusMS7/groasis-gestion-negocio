'use client';

/**
 * Groasis — ButtonGroup (port de `pages/buttons/button-group.html` de
 * showcase-port, demos 224/263–265).
 *
 * Estructura del port intacta (`button-group button-group--soft button-group--
 * color-primary` + hijos `.button--* .button-group__grouped` con clases
 * posicionales first/middle/last + `.button--size-*`), sin JS propio del port
 * (el grupo no agrega comportamiento; el ripple es de cada Button/button-base).
 *
 * El port no tiene estado "seleccionado" en ButtonGroup (es una fila de
 * botones). Para los filtros exclusivos del Cuándo (Día/Franja) se usa la
 * misma convención de skin que el chip filtro (DESIGN §5 active chip):
 *   - opción activa  = `button--contained button--color-primary` (salvia sólida)
 *   - opción inactiva = `button--soft button--color-primary` (salvia suave)
 * con `aria-pressed` como estado accesible.
 */

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRipple } from '@/components/ui/Ripple';

export interface ButtonGroupOption<TValue extends string = string> {
  value: TValue;
  label: string;
}

export interface ButtonGroupProps<TValue extends string = string>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  options: ButtonGroupOption<TValue>[];
  /** Valor activo (selección exclusiva). */
  value?: TValue;
  onChange: (value: TValue) => void;
  ariaLabel: string;
  size?: 'small' | 'medium' | 'large';
  orientation?: 'horizontal' | 'vertical';
}

function positionalClass(index: number, total: number): string {
  if (total === 1 || index === 0) return 'button-group__first-button';
  if (index === total - 1) return 'button-group__last-button';
  return 'button-group__middle-button';
}

function GroupedButton({
  label,
  selected,
  onClick,
  size,
  positional,
  disabled,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  size: 'small' | 'medium' | 'large';
  positional: string;
  disabled?: boolean;
}): React.JSX.Element {
  const ref = useRef<HTMLButtonElement | null>(null);
  useRipple(ref);
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'button',
        'button-base',
        selected ? 'button--contained' : 'button--soft',
        'button--color-primary',
        `button--size-${size}`,
        'button-group__grouped',
        positional,
      )}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

export function ButtonGroup<TValue extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'medium',
  orientation = 'horizontal',
  className,
}: ButtonGroupProps<TValue>): React.JSX.Element {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'button-group',
        'button-group--soft',
        'button-group--color-primary',
        `button-group--${orientation}`,
        className,
      )}
    >
      {options.map((option, index) => (
        <GroupedButton
          key={option.value}
          label={option.label}
          selected={value === option.value}
          onClick={() => onChange(option.value)}
          size={size}
          positional={positionalClass(index, options.length)}
        />
      ))}
    </div>
  );
}