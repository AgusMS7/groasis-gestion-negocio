'use client';

/**
 * Groasis — Iconos de la Hero (Zona 1 de `screens.md`).
 *
 * Extraídos de `Hero.tsx`: SVG inline (nunca librería npm) — Qué
 * `icon-park-outline:makeups` (Icon Park/Apache 2.0); Dónde label + lista
 * `solar:point-on-map-bold-duotone` y chip `solar:map-point-wave-bold-duotone`
 * (Solar/480 Design, CC BY 4.0); solar calendar/clock (643) + X y chevron del
 * template `js/autocomplete.js` §Iconos. Faltante del port (excepción
 * `decisions.md` § Iconos externos, con crédito diferido a M6).
 * Comportamiento intacto: solo cambió el hogar.
 */

/** solar:point-on-map-bold-duotone, cara A (sólida al 50%, verbatim Iconify). */
export const ICON_POINT_ON_MAP_D_A =
  'M3 13.0368C3 11.9338 3 11.3823 3.39264 11.0607C3.53204 10.9465 3.70147 10.8551 3.89029 10.7922C4.42213 10.6151 5.12109 10.7895 6.51901 11.1383C7.58626 11.4046 8.11989 11.5377 8.6591 11.5239C8.85714 11.5189 9.05401 11.4991 9.24685 11.465C9.77191 11.3721 10.2399 11.1386 11.176 10.6715L12.5583 9.98161C13.7574 9.38327 14.3569 9.0841 15.0451 9.01511C15.7333 8.94613 16.4168 9.11668 17.7839 9.45779L18.9487 9.74842C19.9387 9.99544 20.4337 10.119 20.7169 10.413C21 10.707 21 11.0976 21 11.8788V17.9632C21 19.0662 21 19.6177 20.6074 19.9393C20.468 20.0535 20.2985 20.1449 20.1097 20.2078C19.5779 20.3849 18.8789 20.2105 17.481 19.8617C16.4137 19.5954 15.8801 19.4623 15.3409 19.4761C15.1429 19.4811 14.946 19.5009 14.7532 19.535C14.2281 19.6279 13.7601 19.8614 12.824 20.3285L11.4417 21.0184C10.2426 21.6167 9.64311 21.9159 8.95493 21.9849C8.26674 22.0539 7.58319 21.8833 6.21609 21.5422L5.05132 21.2516C4.06129 21.0046 3.56627 20.881 3.28314 20.587C3 20.293 3 19.9024 3 19.1212V13.0368Z';
/** solar:point-on-map-bold-duotone, cara B (pin, verbatim, `fill-rule` + `clip-rule` evenodd). */
export const ICON_POINT_ON_MAP_D_B =
  'M12 2C8.68629 2 6 4.55211 6 7.70031C6 10.8238 7.91499 14.4687 10.9028 15.7721C11.5993 16.076 12.4007 16.076 13.0972 15.7721C16.085 14.4687 18 10.8238 18 7.70031C18 4.55211 15.3137 2 12 2ZM12 10C13.1046 10 14 9.10457 14 8C14 6.89543 13.1046 6 12 6C10.8954 6 10 6.89543 10 8C10 9.10457 10.8954 10 12 10Z';
/** solar:map-point-wave-bold-duotone, cara A (onda al 50%, verbatim Iconify). */
export const ICON_MAP_WAVE_D_A =
  'M19.7165 20.3624C21.143 19.5846 22 18.5873 22 17.5C22 16.3475 21.0372 15.2961 19.4537 14.5C17.6226 13.5794 14.9617 13 12 13C9.03833 13 6.37738 13.5794 4.54631 14.5C2.96285 15.2961 2 16.3475 2 17.5C2 18.6525 2.96285 19.7039 4.54631 20.5C6.37738 21.4206 9.03833 22 12 22C15.1066 22 17.8823 21.3625 19.7165 20.3624Z';
/** solar:map-point-wave-bold-duotone, cara B (pin, verbatim, `fill-rule` + `clip-rule` evenodd). */
export const ICON_MAP_WAVE_D_B =
  'M5 8.51464C5 4.9167 8.13401 2 12 2C15.866 2 19 4.9167 19 8.51464C19 12.0844 16.7658 16.2499 13.2801 17.7396C12.4675 18.0868 11.5325 18.0868 10.7199 17.7396C7.23416 16.2499 5 12.0844 5 8.51464ZM12 11C13.1046 11 14 10.1046 14 9C14 7.89543 13.1046 7 12 7C10.8954 7 10 7.89543 10 9C10 10.1046 10.8954 11 12 11Z';
/** Chevron del template `js/autocomplete.js` §Iconos (popup indicator, verbatim). */
export const ICON_POPUP_D =
  'M12 16a1 1 0 0 1-.64-.23l-6-5a1 1 0 1 1 1.28-1.54L12 13.71l5.36-4.32a1 1 0 0 1 1.41.15a1 1 0 0 1-.14 1.46l-6 4.83A1 1 0 0 1 12 16';
