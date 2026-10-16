'use client';

/**
 * Groasis — Avatar letra/imagen (port de `pages/data-display/avatar.html` de
 * showcase-port, demo 452-letter-a-name).
 *
 * Estructura del port intacta (`avatar avatar--color-*` + `avatar__img`),
 * comportamiento nulo (presentacional). Piel Groasis en `port.css`
 * (primary = salvia sólida + texto blanco).
 */

import { cn } from '@/lib/utils';

interface AvatarProps {
  /** Letra visible cuando no hay imagen (inicial del nombre). */
  letter: string;
  /** Foto (OAuth). Si falla la carga se muestra la letra. */
  src?: string | null;
  alt?: string;
  size?: 32 | 40;
}

export function Avatar({ letter, src, alt = 'Perfil', size = 32 }: AvatarProps): React.JSX.Element {
  return (
    <span
      className={cn('avatar', 'avatar--color-primary', size === 40 && 'avatar--size-40')}
      role="img"
      aria-label={alt}
    >
      {src !== undefined && src !== null && src !== '' ? (
        // <img> (no next/image): son fotos remotas de OAuth sin loader
        // configurado; el ticket de optimización es posterior a M2.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="avatar__img"
          onError={(e) => {
            // Sin foto válida (URL rota): se cae al inicial sin romper nada.
            (e.currentTarget as HTMLImageElement).remove();
          }}
        />
      ) : null}
      {letter.slice(0, 1).toUpperCase()}
    </span>
  );
}
