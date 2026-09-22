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

import { useCallback, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { RippleButton, useRipple } from '@/components/ui/Ripple';

export interface AutocompleteOption {
  id: number;
  name: string;
  /** Visual inicial del chip (slot `autocomplete__chip-icon`, patrón 525). */
  icon?: React.ReactNode;
  /** Agrupa opciones bajo un encabezado en el desplegable (ej: Día/Horario). */
  group?: string;
}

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
  limitTags?: number;
  id?: string;
  checkbox?: boolean;
  /**
   * Oculta el label flotante visible (el Hero ya rotula con su header):
   * el input conserva `aria-label` y la leyenda queda vacía (sin muesca).
   * Estructura del port intacta.
   */
  hideFloatingLabel?: boolean;
}

const ICON_CLOSE =
  '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
const ICON_POPUP =
  '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M12 16a1 1 0 0 1-.64-.23l-6-5a1 1 0 1 1 1.28-1.54L12 13.71l5.36-4.32a1 1 0 0 1 1.41.15a1 1 0 0 1-.14 1.46l-6 4.83A1 1 0 0 1 12 16"/></svg>';
const ICON_DELETE =
  '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2s10 4.477 10 10M8.97 8.97a.75.75 0 0 1 1.06 0L12 10.94l1.97-1.97a.75.75 0 0 1 1.06 1.06L13.06 12l1.97 1.97a.75.75 0 0 1-1.06 1.06L12 13.06l-1.97 1.97a.75.75 0 0 1-1.06-1.06L10.94 12l-1.97-1.97a.75.75 0 0 1 0-1.06"/></svg>';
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
  limitTags = 3,
  id = 'ac-hero',
  checkbox = true,
  hideFloatingLabel = false,
}: AutocompleteProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const popperRef = useRef<HTMLDivElement | null>(null);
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

  const hasValue = value.length > 0;

  const requestOpen = useCallback((): void => {
    if (open) return;
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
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
      });
    });
  }, [open]);

  const requestClose = useCallback((): void => {
    if (!open) return;
    setHighlight(-1);
    setVisible(false);
    // Grow exit (195ms easeIn): recién entonces se oculta con [hidden]
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      closeTimer.current = null;
    }, 195);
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
      // disableCloseOnSelect=true (demo 434): el popper sigue abierto
    },
    [onChange, value],
  );

  const clearValue = useCallback((): void => {
    onChange([]);
    setTyped('');
    inputRef.current?.focus();
  }, [onChange]);

  const inputId = `${id}-input`;
  const listboxId = `${id}-listbox`;

  return (
    <div
      ref={rootRef}
      id={id}
      className={cn(
        'autocomplete',
        'autocomplete--full-width',
        'autocomplete--multiple',
        'autocomplete--has-popup-icon',
        hasValue && 'autocomplete--has-clear-icon',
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
          onMouseDown={(e) => {
            if (e.button !== 0) return;
            const target = e.target as HTMLElement;
            if (target === e.currentTarget || target === inputRef.current) {
              if (open && typed === '') requestClose();
              else requestOpen();
              if (target === e.currentTarget) inputRef.current?.focus();
            }
          }}
        >
          {valueOptions.slice(0, limitTags).map((option) => (
            <span className="autocomplete__tag" key={option.id}>
              <span className="autocomplete__chip">
                {option.icon !== undefined ? (
                  <span className="autocomplete__chip-icon" aria-hidden="true">
                    {option.icon}
                  </span>
                ) : null}
                <span className="autocomplete__chip-label">{option.name}</span>
                <RippleButton
                  className="autocomplete__chip-delete"
                  aria-label={`Eliminar ${option.name}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(value.filter((selectedId) => selectedId !== option.id));
                    setTyped('');
                  }}
                  dangerouslySetInnerHTML={{ __html: ICON_DELETE }}
                />
              </span>
            </span>
          ))}
          {valueOptions.length > limitTags ? (
            <span className="autocomplete__tag autocomplete__tag--more">
              +{valueOptions.length - limitTags}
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
            onFocus={() => setFocused(true)}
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
                if (open && highlight >= 0) {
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
            <RippleButton
              className="autocomplete__indicator autocomplete__clear-indicator"
              aria-label="Limpiar"
              hidden={!hasValue || focused}
              onMouseDown={(e) => e.preventDefault()}
              onClick={clearValue}
              dangerouslySetInnerHTML={{ __html: ICON_CLOSE }}
            />
            <RippleButton
              className="autocomplete__indicator autocomplete__popup-indicator"
              aria-label="Abrir lista"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                toggle();
                inputRef.current?.focus();
              }}
              dangerouslySetInnerHTML={{ __html: ICON_POPUP }}
            />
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
      <div
        ref={popperRef}
        className={cn('autocomplete__popper', visible && 'is-visible')}
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()}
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
    </div>
  );
}