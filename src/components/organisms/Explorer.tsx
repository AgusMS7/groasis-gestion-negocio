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
      }}
    >
      <h2 style={{ margin: 0 }}>Explorer — mapa + cards (esqueleto M0)</h2>
      <p style={{ color: 'var(--neutral-600)', margin: '12px 0 0', fontSize: 14 }}>
        Mapa Leaflet+OSM (M4) + 4 secciones de cards desde mocks (M3). Sin datos todavía.
      </p>
    </section>
  );
}
