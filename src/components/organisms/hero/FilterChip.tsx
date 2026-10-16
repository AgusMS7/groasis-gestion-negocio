'use client';

/**
 * Groasis — Chip de filtro activo dentro de un campo de la Hero.
 *
 * Extraído de `Hero.tsx` (era el helper `chipDe`): patrón del chip dentro
 * del campo (asset 525 del port) — `autocomplete__tag > __chip > __chip-icon
 * + __chip-label + __chip-delete`. El texto y el tacho salen de la lista
 * compartida `useFiltrosActivos` (misma que la barra rápida del header); acá
 * solo vive el dibujo.
 */

import type { RefObject } from 'react';
import { RippleButton } from '@/components/ui/Ripple';
import { TrashIcon } from '@/components/ui/icons';
import { keepFocusOnMouseDown } from '@/lib/utils';

interface FilterChipProps {
  icon: React.ReactNode;
  label: string;
  /** Nombre accesible del tacho (ej: "Quitar ubicación seleccionada"). */
  quitar: string;
  /** Limpia el filtro (el `clear` del `FiltroActivo`). */
  onClear: () => void;
  /**
   * Input al que vuelve el foco tras borrar. Solo lo pasa el Dónde: sin esto
   * el tacho saca el foco del control y el teclado deja de estar donde
   * estaba. Va en el handler y no en un callback armado en render (leer un
   * ref ahí es error de React).
   */
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function FilterChip({ icon, label, quitar, onClear, inputRef }: FilterChipProps): React.JSX.Element {
  return (
    <span className="autocomplete__tag">
      <span className="autocomplete__chip">
        <span className="autocomplete__chip-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="autocomplete__chip-label">{label}</span>
        <RippleButton
          className="autocomplete__chip-delete"
          aria-label={quitar}
          onMouseDown={keepFocusOnMouseDown}
          onClick={() => {
            onClear();
            inputRef?.current?.focus({ preventScroll: true });
          }}
        >
          <TrashIcon />
        </RippleButton>
      </span>
    </span>
  );
}
