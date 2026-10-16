'use client';

/**
 * Groasis — Campo Cuándo de la Hero (extraído de `Hero.tsx`).
 *
 * Desplegable con dos ButtonGroups (Día | Horario); una opción por grupo y
 * la selección se acumula en chips (calendario / reloj). Tocá de nuevo la
 * opción para quitar el filtro (`setDia`/`setFranja` alternan). El campo usa
 * el patrón del Autocomplete (popper + Grow).
 *
 * Cuándo: presets que escriben rangos (`setDia`/`setFranja` alternan al
 * recibir el preset vigente). El rango fino se edita en el panel; acá el
 * chip muestra la etiqueta derivada (`Hoy` o `jue 24 → sáb 26`).
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useRef, useState } from 'react';
import {
  DAY_PRESETS,
  SLOT_PRESETS,
  matchDiaPreset,
  matchSlotPreset,
  type DayPreset,
  type SlotPreset,
} from '@/lib/hero-params';
import type { FiltroActivo } from '@/hooks/use-filtros-activos';
import { ButtonGroup, type ButtonGroupOption } from '@/components/ui/ButtonGroup';
import { RippleButton } from '@/components/ui/Ripple';
import { FilterChip } from './FilterChip';
import { POPPER_EXIT_MS } from '@/lib/ui-constants';
import { CalendarIcon, ClockIcon, ICON_POPUP_D, LabelCalendarIcon } from './hero-icons';
import { cn, keepFocusOnMouseDown, scrollPopperIntoView } from '@/lib/utils';

const DAY_GROUP_OPTIONS: ButtonGroupOption<DayPreset>[] = DAY_PRESETS.map(({ value, label }) => ({
  value,
  label,
}));
const SLOT_GROUP_OPTIONS: ButtonGroupOption<SlotPreset>[] = SLOT_PRESETS.map(({ value, label }) => ({
  value,
  label,
}));

interface CuandoFieldProps {
  desde: string | undefined;
  hasta: string | undefined;
  horaDesde: string | undefined;
  horaHasta: string | undefined;
  /** Chips de día y hora de la lista compartida (mismo texto que el header). */
  diaActivo: FiltroActivo | undefined;
  horaActivo: FiltroActivo | undefined;
  setDia: (dia: DayPreset | undefined) => void;
  setFranja: (franja: SlotPreset | undefined) => void;
}

