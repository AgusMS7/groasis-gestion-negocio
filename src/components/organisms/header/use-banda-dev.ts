'use client';

/**
 * Groasis — Conmutador de color de la banda del header (sólo desarrollo).
 *
 * `?banda=<clave>` cambia el color y la opacidad de la banda **sobre la app
 * real** (no un mock): el preview de `/preview/header` es una simplificación y
 * las comparaciones hay que hacerlas en el contexto de verdad. En producción la
 * consulta ni se hace.
 *
 * Extraído de `SiteHeader.tsx` (F-23, 2026-11-16) sin cambiar el
 * comportamiento: el header solo llama al hook.
 */

import { useEffect, type RefObject } from 'react';

/**
 * Las variantes. El color va como triplo RGB porque el CSS lo usa en
 * `rgb(var(--banda-rgb) / …)`.
 */
export const BANDAS: Record<string, { rgb: string; a: number; textoClaro: boolean }> = {
  s50: { rgb: '243 246 241', a: 0.8, textoClaro: false },
  s100: { rgb: '228 235 225', a: 0.8, textoClaro: false },
  s200: { rgb: '203 216 198', a: 0.8, textoClaro: false },
  's200-70': { rgb: '203 216 198', a: 0.7, textoClaro: false },
  's200-92': { rgb: '203 216 198', a: 0.92, textoClaro: false },
  blanco: { rgb: '255 255 255', a: 0.8, textoClaro: false },
  oscuro: { rgb: '32 42 30', a: 0.8, textoClaro: true },
};

/**
 * Aplica la variante de `?banda=<clave>` al header, si existe (sólo en
 * desarrollo). Sin la clave o con una clave desconocida no toca nada: la banda
 * queda con lo que diga el CSS.
 */
export function useBandaDev(headerRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const clave = new URLSearchParams(window.location.search).get('banda');
    const op = clave !== null ? BANDAS[clave] : undefined;
    if (op === undefined) return;
    const header = headerRef.current;
    if (header === null) return;
    header.style.setProperty('--banda-rgb', op.rgb);
    header.style.setProperty('--banda-alfa', String(op.a));
    if (op.textoClaro) {
      header.style.setProperty('--banda-texto', '#FFFFFF');
      header.dataset.banda = clave ?? 'oscuro';
    } else {
      header.style.removeProperty('--banda-texto');
      delete header.dataset.banda;
    }
  }, [headerRef]);
}
