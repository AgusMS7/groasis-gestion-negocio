'use client';

/**
 * Groasis — Hero (M1 sobre componentes del port, rediseñado).
 *
 * Zona 1 de `screens.md`: H1 + UNA sola box de búsqueda con los 3 filtros
 * rápidos (Qué | Dónde | Cuándo) + CTA Descubrir como 4° segmento ámbar,
 * lado a lado en desktop y apilados en mobile. Cada campo es un text-field
 * outlined del port (64px FIJOS los tres, una sola línea con recorte + "+N")
 * con floating label con icono; la leyenda invisible repite el MISMO icono y
 * medida para que la muesca del fieldset calce y no se corte la línea. Cada
 * campo es un autocomplete con su animación Grow; lo que cambia es el
 * desplegable:
 *  - Qué: múltiple con checkboxes (asset 434) + chips con icono descriptivo
 *    por servicio (slot `autocomplete__chip-icon`, patrón del chip 525).
 *  - Dónde: TextField base (asset 299) + X propia + botón GPS
 *    (solar:gps-linear, misma librería Solar del port — el gps no existe en
 *    el port) + chevron + desplegable de localidades (hardcode interino: el
 *    Autocomplete de Google va diferido por costo — ver decisiones).
 *  - Cuándo: desplegable con dos ButtonGroups (Día | Horario); una opción
 *    por grupo y la selección se acumula en chips (calendario / reloj).
 *    Tocá de nuevo la opción para quitar el filtro (`setDia`/`setFranja`
 *    alternan; `clearCuando` limpia ambos en un solo replace). El campo usa
 *    el patrón del Autocomplete (popper + Grow).
 *  - Limpiar opción A: cada campo tiene su X (siempre con espacio reservado,
 *    nunca empuja). Sin botón Limpiar global.
 *  - CTA Descubrir (4° segmento ámbar, única acción): texto + flecha en V
 *    del asset de 2 barras con barrido blanco; en hover el texto se vuelve
 *    transparente y la flecha crece al centro (sigue en el DOM + aria-label).
 *    Ripple oscuro visible sobre ámbar.
 *
 * Iconos: SVG inline de la lib (nunca librería npm) — eva:search-fill (638),
 * mingcute:location-fill (640), solar calendar/clock (643),
 * solar linear de la misma librería para chips + GPS (no están en el port) +
 * X y chevron del template `js/autocomplete.js` §Iconos.
 *
 * Estado: la URL es la única fuente de verdad (`useHeroFilters`, sembrado con
 * los `initialFilters` que la page leyó en el servidor). Vacío = sin filtro.
 * El explorer (M3) y la barra específica (M2) leen estos params.
 * Regla visual: mínimo texto — sin línea de resumen.
 */

import { useRef, useState } from 'react';
import { mockServices } from '@/lib/mock';
import {
  DAY_PRESETS,
  SLOT_PRESETS,
  type DayPreset,
  type HeroFilters,
  type SlotPreset,
} from '@/lib/hero-params';
import { useHeroFilters } from '@/hooks/use-hero-filters';
import { Autocomplete, RippleOption, type AutocompleteOption } from '@/components/ui/Autocomplete';
import { ButtonGroup, type ButtonGroupOption } from '@/components/ui/ButtonGroup';
import { IconButton } from '@/components/ui/IconButton';
import { TextField } from '@/components/ui/TextField';
import { RippleButton, useRipple } from '@/components/ui/Ripple';
import { cn } from '@/lib/utils';

interface HeroProps {
  id?: string;
  /** Filtros leídos por la page (server) desde los `searchParams`: el Hero sale en el HTML inicial. */
  initialFilters: HeroFilters;
}

/** eva:search-fill (verbatim `assets/icons/iconify/eva/search-fill.svg`, demo 638). */
const ICON_SEARCH_D =
  'm20.71 19.29l-3.4-3.39A7.92 7.92 0 0 0 19 11a8 8 0 1 0-8 8a7.92 7.92 0 0 0 4.9-1.69l3.39 3.4a1 1 0 0 0 1.42 0a1 1 0 0 0 0-1.42M5 11a6 6 0 1 1 6 6a6 6 0 0 1-6-6';