export function CuandoField({
  desde,
  hasta,
  horaDesde,
  horaHasta,
  diaActivo,
  horaActivo,
  setDia,
  setFranja,
}: CuandoFieldProps): React.JSX.Element {
  const [cuandoOpen, setCuandoOpen] = useState(false);
  const [cuandoVisible, setCuandoVisible] = useState(false);
  const [cuandoFocused, setCuandoFocused] = useState(false);
  const cuandoInputRef = useRef<HTMLInputElement | null>(null);
  const cuandoRootRef = useRef<HTMLDivElement | null>(null);
  const cuandoPopperRef = useRef<HTMLDivElement | null>(null);
  const cuandoCloseTimer = useRef<number | null>(null);

  const hasCuando = desde !== undefined || horaDesde !== undefined;

  const openCuando = (): void => {
    // Igual que el Qué: un blur táctil (tap a un botón del panel, que en
    // touch no deja relatedTarget) arranca el fade-out; elegir revive para
    // poder marcar Día + Horario sin reabrir.
    if (cuandoCloseTimer.current !== null) {
      window.clearTimeout(cuandoCloseTimer.current);
      cuandoCloseTimer.current = null;
    }
    if (cuandoOpen) {
      setCuandoVisible(true);
      return;
    }
    setCuandoOpen(true);
    // Grow del port: descubrir → reflow → is-visible (ver Autocomplete).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void cuandoPopperRef.current?.offsetWidth;
        setCuandoVisible(true);
        scrollPopperIntoView(cuandoPopperRef.current);
      });
    });
  };

  const closeCuando = (): void => {
    if (!cuandoOpen) return;
    setCuandoVisible(false);
    // Reinicia la salida (igual que Autocomplete y Dónde).
    if (cuandoCloseTimer.current !== null) {
      window.clearTimeout(cuandoCloseTimer.current);
      cuandoCloseTimer.current = null;
    }
    cuandoCloseTimer.current = window.setTimeout(() => {
      setCuandoOpen(false);
      cuandoCloseTimer.current = null;
    }, POPPER_EXIT_MS);
  };

  const toggleCuando = (): void => {
    if (cuandoOpen) closeCuando();
    else openCuando();
  };

  return (
    <div className="hero-field min-w-0 px-6 py-5">
      <div
        ref={cuandoRootRef}
        className={cn(
          'autocomplete',
          'autocomplete--full-width',
          'autocomplete--multiple',
          'autocomplete--has-popup-icon',
          cuandoOpen && 'is-open',
        )}
      >
        <div
          className={cn(
            'text-field',
            'text-field--outlined',
            'text-field--full-width',
            (cuandoFocused || hasCuando) && 'is-shrink is-filled',
          )}
        >
          <div
            className="text-field__control"
            onPointerDown={(e) => {
              // Abrir al tocar el campo; el cierre es afuera / chevron /
              // Escape. Tocar el campo abierto NO alterna (igual que Qué).
              // Los botones internos (chevron) se ignoran acá. El foco
              // se lleva siempre: tocar un chip también abre.
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              const target = e.target as HTMLElement;
              if (typeof target.closest === 'function' && target.closest('button') !== null) return;
              /* El input es `readOnly` y no es focusable por click: sin
                 esto el navegador **roba el foco** en el padding y en la
                 etiqueta de los chips, el `blur` que dispara el cierre lo
                 deja cerrado 195ms después de abrirse —el mismo bug que
                 en Qué/Dónde (reclamo del usuario 2026-10-08)—. Va
                 después del guard de los botones. */
              if (e.pointerType === 'mouse') e.preventDefault();
              openCuando();
              cuandoInputRef.current?.focus();
            }}
          >
            {diaActivo === undefined ? null : (
              <FilterChip
                icon={<CalendarIcon />}
                label={diaActivo.label}
                quitar="Quitar día seleccionado"
                onClear={diaActivo.clear}
              />
            )}
            {horaActivo === undefined ? null : (
              <FilterChip
                icon={<ClockIcon />}
                label={horaActivo.label}
                quitar="Quitar horario seleccionado"
                onClear={horaActivo.clear}
              />
            )}
            <input
              ref={cuandoInputRef}
              id="hero-cuando-input"
              className={cn('text-field__input', 'autocomplete__input', 'is-visible')}
              type="text"
              readOnly
              autoComplete="off"
              role="combobox"
              aria-label="Elegí día y horario"
              aria-expanded={cuandoOpen}
              aria-controls={cuandoOpen ? 'hero-cuando-panel' : undefined}
              onFocus={() => {
                setCuandoFocused(true);
                // El foco abre (unificado 2026-09-23): Tab o tap al label
                // abren igual que el campo o la flecha. Era lo que hacía
                // a Cuándo sentirse distinto de Dónde.
                openCuando();
              }}
              onBlur={(e) => {
                const next = e.relatedTarget;
                const root = cuandoRootRef.current;
                if (next !== null && root !== null && root.contains(next)) return;
                setCuandoFocused(false);
                closeCuando();
              }}
              onKeyDown={(e) => {
                const key = e.key;
                if (key === 'ArrowDown' || key === 'Enter') {
                  if (!cuandoOpen) {
                    e.preventDefault();
                    openCuando();
                  }
                } else if (key === 'Escape' && cuandoOpen) {
                  e.preventDefault();
                  closeCuando();
                }
              }}
            />
            <span className="autocomplete__end-adornment">
              <RippleButton
                className="autocomplete__indicator autocomplete__popup-indicator"
                aria-label={cuandoOpen ? 'Cerrar selectores' : 'Elegir día y horario'}
                onMouseDown={keepFocusOnMouseDown}
                onClick={() => {
                  toggleCuando();
                  cuandoInputRef.current?.focus();
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  focusable="false"
                  aria-hidden="true"
                  // La flecha sigue a `cuandoVisible`: al cerrar con
                  // click el giro arranca instantáneo, sin esperar
                  // el fade de 195ms que mantiene `cuandoOpen` vivo.
                  className={cn('rotate-icon', cuandoVisible && 'is-open')}
                >
                  <path d={ICON_POPUP_D} />
                </svg>
              </RippleButton>
            </span>
            <fieldset className="text-field__fieldset" aria-hidden="true">
              <legend className="text-field__legend">
                <span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <LabelCalendarIcon />
                    Cuándo
                  </span>
                </span>
              </legend>
            </fieldset>
          </div>
          <label className="text-field__label" htmlFor="hero-cuando-input">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <LabelCalendarIcon />
              Cuándo
            </span>
          </label>
        </div>
        <div
          ref={cuandoPopperRef}
          className={cn('autocomplete__popper', cuandoVisible && 'is-visible')}
          hidden={!cuandoOpen}
          onMouseDown={keepFocusOnMouseDown}
        >
          <div
            className="autocomplete__paper"
            id="hero-cuando-panel"
            role="group"
            aria-label="Opciones de día y horario"
          >
            <div className="px-2 pb-1 pt-2">
              <p className="text-label mb-2">Día</p>
              <ButtonGroup
                options={DAY_GROUP_OPTIONS}
                value={matchDiaPreset(desde, hasta)}
                onChange={(next) => {
                  setDia(next);
                  // Elegir no cierra (permite marcar Día + Horario
                  // seguidos); revive un fade-out arrancado por blur táctil.
                  openCuando();
                }}
                ariaLabel="Elegir día"
                size="small"
              />
              <p className="text-label mb-2 mt-4">Horario</p>
              <ButtonGroup
                options={SLOT_GROUP_OPTIONS}
                value={matchSlotPreset(horaDesde, horaHasta)}
                onChange={(next) => {
                  setFranja(next);
                  openCuando();
                }}
                ariaLabel="Elegir franja horaria"
                size="small"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
