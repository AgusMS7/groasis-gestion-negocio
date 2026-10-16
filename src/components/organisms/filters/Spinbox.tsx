'use client';

/**
 * Groasis — Extremo de un rango del panel de filtros (M2): los **spinbox**.
 *
 * Vocabulario y reglas en `range-model.ts` (tipos, `∞`, tiempos de repetición,
 * `flechasVivas`, `calcularPaso`); flechas en `FlechaPaso.tsx`. Acá queda el
 * estado de edición, la repetición al mantener y el JSX del campo.
 *
 * **Sin placeholder** (decisión del usuario 2026-10-07): un placeholder
 * desaparece apenas se escribe y además roba ancho; el nombre del extremo vive
 * sólo en el tooltip, y el valor en el `aria-label` del input.
 */

import { useCallback, useState } from 'react';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/utils';

import { FlechaPaso } from './FlechaPaso';
import {
  calcularPaso,
  flechasVivas,
  INFINITO,
  type RangeValue,
  type SpinboxProps,
} from './range-model';
import { useRepeticion } from './use-repeticion';

/**
 * Extremo de un rango: número editable con `+`/`−` al final y el nombre del
 * extremo en tooltip. Mientras se escribe manda lo tipeado (`edit`); al salir
 * del campo el texto vuelve al valor canónico.
 */
