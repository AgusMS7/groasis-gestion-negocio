import { notFound } from 'next/navigation';

/**
 * Groasis — Ruta de preview del Explorer (`/preview/explorer`).
 *
 * Renderiza los componentes **reales** (no maquetas) contra los locales
 * mockeados, para iterar la card y la minicard de a una en la pantalla
 * (decisión del usuario, 2026-10-20). En **producción devuelve 404**: es una
 * herramienta de trabajo, no una página del producto.
 *
 * Lo que muestra:
 * - la lista con servicios elegidos (los chips apagados se ven);
 * - las minicards (que después consumirá el mapa, en M4);
 * - el esqueleto de carga y el estado vacío.
 */

import Explorer from '@/components/organisms/explorer/Explorer';
import { TenantMinicard } from '@/components/organisms/explorer/TenantMinicard';
import { runMockSearch, type MockSearchInput } from '@/lib/mock';
import { aEntradaMock } from '@/lib/mock/search-input';
import { EMPTY_HERO_FILTERS, type HeroFilters } from '@/lib/hero-params';

export const dynamic = 'force-dynamic';

const FILTROS: HeroFilters = { ...EMPTY_HERO_FILTERS, servicios: [1, 2] };

export default function PreviewExplorer(): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();

  const respuesta = runMockSearch(aEntradaMock(FILTROS));

  // Sin favoritas, con el filtro de sólo favoritas: la lista vacía.
  const vacio = runMockSearch({
    ...aEntradaMock(EMPTY_HERO_FILTERS),
    soloFavoritas: true,
    favorites: new Set<number>(),
  } satisfies MockSearchInput);

  const minicards = [...respuesta.coincidencias, ...respuesta.parciales].slice(0, 3);

  return (
    <main style={{ padding: '32px 24px 80px', maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 22 }}>Preview del Explorer (M3)</h1>
      <p style={{ color: 'var(--neutral-600)', fontSize: 14 }}>
        Sólo en desarrollo. En producción esta ruta devuelve 404.
      </p>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Lista (servicios elegidos)
      </h2>
      <Explorer
        id="preview-lista"
        respuesta={respuesta}
        serviciosElegidos={FILTROS.servicios}
        local={undefined}
      />

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Minicards (las consumirá el mapa en M4)
      </h2>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {minicards.map((card) => (
          <TenantMinicard key={card.tenantId} card={card} serviciosElegidos={FILTROS.servicios} />
        ))}
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Esqueleto de carga
      </h2>
      <Explorer
        id="preview-carga"
        respuesta={respuesta}
        serviciosElegidos={FILTROS.servicios}
        cargando
      />

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Estado vacío
      </h2>
      <Explorer id="preview-vacio" respuesta={vacio} serviciosElegidos={[]} />
    </main>
  );
}
