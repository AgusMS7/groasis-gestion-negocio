'use client';

/**
 * Groasis — Slider simple horizontal (port de `pages/inputs/slider.html` de
 * showcase-port, demo 412-volume-slider).
 *
 * Estructura del port intacta (`slider slider--orientation-horizontal
 * slider--size-small slider--color-primary` > rail/track + thumb con
 * `role="slider"` y value-label `auto`). Comportamiento del port
 * (`js/slider.js`, camino de UN valor) replicado en React:
 *  - pointerdown en el thumb → drag con offset de agarre (sin salto);
 *  - pointerdown en rail/track → salto directo + drag continuo;
 *  - teclado: flechas ± step (Shift ×10), Home/End;
 *  - value-label `auto`: visible con foco o durante el drag.
 * Piel Groasis en `port.css` (track/thumb salvia).
 *
 * `RangeSlider` porta el camino de DOS valores (demo 419-range-slider): el
 * track va de value[0] a value[1], el clic en rail mueve el thumb más
 * cercano y los thumbs no se cruzan (clamp); teclado por thumb (Home/End
 * acotados al otro thumb, como el port).
 */

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface SliderProps {
  id?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  /** Texto del value-label y del aria (p.ej. `Hasta 5 km`). */
  format?: (value: number) => string;
  ariaLabel: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}

function roundToStep(value: number, min: number, step: number): number {
  const steps = Math.round((value - min) / step);
  return Math.round((min + steps * step) * 1e8) / 1e8;
}

export function Slider({
  id,
  min,
  max,
  step = 1,
  value,
  onChange,
  format,
  ariaLabel,
}: SliderProps): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{ startPct: number; startValue: number; snap: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);

  const pct = ((clamp(value, min, max) - min) / (max - min)) * 100;
  const label = format !== undefined ? format(clamp(value, min, max)) : String(clamp(value, min, max));

  const roundValue = (v: number): number => clamp(roundToStep(v, min, step), min, max);

  const pctFromClientX = (clientX: number): number => {
    const root = rootRef.current;
    if (root === null) return 0;
    const rect = root.getBoundingClientRect();
    if (rect.width === 0) return 0;
    return clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
  };

  const commit = (v: number): void => {
    const next = roundValue(v);
    if (next !== value) onChange(next);
  };

  return (
    <div
      ref={rootRef}
      id={id}
      className={cn(
        'slider',
        'slider--orientation-horizontal',
        'slider--size-small',
        'slider--color-primary',
        dragging && 'is-dragging',
      )}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const target = e.target as HTMLElement;
        const onThumb = typeof target.closest === 'function' && target.closest('.slider__thumb') !== null;
        if (onThumb) {
          // Agarre sin salto: el delta se mide desde el punto de agarre.
          dragRef.current = { startPct: pctFromClientX(e.clientX), startValue: value, snap: false };
        } else {
          // Rail/track: salto directo al valor del puntero + drag continuo.
          const jumped = min + (pctFromClientX(e.clientX) / 100) * (max - min);
          commit(jumped);
          dragRef.current = { startPct: pctFromClientX(e.clientX), startValue: roundValue(jumped), snap: true };
        }
        setDragging(true);
        thumbRef.current?.focus({ preventScroll: true });
        const move = (ev: PointerEvent): void => {
          const drag = dragRef.current;
          if (drag === null) return;
          const p = (() => {
            const root = rootRef.current;
            if (root === null) return 0;
            const rect = root.getBoundingClientRect();
            if (rect.width === 0) return 0;
            return clamp(((ev.clientX - rect.left) / rect.width) * 100, 0, 100);
          })();
          if (drag.snap) {
            commit(min + (p / 100) * (max - min));
          } else {
            commit(drag.startValue + ((p - drag.startPct) / 100) * (max - min));
          }
        };
        const up = (): void => {
          dragRef.current = null;
          setDragging(false);
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      }}
    >
      <span className="slider__rail" aria-hidden="true" />
      <span className="slider__track" aria-hidden="true" style={{ left: 0, width: `${pct}%` }} />
      <span
        ref={thumbRef}
        className="slider__thumb"
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Math.round(clamp(value, min, max))}
        aria-valuetext={label}
        style={{ left: `${pct}%` }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          const big = e.shiftKey ? step * 10 : step;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            commit(value - big);
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            commit(value + big);
          } else if (e.key === 'Home') {
            e.preventDefault();
            commit(min);
          } else if (e.key === 'End') {
            e.preventDefault();
            commit(max);
          }
        }}
      >
        <span className={cn('slider__value-label', (focused || dragging) && 'is-open')}>{label}</span>
      </span>
    </div>
  );
}