/** solar:calendar-date-bold, cara A (verbatim, va dentro de `<g fill>`). */
export const ICON_CALENDAR_D_A =
  'M7.75 2.5C7.75 2.08579 7.41421 1.75 7 1.75C6.58579 1.75 6.25 2.08579 6.25 2.5V4.07926C4.81067 4.19451 3.86577 4.47737 3.17157 5.17157C2.47737 5.86577 2.19451 6.81067 2.07926 8.25H21.9207C21.8055 6.81067 21.5226 5.86577 20.8284 5.17157C20.1342 4.47737 19.1893 4.19451 17.75 4.07926V2.5C17.75 2.08579 17.4142 1.75 17 1.75C16.5858 1.75 16.25 2.08579 16.25 2.5V4.0129C15.5847 4 14.839 4 14 4H10C9.16097 4 8.41527 4 7.75 4.0129V2.5Z';
/** solar:calendar-date-bold, cara B (verbatim, `fill-rule` + `clip-rule` evenodd). */
export const ICON_CALENDAR_D_B =
  'M22 12C22 11.161 22 10.4153 21.9871 9.75H2.0129C2 10.4153 2 11.161 2 12V14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14V12ZM14 12.25C13.0335 12.25 12.25 13.0335 12.25 14V16C12.25 16.9665 13.0335 17.75 14 17.75C14.9665 17.75 15.75 16.9665 15.75 16V14C15.75 13.0335 14.9665 12.25 14 12.25ZM14 13.75C13.8619 13.75 13.75 13.8619 13.75 14V16C13.75 16.1381 13.8619 16.25 14 16.25C14.1381 16.25 14.25 16.1381 14.25 16V14C14.25 13.8619 14.1381 13.75 14 13.75ZM10.787 12.3071C11.0673 12.4232 11.25 12.6967 11.25 13V17C11.25 17.4142 10.9142 17.75 10.5 17.75C10.0858 17.75 9.75 17.4142 9.75 17V14.8107L9.53033 15.0303C9.23744 15.3232 8.76256 15.3232 8.46967 15.0303C8.17678 14.7374 8.17678 14.2626 8.46967 13.9697L9.96967 12.4697C10.1842 12.2552 10.5068 12.191 10.787 12.3071Z';
/** solar:clock-circle-bold (verbatim, `fill-rule` evenodd). */
export const ICON_CLOCK_D =
  'M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 7.25C11.5858 7.25 11.25 7.58579 11.25 8V12C11.25 12.1989 11.3291 12.3896 11.4697 12.5303L13.9697 15.0303C14.2626 15.3232 14.7374 15.3232 15.0303 15.0303C15.3232 14.7374 15.3232 14.2626 15.0303 13.9697L12.75 11.6895V8C12.75 7.58579 12.4142 7.25 12 7.25Z';

/** Icono del floating label Qué (16px, icon-park-outline:makeups, verbatim
 *  Iconify 48px: se dibuja con stroke, no fill como los bold del port). */
export function LabelQueIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" width={16} height={16} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth={4}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M44 24c0 11.046-8.954 20-20 20S4 35.046 4 24S12.954 4 24 4"
        />
        <path d="m37.61 9.472l.255.786h.827l-.669.486l.255.786l-.668-.486l-.669.486l.255-.786l-.668-.486h.826z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 31s2 4 8 4s8-4 8-4" />
        <circle cx="17" cy="22" r="3" />
        <circle cx="31" cy="22" r="3" />
      </g>
    </svg>
  );
}

/** Icono del floating label Dónde (16px, solar:point-on-map-bold-duotone). */
export function LabelPinIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path opacity=".5" d={ICON_POINT_ON_MAP_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_POINT_ON_MAP_D_B} />
      </g>
    </svg>
  );
}

/** Icono del floating label Cuándo (16px, solar:calendar-date-bold del port). */
export function LabelCalendarIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d={ICON_CALENDAR_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_CALENDAR_D_B} />
      </g>
    </svg>
  );
}

/** Icono del chip de ubicación (16px, solar:map-point-wave-bold-duotone). */
export function MapWaveIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path opacity=".5" d={ICON_MAP_WAVE_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_MAP_WAVE_D_B} />
      </g>
    </svg>
  );
}

/** Iconos de chips y lista (16–18px, mismos paths del port). */
export function CalendarIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d={ICON_CALENDAR_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_CALENDAR_D_B} />
      </g>
    </svg>
  );
}

export function ClockIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d={ICON_CLOCK_D} />
    </svg>
  );
}

export function PinIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path opacity=".5" d={ICON_POINT_ON_MAP_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_POINT_ON_MAP_D_B} />
      </g>
    </svg>
  );
}
