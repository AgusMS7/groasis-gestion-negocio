/**
 * Groasis — Glyph del encaje (M3).
 *
 * No lleva check: es un **círculo con distintos niveles de pintado** (lleno /
 * medio / vacío). La forma carga el significado y el color no: la identidad
 * prohíbe comunicar el fit solo por color (`DESIGN.md` §5), y con tres formas
 * que se distinguen de un vistazo la lista se escanea de una.
 *
 * - `full` → círculo lleno · `partial` → círculo medio · `exploring` → en trazo.
 * - El **halo** (anillo) marca la card destacada: el Planner decidió que la
 *   Recomendada lo lleva SIEMPRE, aunque su fit sea parcial.
 *
 * Íconos MDI (Pictogrammers, Apache 2.0, grid 24px).
 */

import { CircleEmptyIcon, CircleFullIcon, CircleHalfIcon } from '@/components/ui/icons';
import type { SearchFit } from '@/lib/validators/search';

/** El fit también se dice con palabras (no solo con la forma). */
const TEXTO_FIT: Record<SearchFit, string> = {
  full: 'Encaja con todo',
  partial: 'Encaja a medias',
  exploring: 'No encaja',
};

interface FitGlyphProps {
  fit: SearchFit;
  /** La card destacada: el glyph lleva el halo. */
  halo?: boolean;
  size?: number;
}

export function FitGlyph({ fit, halo = false, size = 20 }: FitGlyphProps): React.JSX.Element {
  const Icono = fit === 'full' ? CircleFullIcon : fit === 'partial' ? CircleHalfIcon : CircleEmptyIcon;
  return (
    <span className="fit-glyph" data-halo={halo ? 'si' : undefined}>
      <Icono size={size} />
      <span className="sr-only">{TEXTO_FIT[fit]}</span>
    </span>
  );
}
