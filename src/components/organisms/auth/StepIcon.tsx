'use client';

/**
 * Groasis — Icono de paso del stepper del alta (extraído de
 * `RegisterStepper.tsx`, regla 1.4.3).
 *
 * `StepIcon` del port: círculo con el número, o el check del completado
 * (`ui/icons`, verbatim del asset). El `fill="currentColor"` es del
 * asset — el color lo trae `.step-icon`.
 */

import { CheckIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

interface StepIconProps {
  index: number;
  active: boolean;
  completed: boolean;
}

export function StepIcon({ index, active, completed }: StepIconProps): React.JSX.Element {
  if (completed) {
    return <CheckIcon className="step-icon step-icon--completed" />;
  }
  return (
    <svg
      className={cn('step-icon', active && 'step-icon--active')}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="12" />
      <text className="step-icon__text" x="12" y="12" textAnchor="middle" dominantBaseline="central">
        {String(index + 1)}
      </text>
    </svg>
  );
}