/** mingcute:location-fill (verbatim `assets/icons/iconify/mingcute/location-fill.svg`, demo 640). */
const ICON_PIN_D =
  'M12 2a9 9 0 0 1 9 9c0 3.074-1.676 5.59-3.441 7.395c-1.776 1.815-3.759 3.033-4.632 3.526a1.87 1.87 0 0 1-1.854 0c-.873-.493-2.856-1.71-4.632-3.526C4.676 16.589 3 14.074 3 11a9 9 0 0 1 9-9m0 6a3 3 0 1 0 0 6a3 3 0 0 0 0-6';
/** X del template `js/autocomplete.js` §Iconos (clear indicator, verbatim). */
const ICON_CLOSE_D =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
/** Chevron del template `js/autocomplete.js` §Iconos (popup indicator, verbatim). */
const ICON_POPUP_D =
  'M12 16a1 1 0 0 1-.64-.23l-6-5a1 1 0 1 1 1.28-1.54L12 13.71l5.36-4.32a1 1 0 0 1 1.41.15a1 1 0 0 1-.14 1.46l-6 4.83A1 1 0 0 1 12 16';
/** solar:calendar-date-bold, cara A (verbatim, va dentro de `<g fill>`). */
const ICON_CALENDAR_D_A =
  'M7.75 2.5C7.75 2.08579 7.41421 1.75 7 1.75C6.58579 1.75 6.25 2.08579 6.25 2.5V4.07926C4.81067 4.19451 3.86577 4.47737 3.17157 5.17157C2.47737 5.86577 2.19451 6.81067 2.07926 8.25H21.9207C21.8055 6.81067 21.5226 5.86577 20.8284 5.17157C20.1342 4.47737 19.1893 4.19451 17.75 4.07926V2.5C17.75 2.08579 17.4142 1.75 17 1.75C16.5858 1.75 16.25 2.08579 16.25 2.5V4.0129C15.5847 4 14.839 4 14 4H10C9.16097 4 8.41527 4 7.75 4.0129V2.5Z';
/** solar:calendar-date-bold, cara B (verbatim, `fill-rule` + `clip-rule` evenodd). */
const ICON_CALENDAR_D_B =
  'M22 12C22 11.161 22 10.4153 21.9871 9.75H2.0129C2 10.4153 2 11.161 2 12V14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14V12ZM14 12.25C13.0335 12.25 12.25 13.0335 12.25 14V16C12.25 16.9665 13.0335 17.75 14 17.75C14.9665 17.75 15.75 16.9665 15.75 16V14C15.75 13.0335 14.9665 12.25 14 12.25ZM14 13.75C13.8619 13.75 13.75 13.8619 13.75 14V16C13.75 16.1381 13.8619 16.25 14 16.25C14.1381 16.25 14.25 16.1381 14.25 16V14C14.25 13.8619 14.1381 13.75 14 13.75ZM10.787 12.3071C11.0673 12.4232 11.25 12.6967 11.25 13V17C11.25 17.4142 10.9142 17.75 10.5 17.75C10.0858 17.75 9.75 17.4142 9.75 17V14.8107L9.53033 15.0303C9.23744 15.3232 8.76256 15.3232 8.46967 15.0303C8.17678 14.7374 8.17678 14.2626 8.46967 13.9697L9.96967 12.4697C10.1842 12.2552 10.5068 12.191 10.787 12.3071Z';
/** solar:clock-circle-bold (verbatim, `fill-rule` evenodd). */
const ICON_CLOCK_D =
  'M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 7.25C11.5858 7.25 11.25 7.58579 11.25 8V12C11.25 12.1989 11.3291 12.3896 11.4697 12.5303L13.9697 15.0303C14.2626 15.3232 14.7374 15.3232 15.0303 15.0303C15.3232 14.7374 15.3232 14.2626 15.0303 13.9697L12.75 11.6895V8C12.75 7.58579 12.4142 7.25 12 7.25Z';
