'use client';

/**
 * Groasis — Campo con sugerencias (Buscar local / Dónde del panel de filtros).
 *
 * Extraído de `FilterPanel.tsx` (vivía como función interna, no reutilizable,
 * en `organisms/`; los controles con estado propio van en `ui/`).
 * Comportamiento intacto.
 *
 * Distinto del `Autocomplete` (`ui/Autocomplete.tsx`), no una duplicación:
 * selección única de texto libre con sugerencias por nombre, mientras el
 * Autocomplete es multi-select con checkboxes y chips. Comparte con él el
 * patrón del popper (portal al `body` + `fixed` + Grow con `is-visible` y
 * salida de 195ms). TextField del port sin label flotante (el rótulo es el
 * de la sección) + popper Grow. La X vive en la escoba de la sección; Dónde
 * suma el botón GPS.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LocationStatus } from '@/hooks/use-hero-filters';
import { normalizeLocality } from '@/lib/localities';
import { RippleOption } from '@/components/ui/Autocomplete';
import { TextField } from '@/components/ui/TextField';
import { IconButton } from '@/components/ui/IconButton';
import { GpsIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { POPPER_EXIT_MS } from '@/lib/ui-constants';

export interface GpsControl {
  status: LocationStatus;
  isActive: boolean;
  onToggle: () => void;
}

/**
 * La opción que coincide con lo escrito, comparando sin mayúsculas ni espacios
 * de más. `undefined` = el texto no es una opción real.
 *
 * Con `soloEleccion`, un texto inválido se descarta (correcto), pero un texto
 * que **coincide con una opción** tiene que aplicarse: si no, escribir el
 * nombre completo y dar Enter devolvía el campo al valor anterior sin hacer
 * nada (hallazgo F-22). Es puro para poder probarlo sin DOM.
 */
export function opcionExacta(texto: string, options: readonly string[]): string | undefined {
  const buscado = texto.trim().toLowerCase();
  if (buscado === '') return undefined;
  return options.find((opcion) => opcion.trim().toLowerCase() === buscado);
}

export interface SuggestControlProps {
  id: string;
  label: string;
  ariaLabel: string;
  /**
   * Pista dentro del campo. Sin `label` flotante (el rótulo es el de la
   * sección), el placeholder es lo único que explica qué se escribe: sin él el
   * campo aparece en blanco.
   */
  placeholder: string;
  listLabel: string;
  value: string;
  options: readonly string[];
  maxLength: number;
  onPick: (text: string) => void;
  gps?: GpsControl;
  /**
   * Sólo se acepta una **sugerencia**: al perder el foco, lo que se escribió y
   * no es una opción real se descarta y el campo vuelve a su valor anterior.
   * "Buscar local" elige un local real (decisión del usuario, 2026-10-20);
   * "Mi ubicación" acepta texto libre.
   */
  soloEleccion?: boolean;
}