export interface RangeSliderProps {
  id?: string;
  min: number;
  max: number;
  step?: number;
  /** [desde, hasta]; iguales = valor puntual. */
  value: readonly [number, number];
  onChange: (value: [number, number]) => void;
  /** Texto por thumb (p.ej. `14h`). */
  format?: (value: number) => string;
  /**
   * Texto por thumb cuando el estado **no** se deduce de la posición (decisión
   * del usuario 2026-10-08): el thumb del `hasta` en `8` está en el extremo del
   * riel, igual que el máximo real (50 km), así que `format` no los distingue —
   * sin esto el value-label decía `50 km` estando en `8`. Cuando viene, manda
   * sobre `format`.
   */
  labels?: readonly [string, string];
  ariaLabel: string;
  /**
   * El arrastre se pasó de un extremo (decisión del usuario 2026-10-08): es el
   * **paso final** al estado sin límite. El extremo del riel es el **máximo
   * real** —50 km, $100.000— y recién pasándose de ese extremo se llega al `∞`,
   * que antes no tenía paso: el valor se saltaba del 49 al `∞` y 50 no
   * aparecía nunca. Recibe el lado que se pasó (0 = izquierda, 1 = derecha).
   */
  onMasAlla?: (side: 0 | 1) => void;
  /**
   * Desactivada: sin arrastre, sin click en el riel y los thumbs fuera del
   * recorrido de teclado (`aria-disabled`, no `disabled`, porque el thumb es un
   * `span` y no un control nativo). La usa el renglón de distancia del panel,
   * que no tiene sentido sin un centro del que medir.
   */
  disabled?: boolean;
}

