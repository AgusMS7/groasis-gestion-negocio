import { notFound } from 'next/navigation';

/**
 * Groasis — Ruta de preview de la card (`/preview/card`).
 *
 * El board de variantes para elegir el glifo del encaje y la cinta del
 * favorito (decisión del usuario, 2026-10-21). Renderiza los componentes
 * **reales** contra los locales mockeados, sobre fotos reales. En
 * **producción devuelve 404**: es una herramienta de trabajo.
 */

import { runMockSearch, serviciosElegidosDe } from '@/lib/mock';
import { aEntradaMock } from '@/lib/mock/search-input';
import { EMPTY_HERO_FILTERS, type HeroFilters } from '@/lib/hero-params';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import { Board } from './Board';

export const dynamic = 'force-dynamic';

/** Servicios [1, 2, 3]: con este filtro se ven los tres estados de los chips. */
const FILTROS: HeroFilters = {
  ...EMPTY_HERO_FILTERS,
  servicios: [1, 2, 3],
  lat: -34.5883,
  lng: -58.4258,
};

export default function PreviewCard(): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();

  const respuesta = runMockSearch(aEntradaMock(FILTROS));
  const elegidos = serviciosElegidosDe(FILTROS.servicios);

  /* Una card por cada nivel de encaje (lleno · medio · vacío) + la
     Recomendada: así se ven los tres estados del glifo de una vez. */
  const porNivel = (fit: 'full' | 'partial' | 'exploring') =>
    [...respuesta.coincidencias, ...respuesta.parciales, ...respuesta.explorando].find(
      (c) => c.fit === fit,
    );

  const cards = [
    respuesta.recomendada,
    porNivel('full'),
    porNivel('partial'),
    porNivel('exploring'),
  ].filter((c, i, todas): c is SearchResultCardDTO =>
    c !== undefined && todas.findIndex((x) => x?.tenantId === c.tenantId) === i,
  );

  return (
    <main style={{ padding: '32px 24px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 22 }}>Preview de la card</h1>
      <p style={{ color: 'var(--neutral-600)', fontSize: 14 }}>
        Sólo en desarrollo. En producción esta ruta devuelve 404.
      </p>
      <div style={{ marginTop: 24 }}>
        <Board
          cards={cards}
          destacadaId={respuesta.recomendada?.tenantId}
          serviciosElegidos={elegidos}
        />
      </div>
    </main>
  );
}
