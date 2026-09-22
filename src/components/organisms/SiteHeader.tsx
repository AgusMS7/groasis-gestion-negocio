/**
 * Groasis — SiteHeader (esqueleto M0).
 *
 * Zona 2 de `screens.md`: logo | Groasis para tu negocio | perfil/sesión
 * + barra específica colapsable. M0 es solo esqueleto en blanco:
 * sin sesión real (M2), sin pills, sin sticky fino.
 */

interface SiteHeaderProps {
  id?: string;
}

export default function SiteHeader({ id = 'site-header' }: SiteHeaderProps): React.JSX.Element {
  return (
    <header
      id={id}
      aria-label="Encabezado del sitio"
      data-testid="zone-header"
      style={{
        backgroundColor: 'var(--neutral-0)',
        borderBottom: '1px solid var(--neutral-200)',
        padding: '16px 24px',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 16 }}>Header (esqueleto M0)</h2>
      <p style={{ color: 'var(--neutral-600)', margin: '8px 0 0', fontSize: 14 }}>
        Logo | Groasis para tu negocio | perfil/sesión (M2). Barra específica colapsable (M2).
      </p>
    </header>
  );
}
