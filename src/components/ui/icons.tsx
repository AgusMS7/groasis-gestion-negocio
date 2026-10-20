'use client';

/**
 * Groasis — Barrel de iconos (`@/components/ui/icons`, punto único de entrada).
 *
 * Los iconos simples viven acá (hogar único): `TrashIcon`, `BroomIcon`,
 * `GpsIcon`, `CheckIcon`, `CalendarDateIcon`, `UserRoundIcon`, `LogoutIcon`.
 * `ServiceIcon` (lookup por id de servicio) y `GoogleIcon`/`FacebookIcon`
 * (logos a color) son módulos con lógica y se quedan en sus archivos — se
 * re-exportan acá para que el import sea uno solo.
 * Todos son SVG del port o de sus mismas librerías (nunca librería npm,
 * nunca dibujo propio salvo `TrashIcon`, documentado ahí).
 *
 * Excepción documentada (§1.4.1): `header-icons.tsx` y `hero-icons.tsx` NO se
 * re-exportan acá. Son sets feature-scoped —datos de paths + componentes que
 * los usan juntos, acoplados a su feature (`ICONO_POR_SECCION` usa el tipo
 * `SeccionFiltro` del header; los del hero usan sus tamaños de campo)— y
 * moverlos al barrel arrastraría esos tipos al `ui`. El barrel es para
 * iconos compartidos (`TrashIcon`, `GpsIcon`, …), logos y lookups.
 */

/**
 * Groasis — Tacho de quitar filtro (dibujo propio, monocromo `currentColor`:
 * sin rojo fuera del sistema). Decorativo: el click lo atiende el botón que
 * lo contiene. La tapa anima por CSS al hover del botón
 * (`button:hover .chip__trash-lid`; quieto con `prefers-reduced-motion`).
 * Lo comparten pills del header, chips y X del Hero y el Autocomplete.
 */
