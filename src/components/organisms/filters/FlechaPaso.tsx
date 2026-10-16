'use client';

/**
 * Groasis — Flecha de `+`/`−` de un spinbox (extraída de `RangeControl.tsx`,
 * regla 1.4.3).
 *
 * Solo presentación: el botón con su triángulo y los handlers cableados desde
 * el `Spinbox`. El protocolo (qué pasa al apretar, cuándo se repite, cuándo
 * se frena) vive entero en el `Spinbox`: acá no hay ninguna decisión, así el
 * timing se lee en un solo lugar.
 */

import { RippleButton } from '@/components/ui/Ripple';

interface FlechaPasoProps {
  direccion: 'arriba' | 'abajo';
  /** Etiqueta accesible ("Sumar un kilómetro"). */
  etiqueta: string;
  /** La regla del extremo dice que no hay a dónde ir (ver `flechasVivas`). */
  apagada: boolean;
  /** El renglón entero está desactivado. */
  desactivado?: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onPointerLeave: () => void;
  onLostPointerCapture: () => void;
  onBlur: () => void;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function FlechaPaso({
  direccion,
  etiqueta,
  apagada,
  desactivado = false,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  onLostPointerCapture,
  onBlur,
  onClick,
}: FlechaPasoProps): React.JSX.Element {
  return (
    <RippleButton
      className={`spinbox__step spinbox__step--${direccion === 'arriba' ? 'up' : 'down'}`}
      aria-label={etiqueta}
      disabled={desactivado === true || apagada}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerLeave}
      onLostPointerCapture={onLostPointerCapture}
      onBlur={onBlur}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d={direccion === 'arriba' ? 'M12 8.5 5.5 15h13z' : 'M12 15.5 18.5 9h-13z'}
        />
      </svg>
    </RippleButton>
  );
}