/** Delete del chip del template `js/autocomplete.js` §Iconos (verbatim). */
const ICON_DELETE_D =
  'M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2s10 4.477 10 10M8.97 8.97a.75.75 0 0 1 1.06 0L12 10.94l1.97-1.97a.75.75 0 0 1 1.06 1.06L13.06 12l1.97 1.97a.75.75 0 0 1-1.06 1.06L12 13.06l-1.97 1.97a.75.75 0 0 1-1.06-1.06L10.94 12l-1.97-1.97a.75.75 0 0 1 0-1.06';

/**
 * Localidades del desplegable del Dónde (hardcode interino para ver el
 * resultado; el Autocomplete de Google va diferido por costo — ver
 * `decisions.md`). Barrios de CABA donde están los locales del mock.
 */
const LOCALITIES: readonly string[] = [
  'Palermo',
  'Belgrano',
  'Recoleta',
  'Caballito',
  'Almagro',
  'Villa Crespo',
  'Colegiales',
  'Núñez',
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** solar:gps-linear (no está en el port: 118 svg solar sin gps; se trae de la
 *  misma librería Solar/480 Design, CC BY 4.0, estilo linear 1.5).
 *  Dibuja con stroke (no fill como los bold del port). */
function GpsIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth={1.5}>
        <path d="M20 12a8 8 0 1 1-16 0a8 8 0 0 1 16 0Z" />
        <path d="M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z" />
        <path strokeLinecap="round" d="M2 12h2m16 0h2M12 4V2m0 20v-2" />
      </g>
    </svg>
  );
}

/** Icono del floating label Qué (16px, eva:search-fill del port). */
function LabelSearchIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={ICON_SEARCH_D} />
    </svg>
  );
}

/** Icono del floating label Dónde (16px, mingcute:location-fill del port). */
function LabelPinIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={ICON_PIN_D} />
    </svg>
  );
}

/** Icono del floating label Cuándo (16px, solar:calendar-date-bold del port). */
function LabelCalendarIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d={ICON_CALENDAR_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_CALENDAR_D_B} />
      </g>
    </svg>
  );
}

/** Iconos de chips y lista (16–18px, mismos paths del port). */
function CalendarIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d={ICON_CALENDAR_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_CALENDAR_D_B} />
      </g>
    </svg>
  );
}

function ClockIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d={ICON_CLOCK_D} />
    </svg>
  );
}

function PinIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={ICON_PIN_D} />
    </svg>
  );
}

/**
 * Icono descriptivo por servicio para el chip del Qué (14px, stroke linear
 * 1.5, mismo tono que el GPS). Solar no trae barbería en el port (118 svg
 * sin tijera/navaja), así que 5 vienen de la misma librería Solar/480 Design
 * (CC BY 4.0) y 1 del port (eva:smiling-face-fill, demo 638):
 * 1 Corte → solar:scissors-linear · 2 Barba → solar:mirror-linear (espejo de
 * afeitado) · 3 Cejas → solar:eye-linear · 4 Color → solar:palette-linear ·
 * 5 Facial → eva:smiling-face-fill (port) · 6 Uñas → solar:cosmetic-linear.
 */
const SERVICE_ICON_FACIAL = (
  <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2m0 2a8 8 0 1 0 0 16a8 8 0 0 0 0-16m5 9a5 5 0 0 1-10 0Z"
    />
  </svg>
);

