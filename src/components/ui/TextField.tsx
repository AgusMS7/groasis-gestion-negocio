'use client';

/**
 * Groasis — TextField outlined (port de `pages/inputs/text-field.html` de
 * showcase-port, demo 312-search).
 *
 * Estructura del port intacta (`text-field text-field--outlined text-field--
 * full-width` → `__control > __input + __fieldset > __legend`, más `__label`
 * flotante y `__helper`), comportamiento del port `js/text-field.js` §3:
 * la clase `is-filled` (label flotando) se sincroniza con el valor en
 * input/blur y con el `value` controlado externo (URL del Hero).
 * Piel Groasis en `port.css` (borde neutro, focus salvia).
 */

import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Texto corto visible del floating label (ej: "Dónde"). */
  label: string;
  /** Nombre accesible del input (por defecto `label`). */
  ariaLabel?: string;
  /**
   * Icono del floating label (16px): flota junto al texto con la animación
   * del port y se repite invisible en la leyenda para dimensionar la muesca.
   */
  labelIcon?: React.ReactNode;
  helperText?: string;
  error?: boolean;
  id?: string;
  /** Adornment final (end): p.ej. un IconButton de ubicación. */
  endAdornment?: React.ReactNode;
  /** Ref al `<input>` nativo (para foco programático, ej: Dónde del Hero). */
  inputRef?: React.Ref<HTMLInputElement>;
  /**
   * Oculta el label flotante visible (el Hero ya rotula cada campo con su
   * header Qué/Dónde/Cuándo): el input usa `aria-label` y la leyenda del
   * fieldset queda vacía (sin muesca en el borde). Estructura del port intacta.
   */
  hideFloatingLabel?: boolean;
}

export function TextField({
  label,
  ariaLabel,
  labelIcon,
  helperText,
  error = false,
  id,
  endAdornment,
  inputRef,
  hideFloatingLabel = false,
  className,
  value,
  defaultValue,
  onInput,
  onBlur,
  ...props
}: TextFieldProps): React.JSX.Element {
  const controlledValue = typeof value === 'string' || typeof value === 'number' ? String(value) : null;
  const [uncontrolledFilled, setUncontrolledFilled] = useState<boolean>(
    controlledValue !== null
      ? controlledValue !== ''
      : defaultValue !== undefined
        ? String(defaultValue) !== ''
        : false,
  );

  // El Hero es controlado por URL: cuando hay `value`, el label flotante se
  // deriva de él (volver atrás, limpiar filtros, link compartido). Sin esto
  // el label queda superpuesto al texto. Sin `value`, manda el estado interno.
  const filled = controlledValue !== null ? controlledValue !== '' : uncontrolledFilled;

  const sync = (next: string): void => setUncontrolledFilled(next !== '');

  const inputId = id ?? `textfield-${label.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div
      className={cn(
        'text-field',
        'text-field--outlined',
        'text-field--full-width',
        filled && 'is-filled',
        error && 'text-field--error',
        className,
      )}
    >
      <div
        className={cn('text-field__control', endAdornment !== undefined && 'text-field__control--adorned-end')}
      >
        <input
          id={inputId}
          ref={inputRef}
          className="text-field__input"
          // `ariaLabel` manda siempre (es el que describe el campo); `label`
          // es el fallback. Antes, con `hideFloatingLabel` se perdía
          // `ariaLabel` y el input quedaba nombrado sólo con el rótulo corto.
          aria-label={ariaLabel ?? label}
          aria-invalid={error || undefined}
          aria-describedby={helperText !== undefined ? `${inputId}-helper` : undefined}
          value={value}
          defaultValue={defaultValue}
          onInput={(e) => {
            sync((e.target as HTMLInputElement).value);
            onInput?.(e);
          }}
          onBlur={(e) => {
            sync((e.target as HTMLInputElement).value);
            onBlur?.(e);
          }}
          {...props}
        />
        {endAdornment !== undefined ? (
          <span className="text-field__adornment text-field__adornment--end text-field__adornment--tight">
            {endAdornment}
          </span>
        ) : null}
        <fieldset className="text-field__fieldset" aria-hidden="true">
          <legend className="text-field__legend">
            <span>
              {hideFloatingLabel ? (
                ''
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {labelIcon}
                  {label}
                </span>
              )}
            </span>
          </legend>
        </fieldset>
      </div>
      {hideFloatingLabel ? null : (
        <label className="text-field__label" htmlFor={inputId}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {labelIcon}
            {label}
          </span>
        </label>
      )}
      {helperText !== undefined ? (
        <p id={`${inputId}-helper`} className="text-field__helper">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}