/**
 * Groasis — Divisor de bloque (M3).
 *
 * Separa los tres niveles de encaje: `Coincidencia total` · `Coincidencia
 * parcial` · `Seguir explorando`. El rótulo va con el **número** al lado (sin
 * frases: el usuario pidió bajar el volumen de texto) y, a la derecha, la
 * línea que arranca justo después del texto y corre hasta el borde de la
 * columna (decisión del usuario, 2026-11-13: la línea al costado, no debajo).
 *
 * La línea es decorativa: el nombre real de la sección lo dan el `<h3>` y el
 * `aria-label` del `<section>` que la envuelve, así que va con `aria-hidden`.
 */

interface FitDividerProps {
  titulo: string;
  /** Cuántas cards tiene el bloque. */
  total: number;
}

export function FitDivider({ titulo, total }: FitDividerProps): React.JSX.Element {
  return (
    <div className="fit-divider">
      <div className="fit-divider__texto">
        <h3 className="fit-divider__titulo">{titulo}</h3>
        <span className="fit-divider__total">{total}</span>
      </div>
      <span className="fit-divider__line" aria-hidden="true" />
    </div>
  );
}