/** Dibujos por servicio (módulo: no se recrean en cada render). */
const SERVICE_ICON_PATHS: Record<number, React.ReactNode> = {
  1: (
    <path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.5}
      d="M16.401 20.5L6 2m16 17a3 3 0 1 1-6 0a3 3 0 0 1 6 0ZM7.599 20.5L18 2M2 19a3 3 0 1 0 6 0a3 3 0 0 0-6 0Z"
    />
  ),
  2: (
    <g fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" d="M5 9.5V19a3 3 0 0 1-.6 1.8L3.5 22M19 9.5V19a3 3 0 0 0 .6 1.8l.9 1.2" />
      <path d="M18 9.5c0 4.142-2.686 7.5-6 7.5s-6-3.358-6-7.5S8.686 2 12 2s6 3.358 6 7.5ZM5 20h14" />
      <path strokeLinecap="round" d="M13 5.256c.96.51 1.697 1.732 1.926 3.244" />
    </g>
  ),
  3: (
    <g fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M3.275 15.296C2.425 14.192 2 13.639 2 12c0-1.64.425-2.191 1.275-3.296C4.972 6.5 7.818 4 12 4s7.028 2.5 8.725 4.704C21.575 9.81 22 10.361 22 12c0 1.64-.425 2.191-1.275 3.296C19.028 17.5 16.182 20 12 20s-7.028-2.5-8.725-4.704Z" />
      <path d="M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z" />
    </g>
  ),
  4: (
    <g fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M2 6c0-1.4 0-2.1.272-2.635a2.5 2.5 0 0 1 1.093-1.093C3.9 2 4.6 2 6 2s2.1 0 2.635.272a2.5 2.5 0 0 1 1.093 1.093C10 3.9 10 4.6 10 6v12c0 1.4 0 2.1-.272 2.635a2.5 2.5 0 0 1-1.093 1.092C8.1 22 7.4 22 6 22s-2.1 0-2.635-.273a2.5 2.5 0 0 1-1.093-1.092C2 20.1 2 19.4 2 18z" />
      <path strokeLinecap="round" d="M7 19H5" />
      <path d="m13.314 4.929l-2.142 2.142c-.578.578-.867.867-1.02 1.235C10 8.673 10 9.082 10 9.9v9.656l8.97-8.97c.99-.99 1.486-1.485 1.671-2.056a2.5 2.5 0 0 0 0-1.545c-.185-.57-.68-1.066-1.67-2.056s-1.486-1.485-2.056-1.67a2.5 2.5 0 0 0-1.545 0c-.571.185-1.066.68-2.056 1.67Z" />
      <path d="M6 22h12c1.4 0 2.1 0 2.635-.273a2.5 2.5 0 0 0 1.092-1.092C22 20.1 22 19.4 22 18s0-2.1-.273-2.635a2.5 2.5 0 0 0-1.092-1.092C20.1 14 19.4 14 18 14h-2.5" />
    </g>
  ),
  6: (
    <g fill="none">
      <path stroke="currentColor" strokeWidth={1.5} d="M11 10.5a5.5 5.5 0 1 1 11 0a5.5 5.5 0 0 1-11 0Z" />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M16.5 20v-4m0 4h3m-3 0h-3"
      />
      <path
        fill="currentColor"
        d="M2 11v-.75a.75.75 0 0 0-.75.75zm6 0h.75a.75.75 0 0 0-.75-.75zm-6 .75h6v-1.5H2zM7.25 11v6h1.5v-6zm-4.5 6v-6h-1.5v6zM5 19.25A2.25 2.25 0 0 1 2.75 17h-1.5A3.75 3.75 0 0 0 5 20.75zM7.25 17A2.25 2.25 0 0 1 5 19.25v1.5A3.75 3.75 0 0 0 8.75 17z"
      />
      <path stroke="currentColor" strokeWidth={1.5} d="M3 11h4V5.618a1 1 0 0 0-1.447-.894l-2 1A1 1 0 0 0 3 6.618z" />
    </g>
  ),
};

function ServiceIcon({ id }: { id: number }): React.JSX.Element {
  if (id === 5) return SERVICE_ICON_FACIAL;
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      {SERVICE_ICON_PATHS[id] ?? null}
    </svg>
  );
}

