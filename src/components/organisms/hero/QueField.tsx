'use client';

/**
 * Groasis — Campo Qué de la Hero (extraído de `Hero.tsx`).
 *
 * Múltiple con checkboxes (asset 434 del port) + chips con icono descriptivo
 * por servicio (slot `autocomplete__chip-icon`, patrón del chip 525).
 * El límite de chips visibles es el ancho disponible (decisión del usuario
 * 2026-10-08): no se pasa `limitTags`. Sin escoba (decisión usuario: cada
 * filtro se quita por su chip).
 */

import { mockServices } from '@/lib/mock';
import { Autocomplete, type AutocompleteOption } from '@/components/ui/Autocomplete';
import { ServiceIcon } from '@/components/ui/icons';
import { LabelQueIcon } from './hero-icons';

interface QueFieldProps {
  /** IDs de servicios elegidos (vive en la URL). */
  value: number[];
  onChange: (ids: number[]) => void;
}

export function QueField({ value, onChange }: QueFieldProps): React.JSX.Element {
  const serviceOptions: AutocompleteOption[] = mockServices
    .filter((s) => s.active && s.isBookable)
    .map((s) => ({ id: s.id, name: s.name, icon: <ServiceIcon id={s.id} /> }));

  return (
    <div className="hero-field min-w-0 px-6 py-5">
      <Autocomplete
        id="hero-que"
        label="Qué"
        ariaLabel="Qué servicio necesitás"
        labelIcon={<LabelQueIcon />}
        options={serviceOptions}
        value={value}
        onChange={onChange}
        /* Sin `limitTags`: el límite ahora es **el ancho disponible**, como
           en el panel (decisión del usuario 2026-10-08). Antes mostraba
           2 fijos con un `+N` que dejaba hueco de sobra. */
        hideClear
      />
    </div>
  );
}
