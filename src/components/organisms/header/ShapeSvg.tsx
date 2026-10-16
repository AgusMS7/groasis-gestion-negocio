'use client';

/**
 * Groasis — Silueta del header (extraída de `SiteHeader.tsx`).
 *
 * La forma blanca única: pestaña + panel en un solo `<path>`. El `d` del
 * atributo es el estado cerrado (lo pisa `applyShape` antes del primer
 * pintado) y sirve de valor inicial en navegadores sin `d` como propiedad
 * CSS.
 *
 * Su opacidad la escribe el handler de scroll directamente en el DOM (no por
 * `style` de React): antes de esto la forma se veía blanca y vacía sobre la
 * foto del hero, porque sólo se ocultaba el contenido (el texto y el sort
 * vivían en la barra, no en el path). Se escribe a mano y no con
 * `motion.svg` porque `motion` no actualiza el `opacity` de un elemento
 * SVG — queda clavado en el valor inicial.
 * Comportamiento intacto: solo cambió el hogar.
 */

import type { RefObject } from 'react';

interface ShapeSvgProps {
  shapeRef: RefObject<SVGPathElement | null>;
  shapeSvgRef: RefObject<SVGSVGElement | null>;
}

export function ShapeSvg({ shapeRef, shapeSvgRef }: ShapeSvgProps): React.JSX.Element {
  return (
    <svg ref={shapeSvgRef} className="site-header__shape" aria-hidden="true" focusable="false">
      <path ref={shapeRef} d="M 0 0 L 0 0 L 0 0 Z" />
    </svg>
  );
}
