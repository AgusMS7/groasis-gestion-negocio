'use client';

/**
 * Groasis — La demo interactiva del pin (preview/explorer, sólo dev).
 *
 * Es un componente cliente por tres estados que el CSS no puede saber solo:
 *
 *  1. el **cierre**: la animación de cierre (el brote en espejo,
 *     `pin-cierre`) corre al salir el hover/foco, pero no puede correr en
 *     la carga de la página — si corriera, la minicard oculta titilaría un
 *     frame. El atributo `data-abrio` (que el CSS exige para el cierre) se
 *     pone la primera vez que el pin recibe hover o foco.
 *  2. el **clickeado**: el pin es un toggle (`aria-pressed`): al click la
 *     minicard queda FIJA (abierta aunque el hover salga) y el pin se
 *     queda alzado y más grande — el pin "en mano". Atributo
 *     `data-pin='clickeado'` para el CSS.
 *  3. el **desclickeado (decisión del usuario, 2026-10-23)**: la minicard
 *     se OCULTA — aunque el puntero siga sobre el glifo (el hover solo la
 *     pediría). La marca `data-cierre` la impone y el mouseleave del pin
 *     la limpia: oculta hasta re-entrar (el hover no pesca una minicard
 *     que el usuario acaba de mandar cerrar).
 *
 * El abierto en reposo lo maneja el CSS, con una regla del contrato
 * (corrección del usuario, 2026-10-23): **el gatillo es el glifo** — el
 * hover de la caja alrededor no abre nada (el corredor invisible del pin
 * hasta la minicard forma parte del botón, para que el viaje del puntero
 * no corte la minicard en el hueco).
 *
 * Semántica de clicks: el click del PIN es el toggle de la minicard; el
 * popup directo (M5) queda para el click de la MINICARD.
 *
 * El pin usa `GlifoEncaje variante="forma"`: la plenitud con filete blanco,
 * el mismo glifo que usamos en la card y en toda la superficie (corrección
 * del usuario, 2026-10-23: el demo anterior usaba la `gota`, un experimento,
 * y no era el glifo elegido).
 */

import { useCallback, useState } from 'react';
import { GlifoEncaje, GLIFO_TAMANO_BASE } from '@/components/organisms/explorer/GlifoEncaje';
import {
  TenantMinicard,
  type TenantMinicardProps,
} from '@/components/organisms/explorer/TenantMinicard';

interface PinDemoProps {
  card: TenantMinicardProps['card'];
  serviciosElegidos: TenantMinicardProps['serviciosElegidos'];
  /** Deja la minicard abierta a fuego (para capturar; sólo dev). */
  fija?: boolean;
}

export function PinDemo({ card, serviciosElegidos, fija }: PinDemoProps): React.JSX.Element {
  const [abrio, setAbrio] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [cerrado, setCerrado] = useState(false);
  const abrir = useCallback(() => {
    setAbrio(true);
  }, []);

  return (
    <div
      className="pin-demo"
      data-abrio={abrio ? 'si' : undefined}
      data-fija={fija ? 'si' : undefined}
      data-pin={pinned ? 'clickeado' : undefined}
      data-cierre={cerrado ? 'si' : undefined}
    >
      <div className="pin-demo__escenario">
        <button
          type="button"
          className="pin-demo__pin"
          aria-pressed={pinned}
          aria-label={`Fijar la minicard de ${card.name}`}
          onMouseEnter={abrir}
          onFocus={abrir}
          // Al salir el glifo, la marca del desclickeado se limpia: si el
          // usuario re-entra, el hover vuelve a abrir — lo nuevo rendido.
          onMouseLeave={() => {
            setCerrado(false);
          }}
          onBlur={() => {
            setCerrado(false);
          }}
          onClick={() => {
            const clavado = !pinned;
            setPinned(clavado);
            // Descligar = la minicard se oculta a la fuerza (aunque el
            // puntero siga encima); cligar = se reabre viva.
            setCerrado(!clavado);
          }}
        >
          <GlifoEncaje fit="full" variante="forma" size={GLIFO_TAMANO_BASE} />
        </button>
        <div className="pin-demo__tarjeta">
          <TenantMinicard card={card} serviciosElegidos={serviciosElegidos} />
        </div>
      </div>
    </div>
  );
}
