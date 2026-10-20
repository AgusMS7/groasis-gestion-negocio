'use client';

/**
 * Groasis — Iconos de la barra rápida del header (extraídos de `SiteHeader.tsx`).
 *
 * SVG inline (nunca librería npm): sort `solar:sort-from-top-to-bottom-bold`
 * (rota 180° al abrir, decisión 2026-09-24) + caras B de point-on-map,
 * map-wave, calendar y clock del port (demo 643) para las pills. Precio y
 * Distancia van **sin** ícono (los de rango no lo tenían y no hay uno de
 * precio en el set): el ícono ordena la lectura de los chips, no tiene que
 * cubrir todos. Solar/480 Design CC BY 4.0.
 * Comportamiento intacto: solo cambió el hogar.
 */

import type { SeccionFiltro } from '@/hooks/use-filtros-activos';

/** solar:sort-from-top-to-bottom-bold (verbatim Iconify, Solar CC BY 4.0).
 *  Abierto rota 180° con transición (un solo icono, decisión 2026-09-24). */
export const ICON_SORT_D =
  'M17 3.25C17.4142 3.25 17.75 3.58579 17.75 4V17.75L19.4 15.55C19.6485 15.2186 20.1186 15.1515 20.45 15.4C20.7814 15.6485 20.8485 16.1186 20.6 16.45L17.6 20.45C17.4063 20.7083 17.0691 20.8136 16.7628 20.7115C16.4566 20.6094 16.25 20.3228 16.25 20V4C16.25 3.58579 16.5858 3.25 17 3.25ZM7.25 6C7.25 5.58579 7.58579 5.25 8 5.25H13C13.4142 5.25 13.75 5.58579 13.75 6C13.75 6.41421 13.4142 6.75 13 6.75H8C7.58579 6.75 7.25 6.41421 7.25 6ZM5.25 11C5.25 10.5858 5.58579 10.25 6 10.25H13C13.4142 10.25 13.75 10.5858 13.75 11C13.75 11.4142 13.4142 11.75 13 11.75H6C5.58579 11.75 5.25 11.4142 5.25 11ZM3.25 16C3.25 15.5858 3.25 15.25 4 15.25H13C13.4142 15.25 13.75 15.5858 13.75 16C13.75 16.4142 13.4142 16.75 13 16.75H4C3.58579 16.75 3.25 16.4142 3.25 16Z';
/** solar:point-on-map cara B + solar:map-point-wave cara B (verbatim Iconify,
 *  Solar/480 Design CC BY 4.0) y calendar/clock del port (demo 643). */
const ICON_MAP_WAVE_D_B =
  'M5 8.51464C5 4.9167 8.13401 2 12 2C15.866 2 19 4.9167 19 8.51464C19 12.0844 16.7658 16.2499 13.2801 17.7396C12.4675 18.0868 11.5325 18.0868 10.7199 17.7396C7.23416 16.2499 5 12.0844 5 8.51464ZM12 11C13.1046 11 14 10.1046 14 9C14 7.89543 13.1046 7 12 7C10.8954 7 10 7.89543 10 9C10 10.1046 10.8954 11 12 11Z';
const ICON_MAP_WAVE_D_A =
  'M19.7165 20.3624C21.143 19.5846 22 18.5873 22 17.5C22 16.3475 21.0372 15.2961 19.4537 14.5C17.6226 13.5794 14.9617 13 12 13C9.03833 13 6.37738 13.5794 4.54631 14.5C2.96285 15.2961 2 16.3475 2 17.5C2 18.6525 2.96285 19.7039 4.54631 20.5C6.37738 21.4206 9.03833 22 12 22C15.1066 22 17.8823 21.3625 19.7165 20.3624Z';
