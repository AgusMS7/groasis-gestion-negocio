'use client';

/**
 * Groasis — Autocomplete múltiple con checkboxes y chips
 * (port de `pages/inputs/autocomplete.html` de showcase-port, demo
 * 434-checkboxes + 433-multiple-values).
 *
 * Estructura del port intacta (`autocomplete autocomplete--full-width` →
 * `text-field text-field--outlined` → `__control` con chips + input +
 * `autocomplete__end-adornment` + fieldset + label + `autocomplete__popper`
 * con `__paper` > `__listbox`/`__no-options`). Comportamiento del port
 * (`js/autocomplete.js`) replicado en React:
 *  - combobox con filtrado por texto (normalize), lista con checkbox
 *  - chips de los valores (limitTags + "+N") con delete
  *  - teclado (Arrow/Home/End/Enter/Escape/Backspace), clear y popup toggle
  *  - la X limpia Y cierra; el foco abre (unificado Hero 2026-09-23)
  *  - disableCloseOnSelect = true (sigue abierto tras elegir, como el 434)
 *  - Grow del popper: `hidden` → reflow forzado → `is-visible`
 *    (patrón `js/autocomplete.js` setOpen; sin el reflow React fusiona los
 *    cambios en un frame y la transición de 225ms easeOut nunca corre)
 *  - chips con visual inicial opcional (slot `autocomplete__chip-icon`,
 *    patrón del chip 525) y opciones agrupables bajo encabezado
 *    (`option.group`: el índice de teclado sigue siendo plano, solo opciones)
 * Los iconos son SVG inline verbatim del port (`js/autocomplete.js` §Iconos:
 * el `<svg>` con su wrapper VA en el markup — un `<path>` suelto sin viewport
 * no renderiza nada). Piel Groasis en `port.css` (chips salvia, checkbox
 * salvia, paper con borde).
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn, keepFocusOnMouseDown } from '@/lib/utils';
import { POPPER_EXIT_MS } from '@/lib/ui-constants';
import { RippleButton, useRipple } from '@/components/ui/Ripple';
import { BroomIcon, TrashIcon } from '@/components/ui/icons';

export interface AutocompleteOption {
  id: number;
  name: string;
  /** Visual inicial del chip (slot `autocomplete__chip-icon`, patrón 525). */
  icon?: React.ReactNode;
  /** Agrupa opciones bajo un encabezado en el desplegable (ej: Día/Horario). */
  group?: string;
}

/**
 * Ancho reservado para el chip `+N` al calcular cuántos chips entran. Es el
 * chip más corto posible (`+9`) con su padding: si se reserva de menos, el
 * `+N` no entra y desborda el control.
 */
const MIDIDOR_MAS = 34;

export interface AutocompleteProps {
  /** Texto corto visible del floating label (ej: "Qué"). */
  label: string;
  /** Nombre accesible del input y listbox (por defecto `label`). */
  ariaLabel?: string;
  /**
   * Icono del floating label (16px): flota junto al texto con la animación
   * del port y se repite invisible en la leyenda para dimensionar la muesca.
   */
  labelIcon?: React.ReactNode;
  options: AutocompleteOption[];
  /** IDs seleccionados (controlado desde la URL). */
  value: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  /**
   * Tope de chips visibles, como **máximo**: el que manda es el ancho (ver
   * `limitePorAncho`). El panel y el Hero no lo pasan, porque lo que interesa es
   * "cuántos entran de verdad", no un número fijo (decisión del usuario
   * 2026-10-08: antes el panel mostraba 2 chips y `+N` con 443px de ancho, con
   * lugar de sobra para más).
   */
  limitTags?: number;
  id?: string;
  checkbox?: boolean;
  /**
   * Oculta el label flotante visible (el Hero ya rotula con su header):
   * el input conserva `aria-label` y la leyenda queda vacía (sin muesca).
   * Estructura del port intacta.
   */
  hideFloatingLabel?: boolean;
  /**
   * Oculta el botón de borrar-todo (escoba): lo usan la Hero (pocos filtros,
   * se quitan por chip con el tacho) y el panel M2 (la limpieza de cada
   * sección vive en la escoba del `FilterSection`, para no duplicarla).
   * Sin el botón tampoco se reserva su espacio (`has-clear-icon`).
   */
  hideClear?: boolean;
  /**
   * Tamaño de los chips. `small` es el asset del port para densidad (24px, radio
   * 8px): el panel de filtros lo necesita porque su control mide 36px y el chip
   * mediano (32px) **desbordaba 8px por abajo** (medido).
   */
  tagSize?: 'medium' | 'small';
}

