/**
 * Groasis — SiteFooter con banda B2B (esqueleto M0).
 *
 * Zona 4 de `screens.md`: banda "Groasis para tu negocio" + footer.
 * M0 es solo esqueleto en blanco: sin contenido B2B final ni responsive fino (M6).
 */

interface SiteFooterProps {
  id?: string;
}

export default function SiteFooter({ id = 'site-footer' }: SiteFooterProps): React.JSX.Element {
  return (
    <footer
      id={id}
      aria-label="Pie del sitio"
      data-testid="zone-footer"
      style={{
        backgroundColor: 'var(--sage-900)',
        color: '#FFFFFF',
        padding: '48px 24px',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 20 }}>Groasis para tu negocio + Footer (esqueleto M0)</h2>
      <p style={{ color: 'var(--sage-200)', margin: '12px 0 0', fontSize: 14 }}>
        Banda B2B + links del footer (M6). Sin contenido final todavía.
      </p>
    </footer>
  );
}
