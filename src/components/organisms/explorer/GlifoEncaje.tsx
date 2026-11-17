'use client';

/**
 * Groasis — El glifo del encaje (M3).
 *
 * El glifo es la **plenitud**: un círculo con distintos niveles de pintado.
 * La forma carga el significado y el color no: la identidad prohíbe
 * comunicar el encaje sólo por color (`DESIGN.md` §5).
 *
 * **La familia es siempre el mismo círculo**: lleno · medio (partido
 * **verticalmente**) · vacío. El círculo medio es un círculo *medio lleno*
 * (la mitad izquierda pintada, la derecha vacía), no un medio círculo: así
 * la silueta no cambia entre niveles y el filete blanco funciona en los tres.
 *
 * **Por qué una figura y no un ícono del catálogo**: el glifo no representa
 * un objeto (no hay tal cosa en Iconify que sea "encaja a medias"), es una
 * **marca de dato** — el mismo lenguaje de un semáforo o de un medidor. Por
 * eso son primitivas (círculo, medio círculo, anillo) y no un ícono.
 *
 * **Y por qué tiene que servir de pin**: el mismo componente va a ser el pin
 * del mapa (M4), así que el tratamiento tiene que aguantar los dos usos:
 *
 * - `forma` — la plenitud en salvia (ámbar si es la recomendada) con un
 *   **filete blanco** y una sombra suave. El filete es el patrón de los
 *   marcadores de mapa (Salesforce: "doble borde con contorno blanco
 *   constante" → siempre ≥11:1 contra cualquier fondo; Mapbox: "iconos
 *   blancos con trazo" sobre terreno variable) y es lo que hace legible el
 *   glifo sobre una foto cualquiera.
 * - `seco` — la misma plenitud en blanco con sombra. Sin color: el color
 *   queda sólo para la recomendada.
 * - `gota` — el pin clásico (gota) con la plenitud adentro: un pin clavado
 *   en la foto.
 * - `gota-forma` — la gota del pin con la plenitud de `forma` adentro (la
 *   silueta del mapa y el mismo lenguaje de niveles).
 * - `gota-corte` — la gota sólida con la plenitud como **corte** (marca
 *   blanca): el cuerpo tiene masa y el nivel no depende de un trazo fino.
 * - `gota-punto` — la gota en trazo con el **punto** en el centro (el pin de
 *   los mapas): el nivel lo dice el punto.
 */

import type { SearchFit } from '@/lib/validators/search';

/** Las seis variantes de tratar el glifo (se comparan en `/preview/card`). */
export type VarianteGlifo = 'forma' | 'seco' | 'gota' | 'gota-forma' | 'gota-corte' | 'gota-punto';

/**
 * El tamaño base del glifo en TODA la superficie — la card grande no le pasa
 * `size`, así que comparte este default. Quien necesite el mismo tamaño (el
 * pin del demo, el mapa) lo importa: no se adivina, se iguala.
 * 26px (decisión del usuario, 2026-10-23, ajustado desde 30): a 20 el pin
 * del mapa quedaba chico para el dedo y la mirada; 26 mantiene el filete
 * legible a esa escala sin comerse la cabeza de la card.
 */
export const GLIFO_TAMANO_BASE = 26;

/** El fit también se dice con palabras (no sólo con la forma). */
const TEXTO_FIT: Record<SearchFit, string> = {
  full: 'Encaja con todo',
  partial: 'Encaja a medias',
  exploring: 'No encaja',
};

/** La mitad **izquierda** del círculo (`sweep 0` = el arco va por la izquierda). */
const MEDIA_VERTICAL = 'M12 4.5A7.5 7.5 0 0 0 12 19.5Z';

/** El pin clásico (gota), con la punta abajo. */
const GOTA = 'M12 2.5c-4.7 0-8.5 3.8-8.5 8.5 0 6.3 8.5 10.5 8.5 10.5s8.5-4.2 8.5-10.5c0-4.7-3.8-8.5-8.5-8.5Z';

interface GlifoEncajeProps {
  fit: SearchFit;
  /** La Recomendada: el glifo va en ámbar (es el pin ámbar del mapa). */
  destacada?: boolean;
  variante?: VarianteGlifo;
  size?: number;
}

