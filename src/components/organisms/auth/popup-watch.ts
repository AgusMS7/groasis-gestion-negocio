'use client';

/**
 * Groasis — Detección del cierre manual del popup de OAuth.
 *
 * Es el cuarto final del flujo (architecture.md §5.6, paso 7): el usuario cierra
 * la ventana del proveedor a mano y no llega ningún mensaje. Sin esto el modal
 * queda en cargando para siempre.
 *
 * **Por qué el `closed` no alcanza.** `/oauth/finish` **también** se cierra
 * sola cuando termina bien (justo después del `postMessage`), así que un
 * `popup.closed === true` no distingue "el usuario se fue" de "terminó bien y
 * el mensaje está viajando". La diferencia la hace `yaRecibio()` y el margen de
 * gracia: si en 400 ms no llegó nada, fue cancelación.
 *
 * **Por qué dos señales.** El `focus` de la ventana principal llega en el acto
 * (el popup la pierde) y es el camino rápido; el poll es la red de seguridad
 * para cuando el foco no vuelve (ventana minimizada, otra pestaña delante).
 * Ambas se limpian juntas, con el mismo `stop`.
 */

import { OAUTH_POPUP_CLOSE_GRACE_MS, OAUTH_POPUP_POLL_MS } from '@/lib/ui-constants';

/** Corta la observación (llamar al recibir un mensaje, al reintentar o al desmontar). */
export type StopWatchingPopup = () => void;

/**
 * @param popup - La ventana del proveedor, ya abierta.
 * @param yaRecibio - Si ya llegó un mensaje del popup (entonces no es cancelación).
 * @param onCancelado - El usuario cerró el popup antes de que el proveedor conteste.
 */
export function observarCierrePopup(
  popup: Window,
  yaRecibio: () => boolean,
  onCancelado: () => void,
): StopWatchingPopup {
  let poll: number | null = null;
  let gracia: number | null = null;
  const controller = new AbortController();

  const stop: StopWatchingPopup = (): void => {
    if (poll !== null) {
      window.clearTimeout(poll);
      poll = null;
    }
    if (gracia !== null) {
      window.clearTimeout(gracia);
      gracia = null;
    }
    controller.abort();
  };

  const declararCancelado = (): void => {
    gracia = null;
    if (yaRecibio()) return;
    onCancelado();
  };

  const tick = (): void => {
    poll = null;
    if (yaRecibio()) return;
    if (!popup.closed) {
      poll = window.setTimeout(tick, OAUTH_POPUP_POLL_MS);
      return;
    }
    if (gracia !== null) return;
    gracia = window.setTimeout(declararCancelado, OAUTH_POPUP_CLOSE_GRACE_MS);
  };

  window.addEventListener(
    'focus',
    () => {
      if (!popup.closed) return;
      tick();
    },
    { signal: controller.signal },
  );
  poll = window.setTimeout(tick, OAUTH_POPUP_POLL_MS);

  return stop;
}