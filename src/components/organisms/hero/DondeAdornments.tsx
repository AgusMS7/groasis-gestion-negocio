'use client';

/**
 * Groasis — Adornos del Dónde (extraídos de `DondeField.tsx`): botón GPS
 * (solar:gps-linear) + chevron del desplegable.
 * Comportamiento intacto: solo cambió el hogar.
 */

import { IconButton } from '@/components/ui/IconButton';
import { GpsIcon } from '@/components/ui/icons';
import { ICON_POPUP_D } from './hero-icons';
import { cn, keepFocusOnMouseDown } from '@/lib/utils';

interface DondeAdornmentsProps {
  isLocated: boolean;
  locating: boolean;
  dondeOpen: boolean;
  dondeVisible: boolean;
  onGps: () => void;
  onChevron: () => void;
}

export function DondeAdornments({
  isLocated,
  locating,
  dondeOpen,
  dondeVisible,
  onGps,
  onChevron,
}: DondeAdornmentsProps): React.JSX.Element {
  return (
    <span className="autocomplete__end-adornment">
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <IconButton
          label={isLocated ? 'Quitar mi ubicación' : 'Usar mi ubicación'}
          aria-pressed={isLocated}
          size="small"
          disabled={locating}
          onMouseDown={keepFocusOnMouseDown}
          onClick={onGps}
        >
          <GpsIcon />
        </IconButton>
        <IconButton
          label={dondeOpen ? 'Cerrar sugerencias' : 'Ver localidades'}
          size="small"
          onMouseDown={keepFocusOnMouseDown}
          onClick={onChevron}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            focusable="false"
            // La flecha sigue a `dondeVisible`: al cerrar con
            // click el giro arranca instantáneo, sin esperar
            // el fade de 195ms que mantiene `dondeOpen` vivo.
            className={cn('rotate-icon', dondeVisible && 'is-open')}
          >
            <path fill="currentColor" d={ICON_POPUP_D} />
          </svg>
        </IconButton>
      </span>
    </span>
  );
}