export function TrashIcon({ size = 14 }: { size?: number }): React.JSX.Element {  return (
    <svg
      className="chip__trash"
      viewBox="0 -10 64 74"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        <rect x="16" y="24" width="32" height="30" rx="3" ry="3" />
        <g className="chip__trash-lid">
          <rect x="12" y="12" width="40" height="6" rx="2" ry="2" />
          <rect x="26" y="8" width="12" height="4" rx="2" ry="2" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Groasis — Escoba de "borrar todo" (streamline-plump:clean-broom-wipe,
 * verbatim Iconify, Streamline CC BY 4.0, atribución en footer M6).
 * El "borrar todo" barre, no tira: la usa el `Limpiar todo` del footer
 * del panel y los limpiadores de campo del panel. La hero no la usa
 * (decisión usuario: pocos filtros, se quita por chip con el tacho).
 * El borrado de UN item (chips, pills) sigue con tacho (`TrashIcon`).
 * Asset guardado por decisión del usuario aunque la hero no lo use.
 */
export function BroomIcon({ size = 16 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      className="broom-icon"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3}
      >
        <path d="M5.185 31.954C6.529 26.914 10.638 23 15.854 23c4.895 0 8.164 4.425 8.056 9.32l-.057 2.569a7 7 0 0 0 2.097 5.154l1.106 1.086c1.586 1.557.66 4.224-1.555 4.408c-2.866.237-6.41.463-9.501.463c-3.982 0-7.963-.375-10.45-.666c-1.472-.172-2.558-1.428-2.417-2.902c.32-3.363 1.174-7.188 2.052-10.478" />
        <path d="M20 24.018c1.68-6.23 3.462-12.468 4.853-18.773c.219-.993-.048-2.01-1-2.365a8 8 0 0 0-.717-.226a8 8 0 0 0-.734-.162c-1.002-.17-1.742.578-2.048 1.547c-1.96 6.191-3.542 12.522-5.213 18.792M45 45H35m7-8H32m7-8H29m-18.951 8.75c-.167 1.5 0 5.2 2 8m5-7.75s0 5 2.951 7.5" />
      </g>
    </svg>
  );
}

/**
 * Groasis — icono GPS (solar:gps-linear).
 *
 * No está en el port (118 svg solar sin gps): se trae de la misma librería
 * Solar/480 Design, CC BY 4.0, estilo linear 1.5. Dibuja con stroke (no fill
 * como los bold del port). Lo comparten el Dónde del Hero y el
 * `SuggestControl` del panel de filtros.
 */
export function GpsIcon({ size = 18 }: { size?: number }): React.JSX.Element {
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

/**
 * Groasis — check de paso completado (`MuiStepIcon` completed / CheckCircle
 * del asset, verbatim `showcase-port/js/stepper.js` `CHECK_PATH`).
 *
 * El port no exporta un componente React (solo el string del path en su JS
 * vanilla), así que el SVG vive acá como hogar único. El `fill` es
 * `currentColor` como en el asset — el color lo trae `.step-icon`.
 */
export function CheckIcon({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      className={className ?? 'step-icon step-icon--completed'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm-2 17l-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8l-9 9z" />
    </svg>
  );
}

/**
 * Groasis — cierre (SVG del port, `pages/feedback/dialog.html`, botonera del
 * app-bar del demo 656-fullscreen). Traído verbatim: los dos `path`, con su
 * `fill` y su `fill-rule` originales. Lo usa la X del `Dialog`.
 */
export function CloseIcon({ size = 20 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="none" fillRule="evenodd">
        <path d="m12.593 23.258-1.518-1.518.071-.035q.016-.005.024-.005l.071-.035q.016-.005.024-.005.054 0 .093.037t.067.093l1.32 1.373q.07.074.17.074t.164-.065q.073-.072.073-.17t-.065-.164l-1.414-1.414q-.142-.142-.284-.284-.142-.142-.284-.284-.142-.142-.284-.284-.142-.142-.284-.284-.142-.142-.284-.284-.142-.142-.284-.284l1.414-1.414q.073-.072.146-.146.072-.072.146-.146.072-.072.146-.146.072-.072.146-.146l4.243-4.243q.073-.072.146-.146.072-.072.146-.146.072-.072.146-.146.072-.072.146-.146l.707.707-1.414 1.414-.707-.707-.707.707 1.414 1.414-1.414 1.414-.707-.707-.707.707 1.414 1.414-1.414 1.414-1.414-1.414z" />
      </g>
      <path
        fill="currentColor"
        d="m12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414l5.657-5.657z"
      />
    </svg>
  );
}

/**
 * Re-exports para punto único de entrada. `ServiceIcon` resuelve el icono por
 * id de servicio y los sociales son logos a color: tienen lógica y se quedan
 * en sus módulos.
 */
export { ServiceIcon } from './service-icons';
export { FacebookIcon, GoogleIcon } from './social-icons';

/**
 * Groasis — calendario (Solar `calendar-date-bold`, verbatim Iconify, Solar
 * CC BY 4.0, atribución en footer M6). Lo usa el item "Mis reservas" del
 * desplegable de sesión.
 */
export function CalendarDateIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        <path d="M7.75 2.5C7.75 2.08579 7.41421 1.75 7 1.75C6.58579 1.75 6.25 2.08579 6.25 2.5V4.07926C4.81067 4.19451 3.86577 4.47737 3.17157 5.17157C2.47737 5.86577 2.19451 6.81067 2.07926 8.25H21.9207C21.8055 6.81067 21.5226 5.86577 20.8284 5.17157C20.1342 4.47737 19.1893 4.19451 17.75 4.07926V2.5C17.75 2.08579 17.4142 1.75 17 1.75C16.5858 1.75 16.25 2.08579 16.25 2.5V4.0129C15.5847 4 14.839 4 14 4H10C9.16097 4 8.41527 4 7.75 4.0129V2.5Z" />
        <path fill-rule="evenodd" d="M22 12C22 11.161 22 10.4153 21.9871 9.75H2.0129C2 10.4153 2 11.161 2 12V14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14V12ZM14 12.25C13.0335 12.25 12.25 13.0335 12.25 14V16C12.25 16.9665 13.0335 17.75 14 17.75C14.9665 17.75 15.75 16.9665 15.75 16V14C15.75 13.0335 14.9665 12.25 14 12.25ZM14 13.75C13.8619 13.75 13.75 13.8619 13.75 14V16C13.75 16.1381 13.8619 16.25 14 16.25C14.1381 16.25 14.25 16.1381 14.25 16V14C14.25 13.8619 14.1381 13.75 14 13.75ZM10.787 12.3071C11.0673 12.4232 11.25 12.6967 11.25 13V17C11.25 17.4142 10.9142 17.75 10.5 17.75C10.0858 17.75 9.75 17.4142 9.75 17V14.8107L9.53033 15.0303C9.23744 15.3232 8.76256 15.3232 8.46967 15.0303C8.17678 14.7374 8.17678 14.2626 8.46967 13.9697L9.96967 12.4697C10.1842 12.2552 10.5068 12.191 10.787 12.3071Z" clip-rule="evenodd" />
      </g>
    </svg>
  );
}

/**
 * Groasis — cuenta (Solar `user-rounded-bold`, verbatim Iconify, Solar
 * CC BY 4.0, atribución en footer M6). Lo usa el item "Mi cuenta" del
 * desplegable de sesión.
 */
export function UserRoundIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        <circle cx="12" cy="6" r="4" />
        <ellipse cx="12" cy="17" rx="7" ry="4" />
      </g>
    </svg>
  );
}