export function GlifoEncaje({
  fit,
  destacada = false,
  variante = 'forma',
  size = GLIFO_TAMANO_BASE,
}: GlifoEncajeProps): React.JSX.Element {
  const color = destacada ? 'var(--amber-500)' : 'var(--sage-600)';

  /** `forma` — la plenitud con filete. */
  const forma = (): React.JSX.Element => {
    if (fit === 'full') {
      return (
        <>
          <circle cx="12" cy="12" r="9" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="7.5" fill={color} />
        </>
      );
    }
    if (fit === 'partial') {
      return (
        <>
          {/* El filete: un círculo un poco más grande detrás, para que el
              contorno sea el del círculo entero y no el de la mitad. */}
          <circle cx="12" cy="12" r="8.6" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d={MEDIA_VERTICAL} fill={color} />
          <circle cx="12" cy="12" r="7.5" fill="none" stroke={color} strokeWidth="2" />
        </>
      );
    }
    return (
      <>
        <circle cx="12" cy="12" r="8.6" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="12" cy="12" r="7.5" fill="none" stroke={color} strokeWidth="2" />
      </>
    );
  };

  /** `seco` — la misma plenitud, en blanco y con sombra. */
  const formaSeca = (): React.JSX.Element => {
    if (fit === 'full') return <circle cx="12" cy="12" r="7.5" fill="#FFFFFF" />;
    if (fit === 'partial') {
      return (
        <>
          <path d={MEDIA_VERTICAL} fill="#FFFFFF" />
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </>
      );
    }
    return <circle cx="12" cy="12" r="6.8" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />;
  };

  /** `gota` — el pin clásico con la plenitud adentro, en blanco. */
  const gota = (): React.JSX.Element => (
    <>
      <path d={GOTA} fill={color} stroke="#FFFFFF" strokeWidth="2.5" paintOrder="stroke" />
      {fit === 'full' && <circle cx="12" cy="10.5" r="3.4" fill="#FFFFFF" />}
      {fit === 'partial' && <path d="M12 7.1a3.4 3.4 0 0 0 0 6.8z" fill="#FFFFFF" />}
      {fit === 'exploring' && (
        <circle cx="12" cy="10.5" r="2.6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
      )}
    </>
  );

  /** `gota-forma` — la plenitud de la variante 1, tal cual, dentro de una
   *  gota de mapa. Último experimento: la silueta del pin (la gota) con el
   *  mismo lenguaje de niveles adentro. */
  const gotaForma = (): React.JSX.Element => (
    <>
      <path d={GOTA} fill={color} stroke="#FFFFFF" strokeWidth="2.5" paintOrder="stroke" />
      {fit === 'full' && <circle cx="12" cy="10.4" r="3.5" fill="#FFFFFF" />}
      {fit === 'partial' && (
        <>
          {/* La mitad VERTICAL, como en la variante 1 (el mismo lenguaje). */}
          <path d="M12 6.9a3.5 3.5 0 0 0 0 7z" fill="#FFFFFF" />
          <circle cx="12" cy="10.4" r="3.5" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
        </>
      )}
      {fit === 'exploring' && (
        <circle cx="12" cy="10.4" r="2.7" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
      )}
    </>
  );

  /** `gota-corte` — la gota sólida con la plenitud como corte blanco. */
  const gotaCorte = (): React.JSX.Element => (
    <>
      <path d={GOTA} fill={color} stroke="#FFFFFF" strokeWidth="2.5" paintOrder="stroke" />
      {fit === 'partial' && <rect x="8.4" y="7.1" width="7.2" height="1.8" fill="#FFFFFF" />}
      {fit === 'exploring' && (
        <circle cx="12" cy="10.5" r="3" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
      )}
    </>
  );

  /** `gota-punto` — la gota en trazo con el punto en el centro (pin de mapa). */
  const gotaPunto = (): React.JSX.Element => (
    <>
      <path d={GOTA} fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
      {fit === 'full' && <circle cx="12" cy="10.5" r="3" fill={color} />}
      {fit === 'partial' && <path d="M12 7.5a3 3 0 0 0 0 6z" fill={color} />}
      {fit === 'exploring' && (
        <circle cx="12" cy="10.5" r="2.4" fill="none" stroke={color} strokeWidth="1.8" />
      )}
    </>
  );

  return (
    <span className="glifo" data-variante={variante} data-destacada={destacada ? 'si' : undefined}>
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        className="glifo__svg"
      >
        {variante === 'forma' && forma()}
        {variante === 'seco' && formaSeca()}
        {variante === 'gota' && gota()}
        {variante === 'gota-forma' && gotaForma()}
        {variante === 'gota-corte' && gotaCorte()}
        {variante === 'gota-punto' && gotaPunto()}
      </svg>
      <span className="sr-only">{TEXTO_FIT[fit]}</span>
    </span>
  );
}
