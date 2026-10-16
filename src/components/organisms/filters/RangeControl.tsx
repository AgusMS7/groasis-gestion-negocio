'use client';

/**
 * Groasis — Renglón de rango del panel de filtros (M2): `[spinbox] ── barra ──
 * [spinbox]` más los presets que el panel le pasa como `children`.
 *
 * Vocabulario y reglas en `range-model.ts`; extremos en `Spinbox.tsx`. Acá
 * queda la composición del renglón y una sola regla propia: al tipear, si los
 * extremos se cruzan **gana lo tipeado** (el otro se mueve al mismo valor).
 */

import { RangeSlider } from '@/components/ui/Slider';
import { cn } from '@/lib/utils';

import { compareValues, INFINITO, type RangeControlBar, type RangeValue } from './range-model';
import { Spinbox } from './Spinbox';

export interface RangeControlProps<T extends RangeValue> {
  /** Prefijo de los ids: `${idBase}-desde`, `${idBase}-hasta`. */
  idBase: string;
  /** Nombre accesible base (`${ariaLabel} desde` / `hasta`). */
  ariaLabel: string;
  /** Etiqueta de los extremos de rango (tooltip de cada spinbox). */
  hints: { desde: string; hasta: string };
  /** Nombres de `+`/`−` por extremo. */
  stepLabels: { desde: { plus: string; minus: string }; hasta: { plus: string; minus: string } };
  value: readonly [T | undefined, T | undefined];
  /** Lo que muestra cada extremo en su estado base (`0`, hoy, `∞`). */
  baseText: readonly [string, string];
  format: (value: T) => string;
  /**
   * Los mismos valores **en la unidad del campo**, para el paso de `+`/`−` de
   * cada extremo (`$10.000` y `09:15` no son parseables). `undefined` = estado
   * base. El parser recibe el número en esa misma unidad.
   */
  numeric: readonly [number | undefined, number | undefined];
  parse: (raw: string) => T | null | undefined;
  /** Ver `SpinboxProps.parseStep`: por defecto, `parse`. */
  parseStep?: (raw: string) => T | null | undefined;
  /**
   * Recorte de dominio por extremo. Por defecto no hace nada: los días y las
   * horas pasan tal cual.
   */
  normalize?: (side: 0 | 1, value: T | undefined) => T | undefined;
  onRange: (next: readonly [T | undefined, T | undefined]) => void;
  /** Paso de `+`/`−` (km: 1, precio: 500, hora: 15 min). */
  step: number;
  /** Valor con el que arranca `+` en el inicio vacío, y lo que se muestra ahí. */
  base: number;
  min: number;
  max: number;
  inputMode?: 'numeric' | 'text';
  prefix?: string;
  suffix?: string;
  /** Lo que anuncia el lector en el estado base de cada extremo. */
  baseHints?: readonly [string, string];
  /** Los dos extremos necesitan la caja ancha (116px): ver `SpinboxProps.ancho`. */
  ancho?: boolean;
  /**
   * El renglón entero está desactivado: los dos extremos, la barra y el
   * tooltip (`disabledHint`) que explica por qué.
   */
  disabled?: boolean;
  disabledHint?: string;
  /** La barra del medio (slider doble, o la cinta de días). */
  bar: RangeControlBar<T>;
}

/**
 * Estructura del renglón: `[spinbox] ── barra ── [spinbox]`. Los presets van
 * arriba, en el `children` que el panel le pasa (o no), y acá va la fila del
 * rango.
 */