const ICON_CALENDAR_D_A =
  'M7.75 2.5C7.75 2.08579 7.41421 1.75 7 1.75C6.58579 1.75 6.25 2.08579 6.25 2.5V4.07926C4.81067 4.19451 3.86577 4.47737 3.17157 5.17157C2.47737 5.86577 2.19451 6.81067 2.07926 8.25H21.9207C21.8055 6.81067 21.5226 5.86577 20.8284 5.17157C20.1342 4.47737 19.1893 4.19451 17.75 4.07926V2.5C17.75 2.08579 17.4142 1.75 17 1.75C16.5858 1.75 16.25 2.08579 16.25 2.5V4.0129C15.5847 4 14.839 4 14 4H10C9.16097 4 8.41527 4 7.75 4.0129V2.5Z';
const ICON_CALENDAR_D_B =
  'M22 12C22 11.161 22 10.4153 21.9871 9.75H2.0129C2 10.4153 2 11.161 2 12V14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14V12ZM14 12.25C13.0335 12.25 12.25 13.0335 12.25 14V16C12.25 16.9665 13.0335 17.75 14 17.75C14.9665 17.75 15.75 16.9665 15.75 16V14C15.75 13.0335 14.9665 12.25 14 12.25ZM14 13.75C13.8619 13.75 13.75 13.8619 13.75 14V16C13.75 16.1381 13.8619 16.25 14 16.25C14.1381 16.25 14.25 16.1381 14.25 16V14C14.25 13.8619 14.1381 13.75 14 13.75ZM10.787 12.3071C11.0673 12.4232 11.25 12.6967 11.25 13V17C11.25 17.4142 10.9142 17.75 10.5 17.75C10.0858 17.75 9.75 17.4142 9.75 17V14.8107L9.53033 15.0303C9.23744 15.3232 8.76256 15.3232 8.46967 15.0303C8.17678 14.7374 8.17678 14.2626 8.46967 13.9697L9.96967 12.4697C10.1842 12.2552 10.5068 12.191 10.787 12.3071Z';
const ICON_CLOCK_D =
  'M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 7.25C11.5858 7.25 11.25 7.58579 11.25 8V12C11.25 12.1989 11.3291 12.3896 11.4697 12.5303L13.9697 15.0303C14.2626 15.3232 14.7374 15.3232 15.0303 15.0303C15.3232 14.7374 15.3232 14.2626 15.0303 13.9697L12.75 11.6895V8C12.75 7.58579 12.4142 7.25 12 7.25Z';

/** Iconos de campo de las pills (14px, mismos dibujos del Hero). */
function PillQueIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" width={14} height={14} aria-hidden="true" focusable="false">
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

function PillDondeIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path opacity=".5" d={ICON_MAP_WAVE_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_MAP_WAVE_D_B} />
      </g>
    </svg>
  );
}

function PillDiaIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d={ICON_CALENDAR_D_A} />
        <path fillRule="evenodd" clipRule="evenodd" d={ICON_CALENDAR_D_B} />
      </g>
    </svg>
  );
}

function PillFranjaIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      <g fill="currentColor" fillRule="evenodd" d={ICON_CLOCK_D} />
    </svg>
  );
}

/** eva:search-fill (verbatim del port, demo 638): la lupa de "Buscar local". */
const ICON_SEARCH_D =
  'm20.71 19.29l-3.4-3.39A7.92 7.92 0 0 0 19 11a8 8 0 1 0-8 8a7.92 7.92 0 0 0 4.9-1.69l3.39 3.4a1 1 0 0 0 1.42 0a1 1 0 0 0 0-1.42M5 11a6 6 0 1 1 6 6a6 6 0 0 1-6-6';

function PillLocalIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={ICON_SEARCH_D} />
    </svg>
  );
}

/**
 * El ícono de cada sección. Precio y Distancia van **sin** ícono (los de rango
 * no lo tenían y no hay uno de precio en el set del header): el ícono ordena la
 * lectura de los chips, no tiene que cubrir todos.
 */
export const ICONO_POR_SECCION: Record<SeccionFiltro, React.ReactNode | undefined> = {
  servicios: <PillQueIcon />,
  ubicacion: <PillDondeIcon />,
  local: <PillLocalIcon />,
  dia: <PillDiaIcon />,
  hora: <PillFranjaIcon />,
  precio: undefined,
};
