'use client';

/**
 * Groasis — Radio (port de `pages/inputs/radio-button.html` de showcase-port,
 * demos 404-basic + 405-sizes).
 *
 * Estructura del port intacta: el root es un `<span class="radio">` (ButtonBase
 * con `component:'span'`, radio 50%) con el **input nativo** adentro
 * (transparente, `z-index: 1`, cubriendo el root) y los dos iconos del
 * `RadioButtonIcon` —fondo y dot— que se escalan por la clase `is-checked`. El
 * `label` envuelve (`.form-control-label` de 405), así que el texto es el
 * nombre accesible y el clic en él cambia la selección: es lo que hace la
 * plataforma y no un handler nuestro.
 *
 * Por qué el 404 desnudo no sirve solo: un radio sin etiqueta no tiene nombre
 * accesible. Por eso el componente trae el par del asset, no sólo el 404.
 *
 * Lo que decide el estado es React (`checked`/`disabled` → `is-checked`/
 * `is-disabled`); en el port esa sincronización la hace `js/radio.js`. El
 * ripple es el del port (`useRipple` con `center: true` = `data-center-ripple`)
 * y se registra **sin el teclado de ButtonBase**: el `keydown` de `useRipple`
 * hace `preventDefault()` en Space y el `keyup` dispara `click()`, y eso
 * mataría el toggle nativo del radio. Es la misma razón por la que el
 * `radio.js` del port engancha el ripple sin el teclado.
 */

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRipple } from '@/components/ui/Ripple';

export interface RadioProps {
  /** Nombre del grupo: es el input nativo el que garantiza la selección única. */
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  /** Texto visible y nombre accesible (lo aporta el `<label>` que envuelve). */
  label: string;
  size?: 'small' | 'medium';
  disabled?: boolean;
  /** Se aplica al `<label>` (el root del port), no al `span.radio`: el radio
   *  es un control de tamaño fijo y el layout se resuelve en el label. */
  className?: string;
}

export function Radio({
  name,
  value,
  checked,
  onChange,
  label,
  size = 'medium',
  disabled = false,
  className,
}: RadioProps): React.JSX.Element {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  useRipple(rootRef, { center: true, keyboard: false });

  return (
    <label className={cn('form-control-label', disabled === true && 'is-disabled', className)}>
      <span
        ref={rootRef}
        className={cn(
          'radio',
          `radio--size-${size}`,
          'radio--color-primary',
          checked && 'is-checked',
          disabled && 'is-disabled',
        )}
      >
        <input
          className="radio__input"
          type="radio"
          name={name}
          value={value}
          checked={checked}
          disabled={disabled}
          onChange={onChange}
        />
        <span className="radio__icon-wrap">
          {/* Paths verbatim del asset (`radio__icon--unchecked` / `--checked`). */}
          <svg
            className="radio__icon radio__icon--unchecked"
            viewBox="0 0 24 24"
            focusable="false"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M12 2C13.9778 2 15.9112 2.58649 17.5557 3.6853C19.2002 4.78412 20.4819 6.3459 21.2388 8.17317C21.9957 10.0004 22.1937 12.0111 21.8079 13.9509C21.422 15.8907 20.4696 17.6725 19.0711 19.0711C17.6725 20.4696 15.8907 21.422 13.9509 21.8079C12.0111 22.1937 10.0004 21.9957 8.17317 21.2388C6.3459 20.4819 4.78412 19.2002 3.6853 17.5557C2.58649 15.9112 2 13.9778 2 12C2 6.477 6.477 2 12 2ZM12 3.5C9.74566 3.5 7.58365 4.39553 5.98959 5.98959C4.39553 7.58365 3.5 9.74566 3.5 12C3.5 14.2543 4.39553 16.4163 5.98959 18.0104C7.58365 19.6045 9.74566 20.5 12 20.5C14.2543 20.5 16.4163 19.6045 18.0104 18.0104C19.6045 16.4163 20.5 14.2543 20.5 12C20.5 9.74566 19.6045 7.58365 18.0104 5.98959C16.4163 4.39553 14.2543 3.5 12 3.5Z"
            />
          </svg>
          <svg
            className="radio__icon radio__icon--checked"
            viewBox="0 0 24 24"
            focusable="false"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.477 2 12C2 17.523 6.477 22 12 22C17.523 22 22 17.523 22 12C22 6.477 17.523 2 12 2ZM12 8C10.9391 8 9.92172 8.42143 9.17157 9.17157C8.42143 9.92172 8 10.9391 8 12C8 13.0609 8.42143 14.0783 9.17157 14.8284C9.92172 15.5786 10.9391 16 12 16C13.0609 16 14.0783 15.5786 14.8284 14.8284C15.5786 14.0783 16 13.0609 16 12C16 10.9391 15.5786 9.92172 14.8284 9.17157C14.0783 8.42143 13.0609 8 12 8Z"
            />
          </svg>
        </span>
      </span>
      <span className="form-control-label__label">{label}</span>
    </label>
  );
}