const DAY_GROUP_OPTIONS: ButtonGroupOption<DayPreset>[] = DAY_PRESETS.map(({ value, label }) => ({
  value,
  label,
}));
const SLOT_GROUP_OPTIONS: ButtonGroupOption<SlotPreset>[] = SLOT_PRESETS.map(({ value, label }) => ({
  value,
  label,
}));

function findDayLabel(value: DayPreset | undefined): string {
  return DAY_PRESETS.find((p) => p.value === value)?.label ?? '';
}

function findSlotLabel(value: SlotPreset | undefined): string {
  return SLOT_PRESETS.find((p) => p.value === value)?.label ?? '';
}

export default function Hero({ id = 'hero', initialFilters }: HeroProps): React.JSX.Element {
  const {
    filters,
    locationStatus,
    setServicios,
    setDonde,
    setDia,
    setFranja,
    clearCuando,
    requestLocation,
    clearLocation,
  } = useHeroFilters(initialFilters);
  const [dondeDraft, setDondeDraft] = useState<string | null>(null);
  const [dondeOpen, setDondeOpen] = useState(false);
  const [dondeVisible, setDondeVisible] = useState(false);
  const [dondeHighlight, setDondeHighlight] = useState(-1);
  const dondeInputRef = useRef<HTMLInputElement | null>(null);
  const dondePopperRef = useRef<HTMLDivElement | null>(null);
  const dondeCloseTimer = useRef<number | null>(null);
  const [cuandoOpen, setCuandoOpen] = useState(false);
  const [cuandoVisible, setCuandoVisible] = useState(false);
  const [cuandoFocused, setCuandoFocused] = useState(false);
  const cuandoInputRef = useRef<HTMLInputElement | null>(null);
  const cuandoRootRef = useRef<HTMLDivElement | null>(null);
  const cuandoPopperRef = useRef<HTMLDivElement | null>(null);
  const cuandoCloseTimer = useRef<number | null>(null);
  const ctaRef = useRef<HTMLAnchorElement | null>(null);
  useRipple(ctaRef);

  const dondeValue = dondeDraft ?? filters.donde;
  const isLocated = filters.lat !== undefined && filters.lng !== undefined;
  const hasCuando = filters.dia !== undefined || filters.franja !== undefined;

  const serviceOptions: AutocompleteOption[] = mockServices
    .filter((s) => s.active && s.isBookable)
    .map((s) => ({ id: s.id, name: s.name, icon: <ServiceIcon id={s.id} /> }));

  /**
   * Cuándo: una opción por grupo (Día | Horario). `setDia`/`setFranja`
   * alternan al recibir el valor vigente, así que tocar de nuevo una opción
   * del ButtonGroup la quita sin estado extra.
   */
  const openCuando = (): void => {
    if (cuandoOpen) return;
    if (cuandoCloseTimer.current !== null) {
      window.clearTimeout(cuandoCloseTimer.current);
      cuandoCloseTimer.current = null;
    }
    setCuandoOpen(true);
    // Grow del port: descubrir → reflow → is-visible (ver Autocomplete).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void cuandoPopperRef.current?.offsetWidth;
        setCuandoVisible(true);
      });
    });
  };

  const closeCuando = (): void => {
    if (!cuandoOpen) return;
    setCuandoVisible(false);
    cuandoCloseTimer.current = window.setTimeout(() => {
      setCuandoOpen(false);
      cuandoCloseTimer.current = null;
    }, 195);
  };

  const toggleCuando = (): void => {
    if (cuandoOpen) closeCuando();
    else openCuando();
  };

  const cuandoChips: React.ReactNode[] = [];
  if (filters.dia !== undefined) {
    cuandoChips.push(
      <span className="autocomplete__tag" key="dia">
        <span className="autocomplete__chip">
          <span className="autocomplete__chip-icon" aria-hidden="true">
            <CalendarIcon />
          </span>
          <span className="autocomplete__chip-label">{findDayLabel(filters.dia)}</span>
          <RippleButton
            className="autocomplete__chip-delete"
            aria-label="Quitar día seleccionado"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setDia(undefined)}
            dangerouslySetInnerHTML={{
              __html: `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICON_DELETE_D}"/></svg>`,
            }}
          />
        </span>
      </span>,
    );
  }
  if (filters.franja !== undefined) {
    cuandoChips.push(
      <span className="autocomplete__tag" key="franja">
        <span className="autocomplete__chip">
          <span className="autocomplete__chip-icon" aria-hidden="true">
            <ClockIcon />
          </span>
          <span className="autocomplete__chip-label">{findSlotLabel(filters.franja)}</span>
          <RippleButton
            className="autocomplete__chip-delete"
            aria-label="Quitar horario seleccionado"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setFranja(undefined)}
            dangerouslySetInnerHTML={{
              __html: `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICON_DELETE_D}"/></svg>`,
            }}
          />
        </span>
      </span>,
    );
  }

  const localityQuery = normalize(dondeValue);
  const localityOptions =
    localityQuery === ''
      ? [...LOCALITIES]
      : LOCALITIES.filter((name) => normalize(name).includes(localityQuery));

  const revealDonde = (): void => {
    setDondeOpen(true);
    setDondeHighlight(-1);
    // Grow del port: descubrir → reflow → is-visible (ver Autocomplete).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void dondePopperRef.current?.offsetWidth;
        setDondeVisible(true);
      });
    });
  };

  const openDonde = (): void => {
    // Si hay un cierre pendiente (fade-out de 195ms), se cancela y se revive:
    // sin esto, un refoco dentro de la ventana de cierre dejaba el popper
    // cerrado para siempre (el guard corría con el timer todavía vivo).
    if (dondeCloseTimer.current !== null) {
      window.clearTimeout(dondeCloseTimer.current);
      dondeCloseTimer.current = null;
      revealDonde();
      return;
    }
    if (!dondeOpen) revealDonde();
  };

  const closeDonde = (): void => {
    if (!dondeOpen) return;
    setDondeHighlight(-1);
    setDondeVisible(false);
    dondeCloseTimer.current = window.setTimeout(() => {
      setDondeOpen(false);
      dondeCloseTimer.current = null;
    }, 195);
  };

  const commitDondeDraft = (): void => {
    if (dondeDraft !== null && dondeDraft !== filters.donde) setDonde(dondeDraft);
    setDondeDraft(null);
  };

  const selectLocality = (name: string): void => {
    setDondeDraft(null);
    if (name !== filters.donde) setDonde(name);
    closeDonde();
    dondeInputRef.current?.focus();
  };

  const locationHint =
    locationStatus === 'locating'
      ? 'Buscando tu ubicación…'
      : locationStatus === 'located'
        ? 'Ubicación activada (se usa para distancia en M3).'
        : locationStatus === 'denied'
          ? 'Sin permiso de ubicación: podés usar texto libre igual.'
          : locationStatus === 'unsupported'
            ? 'Tu navegador no soporta geolocalización: usá texto libre.'
            : null;

  return (
    <section
      id={id}
      aria-label="Hero: buscar turno"
      data-testid="zone-hero"
      className="hero px-6 py-16 md:py-24"
      style={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div className="mx-auto w-full max-w-7xl text-center">
        <h1
          className="m-0"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 400,
            fontSize: 'clamp(56px, 8vw, 80px)',
            lineHeight: 1,
            letterSpacing: '-0.01em',
            color: 'var(--neutral-0)',
          }}
        >
          Encontrá tu lugar.{' '}
          <span className="hero-mark">
            <span className="hero-mark__text">Tu estilo.</span>
          </span>
        </h1>
        <p
          className="mx-auto mt-4 max-w-xl"
          style={{ color: 'var(--sage-200)', fontSize: 18, lineHeight: 1.6 }}
        >
          Contanos qué, dónde y cuándo. Te presentamos tus mejores opciones.
        </p>

        <form
          role="search"
          aria-label="Filtros rápidos"
          className="mt-8 grid text-left lg:grid-cols-[1fr_1fr_1fr_130px] lg:divide-x divide-y lg:divide-y-0 divide-[var(--neutral-200)]"
          style={{
            backgroundColor: 'var(--neutral-0)',
            border: '1px solid var(--neutral-200)',
            borderRadius: 20,
            boxShadow:
              '0 1px 2px rgba(32, 42, 30, 0.05), 0 16px 40px -16px rgba(32, 42, 30, 0.18)',
          }}
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="hero-field min-w-0 px-6 py-5">
            <Autocomplete
              id="hero-que"
              label="Qué"
              ariaLabel="Qué servicio necesitás"
              labelIcon={<LabelSearchIcon />}
              options={serviceOptions}
              value={filters.servicios}
              onChange={setServicios}
              limitTags={2}
            />
          </div>

          <div className="hero-field min-w-0 px-6 py-5">
            <div className="autocomplete autocomplete--full-width">
              <TextField
                id="hero-donde"
                label="Dónde"
                ariaLabel="Dónde: barrio o dirección"
                labelIcon={<LabelPinIcon />}
                type="text"
                autoComplete="off"
                role="combobox"
                aria-expanded={dondeOpen}
                aria-controls={dondeOpen ? 'hero-donde-listbox' : undefined}
                aria-activedescendant={
                  dondeOpen && dondeHighlight >= 0 ? `hero-donde-option-${dondeHighlight}` : undefined
                }
                value={dondeValue}
                inputRef={dondeInputRef}
                onChange={(e) => {
                  setDondeDraft(e.target.value);
                  openDonde();
                }}
                onFocus={() => openDonde()}
                onBlur={() => {
                  commitDondeDraft();
                  closeDonde();
                }}
                onKeyDown={(e) => {
                  const key = e.key;
                  if (key === 'ArrowDown' || key === 'ArrowUp') {
                    e.preventDefault();
                    if (!dondeOpen) {
                      openDonde();
                    } else if (localityOptions.length > 0) {
                      setDondeHighlight((current) => {
                        if (key === 'ArrowDown') return current >= localityOptions.length - 1 ? -1 : current + 1;
                        return current <= 0 ? localityOptions.length - 1 : current - 1;
                      });
                    }
                  } else if (key === 'Enter') {
                    const option = dondeHighlight >= 0 ? localityOptions[dondeHighlight] : undefined;
                    if (option !== undefined) {
                      e.preventDefault();
                      selectLocality(option);
                    } else {
                      e.currentTarget.blur();
                    }
                  } else if (key === 'Escape') {
                    if (dondeOpen) {
                      e.preventDefault();
                      closeDonde();
                    }
                  }
                }}
                endAdornment={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <IconButton
                      label="Limpiar dónde"
                      size="small"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setDondeDraft(null);
                        if (filters.donde !== '') setDonde('');
                        dondeInputRef.current?.focus();
                      }}
                      style={dondeValue.trim() === '' ? { visibility: 'hidden' } : undefined}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path fill="currentColor" d={ICON_CLOSE_D} />
                      </svg>
                    </IconButton>
                    <IconButton
                      label={isLocated ? 'Quitar mi ubicación' : 'Usar mi ubicación'}
                      aria-pressed={isLocated}
                      size="small"
                      disabled={locationStatus === 'locating'}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        closeDonde();
                        if (isLocated) clearLocation();
                        else requestLocation();
                      }}
                    >
                      <GpsIcon />
                    </IconButton>
                    <IconButton
                      label={dondeOpen ? 'Cerrar sugerencias' : 'Ver localidades'}
                      size="small"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        if (dondeOpen) closeDonde();
                        else {
                          openDonde();
                          dondeInputRef.current?.focus();
                        }
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        aria-hidden="true"
                        focusable="false"
                        style={dondeOpen ? { transform: 'rotate(180deg)' } : undefined}
                      >
                        <path fill="currentColor" d={ICON_POPUP_D} />
                      </svg>
                    </IconButton>
                  </span>
                }
              />
              <div
                ref={dondePopperRef}
                className={cn('autocomplete__popper', dondeVisible && 'is-visible')}
                hidden={!dondeOpen}
                onMouseDown={(e) => e.preventDefault()}
              >
                <div className="autocomplete__paper">
                  <ul
                    className="autocomplete__listbox"
                    id="hero-donde-listbox"
                    role="listbox"
                    aria-label="Localidades sugeridas"
                  >
                    {localityOptions.map((name, index) => (
                      <RippleOption
                        key={name}
                        id={`hero-donde-option-${index}`}
                        role="option"
                        aria-selected={false}
                        data-index={index}
                        className={cn('autocomplete__option', index === dondeHighlight && 'is-focused')}
                        onMouseMove={() => {
                          if (dondeHighlight !== index) setDondeHighlight(index);
                        }}
                        onClick={() => selectLocality(name)}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            marginRight: 8,
                            color: 'var(--sage-600)',
                          }}
                        >
                          <PinIcon />
                        </span>
                        <span>{name}</span>
                      </RippleOption>
                    ))}
                  </ul>
                  <p className="autocomplete__no-options" hidden={localityOptions.length > 0}>
                    Sin resultados
                  </p>
                </div>
              </div>
            </div>
            <p aria-live="polite" className="sr-only">
              {locationHint ?? ''}
            </p>
          </div>

          <div className="hero-field min-w-0 px-6 py-5">
            <div
              ref={cuandoRootRef}
              className={cn(
                'autocomplete',
                'autocomplete--full-width',
                'autocomplete--multiple',
                'autocomplete--has-popup-icon',
                hasCuando && 'autocomplete--has-clear-icon',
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
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    const target = e.target as HTMLElement;
                    if (target === e.currentTarget || target === cuandoInputRef.current) {
                      toggleCuando();
                      if (target === e.currentTarget) cuandoInputRef.current?.focus();
                    }
                  }}
                >
                  {cuandoChips}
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
                    onFocus={() => setCuandoFocused(true)}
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
                      className="autocomplete__indicator autocomplete__clear-indicator"
                      aria-label="Limpiar cuándo"
                      hidden={!hasCuando || cuandoFocused}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => clearCuando()}
                      dangerouslySetInnerHTML={{
                        __html: `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="${ICON_CLOSE_D}"/></svg>`,
                      }}
                    />
                    <RippleButton
                      className="autocomplete__indicator autocomplete__popup-indicator"
                      aria-label={cuandoOpen ? 'Cerrar selectores' : 'Elegir día y horario'}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        toggleCuando();
                        cuandoInputRef.current?.focus();
                      }}
                      dangerouslySetInnerHTML={{
                        __html: `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="${ICON_POPUP_D}"/></svg>`,
                      }}
                    />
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
                onMouseDown={(e) => e.preventDefault()}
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
                      value={filters.dia}
                      onChange={setDia}
                      ariaLabel="Elegir día"
                      size="small"
                    />
                    <p className="text-label mb-2 mt-4">Horario</p>
                    <ButtonGroup
                      options={SLOT_GROUP_OPTIONS}
                      value={filters.franja}
                      onChange={setFranja}
                      ariaLabel="Elegir franja horaria"
                      size="small"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <a
            ref={ctaRef}
            href="#explorer"
            data-testid="hero-cta"
            className="hero-cta button-base"
            aria-label="Descubrir opciones disponibles"
          >
            <span className="hero-cta__text">Descubrir</span>
            <span className="hero-cta__icon" aria-hidden="true">
              <span className="hero-cta__arrow" aria-hidden="true">
                <span className="hero-cta__arrow-top"></span>
                <span className="hero-cta__arrow-bottom"></span>
              </span>
            </span>
          </a>
        </form>
      </div>
    </section>
  );
}