/** Chevron del popup (rota con `.rotate-icon`, igual que el sort del header). */
const ICON_POPUP_D =
  'M12 16a1 1 0 0 1-.64-.23l-6-5a1 1 0 1 1 1.28-1.54L12 13.71l5.36-4.32a1 1 0 0 1 1.41.15a1 1 0 0 1-.14 1.46l-6 4.83A1 1 0 0 1 12 16';
const ICON_CHECKBOX_UNCHECKED_PATH =
  'M17.9 2.318A5 5 0 0 1 22.895 7.1l.005.217v10a5 5 0 0 1-4.783 4.995l-.217.005h-10a5 5 0 0 1-4.995-4.783l-.005-.217v-10a5 5 0 0 1 4.783-4.996l.217-.004h10Zm-.5 1.5h-9a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4v-9a4 4 0 0 0-4-4Z';
const ICON_CHECKBOX_CHECKED_PATH =
  'M17 2a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm-1.625 7.255-4.13 4.13-1.75-1.75a.881.881 0 0 0-1.24 0c-.34.34-.34.89 0 1.24l2.38 2.37c.17.17.39.25.61.25.23 0 .45-.08.62-.25l4.75-4.75c.34-.34.34-.89 0-1.24a.881.881 0 0 0-1.24 0Z';

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function RippleOption({
  className,
  children,
  ...props
}: React.LiHTMLAttributes<HTMLLIElement>): React.JSX.Element {
  const ref = useRef<HTMLLIElement | null>(null);
  useRipple(ref);
  return (
    <li ref={ref} className={cn('button-base', className)} {...props}>
      {children}
    </li>
  );
}