/**
 * Groasis — salir (Solar `logout-bold`, vía Iconify API, Solar CC BY 4.0,
 * atribución en footer M6). Elegido entre `logout`/`logout-2`/`logout-3`:
 * es el único con la flecha hacia la DERECHA saliendo (convención de cerrar
 * sesión); `logout-2` apunta a la izquierda y lee como "entrar". Lo usa el
 * item "Cerrar sesión" del desplegable de sesión.
 */
export function LogoutIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        <path d="M12 7.75C12 8.69281 11.9999 9.16414 11.707 9.45703C11.4141 9.74992 10.9428 9.75 10 9.75C8.75736 9.75 7.75 10.7574 7.75 12C7.75 13.2426 8.75736 14.25 10 14.25C10.9428 14.25 11.4141 14.2501 11.707 14.543C11.9999 14.8359 12 15.3072 12 16.25V20C7.58172 20 4 16.4183 4 12C4 7.58172 7.58172 4 12 4V7.75Z" />
        <path d="M16.4697 8.46973C16.7626 8.17683 17.2374 8.17683 17.5303 8.46973L20.5303 11.4697C20.8232 11.7626 20.8232 12.2374 20.5303 12.5303L17.5303 15.5303C17.2374 15.8232 16.7626 15.8232 16.4697 15.5303C16.1768 15.2374 16.1768 14.7626 16.4697 14.4697L18.1895 12.75H10C9.58579 12.75 9.25 12.4142 9.25 12C9.25 11.5858 9.58579 11.25 10 11.25H18.1895L16.4697 9.53027C16.1768 9.23738 16.1768 8.76262 16.4697 8.46973Z" />
      </g>
    </svg>
  );
}

/* ==========================================================================
   MDI — Material Design Icons (Pictogrammers), Apache 2.0.
   Grid 24px, `currentColor`. Se usan para el ENCAJE de la card (el glyph) y
   las dos señales de calidad (★ rating, ♥ favorito).

   El glyph del encaje NO lleva check: es un círculo con distintos NIVELES DE
   PINTADO (lleno / medio / vacío) — la forma carga el significado y el color
   no (regla de la identidad: el fit nunca se comunica solo por color).
   ========================================================================== */

/** Círculo lleno — el local encaja con todo lo pedido. */
export function CircleFullIcon({ size = 20 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12,2A10,10,0,0,0,2,12A10,10,0,0,0,22,12A10,10,0,0,0,12,2Z"
      />
    </svg>
  );
}

/** Círculo medio — el local encaja a medias (le falta algo). */
export function CircleHalfIcon({ size = 20 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 2A10 10 0 0 0 2 12A10 10 0 0 0 12 22A10 10 0 0 0 22 12A10 10 0 0 0 12 2M12 4A8 8 0 0 1 20 12A8 8 0 0 1 12 20V4Z"
      />
    </svg>
  );
}

/** Círculo en trazo — el local no encaja (está en otro rango). */
export function CircleEmptyIcon({ size = 20 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12,20A8,8,0,0,1,4,12A8,8,0,0,1,12,4A8,8,0,0,1,20,12A8,8,0,0,1,12,20M12,2A10,10,0,0,0,2,12A10,10,0,0,0,12,22A10,10,0,0,0,22,12A10,10,0,0,0,12,2Z"
      />
    </svg>
  );
}

/** Estrella — la calidad del negocio (el rating es de la barbería, no del profesional). */
export function StarIcon({ size = 14 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"
      />
    </svg>
  );
}

/** Corazón — el favorito. */
export function HeartIcon({ size = 18 }: { size?: number }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5C2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"
      />
    </svg>
  );
}
