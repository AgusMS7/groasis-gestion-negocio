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
 * - **la zona real** (mapa + lista): el componente `ExplorerZone` de verdad,
 *   con el placeholder del mapa — así se ve la proporción entre el mapa y la
 *   columna de las cards, y la barra de resultados con el "Priorizar por"
 *   (decisión 2026-11-13: el mapa se lleva el resto, la columna de las cards
 *   lo que necesita);
 * - la demo del pin: hover en el pin y la minicard surge con el brote (el
 *   efecto elegido, 2026-10-23 — de los tres a prueba quedó uno) y se cierra
 *   con el brote en espejo. `?fija` deja la minicard abierta (para capturar).
 * - el esqueleto de carga y el estado vacío.
 */

import Explorer from '@/components/organisms/explorer/Explorer';
import ExplorerZone from '@/components/organisms/explorer/ExplorerZone';
import { TenantMinicard } from '@/components/organisms/explorer/TenantMinicard';
import { runMockSearch, serviciosElegidosDe, type MockSearchInput } from '@/lib/mock';
import { aEntradaMock } from '@/lib/mock/search-input';
import { EMPTY_HERO_FILTERS, type HeroFilters } from '@/lib/hero-params';
import { Variantes } from './Variantes';
import { PinDemo } from './PinDemo';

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

export default async function PreviewExplorer({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<React.JSX.Element> {
  if (process.env.NODE_ENV === 'production') notFound();

  // `?fija` deja la minicard del demo abierta a fuego — para capturar (el
  // hover no se captura en una screenshot). El brote es el efecto único; no
  // hay selector de variantes.
  const query = await searchParams;
  const fija = query.fija !== undefined;

  /**
   * El estado vacío es **REAL** desde el arreglo de F-07: con filtros en la URL
   * la sección muestra el vacío (el mock no puede cumplir "sólo favoritas" y no
   * hay favoritas), y al tocarlo el botón **`Limpiar filtros` limpia la URL**:
   * la sección pasa a mostrar la lista completa con el localizador intacto.
   * Así el preview prueba el camino de recuperación, no una maqueta.
   *
   * `local` no cuenta como filtro (es un localizador, D-2) y `fija` es del
   * demo del pin.
   */
  const PARAMS_DE_DEMO = new Set(['local', 'fija']);
  const hayFiltrosEnLaUrl = Object.keys(query).some(
    (clave) => !PARAMS_DE_DEMO.has(clave) && query[clave] !== undefined,
  );
  const localEnLaUrl = typeof query.local === 'string' ? query.local : undefined;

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
  // La card de las demos: la primera (la Recomendada del search).
  const demoCard = minicards[0] ?? respuesta.parciales[0] ?? respuesta.explorando[0];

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
    <main style={{ padding: '32px 24px 80px', maxWidth: 1440, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 22 }}>Preview del Explorer (M3)</h1>
      <p style={{ color: 'var(--neutral-600)', fontSize: 14 }}>
        Sólo en desarrollo. En producción esta ruta devuelve 404.
      </p>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 32 }}>
        La zona (mapa + lista)
      </h2>
      <p style={{ color: 'var(--neutral-600)', fontSize: 13, maxWidth: 640 }}>
        El componente real de la zona, con el placeholder del mapa (M4). El mapa se lleva el
        resto del ancho y la columna de las cards lo que necesita (640 + 24 de aire por lado):
        no queda hueco muerto entre el mapa y las cards. Arriba, la barra de resultados: el
        total a la izquierda, el <strong>Priorizar por</strong> a la derecha.
      </p>
      <div style={{ marginTop: 16 }}>
        <ExplorerZone respuesta={respuesta} serviciosElegidos={elegidos} local={undefined} />
      </div>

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
        La minicard en reposo
      </h2>
      <p style={{ color: 'var(--neutral-600)', fontSize: 13, maxWidth: 640 }}>
        La cabeza es la cartela del pin (decisión 2026-10-23): nombre + distancia sobre el verde
        del pin, texto blanco. Debajo centrados: chapa contextual y chips con el corte de la card
        (+N). Y la viñeta (cola), <strong>parte del botón</strong>, que apunta al pin. Sin glifo —
        el glifo es el pin, vive sobre el mapa. Sin favorito — la cinta es el marcador de la card.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {minicards.map((card) => (
          <TenantMinicard key={card.tenantId} card={card} serviciosElegidos={elegidos} />
        ))}
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginTop: 40 }}>
        El pin y el brote (efecto elegido)
      </h2>
      <p style={{ color: 'var(--neutral-600)', fontSize: 13, maxWidth: 640 }}>
        El <strong>glifo es el gatillo</strong> — la caja alrededor no reacciona. Hover en el
        glifo: la minicard nace con el <strong>brote</strong> (escala con sobrepaso, 240ms) y al
        salir vuelve con el cierre en espejo (150ms). El glifo se <strong>levanta</strong> al
        hover (con su sombra) y se <strong>hunde</strong> mientras el botón está apretado (80ms).
        <strong> Click</strong>: el glifo queda clavado — alzado y un poco más grande — y la
        minicard se queda viva aunque el hover salga; <strong>otro click la oculta</strong> —
        aunque el puntero siga sobre el glifo, queda oculta hasta re-entrar. Teclado: Tab al glifo
        y foco; <code style={{ fontFamily: 'var(--font-body)', fontSize: 12 }}>?fija</code> la
        deja abierta para capturar. El glifo es el <strong>forma</strong>, al mismo tamaño que en
        la card.
      </p>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {demoCard !== undefined && (
          <div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 14,
                fontWeight: 700,
                margin: 0,
              }}
            >
              2 · Brote (con su cierre)
            </h3>
            <div style={{ marginTop: 8 }}>
              <PinDemo card={demoCard} serviciosElegidos={elegidos} fija={fija} />
            </div>
            <p style={{ color: 'var(--neutral-600)', fontSize: 12, margin: '8px 0 0', maxWidth: 250 }}>
              abre: escala 0,62 → 1 con sobrepaso (240ms, rebote) · cierra: el brote en espejo
              (150ms, easeIn)
            </p>
          </div>
        )}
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
      <p style={{ color: 'var(--neutral-600)', fontSize: 13, maxWidth: 640 }}>
        Con un filtro en la URL (ej.{' '}
        <code style={{ fontFamily: 'var(--font-body)', fontSize: 12 }}>
          ?servicios=1&amp;local=El+Cuchillo
        </code>
        ) la sección muestra el vacío: el mock no puede cumplir “sólo favoritas” y no hay
        favoritas. <strong>Limpiar filtros</strong> limpia los filtros reales, <strong>deja el
        localizador</strong> <code style={{ fontFamily: 'var(--font-body)', fontSize: 12 }}>local</code>{' '}
        en la URL y la sección pasa a mostrar la lista completa.
      </p>
      <div style={{ maxWidth: 640 }}>
        <Explorer
          id="preview-vacio"
          respuesta={hayFiltrosEnLaUrl ? vacio : respuesta}
          serviciosElegidos={elegidos}
          local={localEnLaUrl}
        />
      </div>
    </main>
  );
}
