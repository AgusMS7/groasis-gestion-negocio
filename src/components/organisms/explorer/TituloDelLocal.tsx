'use client';

/**
 * Groasis — El renglón del título de la card (nombre + dirección).
 *
 * El nombre y la dirección comparten línea (decisión del usuario, 2026-10-23) y
 * ambos se recortan con ellipsis. Cuando la dirección **no entra** junto al
 * nombre, cae a renglón propio. El corte se **mide** (el mismo patrón que la
 * fila de chips): sin breakpoint — el `@media 648px` que envolvía por regla
 * fija se jubiló con esta decisión.
 *
 * La medición es estable en los dos estados (no oscila): `scrollWidth`
 * devuelve el ancho natural del contenido aunque esté recortado, así que
 * comparo `nombre + gap + dirección` contra el ancho de la fila en crudo,
 * sin importar cómo esté acomodada la línea en ese momento.
 */

import { useLayoutEffect, useRef, useState } from 'react';

interface TituloDelLocalProps {
  nombre: string;
  direccion: string;
  /** La distancia, que en mobile acompaña a la dirección. */
  distancia?: string;
}

export function TituloDelLocal({
  nombre,
  direccion,
  distancia,
}: TituloDelLocalProps): React.JSX.Element {
  const filaRef = useRef<HTMLDivElement | null>(null);
  const [envuelta, setEnvuelta] = useState(false);

  useLayoutEffect(() => {
    const fila = filaRef.current;
    if (fila === null) return;
    const nombreEl = fila.querySelector<HTMLElement>('[data-nombre-titulo]');
    const metaEl = fila.querySelector<HTMLElement>('[data-meta-titulo]');
    if (nombreEl === null || metaEl === null) return;
    const medir = (): void => {
      const usado = nombreEl.scrollWidth + metaEl.scrollWidth + 8; // el gap de la fila
      setEnvuelta(usado > fila.clientWidth + 1);
    };
    medir();
    // El canje de fuente (Inter) cambia los anchos después del primer
    // pintado: el `ready` de `document.fonts` vuelve a medir.
    document.fonts?.ready.then(() => {
      medir();
    });
    const ro = new ResizeObserver(medir);
    ro.observe(fila);
    return () => ro.disconnect();
  }, [nombre, direccion, distancia]);

  return (
    <div
      ref={filaRef}
      className="tenant-card__fila tenant-card__fila--titulo"
      data-envuelta={envuelta ? 'si' : undefined}
    >
      <h3 className="tenant-card__nombre" data-nombre-titulo title={nombre}>
        {nombre}
      </h3>
      <span className="tenant-card__meta-titulo" data-meta-titulo title={direccion}>
        {/* El separador viaja con la dirección: si ella baja, él baja y el
            CSS lo esconde (nada de un `·` viudo al comienzo del renglón). */}
        <span className="tenant-card__meta-sep" aria-hidden="true">
          ·
        </span>
        <span className="tenant-card__direccion">{direccion}</span>
        {/* La distancia en mobile acompaña a la dirección (decisión
            2026-10-22; su lugar definitivo sigue abierto). En desktop la
            muestra la foto, así que acá no se pinta. */}
        {distancia !== undefined && (
          <span className="tenant-card__distancia-cuerpo"> · {distancia}</span>
        )}
      </span>
    </div>
  );
}
