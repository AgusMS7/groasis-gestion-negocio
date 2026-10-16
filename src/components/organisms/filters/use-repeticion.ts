'use client';

/**
 * Groasis — Repetición al mantener apretado (extraída de `Spinbox`,
 * regla 1.4.3).
 *
 * Un paso inmediato lo aplica el que aprieta (con `bump`); acá solo vive la
 * espera larga y los ticks cada vez más cortos hasta el piso. Los números en
 * `range-model.ts`.
 *
 * El `tick` lee el `bump` por ref y el delta también: cerrarse sobre el `bump`
 * del render del `pointerdown` congelaba el valor (medido: mantener `−` en
 * `$100.000` no bajaba de `$99.500`), y guardar el `step` a secas repetía
 * `+step` al mantener `−` (medido: `$100.000` → `$99.500` → `$100.000` → `∞`).
 */

import { useCallback, useEffect, useRef } from 'react';

import { DECAYO, ESPERA_LARGA_MS, RITMO_INICIAL_MS, RITMO_PISO_MS } from './range-model';

export function useRepeticion(bump: (delta: number) => boolean): {
  /** Detiene la repetición (up/cancel/leave/blur/unmount). */
  parar: () => void;
  /** Programa la repetición para `delta` (el primer paso ya se aplicó). */
  programar: (delta: number) => void;
} {
  const timerRef = useRef<number | null>(null);
  /** Ritmo del próximo tick; se acorta en cada paso hasta el piso. */
  const ritmoRef = useRef(RITMO_INICIAL_MS);
  const bumpRef = useRef(bump);
  useEffect(() => {
    bumpRef.current = bump;
  }, [bump]);
  /** Delta con signo de la repetición en curso; lo fija el `pointerdown`. */
  const pasoRef = useRef(1);

  const parar = useCallback((): void => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const programar = useCallback(
    (delta: number): void => {
      const tick = (): void => {
        // Al llegar al tope la repetición se detiene sola: `bump` devuelve que
        // no avanzó y el botón ya quedó deshabilitado.
        if (!bumpRef.current(pasoRef.current)) {
          timerRef.current = null;
          return;
        }
        ritmoRef.current = Math.max(RITMO_PISO_MS, ritmoRef.current * DECAYO);
        timerRef.current = window.setTimeout(tick, ritmoRef.current);
      };
      pasoRef.current = delta;
      ritmoRef.current = RITMO_INICIAL_MS;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = window.setTimeout(tick, RITMO_INICIAL_MS);
      }, ESPERA_LARGA_MS);
    },
    [],
  );

  useEffect(() => parar, [parar]);

  return { parar, programar };
}
