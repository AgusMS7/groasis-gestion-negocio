/**
 * Groasis — Geometría del popup del OAuth.
 *
 * Va aparte y en funciones puras porque la posición depende de `window.screen`
 * (que no existe en un test) y porque así la cuenta se puede verificar sin
 * navegador: el centro y el hueco fuera de pantalla son aritmética, no magia.
 *
 * **No hay dos ventanas sino tres,** porque lo que hay que poner delante de la
 * persona depende de lo que el proveedor le va a pedir:
 *
 * - **`login`** (paso 1, siempre): la pantalla de login social. Ahí se elige
 *   cuenta y se autoriza, así que va **centrada y con espacio**. El centro se
 *   calcula explícitamente en vez de dejarlo al navegador: "sin `left`/`top` el
 *   navegador lo centra" no se cumple en todos los casos (medido: aparecía
 *   desplazada).
 * - **`rebote-silencioso`** (paso 6, Google): vuelve al callback sin mostrar
 *   nada. Va de 1px y fuera de la pantalla: si el navegador respeta la
 *   geometría es invisible, y como dura ~1s nunca llega a molestar.
 * - **`rebote-interactivo`** (paso 6, Facebook): vuelve al callback pero el
 *   proveedor muestra un consentimiento que la persona tiene que leer y
 *   aceptar (medido). Va exactamente como el login —centrada y con espacio—
 *   porque es una pantalla más, sólo que chica.
 *
 * `left`/`top` son absolutos respecto de la **pantalla**, no de la ventana que
 * llama: por eso se calculan contra `availWidth`/`availHeight`.
 *
 * En una pantalla más chica que la ventana (monitor raro, escala alta) se
 * pega al borde en vez de dar negativo: una posición negativa dejaría la
 * ventana fuera de la pantalla, que es peor que tapar un poco.
 */

import type { OAuthProviderId } from '@/lib/auth/oauth-pending';
import {
  OAUTH_POPUP_HEIGHT,
  OAUTH_POPUP_HIDDEN_HEIGHT,
  OAUTH_POPUP_HIDDEN_WIDTH,
  OAUTH_POPUP_OFFSCREEN_MARGIN_PX,
  OAUTH_POPUP_WIDTH,
} from '@/lib/ui-constants';

/** La parte de `window.screen` que hace falta (lo que hace falta, no más). */
export interface PopupScreen {
  availWidth: number;
  availHeight: number;
}

/** Para qué es la ventana: el nombre dice qué espera la persona, no la geometría. */
export type PopupVentana = 'login' | 'rebote-silencioso' | 'rebote-interactivo';

/** Los cuatro números que definen dónde y cómo de grande se abre la ventana. */
export interface PopupGeometria {
  ancho: number;
  alto: number;
  left: number;
  top: number;
}

/**
 * Qué ventana usa el **rebote** de cada proveedor.
 *
 * No es una preferencia: es lo que el proveedor hace en la segunda vuelta.
 * Google, con el `login_hint` y la sesión ya abierta, autoriza solo y vuelve.
 * Facebook en cambio muestra su pantalla de re-consentimiento (`flow=gdpr`) y
 * espera un click —mandarle una ventana de 1px sería colgar el flujo hasta el
 * cortafuegos.
 */
export function reboteDe(proveedor: OAuthProviderId): PopupVentana {
  return proveedor === 'google' ? 'rebote-silencioso' : 'rebote-interactivo';
}

/** Cuadro de la ventana en píxeles de pantalla, listo para `moveTo`/`resizeTo`. */
export function geometriaPopup(
  ventana: PopupVentana,
  pantalla: PopupScreen,
): PopupGeometria {
  const visible = ventana !== 'rebote-silencioso';
  const ancho = visible ? OAUTH_POPUP_WIDTH : OAUTH_POPUP_HIDDEN_WIDTH;
  const alto = visible ? OAUTH_POPUP_HEIGHT : OAUTH_POPUP_HIDDEN_HEIGHT;

  if (!visible) {
    // Fuera de la pantalla: `left` MAYOR que el ancho útil. El margen se suma
    // (al revés que en las ventanas visibles) para caer del todo afuera.
    return {
      ancho,
      alto,
      left: pantalla.availWidth + OAUTH_POPUP_OFFSCREEN_MARGIN_PX,
      top: OAUTH_POPUP_OFFSCREEN_MARGIN_PX,
    };
  }

  return {
    ancho,
    alto,
    left: Math.max(0, Math.round((pantalla.availWidth - ancho) / 2)),
    top: Math.max(0, Math.round((pantalla.availHeight - alto) / 2)),
  };
}

/**
 * `windowFeatures` del popup. `popup=yes` y **sin** `noopener`: el popup
 * necesita `window.opener` para avisarle al modal por `postMessage`
 * (architecture.md §5.6, paso 4).
 */
export function popupFeatures(ventana: PopupVentana, pantalla: PopupScreen): string {
  const { ancho, alto, left, top } = geometriaPopup(ventana, pantalla);
  return `popup=yes,width=${ancho},height=${alto},left=${left},top=${top}`;
}