export function RangeControl<T extends RangeValue>({
  idBase,
  ariaLabel,
  hints,
  stepLabels,
  value,
  baseText,
  numeric,
  format,
  parse,
  parseStep,
  normalize,
  onRange,
  step,
  base,
  min,
  max,
  inputMode,
  prefix,
  suffix,
  baseHints,
  ancho,
  disabled,
  disabledHint,
  bar,
}: RangeControlProps<T>): React.JSX.Element {
  const applyNormalize = (side: 0 | 1, v: T | undefined): T | undefined =>
    normalize === undefined ? v : normalize(side, v);

  /** Pair ya resuelto → emite sólo si cambió algo. */
  const emit = (next: readonly [T | undefined, T | undefined]): void => {
    const out: [T | undefined, T | undefined] = [
      applyNormalize(0, next[0]),
      applyNormalize(1, next[1]),
    ];
    if (out[0] !== value[0] || out[1] !== value[1]) onRange(out);
  };

  /** Un extremo tipeado: resuelve el cruce (gana lo tipeado) y emite. */
  const commit = (side: 0 | 1, raw: T | undefined): void => {
    const next: [T | undefined, T | undefined] = [value[0], value[1]];
    next[side] = raw;
    if (next[0] !== undefined && next[1] !== undefined && compareValues(next[0], next[1]) > 0) {
      if (side === 0) next[1] = next[0];
      else next[0] = next[1];
    }
    emit(next);
  };

  return (
    <div
      className={cn('range-control', disabled === true && 'is-disabled')}
      title={disabled === true ? disabledHint : undefined}
    >
      <Spinbox<T>
        id={`${idBase}-desde`}
        ariaLabel={`${ariaLabel} ${hints.desde.toLowerCase()}`}
        hint={hints.desde}
        disabled={disabled}
        side={0}
        stepLabels={stepLabels.desde}
        text={value[0] === undefined ? baseText[0] : format(value[0])}
        baseHint={baseHints?.[0]}
        current={numeric[0]}
        parse={parse}
        parseStep={parseStep}
        onValue={(v) => commit(0, v)}
        inputMode={inputMode}
        step={step}
        base={base}
        min={min}
        max={max}
        prefix={prefix}
        suffix={suffix}
        ancho={ancho}
      />
      <span className="range-control__bar">
        <RangeSlider
          id={`${idBase}-slider`}
          disabled={disabled}
          min={bar.min}
          max={bar.max}
          step={bar.step ?? 1}
          value={[bar.toBar(0, value[0]), bar.toBar(1, value[1])]}
          /* El estado sin límite **no** se deduce de la posición: el thumb del
             `hasta` en `8` cae en el extremo del riel, igual que 50 km, así que
             `format` diría `50 km` estando sin tope (decisión del usuario
             2026-10-08: el value-label tiene que decirlo). */
          labels={[
            value[0] === undefined ? (bar.sinLimite?.[0] ?? INFINITO) : bar.format(bar.toBar(0, value[0])),
            value[1] === undefined ? (bar.sinLimite?.[1] ?? INFINITO) : bar.format(bar.toBar(1, value[1])),
          ]}
          onChange={([a, b]) => emit([bar.fromBar(0, a), bar.fromBar(1, b)])}
          onMasAlla={
            bar.onMasAlla === undefined
              ? undefined
              : (side) => {
                  // El lado que se pasó va a su estado sin límite; el otro queda.
                  emit([side === 0 ? undefined : value[0], side === 1 ? undefined : value[1]]);
                }
          }
          format={bar.format}
          ariaLabel={bar.ariaLabel}
        />
      </span>
      <Spinbox<T>
        id={`${idBase}-hasta`}
        ariaLabel={`${ariaLabel} ${hints.hasta.toLowerCase()}`}
        hint={hints.hasta}
        disabled={disabled}
        side={1}
        stepLabels={stepLabels.hasta}
        text={value[1] === undefined ? baseText[1] : format(value[1])}
        baseHint={baseHints?.[1]}
        current={numeric[1]}
        parse={parse}
        parseStep={parseStep}
        onValue={(v) => commit(1, v)}
        inputMode={inputMode}
        step={step}
        base={base}
        min={min}
        max={max}
        prefix={prefix}
        suffix={suffix}
        ancho={ancho}
      />
    </div>
  );
}
