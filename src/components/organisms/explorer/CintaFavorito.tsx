'use client';

/**
 * Groasis — La cinta del favorito (el marcapáginas de la card).
 *
 * La forma es el asset "folded ribbon to la corner" (Temani Afif,
 * https://css-tip.com/folded-ribbon/): una banda que abraza la esquina de la
 * card, con el pliegue (la punta de arriba y su sombra) y el corte (la muesca
 * del borde inferior). Los valores y la animación están en `port.css`.
 *
 * Es el botón de "guardar en favorita": un `<button>` con `aria-pressed` (el
 * estado es el atributo, no una clase).
 */

import { useEffect, useRef, useState } from 'react';

interface CintaFavoritoProps {
  guardada: boolean;
  nombre: string;
  onToggle?: () => void;
}

export function CintaFavorito({
  guardada,
  nombre,
  onToggle,
}: CintaFavoritoProps): React.JSX.Element {
  /**
   * La caída y el estallido de partículas se disparan con el **clic**, no con
   * el estado: si la card arrancara guardada, al montar no tiene que saltar
   * nada (nadie hizo clic). El pulso lleva la dirección para poder animar la
   * caída y su inversa.
   */
  const [pulso, setPulso] = useState<'sube' | 'baja' | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const alternar = (): void => {
    setPulso(guardada ? 'baja' : 'sube');
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPulso(null), 700);
    onToggle?.();
  };

  return (
    <button
      type="button"
      className="cinta"
      data-guardada={guardada ? 'si' : undefined}
      data-pulso={pulso ?? undefined}
      aria-pressed={guardada}
      aria-label={guardada ? `Quitar ${nombre} de favoritas` : `Agregar ${nombre} a favoritos`}
      onClick={alternar}
    >
      <span className="cinta__forma" aria-hidden="true" />
    </button>
  );
}