export function SuggestControl({
  id,
  label,
  ariaLabel,
  placeholder,
  listLabel,
  value,
  options,
  maxLength,
  onPick,
  gps,
  soloEleccion = false,
}: SuggestControlProps): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const popperRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  /** Popper en portal + `fixed` (el mismo motivo que en `Autocomplete`). */
  const [popperBox, setPopperBox] = useState<{ top: number; left: number; width: number } | null>(null);

  const text = draft ?? value;
  const query = normalizeLocality(text);
  const matches =
    query === '' ? [...options] : options.filter((n) => normalizeLocality(n).includes(query));

  const reposition = useCallback((): void => {
    const root = rootRef.current;
    if (root === null) return;
    const r = root.getBoundingClientRect();
    const alto = popperRef.current?.offsetHeight ?? 0;
    const GAP = 8;
    const abajo = r.bottom + GAP;
    const arriba = r.top - GAP - alto;
    const top = alto > 0 && abajo + alto > window.innerHeight && arriba > abajo ? arriba : abajo;
    setPopperBox({ top, left: r.left, width: r.width });
  }, []);

  useEffect(() => {
    if (!open) return;
    reposition();
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open, reposition]);

  const reveal = (): void => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    if (open) {
      setVisible(true);
      return;
    }
    setOpen(true);
    setHighlight(-1);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void popperRef.current?.offsetWidth;
        setVisible(true);
        reposition();
      });
    });
  };

  const hide = (): void => {
    if (!open) return;
    setHighlight(-1);
    setVisible(false);
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      closeTimer.current = null;
    }, POPPER_EXIT_MS);
  };

  const commit = (): void => {
    if (draft !== null && draft !== value) {
      if (soloEleccion !== true) {
        onPick(draft.slice(0, maxLength));
      } else {
        /* Sólo se acepta una opción REAL: lo que se escribió y no es una se
           descarta, pero lo que COINCIDE con una se aplica (escribir el nombre
           completo y dar Enter, sin haber hecho clic en la sugerencia). */
        const opcion = opcionExacta(draft, options);
        if (opcion !== undefined) onPick(opcion);
      }
    }
    setDraft(null);
  };

  const pick = (name: string): void => {
    setDraft(null);
    // Selección única: setea, desenfoca y cierra (igual que la X del Hero).
    onPick(name);
    inputRef.current?.blur();
    hide();
  };

  return (
    <div
      ref={rootRef}
      className="autocomplete autocomplete--full-width"
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (typeof target.closest === 'function' && target.closest('button') !== null) return;
        // Mismo motivo que en `Autocomplete`: sin `preventDefault` el click en
        // el padding del campo (lo que hay fuera del input) **roba el foco**,
        // el input dispara `blur` y el desplegable se cierra 195ms después de
        // haberse abierto. El botón de GPS se saltea con el guard.
        e.preventDefault();
        reveal();
        inputRef.current?.focus();
      }}
    >
      <TextField
        id={id}
        label={label}
        ariaLabel={ariaLabel}
        hideFloatingLabel
        placeholder={placeholder}
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? `${id}-listbox` : undefined}
        value={text}
        inputRef={inputRef}
        onChange={(e) => {
          setDraft(e.target.value);
          reveal();
        }}
        onFocus={() => reveal()}
        /* El foco **no** basta para abrir: un click en un input que ya tiene el
           foco no vuelve a disparar `focus`, así que con sólo `onFocus` el
           desplegable a veces no abría (reclamo del usuario 2026-10-08). El
           click es idempotente con el foco y cubre los dos caminos. */
        onClick={() => reveal()}
        onBlur={() => {
          commit();
          hide();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            reveal();
            if (matches.length > 0) {
              setHighlight((c) =>
                e.key === 'ArrowDown' ? (c >= matches.length - 1 ? -1 : c + 1) : c <= 0 ? matches.length - 1 : c - 1,
              );
            }
          } else if (e.key === 'Enter') {
            const opt = highlight >= 0 ? matches[highlight] : undefined;
            if (opt !== undefined) {
              e.preventDefault();
              pick(opt);
            } else {
              e.currentTarget.blur();
            }
          } else if (e.key === 'Escape' && open) {
            e.preventDefault();
            hide();
          }
        }}
        endAdornment={
          gps !== undefined ? (
            <IconButton
              label={gps.isActive ? 'Quitar mi ubicación' : 'Usar mi ubicación'}
              aria-pressed={gps.isActive}
              size="small"
              disabled={gps.status === 'locating'}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse') e.preventDefault();
              }}
              onClick={() => {
                hide();
                gps.onToggle();
              }}
            >
              <GpsIcon />
            </IconButton>
          ) : undefined
        }
      />
      {/* Portal al `body` + `fixed`, y sólo mientras `open`: en el servidor no hay
           `document`, así que pintarlo siempre rompe la hidratación (mismo motivo
           y mismo patrón que en `Autocomplete`). `hidden` + `is-visible`
           siguen llevando la salida de 195ms. */}
          {open
            ? createPortal(
            <div
              ref={popperRef}
              className={cn('autocomplete__popper', 'autocomplete__popper--fixed', visible && 'is-visible')}
              style={
                popperBox === null
                  ? undefined
                  : {
                      top: `${popperBox.top}px`,
                      left: `${popperBox.left}px`,
                      width: `${popperBox.width}px`,
                    }
              }
              hidden={!open}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse') e.preventDefault();
              }}
            >
              <div className="autocomplete__paper">
                <ul className="autocomplete__listbox" id={`${id}-listbox`} role="listbox" aria-label={listLabel}>
                  {matches.map((name, index) => (
                    <RippleOption
                      key={name}
                      id={`${id}-option-${index}`}
                      role="option"
                      aria-selected={false}
                      data-index={index}
                      className={cn('autocomplete__option', index === highlight && 'is-focused')}
                      onMouseMove={() => {
                        if (highlight !== index) setHighlight(index);
                      }}
                      onClick={() => pick(name)}
                    >
                      <span>{name}</span>
                    </RippleOption>
                  ))}
                </ul>
                <p className="autocomplete__no-options" hidden={matches.length > 0}>
                  Sin resultados
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
