'use client';

import { useEffect, useLayoutEffect } from 'react';

/**
 * Groasis — layout-effect isomorfo (sin warning en SSR, donde no hace nada).
 *
 * Hogar único del patrón `typeof window === 'undefined' ? useEffect :
 * useLayoutEffect`: se repite en cada componente que mide el DOM antes del
 * primer pintado (silueta del header, poppers). Definido una vez acá para
 * que un cambio futuro toque un solo archivo.
 */
export const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;