export function RangeSlider({
  id,
  min,
  max,
  step = 1,
  value,
  onChange,
  format,
  labels,
  ariaLabel,
  onMasAlla,
  disabled = false,
}: RangeSliderProps): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<Array<HTMLSpanElement | null>>([null, null]);
  const dragRef = useRef<{ thumb: number; startPct: number; startValue: number; snap: boolean } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);

  const roundValue = (v: number): number => clamp(roundToStep(v, min, step), min, max);

  /** Los thumbs no se cruzan: lo = min..hi, hi = lo..max (como el port). */
  // **Un step de diferencia siempre** (decisión del usuario 2026-10-08). Con
  // el tope igual (`clamp(…, min, value[1])`) los dos thumbs podían quedar
  // superpuestos en el mismo punto y no había forma de separarlos: el del
  // `hasta` topaba en `value[1] - step < value[0]`, o sea, nunca podía pasar.
  // El tope de cada uno baja/​sube un step; si el dominio entero no entra en
  // un step, cae al extremo del dominio (no hay dónde separarlos).
  const topeBajo = Math.max(min, value[1] - step);
  const topeAlto = Math.min(max, value[0] + step);

  const commit = (idx: 0 | 1, v: number): void => {
    if (disabled === true) return;
    const next =
      idx === 0
        ? clamp(roundValue(v), min, topeBajo)
        : clamp(roundValue(v), topeAlto, max);
    if (next !== value[idx]) onChange(idx === 0 ? [next, value[1]] : [value[0], next]);
  };

  const pctFromClientX = (clientX: number): number => {
    const root = rootRef.current;
    if (root === null) return 0;
    const rect = root.getBoundingClientRect();
    if (rect.width === 0) return 0;
    return clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
  };

  /** Igual, pero **sin recortar**: para saber si el arrastre se pasó del
   *  extremo, que es el paso final al estado sin límite. */
  const pctSinRecortar = (clientX: number): number => {
    const root = rootRef.current;
    if (root === null) return 0;
    const rect = root.getBoundingClientRect();
    if (rect.width === 0) return 0;
    return ((clientX - rect.left) / rect.width) * 100;
  };

  const p0 = ((clamp(value[0], min, max) - min) / (max - min)) * 100;
  const p1 = ((clamp(value[1], min, max) - min) / (max - min)) * 100;

  const renderThumb = (idx: 0 | 1): React.JSX.Element => {
    const v = value[idx];
    const pct = idx === 0 ? p0 : p1;
    const label = labels?.[idx] ?? (format !== undefined ? format(clamp(v, min, max)) : String(clamp(v, min, max)));
    return (
      <span
        ref={(node) => {
          thumbRefs.current[idx] = node;
        }}
        className="slider__thumb"
        role="slider"
        tabIndex={disabled === true ? -1 : 0}
        aria-disabled={disabled === true || undefined}
        aria-label={`${ariaLabel} ${idx === 0 ? 'desde' : 'hasta'}`}
        aria-valuemin={idx === 0 ? min : topeAlto}
        aria-valuemax={idx === 0 ? topeBajo : max}
        aria-valuenow={Math.round(clamp(v, min, max))}
        aria-valuetext={label}
        style={{ left: `${pct}%` }}
        onFocus={() => setFocused(idx)}
        onBlur={() => setFocused(null)}
        onKeyDown={(e) => {
          if (disabled === true) return;
          const big = e.shiftKey ? step * 10 : step;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            commit(idx, v - big);
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            commit(idx, v + big);
          } else if (e.key === 'Home') {
            e.preventDefault();
            commit(idx, idx === 1 ? value[0] : min);
          } else if (e.key === 'End') {
            e.preventDefault();
            commit(idx, idx === 0 ? topeBajo : max);
          }
        }}
      >
        <span className={cn('slider__value-label', (focused === idx || dragging === idx) && 'is-open')}>
          {label}
        </span>
      </span>
    );
  };

  return (
    <div
      ref={rootRef}
      id={id}
      className={cn(
        'slider',
        'slider--orientation-horizontal',
        'slider--size-small',
        'slider--color-primary',
        dragging !== null && 'is-dragging',
        disabled === true && 'is-disabled',
      )}
      aria-disabled={disabled === true || undefined}
      onPointerDown={(e) => {
        if (disabled === true) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const target = e.target as HTMLElement;
        const thumbEl = typeof target.closest === 'function' ? target.closest('.slider__thumb') : null;
        let idx: 0 | 1;
        if (thumbEl !== null) {
          idx = thumbRefs.current[0] !== null && thumbEl === thumbRefs.current[0] ? 0 : 1;
          const pct = pctFromClientX(e.clientX);
          dragRef.current = { thumb: idx, startPct: pct, startValue: value[idx], snap: false };
        } else {
          // Rail/track: salto directo con el thumb más cercano (como el port).
          const raw = min + (pctFromClientX(e.clientX) / 100) * (max - min);
          idx = Math.abs(raw - value[0]) < Math.abs(raw - value[1]) ? 0 : 1;
          commit(idx, raw);
          dragRef.current = { thumb: idx, startPct: pctFromClientX(e.clientX), startValue: value[idx], snap: true };
        }
        setDragging(idx);
        thumbRefs.current[idx]?.focus({ preventScroll: true });
        const move = (ev: PointerEvent): void => {
          const drag = dragRef.current;
          if (drag === null) return;
          // Pasarse del extremo **de ese** lado es el paso final al estado sin
          // límite; pasarse del otro no hace nada (allí el mínimo ya es el 0).
          if (drag.thumb === 1 && onMasAlla !== undefined && pctSinRecortar(ev.clientX) > 100) {
            onMasAlla(1);
            return;
          }
          if (drag.thumb === 0 && onMasAlla !== undefined && pctSinRecortar(ev.clientX) < 0) {
            onMasAlla(0);
            return;
          }
          const p = pctFromClientX(ev.clientX);
          if (drag.snap) {
            commit(drag.thumb as 0 | 1, min + (p / 100) * (max - min));
          } else {
            commit(drag.thumb as 0 | 1, drag.startValue + ((p - drag.startPct) / 100) * (max - min));
          }
        };
        const up = (): void => {
          dragRef.current = null;
          setDragging(null);
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      }}
    >
      <span className="slider__rail" aria-hidden="true" />
      <span className="slider__track" aria-hidden="true" style={{ left: `${p0}%`, width: `${p1 - p0}%` }} />
      {renderThumb(0)}
      {renderThumb(1)}
    </div>
  );
}