export function Spinbox<T extends RangeValue>({
  id,
  ariaLabel,
  hint,
  side,
  text,
  current,
  parse,
  parseStep,
  onValue,
  step,
  base,
  max,
  min,
  inputMode,
  prefix,
  suffix,
  stepLabels,
  baseHint,
  ancho = false,
  estadoBaseInfinito = false,
  finEspejo = false,
  disabled = false,
}: SpinboxProps<T>): React.JSX.Element {
  const [edit, setEdit] = useState<string | null>(null);
  const shown = edit ?? text;
  const invalid = edit !== null && parse(edit) === null;
  /** Sin valor propio: en el extremo de fin el número queda vacío. */
  const vacio = current === undefined;
  const delPaso = parseStep ?? parse;

  /** Un paso de `+`/`−` sobre el valor canónico (máquina en `calcularPaso`). */
  const bump = useCallback(
    (delta: number): boolean => {
      const r = calcularPaso({
        current,
        side,
        delta,
        min,
        max,
        base,
        step,
        estadoBaseInfinito,
        finEspejo,
        resolver: delPaso,
      });
      if (r.avanzo) onValue(r.valor);
      return r.avanzo;
    },
    [base, current, delPaso, estadoBaseInfinito, max, min, onValue, side, step, finEspejo],
  );

  /**
   * Repetición al mantener (tiempos, refs y ticks en `use-repeticion.ts`): el
   * primer paso lo aplica `bump` acá, el resto lo agenda el hook.
   */
  const { parar, programar } = useRepeticion(bump);

  /**
   * Protocolo común de apretar una flecha (las dos difieren solo en el delta,
   * en quién está vivo y en si capturan el puntero —ver cada uso—):
   *
   * El guard tiene que mirar el estado **efectivo**: no alcanza con
   * `disabled` (la prop), porque un `<button disabled>` no recibe
   * `click` pero **sí `pointerdown`** —lo dispara el `<path>` del SVG
   * de la flecha y React lo sintetiza igual—, y `bump` corría
   * igual. Medido: el `−` del hasta del día, con el extremo en `∞`
   * (flecha apagada) saltaba a `06 dic`, y el `+` en el tope hacía lo
   * mismo con el otro lado.
   */
  const alApretar = (
    e: React.PointerEvent<HTMLButtonElement>,
    delta: number,
    vivo: boolean,
    capturar: boolean,
  ): void => {
    if (disabled === true || !vivo) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ver la nota del `+`: pointer capture para que la repetición no se
    // corte al desviar el puntero. Solo la de abajo la usa.
    if (capturar) e.currentTarget.setPointerCapture?.(e.pointerId);
    parar();
    if (!bump(delta)) return;
    programar(delta);
  };

  /**
   * Qué flecha vive (reglas en `flechasVivas`): `+`/`−` de inicio y de fin,
   * con las excepciones del día (base `∞`, fin espejo) y la no-negatividad.
   */
  const { masVivo, menosVivo } = flechasVivas({
    side,
    current,
    min,
    max,
    estadoBaseInfinito,
    finEspejo,
  });

  /**
   * El `∞` **ocupa el lugar del valor**: se ve cuando el extremo está en su
   * estado sin límite, y el input queda vacío detrás. Aparece también en el
   * de inicio del día, cuya base es `∞`. Se oculta mientras se escribe (el
   * `edit` manda) para no tapar el texto que se está tipeando.
   */
  const infinito = vacio && (side === 1 || estadoBaseInfinito === true) && edit === null;

  const cuerpo = (
    <span
      className={cn(
        'spinbox',
        ancho === true && 'spinbox--ancho',
        invalid === true && 'is-invalid',
        vacio && 'is-base',
        disabled === true && 'is-disabled',
      )}
    >
      {/*
        Reparto interior del spinbox, de izquierda a derecha (decisión del
        usuario 2026-10-08): **prefijo · valor · unidad**, con las flechas
        pegadas al borde derecho. El valor va **centrado en horizontal y en
        vertical**; la unidad, a su derecha con el texto alineado a la
        izquierda —o sea, pegada al número—, y centrada en vertical. Antes el
        conjunto no se centraba en ningún eje (`align-items: baseline` dejaba el
        input 8px arriba del centro, medido) y el número iba pegado a la unidad.

          km     `[     12  km | ⌃]`   hora  `[   09:00  hs | ⌃]`
          precio `[ $  10.000  | ⌃ ]`   día   `[   ∞   oct | ⌃]`

        El prefijo (`$`) queda a la izquierda: es un afijo, no un valor, y en
        los cuatro extremos la anatomía es la misma.
      */}
      <span className="spinbox__value">
        {prefix !== undefined ? (
          <span className="spinbox__affix" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        {/*
          El `∞` ocupa el **lugar del valor** y el input queda atrás, invisible
          pero presente: es lo que se enfoca al hacer click y lo que recibe lo
          tipeado (al escribir, `edit` deja de ser `null`, el `∞` se va y el
          input vuelve a su sitio). No se escribe ni se borra —se llega con un
          paso más allá del tope—.

          La **unidad de medida no cambia nunca**: `km`, `$`, `hs` y `oct` están
          siempre, con número y sin número. Por eso el `∞` lleva el cuerpo del
          número y esta tinta —es un valor, no un rótulo—.
        */}
        {infinito === true ? (
          <span className="spinbox__infinito" aria-hidden="true">
            {INFINITO}
          </span>
        ) : null}
        <input
          id={id}
          className={cn('spinbox__input', infinito === true && 'is-detras-del-infinito')}
          type="text"
          role="spinbutton"
          autoComplete="off"
          /* 7 caracteres: alcanza para `100.000` y es el ancho base del input
             (el CSS lo deja encogerse con ellipsis antes de desbordar). */
          size={7}
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={vacio ? (baseHint ?? 'sin límite') : undefined}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          inputMode={inputMode}
          value={shown}
          onFocus={() => {
            // Al enfocar se saca el valor de base para poder escribir de cero: si
            // no, el primer carácter se escribiría después del `0`.
            setEdit('');
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setEdit(raw);
            const parsed = parse(raw);
            if (parsed !== null) onValue(parsed);
          }}
          onBlur={() => {
            parar();
            setEdit(null);
          }}
        />
        {suffix !== undefined ? (
          <span className="spinbox__affix" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
      </span>
      <span className="spinbox__steps">
        <FlechaPaso
          direccion="arriba"
          etiqueta={stepLabels.plus}
          apagada={!masVivo}
          desactivado={disabled}
          onPointerDown={(e) => alApretar(e, step, masVivo, false)}
          onPointerUp={parar}
          onPointerCancel={parar}
          onPointerLeave={parar}
          onLostPointerCapture={parar}
          onBlur={parar}
          onClick={(e) => {
            // El `pointerdown` ya aplicó el paso: sólo cuenta el click que
            // viene del teclado (`Enter`/`Espacio`, `detail === 0`).
            if (e.detail === 0) bump(step);
          }}
        />
        <FlechaPaso
          direccion="abajo"
          etiqueta={stepLabels.minus}
          apagada={!menosVivo}
          desactivado={disabled}
          onPointerDown={(e) => alApretar(e, -step, menosVivo, true)}
          onPointerUp={parar}
          onPointerCancel={parar}
          onPointerLeave={parar}
          onLostPointerCapture={parar}
          onBlur={parar}
          onClick={(e) => {
            if (disabled === true || !menosVivo) return;
            if (e.detail === 0) bump(-step);
          }}
        />
      </span>
    </span>
  );

  return (
    /*
     * Con **flecha**, como el asset 523 del catálogo ("positioned": las 12
     * posiciones con flecha, sobre un botón medio). El port separa la etiqueta
     * del control 12px + 2px de margen; sin la flecha ese hueco queda vacío y
     * se lee como "la etiqueta está lejos" (que era el reclamo). Con la flecha
     * el hueco se ve ocupado por el gesto que lo une.
     */
    <Tooltip label={hint} placement="bottom" arrow>
      {cuerpo}
    </Tooltip>
  );
}