export function Autocomplete({ label,
  ariaLabel,
  labelIcon,
  options,
  value,
  onChange,
  placeholder,
  limitTags,
  id = 'ac-hero',
  checkbox = true,
  hideFloatingLabel = false,
  hideClear = false,
  tagSize = 'medium',
}: AutocompleteProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const popperRef = useRef<HTMLDivElement | null>(null);
  /** Caja donde se miden los chips reales (fila oculta, ver `.autocomplete__mididor`). */
  const controlRef = useRef<HTMLDivElement | null>(null);
  const mididorRef = useRef<HTMLSpanElement | null>(null);
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false); // clase is-visible del popper
  const [highlight, setHighlight] = useState(-1);
  const [focused, setFocused] = useState(false);
  const closeTimer = useRef<number | null>(null);

  const valueOptions = useMemo(() => {
    const byId = new Map(options.map((o) => [o.id, o]));
    return value.map((optionId) => byId.get(optionId)).filter((o) => o !== undefined);
  }, [options, value]);
  const filtered = useMemo(() => {
    const query = normalize(typed);
    return options.filter((o) => normalize(o.name).includes(query));
  }, [options, typed]);

  /* ------------------------------------------------------------------------
     CUÁNTOS CHIPS ENTRAN — por ancho, no por un número fijo.

     El `limitTags` del port es un número, y el panel lo tenía en 2: con 443px de
     ancho se veían dos chips y un `+3` con lugar de sobra para más (decisión del
     usuario 2026-10-08). Ahora el límite real es **el que entra**, y `limitTags`
     queda como tope si alguien lo pasa.

     Cómo: una fila espejo **invisible** (`.autocomplete__mididor`) renderiza los
     chips con sus nombres reales, así que sus anchos son los de verdad (miden con
     la misma fuente y el mismo padding que los visibles). Con esos anchos se
     arma el límite: se suman de a uno y se reserva, en cuanto queda al menos un
     chip por mostrar, el ancho del `+N` —porque si hay resto, el `+N` tiene que
     entrar también— y el mínimo del input para que se pueda escribir.

     Se recalcula con un `ResizeObserver` sobre el control: el panel cambia de
     ancho al pasar de 1 a 2 y 3 columnas, y el Hero al cambiar de viewport.
     ------------------------------------------------------------------------ */
  const [limitePorAncho, setLimitePorAncho] = useState(valueOptions.length);

  useLayoutEffect(() => {
    const control = controlRef.current;
    const mididor = mididorRef.current;
    if (control === null || mididor === null) {
      setLimitePorAncho(valueOptions.length);
      return;
    }
    const medir = (): void => {
      const chips = [...mididor.children] as HTMLElement[];
      if (chips.length === 0) {
        setLimitePorAncho(valueOptions.length);
        return;
      }
      const cs = getComputedStyle(control);
      const padding = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      /** Lo que el input necesita para poder escribirse (cursor + 2 letras). */
      const MIN_INPUT = 56;
      const disponible = control.clientWidth - padding - MIN_INPUT;
      /** Margen lateral de cada `.autocomplete__tag` (3px del port). */
      const MARGEN = 6;
      /** El chip `+N` es un tag más: su ancho natural + su margen. */
      const anchoMas = MIDIDOR_MAS + MARGEN;

      let usado = 0;
      let entra = chips.length;
      for (let i = 0; i < chips.length; i++) {
        const siguiente = usado + chips[i].offsetWidth + MARGEN;
        // Hay que mostrar al menos un chip: si no, se vería sólo el `+N`.
        if (i > 0 && siguiente + anchoMas > disponible) {
          entra = i;
          break;
        }
        usado = siguiente;
      }
      setLimitePorAncho(entra);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(control);
    return () => ro.disconnect();
  }, [valueOptions, tagSize]);

  /** El límite final: lo que entra por ancho, con `limitTags` como tope. */
  const limite = Math.min(limitTags ?? Number.MAX_SAFE_INTEGER, limitePorAncho);

  const hasValue = value.length > 0;  /**
   * El popper vive en un portal del `body` con `position: fixed`, no en el
   * flujo del campo. En el port eso no se nota porque sus demos viven en una
   * página; dentro del panel de filtros —que es una caja scrolleable— el
   * desplegable se dibujaba dentro, alargaba el panel y sacaba la scrollbar
   * (decisión del usuario 2026-10-07). Con `fixed` hay que colocarlo a mano:
   * se recalcula al abrir y en cada scroll (en captura, para ver también el
   * scroll interno del panel) y en cada resize.
   */
  const [popperBox, setPopperBox] = useState<{ top: number; left: number; width: number } | null>(null);

  const reposition = useCallback((): void => {
    const root = rootRef.current;
    if (root === null) return;
    const r = root.getBoundingClientRect();
    const alto = popperRef.current?.offsetHeight ?? 0;
    const GAP = 8;
    // Abajo por defecto; arriba si no entra y arriba hay más lugar.
    const abajo = r.bottom + GAP;
    const arriba = r.top - GAP - alto;
    const top = alto > 0 && abajo + alto > window.innerHeight && arriba > abajo ? arriba : abajo;
    setPopperBox({ top, left: r.left, width: r.width });
  }, []);

  useEffect(() => {
    if (!open) return;
    reposition();
    // `true` = captura: también entra el scroll de la caja del panel, que es
    // donde el popper está anclado y de donde solía salir la scrollbar.
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open, reposition]);

  const requestOpen = useCallback((): void => {
    // Si hay un cierre en curso (fade-out por un blur táctil), se cancela y
    // se revive: sin esto el guard `if (open) return` dejaba el timer vivo y
    // el popper se cerraba igual justo después de seleccionar en touch.
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    if (open) {
      setVisible(true);
      return;
    }
    setOpen(true);
    // Grow del port (`js/autocomplete.js` setOpen): descubrir el popper,
    // forzar reflow y recién entonces activar is-visible. Sin el reflow,
    // React fusiona ambos cambios en el mismo frame y la transición de
    // 225ms easeOut nunca corre (el desplegable aparece de golpe).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void popperRef.current?.offsetWidth;
        setVisible(true);
        // Recién abierto: colocar contra el campo y, si no entra abajo, arriba.
        reposition();
      });
    });
  }, [open, reposition]);

  const requestClose = useCallback((): void => {
    if (!open) return;
    setHighlight(-1);
    setVisible(false);
    // Reinicia la salida: si ya había un fade-out en curso (p.ej. el blur
    // táctil al tocar la X arrancó uno), se cancela y arranca de cero. Sin
    // esto el timer viejo cerraba antes y el popper desaparecía de golpe en
    // vez del fade completo de 195ms como al tocar afuera.
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    // Grow exit (POPPER_EXIT_MS, easeIn del port): recién entonces se oculta con [hidden]
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      closeTimer.current = null;
    }, POPPER_EXIT_MS);
  }, [open]);

  const toggle = useCallback((): void => {
    if (open) requestClose();
    else requestOpen();
  }, [open, requestClose, requestOpen]);

  const selectOption = useCallback(
    (option: AutocompleteOption): void => {
      const next = value.includes(option.id)
        ? value.filter((id) => id !== option.id)
        : [...value, option.id];
      onChange(next);
      setTyped('');
      setHighlight(-1);
      // disableCloseOnSelect=true (demo 434): el popper sigue abierto.
      // En touch el tap desenfoca el input (el li no es focuseable) y el
      // onBlur arranca el timer de cierre: se cancela, se revive y se devuelve
      // el foco para seguir eligiendo/escribiendo. En desktop es no-op
      // (el pointerdown con mouse previno el blur y el foco nunca se perdió).
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      setVisible(true);
      inputRef.current?.focus({ preventScroll: true });
    },
    [onChange, value],
  );

  const clearValue = useCallback((): void => {
    onChange([]);
    setTyped('');
    // La X cierra EXACTO como tocar afuera (2026-09-23): se quita el foco
    // (afuera también desenfoca) para que ningún refocus corra sobre el fade,
    // y se cierra con la salida reiniciada. El blur dispara su propio
    // requestClose (relatedTarget null) y el explícito lo deja en el mismo
    // estado final: fade completo de 195ms y recién entonces [hidden].
    inputRef.current?.blur();
    requestClose();
  }, [onChange, requestClose]);

  const inputId = `${id}-input`;
  const listboxId = `${id}-listbox`;

  const popper = (
    <div
      ref={popperRef}
      className={cn('autocomplete__popper', 'autocomplete__popper--fixed', visible && 'is-visible')}
      style={
        popperBox === null
          ? undefined
          : { top: `${popperBox.top}px`, left: `${popperBox.left}px`, width: `${popperBox.width}px` }
      }
      hidden={!open}
      onMouseDown={keepFocusOnMouseDown}
    >
      <div className="autocomplete__paper">
        <ul className="autocomplete__listbox" id={listboxId} role="listbox" aria-label={ariaLabel ?? label}>
        {(() => {
          const rows: React.ReactNode[] = [];
          let lastGroup: string | undefined;
          filtered.forEach((option, index) => {
            if (option.group !== undefined && option.group !== lastGroup) {
              lastGroup = option.group;
              rows.push(
                <li
                  key={`group-${option.group}`}
                  aria-hidden="true"
                  style={{
                    padding: '8px 8px 4px',
                    fontSize: 12,
                    fontWeight: 500,
                    letterSpacing: '0.04em',
                    color: 'var(--sage-700)',
                  }}
                >
                  {option.group}
                </li>,
              );
            }
            const selected = value.includes(option.id);
            const active = index === highlight;
            rows.push(
              <RippleOption
                key={option.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={selected}
                data-index={index}
                className={cn('autocomplete__option', active && 'is-focused')}
                onMouseMove={() => {
                  if (highlight !== index) setHighlight(index);
                }}
                onClick={() => selectOption(option)}
              >
                {checkbox ? (
                  <span
                    className={cn('checkbox', 'checkbox--size-small', selected && 'is-checked')}
                    aria-hidden="true"
                  >
                    <svg
                      className={cn('checkbox__icon', 'checkbox__icon--unchecked')}
                      viewBox="0 0 24 24"
                      focusable="false"
                      aria-hidden="true"
                    >
                      <path d={ICON_CHECKBOX_UNCHECKED_PATH} />
                    </svg>
                    <svg
                      className={cn('checkbox__icon', 'checkbox__icon--checked')}
                      viewBox="0 0 24 24"
                      focusable="false"
                      aria-hidden="true"
                    >
                      <path d={ICON_CHECKBOX_CHECKED_PATH} />
                    </svg>
                  </span>
                ) : null}
                <span>{option.name}</span>
              </RippleOption>,
            );
          });
          return rows;
        })()}
        </ul>
        <p className="autocomplete__no-options" hidden={filtered.length > 0}>
          Sin resultados
        </p>
      </div>
    </div>
  );

  return (
    <>
      <div
        ref={rootRef}
        id={id}
        className={cn(
          'autocomplete',
          'autocomplete--full-width',
          'autocomplete--multiple',
          'autocomplete--has-popup-icon',
          hasValue && !hideClear && 'autocomplete--has-clear-icon',
          open && 'is-open',
          focused && 'is-focused',
        )}
      >
      <div
        className={cn(
          'text-field',
          'text-field--outlined',
          'text-field--full-width',
          (focused || typed !== '' || hasValue) && 'is-shrink is-filled',
        )}
      >
        <div
          className="text-field__control"
          ref={controlRef}
          onPointerDown={(e) => {
            // Abrir al tocar el campo (mouse+touch). El cierre es solo
            // afuera / chevron / Escape / Tab: tocar el campo con el popper
            // abierto NO lo cierra (multi-selección). Los botones (X, chevron,
            // deletes de chips) manejan su propio click y se ignoran acá.
            // El foco se lleva siempre (no solo en el padding vacío): tocar
            // un chip con el popper cerrado también abre (el foco abre).
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            const target = e.target as HTMLElement;
            if (typeof target.closest === 'function' && target.closest('button') !== null) return;
            // El `preventDefault` es lo que hace que el click **siempre** abra
            // (reclamo del usuario 2026-10-08, "a veces no toma el click"). Sin
            // esto el navegador **roba el foco**: el click cae en el padding del
            // control o en la etiqueta de un chip, el foco se va al body, el
            // input dispara `blur` y el popper se cierra 195ms después de
            // haberse abierto —medido: en el padding, en un chip y en el medio
            // del campo NO abría, y sólo abría sobre el input, que es el único
            // punto focusable—. Va **después** del guard de los botones para no
            // quitarles el click a los tachos, al X y al chevron.
            if (e.pointerType === 'mouse') e.preventDefault();
            requestOpen();
            inputRef.current?.focus();
          }}
        >
          {/*
            Fila espejo **invisible**: los mismos chips con los nombres reales,
            sólo para medirlos y calcular cuántos entran (ver
            `limitePorAncho`). No es un duplicado visual —`visibility: hidden`
            fuera del flujo— ni accesible (`aria-hidden`).
          */}
          {valueOptions.length > 0 ? (
            <span className="autocomplete__mididor" ref={mididorRef} aria-hidden="true">
              {valueOptions.map((option) => (
                <span className="autocomplete__tag" key={option.id}>
                  <span
                    className={cn(
                      'autocomplete__chip',
                      tagSize === 'small' && 'autocomplete__chip--small',
                    )}
                  >
                    {option.icon !== undefined ? (
                      <span className="autocomplete__chip-icon">{option.icon}</span>
                    ) : null}
                    <span className="autocomplete__chip-label">{option.name}</span>
                  </span>
                </span>
              ))}
            </span>
          ) : null}
          {valueOptions.slice(0, limite).map((option) => (
            <span className="autocomplete__tag" key={option.id}>
              <span className={cn('autocomplete__chip', tagSize === 'small' && 'autocomplete__chip--small')}>
                {option.icon !== undefined ? (
                  <span className="autocomplete__chip-icon" aria-hidden="true">
                    {option.icon}
                  </span>
                ) : null}
                <span className="autocomplete__chip-label">{option.name}</span>
                <RippleButton
                  className="autocomplete__chip-delete"
                  aria-label={`Eliminar ${option.name}`}
                  onMouseDown={keepFocusOnMouseDown}
                  onClick={() => {
                    onChange(value.filter((selectedId) => selectedId !== option.id));
                    setTyped('');
                    // Igual que selectOption: en touch el tap desenfocó y hay
                    // timer de cierre pendiente; se revive y se devuelve el foco.
                    if (closeTimer.current !== null) {
                      window.clearTimeout(closeTimer.current);
                      closeTimer.current = null;
                    }
                    setVisible(true);
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                >
                  <TrashIcon />
                </RippleButton>
              </span>
            </span>
          ))}
          {valueOptions.length > limite ? (
            <span className="autocomplete__tag autocomplete__tag--more" title={valueOptions.slice(limite).map((o) => o.name).join(', ')}>
              +{valueOptions.length - limite}
            </span>
          ) : null}
          <input
            ref={inputRef}
            id={inputId}
            className={cn('text-field__input', 'autocomplete__input', highlight === -1 && 'is-visible')}
            type="text"
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listboxId : undefined}
            aria-activedescendant={open && highlight >= 0 ? `${id}-option-${highlight}` : undefined}
            aria-label={ariaLabel ?? label}
            placeholder={placeholder}
            value={typed}
            // El foco abre (unificado con Dónde/Cuándo 2026-09-23): Tab o tap
            // al label abren igual que escribir o la flecha. Idempotente y sin
            // interferir con el revive táctil de selecciones.
            onFocus={() => {
              setFocused(true);
              requestOpen();
            }}
            /* Igual que en `SuggestControl`: un click en el input ya enfocado no
               vuelve a disparar `focus`, y el desplegable se quedaba sin
               abrir (reclamo del usuario 2026-10-08). */
            onClick={() => {
              requestOpen();
            }}
            onBlur={(e) => {
              const next = e.relatedTarget;
              const root = rootRef.current;
              if (next !== null && root !== null && root.contains(next)) return;
              setFocused(false);
              setTyped('');
              requestClose();
            }}
            onChange={(e) => {
              setTyped(e.target.value);
              setHighlight(-1);
              requestOpen();
            }}
            onKeyDown={(e) => {
              const key = e.key;
              if (key === 'ArrowDown' || key === 'ArrowUp') {
                e.preventDefault();
                if (!open) {
                  requestOpen();
                  setHighlight(0);
                } else if (filtered.length > 0) {
                  setHighlight((current) => {
                    if (key === 'ArrowDown') return current >= filtered.length - 1 ? -1 : current + 1;
                    return current <= 0 ? filtered.length - 1 : current - 1;
                  });
                }
              } else if (key === 'Home') {
                if (open && filtered.length > 0) {
                  e.preventDefault();
                  setHighlight(0);
                }
              } else if (key === 'End') {
                if (open && filtered.length > 0) {
                  e.preventDefault();
                  setHighlight(filtered.length - 1);
                }
              } else if (key === 'Enter') {
                if (!open) {
                  // Teclado con foco y popper cerrado: Enter abre (paridad con
                  // Cuándo, que ya abría con Enter/ArrowDown).
                  e.preventDefault();
                  requestOpen();
                } else if (highlight >= 0) {
                  e.preventDefault();
                  const option = filtered[highlight];
                  if (option !== undefined) selectOption(option);
                }
              } else if (key === 'Escape') {
                if (open) {
                  e.preventDefault();
                  requestClose();
                }
              } else if (key === 'Tab') {
                requestClose();
              } else if (key === 'Backspace') {
                if (value.length > 0 && typed === '' && !open) {
                  onChange(value.slice(0, -1));
                  requestOpen();
                }
              }
            }}
          />
          <span className="autocomplete__end-adornment">
            {hideClear ? null : (
              <RippleButton
                className="autocomplete__indicator autocomplete__clear-indicator"
                aria-label="Limpiar"
                // El tacho se muestra siempre que hay valor, incluso escribiendo
                // (decisión usuario 2026-09-23; el lugar sigue reservado).
                hidden={!hasValue}
                onMouseDown={keepFocusOnMouseDown}
                onClick={clearValue}
              >
                <BroomIcon size={14} />
              </RippleButton>
            )}
            <RippleButton
              className="autocomplete__indicator autocomplete__popup-indicator"
              aria-label="Abrir lista"
              onMouseDown={keepFocusOnMouseDown}
              onClick={() => {
                toggle();
                inputRef.current?.focus();
              }}
            >
              <svg
                viewBox="0 0 24 24"
                focusable="false"
                aria-hidden="true"
                // La flecha sigue a `visible` (no a `open`): al cerrar con
                // click el giro arranca instantáneo, sin esperar el fade
                // de 195ms que mantiene `open` vivo.
                className={cn('rotate-icon', visible && 'is-open')}
              >
                <path d={ICON_POPUP_D} />
              </svg>
            </RippleButton>
          </span>
          <fieldset className="text-field__fieldset" aria-hidden="true">
            <legend className="text-field__legend">
              <span>
                {hideFloatingLabel ? (
                  ''
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {labelIcon}
                    {label}
                  </span>
                )}
              </span>
            </legend>
          </fieldset>
        </div>
        {hideFloatingLabel ? null : (
          <label className="text-field__label" htmlFor={inputId}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {labelIcon}
              {label}
            </span>
          </label>
        )}
      </div>
      </div>
      {/* El desplegable va al `body`: dentro de una caja scrolleable (el panel
          de filtros) alargaba la caja y sacaba la scrollbar.
          Se monta **sólomientras `open`** y no siempre: `createPortal` necesita
          `document`, así que el servidor no lo puede pintar; si el nodo
          existiera en el primer render del cliente, el árbol no coincidiría con
          el HTML del servidor (error de hidratación que regenera el subárbol).
          Con `open` arranca en `false` en los dos lados, y el popper aparece
          recién en la interacción, ya hydratado. `hidden` + la clase
          `is-visible` siguen llevando la salida de 195ms. */}
      {open ? createPortal(popper, document.body) : null}
    </>
  );
}
