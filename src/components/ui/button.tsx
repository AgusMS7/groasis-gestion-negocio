'use client';

/**
 * Groasis — Button (port de `pages/buttons/contained.html` de showcase-port).
 *
 * Estructura y comportamiento del port intactos (`button.button-base.button--*
 * button--color-*`), con la piel Groasis aplicada en `port.css`:
 *  - contained/primary = salvia (marca), contained/amber = única acción por vista
 *  - soft = secundario salvia, outlined = acción neutra
 *  - Inter 500, sin sombras decorativas, foco visible + ripple del port.
 */

import { forwardRef, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRipple } from '@/components/ui/Ripple';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'contained' | 'outlined' | 'soft' | 'text';
  /** `white`/`black` son las variantes del port para superficies oscuras o
   *  sobre foto (`.button--*-color-white/black`); el resto mapea la paleta. */
  color?: 'primary' | 'amber' | 'inherit' | 'white' | 'black';
  size?: 'small' | 'medium' | 'large' | 'xlarge';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'contained', color = 'primary', size, className, children, ...props },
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
      className={cn(
        'button',
        'button-base',
        `button--${variant}`,
        `button--color-${color}`,
        size !== undefined && `button--size-${size}`,
        props.disabled === true && 'is-disabled',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});