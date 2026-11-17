'use client';

/**
 * Groasis — La marca del header (isotipo + wordmark, link al inicio).
 *
 * Extraída de `SiteHeader.tsx` (F-23, 2026-11-16) sin cambiar markup ni
 * clases: la piel la pone `.site-header__brand` en `port.css`.
 */

import Link from 'next/link';

export function HeaderBrand(): React.JSX.Element {
  return (
    <Link className="site-header__brand" href="/" aria-label="Groasis, inicio">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/isotipo.svg" alt="" width={28} height={28} aria-hidden="true" />
      <span className="site-header__wordmark">Groasis</span>
    </Link>
  );
}
