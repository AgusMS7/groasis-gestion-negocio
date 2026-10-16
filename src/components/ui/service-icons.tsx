'use client';

/**
 * Groasis — Icono descriptivo por servicio (14px, slot `autocomplete__chip-icon`,
 * patrón del chip 525). Lo comparten el Hero (chips del Qué) y el panel de
 * filtros (Servicios, igual que la Hero por decisión 2026-09-24).
 *
 * Solar no trae barbería en el port (118 svg sin tijera/navaja), así que 5
 * vienen de la misma librería Solar/480 Design (CC BY 4.0) y 1 del port
 * (eva:smiling-face-fill, demo 638):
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

export function ServiceIcon({ id }: { id: number }): React.JSX.Element {
  if (id === 5) return SERVICE_ICON_FACIAL;
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden="true" focusable="false">
      {SERVICE_ICON_PATHS[id] ?? null}
    </svg>
  );
}
