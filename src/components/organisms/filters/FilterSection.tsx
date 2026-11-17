'use client';

/**
 * Groasis — Sección del registro del panel de filtros (M2).
 *
 * Cada sección es una **línea de rótulo + controles**. La línea lleva, de
 * izquierda a derecha: el **punto de estado**, el rótulo, la **regla** (el aire
 * que queda), el **valor** de la sección y la escoba. Debajo, los controles al
 * ancho completo de la faceta.
 *
 * Por qué el rótulo va arriba y no en una columna a la izquierda (decisión
 * del usuario 2026-10-07): con una columna de ancho fijo cada sección rotula y
 * controla su propia fila, pero el rótulo largo ("Distancia") y el corto ("Día")
 * empujan los controles a x distintas y el registro deja de leerse como una
 * rejilla. Arriba, todo arranca en la misma x en las tres columnas y los
 * controles se llevan el ancho entero —que es lo que hacía falta para que el
 * slider pase de 129px a ancho completo—.
 *
 * **Sin ícono (decisión del usuario 2026-10-08, después de probar la barra de
 * acento de 3px y después los ícones por sección: ninguno de los dos adornos
 * convence).** El estado lo informa el punto —6px, gris con la sección vacía y
 * salvia con filtro— y el **valor a la derecha** dice *qué* se está filtrando
 * (`Palermo`, `8 – 11 oct`, `$10.000 – $30.000`), que es lo que el ícono no
 * llegaba a decir. La regla es el aire libre entre los dos y hace de separadora
 * contra los controles, así que no hace falta un hairline aparte. El rótulo es
 * el `list-subheader` del catálogo (asset 513): 14px/500 en `neutral-600`.
 *
 * La línea mide lo mismo que un control (`--control-h`), así que el rótulo ocupa
 * el mismo espacio que lo que rotula y la escoba (28px) entra en flujo: con la
 * fila corta anterior tenía que ir `absolute` y se comía clicks del aire.
 *
 * La escoba se oculta —**sin ocupar sitio**— cuando la sección no tiene
 * valor: el estado vacío no ofrece una acción que no hay que hacer y, sobre
 * todo, la línea se estira hasta el borde de la sección (decisión del usuario
 * 2026-10-08). `display: none` además la saca del recorrido de teclado.
 *
 * El rótulo es `<label for>` del control principal de la sección; los controles
 * conservan su `aria-label` (manda ése, con el mismo texto). No es un landmark:
 * el `role="region"` lo tiene el panel y las facetas son cajas de layout.
 */

import { IconButton } from '@/components/ui/IconButton';
import { BroomIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

export interface FilterSectionProps {
  /** id del control principal de la sección (destino del `<label for>`). */
  controlId: string;
  /** Rótulo visible (también base de la aria-label de la escoba). */
  label: string;
  /**
   * ¿La sección tiene valor? Sin valor la escoba queda oculta y el punto gris.
   *
   * **Opcional**: una sección que NO es un filtro (como "Buscar local", que
   * es un localizador) no tiene escoba ni punto de estado: se deja sin valor.
   */
  hasValue?: boolean;
  /** Qué limpia la escoba (sólo se usa si la sección tiene valor). */
  onClear?: () => void;
  /** aria-label de la escoba (default: `Limpiar ` + rótulo en minúscula). */
  clearLabel?: string;
  /**
   * Qué está filtrando la sección, en una línea ("lo que va a la derecha de la
   * regla"). Lo arma el panel con sus propios datos; vacío = la fila queda con
   * el rótulo y la regla solas.
   */
  value?: string;
  /** Acciones extra al lado de la escoba. */
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function FilterSection({
  controlId,
  label,
  hasValue = false,
  onClear,
  clearLabel,
  value,
  actions,
  className,
  children,
}: FilterSectionProps): React.JSX.Element {
  return (
    <div className={cn('filter-section', className)} data-activo={hasValue}>
      <div className="filter-section__head">
        <span className="filter-section__punto" aria-hidden="true" />
        <label className="filter-section__label" htmlFor={controlId}>
          <span className="filter-section__text">{label}</span>
        </label>
        <span className="filter-section__regla" aria-hidden="true" />
        {/*
          `aria-live`: es donde el panel anuncia los cambios de rango (por
          ejemplo al elegir días en el calendario), que antes vivían en un
          `<output>` aparte debajo de los controles.
        */}
        <span className="filter-section__valor" aria-live="polite">
          {value ?? ''}
        </span>
        <div className="filter-section__actions">
          {/*
            Sin filtro, la escoba **no ocupa sitio**: `display: none` y no
            `visibility: hidden`, porque la escoba mide 28px y ese hueco vacío al
            final de la línea dejaba la regla a 36px del borde (decisión del
            usuario 2026-10-08: "que la línea se estire hasta el borde asignado
            a la sección"). Con `display: none` la regla llega al borde; cuando
            aparece un filtro, el valor y la escoba entran y la regla se acorta
            sola —es `flex: 1 1 auto`—, con su `gap` de margen.
          */}
          {hasValue ? (
            <IconButton
              label={clearLabel ?? `Limpiar ${label.toLowerCase()}`}
              size="small"
              onPointerDown={(e) => {
                // El clear no roba el foco al campo que estaba escribiendo
                // (misma razón que la X del Dónde y la del Autocomplete).
                if (e.pointerType === 'mouse') e.preventDefault();
              }}
              onClick={() => onClear?.()}
            >
              <BroomIcon size={18} />
            </IconButton>
          ) : null}
          {actions}
        </div>
      </div>
      <div className="filter-section__body">{children}</div>
    </div>
  );
}
