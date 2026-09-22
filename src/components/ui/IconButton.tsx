'use client';

/**
 * Groasis — IconButton (port de `pages/buttons/icon-button.html` de
 * showcase-port, demo 131-icon-base-primary).
 *
 * Estructura del port intacta (`icon-button button-base icon-button--color-*`
 * + `data-center-ripple` → ripple CENTRADO, como el asset). El JS del port
 * `icon-button.js` solo anima los demos "With animate" (spring scale) que el
 * producto no usa; el ripple lo aporta button-base (nuestro `useRipple`).
 * Iconos: SVG inline (convención del port: `fill="currentColor"`).
 */

import { forwardRef, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRipple } from '@/components/ui/Ripple';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  color?: 'primary' | 'inherit' | 'default';
  size?: 'small' | 'medium' | 'large';
  /** aria-label obligatorio (icono sin texto). */
  label: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { color = 'primary', size, label, className, children, ...props },
  ref,
) {
  const innerRef = useRef<HTMLButtonElement | null>(null);
  useRipple(ref as React.RefObject<HTMLButtonElement | null> ?? innerRef, { center: true });

  return (
    <button
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref !== null) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }}
      type="button"
      aria-label={label}
      data-center-ripple
      className={cn(
        'icon-button',
        'button-base',
        `icon-button--color-${color}`,
        size !== undefined && `icon-button--size-${size}`,
        props.disabled === true && 'is-disabled',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});