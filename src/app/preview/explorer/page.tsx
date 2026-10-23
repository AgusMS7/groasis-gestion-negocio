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
 * - la card con su composición cerrada (la foto a sangre, 2026-10-22);
 * - la lista con servicios elegidos (los tres estados de los chips se ven);
 * - las minicards (que después consumirá el mapa, en M4);
 * - el esqueleto de carga y el estado vacío.
 */

import Explorer from '@/components/organisms/explorer/Explorer';
import { TenantMinicard } from '@/components/organisms/explorer/TenantMinicard';
import { runMockSearch, serviciosElegidosDe, type MockSearchInput } from '@/lib/mock';
import { aEntradaMock } from '@/lib/mock/search-input';
import { EMPTY_HERO_FILTERS, type HeroFilters } from '@/lib/hero-params';
import { Variantes } from './Variantes';

export const dynamic = 'force-dynamic';

/**
 * Con ubicación (Palermo): sin ella la card no muestra distancia.
 * Servicios [1, 2, 3] (Corte, Barba, Cejas): con ese filtro se ven los TRES
 * estados de los chips (el local 5 no tiene Barba, el 1 no tiene Cejas).
 */
const FILTROS: HeroFilters = {
  ...EMPTY_HERO_FILTERS,
  servicios: [1, 2, 3],
  lat: -34.5883,
  lng: -58.4258,
};

export default function PreviewExplorer(): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();

  const respuesta = runMockSearch(aEntradaMock(FILTROS));

  /** Los servicios elegidos CON su nombre (lo necesita el chip "no lo tiene"). */
  const elegidos = serviciosElegidosDe(FILTROS.servicios);

  // Sin favoritas, con el filtro de sólo favoritas: la lista vacía.
  const vacio = runMockSearch({
    ...aEntradaMock(EMPTY_HERO_FILTERS),
    soloFavoritas: true,
    favorites: new Set<number>(),
  } satisfies MockSearchInput);

  const minicards = [...respuesta.coincidencias, ...respuesta.parciales].slice(0, 3);

  // Las tres primeras de la lista: la Recomendada + un par que muestre los
  // tres estados de los chips (lo tiene todo / le falta uno / no tiene nada).
  // La Recomendada es la primera de Coincidencias: hay que deduplicar.
  const tarjetas = [
    ...(respuesta.recomendada !== undefined ? [respuesta.recomendada] : []),
    ...respuesta.coincidencias,
    ...respuesta.parciales,
  ]
    .filter((card, i, todas) => todas.findIndex((c) => c.tenantId === card.tenantId) === i)
    .slice(0, 3);

  return (
    <main style={{ padding: '32px 24px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 22 }}>Preview del Explorer (M3)</h1>
      <p style={{ color: 'var(--neutral-600)', fontSize: 14 }}>
        Sólo en desarrollo. En producción esta ruta devuelve 404.
      </p>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        La card (foto a sangre)
      </h2>
      <p style={{ color: 'var(--neutral-600)', fontSize: 13, maxWidth: 640 }}>
        Los chips tienen <strong>tres estados</strong>: lleno salvia = lo elegiste y lo tienen ·
        claro sin borde = lo elegiste y <strong>no</strong> lo tienen · con borde = lo tienen pero
        no lo elegiste.
      </p>
      <div style={{ marginTop: 16 }}>
        <Variantes
          tarjetas={tarjetas}
          destacadaId={respuesta.recomendada?.tenantId}
          serviciosElegidos={elegidos}
        />
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 40 }}>
        Lista (servicios elegidos)
      </h2>
      <div style={{ maxWidth: 640 }}>
        <Explorer
          id="preview-lista"
          respuesta={respuesta}
          serviciosElegidos={elegidos}
          local={undefined}
        />
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Minicards (las consumirá el mapa en M4)
      </h2>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {minicards.map((card) => (
          <TenantMinicard key={card.tenantId} card={card} serviciosElegidos={elegidos} />
        ))}
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Esqueleto de carga
      </h2>
      <div style={{ maxWidth: 640 }}>
        <Explorer
          id="preview-carga"
          respuesta={respuesta}
          serviciosElegidos={elegidos}
          cargando
        />
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        Estado vacío
      </h2>
      <div style={{ maxWidth: 640 }}>
        <Explorer id="preview-vacio" respuesta={vacio} serviciosElegidos={[]} />
      </div>
    </main>
  );
}
