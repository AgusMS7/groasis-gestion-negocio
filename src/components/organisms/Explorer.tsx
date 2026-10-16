/**
 * Groasis — Explorer (esqueleto M0).
 *
 * Zona 3 de `screens.md`: mapa (Leaflet+OSM, M4) + cards por secciones
 * (Recomendada / Coincidencias / Parcial / Seguir explorando, M3).
 * M0 es solo esqueleto en blanco: sin mapa, sin cards, sin mocks.
 */

interface ExplorerProps {
  id?: string;
}

export default function Explorer({ id = 'explorer' }: ExplorerProps): React.JSX.Element {
  return (
    <section
      id={id}
      aria-label="Explorar barberías"
      data-testid="zone-explorer"
      style={{
        backgroundColor: 'var(--neutral-0)',
        padding: '48px 24px',
        /* TEMP M2: altura para poder scrollear y probar el morph del header.
           Se reemplaza por mapa + cards reales en M3/M4. */
        minHeight: '220svh',
      }}
    >
      <h2 style={{ margin: 0 }}>Explorer — mapa + cards (esqueleto M0)</h2>
      <p style={{ color: 'var(--neutral-600)', margin: '12px 0 0', fontSize: 14 }}>
        Mapa Leaflet+OSM (M4) + 4 secciones de cards desde mocks (M3). Sin datos todavía.
      </p>
      {/* TEMP M2: marcadores de posición de mapa y cards. */}
      <div
        aria-hidden="true"
        style={{
          marginTop: 24,
          border: '2px dashed var(--neutral-300)',
          borderRadius: 16,
          minHeight: '60svh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--neutral-500)',
          fontSize: 14,
        }}
      >
        Mapa (M4)
      </div>
      <div
        aria-hidden="true"
        style={{
          marginTop: 24,
          border: '2px dashed var(--neutral-300)',
          borderRadius: 16,
          minHeight: '120svh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--neutral-500)',
          fontSize: 14,
        }}
      >
        Cards (M3)
      </div>
    </section>
  );
}
