/**
 * Groasis — Divisor de bloque (M3).
 *
 * Separa los tres niveles de encaje: `Coincidencia total` · `Coincidencia
 * parcial` · `Seguir explorando`. El rótulo va con el **número** al lado (sin
 * frases: el usuario pidió bajar el volumen de texto) y una hairline debajo.
 */

interface FitDividerProps {
  titulo: string;
  /** Cuántas cards tiene el bloque. */
  total: number;
}

export function FitDivider({ titulo, total }: FitDividerProps): React.JSX.Element {
  return (
    <div className="fit-divider">
      <h3 className="fit-divider__titulo">{titulo}</h3>
      <span className="fit-divider__total">{total}</span>
    </div>
  );
}
