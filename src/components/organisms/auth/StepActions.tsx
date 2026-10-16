'use client';

/**
 * Groasis — Pie del paso del alta (extraído de `RegisterStepper.tsx`, regla
 * 1.4.3).
 *
 * Secundario a la izquierda, CTA a la derecha ocupando el resto. Los dos en
 * `medium`, que es el tamaño de los controles del 698 (`makeButton` del port
 * no pasa `size`). Es presentacional: las etiquetas y los gates los decide el
 * padre. Vive dentro del `<form>` del stepper, así que el CTA sigue siendo
 * `type="submit"` y `Enter` funciona igual.
 */

import { Button } from '@/components/ui/button';

interface StepActionsProps {
  /** "Ya tengo cuenta" en el paso 1, "Atrás" en el resto. */
  backLabel: string;
  backDisabled: boolean;
  onBack: () => void;
  /** "Continuar", el `submitLabel` en el último, o "Creando…" en cargando. */
  submitLabel: string;
  submitDisabled: boolean;
}

export function StepActions({
  backLabel,
  backDisabled,
  onBack,
  submitLabel,
  submitDisabled,
}: StepActionsProps): React.JSX.Element {
  return (
    <div className="step-actions">
      <Button
        type="button"
        variant="text"
        color="primary"
        size="medium"
        className="auth-back"
        disabled={backDisabled}
        onClick={onBack}
      >
        {backLabel}
      </Button>
      <Button
        type="submit"
        variant="contained"
        color="amber"
        size="medium"
        className="auth-cta"
        disabled={submitDisabled}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
