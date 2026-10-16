'use client';

/**
 * Groasis — Popup del OAuth de usuarios nuevos (architecture.md §5.6, pasos
 * 1-6 y 8). Es la máquina del flujo; el modal sólo pinta lo que devuelve.
 *
 * **Por qué un popup y no una navegación.** La home no se recarga: el modal
 * queda en cargando y vuelve con el alta abierta en el paso que falte. La
 * alternativa (redirect completo) se pierde cuando el popup es imposible, y
 * por eso cada `window.open` tiene su salida de redirect (§5.6 paso 8).
 *
 * **El orden dentro del gesto NO es cosmético.** `window.open` va primero y
 * **sincrónicamente**; el `await signIn(...)` después. Si se invirtiera, el
 * gesto del click ya se perdió y el navegador bloquea la ventana (medido).
 * El listener de `message` ya está registrado desde el montaje del hook, así
 * que cuando el popup vuelva tiene a quién avisarle.
 *
 * **Las ventanas no son todas iguales.** La primera es la pantalla de login
 * social del proveedor: el usuario la usa, va centrada y grande. La segunda es
 * el **rebote** (paso 6), y ahí lo que hay que poner delante de la persona
 * depende de lo que el proveedor le pida en esa vuelta: con Google vuelve solo
 * (el `login_hint` lo hace) y se abre de 1px fuera de pantalla; con Facebook
 * muestra un re-consentimiento que hay que leer y aceptar, así que se abre
 * igual que la primera y se la deja. Ver `popup-window.ts`.
 *
 * **Cuatro finales y ninguno deja el modal colgado:** `oauth-pending` (alta),
 * `oauth-done` (sesión verificada) y `oauth-error` (banda de error). Falta uno
 * más —el usuario cerró el popup a mano— y lo detecta `watchPopup`: como
 * `/oauth/finish` **también** se cierra solo cuando termina bien, la diferencia
 * la hace `receivedRef` (¿ya llegó un mensaje?), no el `closed`. El quinto es
 * el cortafuegos del rebote: sin él, una vuelta que no vuelve deja el modal en
 * "Creando…" para siempre.
 *
 * **Limitación conocida (no es un bug de la UI):** en el fallback redirect se
 * pierden los filtros. El `signIn` de la primera fase no lleva `callbackUrl` y
 * el ticket tampoco, así que la vuelta es a `/?oauth=pending`. Conservarlos
 * sería un cambio de backend (que la `callbackUrl` viaje en el pendiente).
 *
 * Lo que este módulo NO hace: decidir textos (son de `oauth-copy`), leer la
 * cookie (eso es `getOAuthPending`, en el servidor) ni crear cuentas.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

import { completeOAuthPending, getOAuthPending } from '@/lib/auth/actions';
import {
  isOAuthErrorCode,
  OAUTH_FINISH_PATH,
  OAUTH_MESSAGE_DONE,
  OAUTH_MESSAGE_ERROR,
  OAUTH_MESSAGE_PENDING,
} from '@/lib/auth/oauth-messages';
import type { OAuthPendingPublic, OAuthProviderId } from '@/lib/auth/oauth-pending';
import type { GenderValue } from '@/lib/validators/auth';
import {
  OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_INTERACTIVO,
  OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_SILENCIOSO,
} from '@/lib/ui-constants';

import {
  OAUTH_CANCELLED_MESSAGE,
  OAUTH_CONNECT_ERROR_MESSAGE,
  OAUTH_ERROR_MESSAGES,
} from './oauth-copy';
import { observarCierrePopup, type StopWatchingPopup } from './popup-watch';
import {
  geometriaPopup,
  popupFeatures,
  reboteDe,
  type PopupGeometria,
  type PopupVentana,
} from './popup-window';
import { leerSesion } from './session';

/** Lo que el paso de completado le pasa a `completeOAuthPending`. */
export interface OAuthCompletionValues {
  age: string;
  gender: GenderValue | undefined;
  surname: string;
  /** Email del provider: sirve para el `login_hint` del rebote. */
  email: string | null;
}

export interface UseOAuthPopupOptions {
  /** El modal está en cargando (el estado lo sube el padre: la X lo usa). */
  busy: boolean;
  setBusy: (busy: boolean) => void;
  /** Hay perfil pendiente: el modal abre el alta en el paso que falte. */
  onPending: (pending: OAuthPendingPublic) => void;
  /** Sesión verificada en el servidor: el modal se cierra. */
  onSuccess: () => void;
  /** Fallo o cancelación: mensaje para la banda de error. */
  onError: (message: string) => void;
}

export interface OAuthPopupApi {
  /** Proveedor del intento en curso (para el copy del botón). */
  provider: OAuthProviderId | null;
  /** Click en un botón social: abre el popup y dispara el `signIn`. */
  start: (provider: OAuthProviderId) => void;
  /** Submit del paso de completado: guarda el alta y relanza el OAuth. */
  completePending: (provider: OAuthProviderId, values: OAuthCompletionValues) => Promise<void>;
}

/**
 * Nombre de la ventana: **nuevo en cada intento**, a propósito.
 *
 * Reutilizar la del intento anterior suena prolijo y está mal: `resizeTo`/
 * `moveTo` sólo se permiten sobre ventanas del mismo origen o recién creadas
 * por el script, y una ventana reutilizada sigue siendo cross-origin (está en
 * el proveedor) en el instante en que se los pide — medido en Brave: tiran
 * `SecurityError`. Con nombre nuevo la ventana siempre nace same-origin, así
 * que la geometría se aplica sí o sí.
 *
 * Para que eso no acumule ventanas, `abrirPopup` cierra la anterior.
 */
function popupName(provider: OAuthProviderId, intento: number): string {
  return `groasis-oauth-${provider}-${intento}`;
}

/**
 * Parámetros de autorización del **rebote** (§5.6, paso 6).
 *
 * Sin esto, Google abre el **selector de cuenta** otra vez: el request no dice
 * con qué cuenta se está volviendo y, si hay más de una sesión en el
 * navegador, Google no tiene con cuál quedarse. `login_hint` es exactamente
 * para eso — y en el rebote esa cuenta **ya está conectada** (el usuario
 * acaba de entrar con ella), así que Google autoriza en silencio y vuelve al
 * callback. Es el "rebote silencioso" que el diseño daba por hecho.
 *
 * Va en el tercer parámetro de `signIn` (`authorizationParams`), que es la vía
 * pública de Auth.js para pasar parámetros **por request**: viajan en el query
 * del POST a `/api/auth/signin/:provider` y `@auth/core` los mergea **al
 * final** de la URL de autorización, o sea que pisan a la config del provider.
 * No hace falta tocar `providers.ts`, y el primer login no lleva hint porque
 * todavía no sabemos el email.
 *
 * Sólo Google: es el único de los dos que usa `login_hint` como "sesionó con
 * esta cuenta". Facebook se autoriza en silencio con su propia sesión, así que
 * mandarle un parámetro que no usa sería ruido.
 *
 * OJO (limitación que no es del código): si la pantalla de consentimiento de
 * Google está en modo **Testing** en Google Cloud Console, Google vuelve a
 * pedir confirmación en cada autorización *aunque* le demos el `login_hint`.
 * Eso se arregla publicando la pantalla, no desde acá.
 */
function authorizationParamsForRebounce(
  provider: OAuthProviderId,
  email: string | null,
): Record<string, string> {
  if (provider !== 'google' || email === null || email.trim() === '') return {};
  return { login_hint: email.trim().toLowerCase() };
}

/**
 * Manda la ventana del rebote **detrás** de la principal y le devuelve el foco.
 *
 * Sólo para el rebote **silencioso**: si la ventana es de 1px y nadie la mira,
 * no debe robarle el foco a la principal. El rebote interactivo va al revés —
 * al usuario hay que dejarle la ventana delante, que es justo lo que va a
 * necesitar.
 *
 * Va **dentro del gesto del click** (antes del primer `await`), que es el
 * único momento en que el navegador tiene la activación del usuario: más tarde
 * `focus()` se ignora. El `blur` del popup sólo funciona mientras sigue en
 * `about:blank` (mismo origen); cuando ya navegó al proveedor es cross-origin y
 * el navegador lo rechaza, sin romper nada.
 *
 * Es mejor-esfuerzo: la geometría es la garantía real, esto sólo suma que la
 * principal quede arriba del todo.
 */
function dejarPopupAtrás(popup: Window | null): void {
  try {
    popup?.blur();
  } catch {
    // Cross-origin o el navegador lo bloquea: no es motivo para cortar el flujo.
  }
  try {
    window.focus();
  } catch {
    // Ídem: algunos navegadores bloquean el foco programático.
  }
}

/**
 * Aplica tamaño y posición con `resizeTo`/`moveTo`, y reintenta por delta con
 * `moveBy`.
 *
 * Existe porque **`windowFeatures` no es confiable**: medido en Chromium, tanto
 * Brave como Edge ignoran `width`/`height`/`left`/`top` y abren el popup con la
 * geometría de la ventana principal. Las otras dos vías sí funcionan:
 *
 * | | `resizeTo` | `moveTo` | `moveBy` | centrado |
 * |---|---|---|---|---|
 * | Edge | ✅ | ✅ | ✅ | exacto |
 * | Brave | ✅ | ❌ | ❌ | no se puede |
 *
 * O sea: **el tamaño se controla en los dos**, la posición sólo en Edge. En
 * Brave no hay forma desde una web desviar dónde aparece el popup.
 *
 * El reintento por delta existe porque `moveTo` y `moveBy` no siempre coinciden
 * según el navegador, y el delta es el único que se puede verificar: se mira
 * dónde quedó la ventana y se corrige contra el objetivo. Si `moveTo` ya
 * acertó, no se hace nada.
 *
 * Tiene que correr **sincrónico y antes de navegar**: sólo se permite sobre
 * ventanas que el script acaba de abrir y mientras sigan siendo del mismo
 * origen —en cuanto el popup carga el proveedor es cross-origin y el navegador
 * tira `SecurityError`—. Por eso el nombre de la ventana es nuevo en cada
 * intento (ver `popupName`): es lo que garantiza el same-origin.
 *
 * Todo es mejor-esfuerzo: si el navegador lo rechaza, la ventana queda donde el
 * navegador quiso y el flujo sigue igual.
 */
function ajustarVentana(popup: Window | null, geometria: PopupGeometria): void {
  if (popup === null) return;

  try {
    popup.resizeTo(geometria.ancho, geometria.alto);
    popup.moveTo(geometria.left, geometria.top);
  } catch {
    // Cross-origin o bloqueado: ya no se puede hacer nada con esta ventana.
    return;
  }

  // `moveTo` fue inocuo (Brave): se reintenta por delta contra el objetivo.
  if (popup.screenX === geometria.left && popup.screenY === geometria.top) return;
  try {
    popup.moveBy(geometria.left - popup.screenX, geometria.top - popup.screenY);
  } catch {
    // El navegador tampoco mueve: la posición queda donde él quiso.
  }
}

export function useOAuthPopup({
  busy,
  setBusy,
  onPending,
  onSuccess,
  onError,
}: UseOAuthPopupOptions): OAuthPopupApi {
  const router = useRouter();
  const [provider, setProvider] = useState<OAuthProviderId | null>(null);
  /** Ya llegó un mensaje del popup: su cierre posterior NO es cancelación. */
  const receivedRef = useRef(false);
  /** Observador de cierre del intento en curso (o `null` si no hay popup). */
  const watcherRef = useRef<StopWatchingPopup | null>(null);
  /** Cortafuegos del rebote: si no llega nada, la ventana se cierra y el modal
   *  avisa (ver `completePending`). El plazo depende de si la ventana es
   *  invisible o si el usuario tiene que interactuar con ella. */
  const reboteTimeoutRef = useRef<number | null>(null);
  /** Intentos de apertura: cada ventana lleva nombre nuevo (ver `popupName`). */
  const intentoRef = useRef(0);
  /** Último popup abierto, para no dejar ventanas acumuladas. */
  const popupVivoRef = useRef<Window | null>(null);

  const stopWatching = useCallback((): void => {
    watcherRef.current?.();
    watcherRef.current = null;
    if (reboteTimeoutRef.current !== null) {
      window.clearTimeout(reboteTimeoutRef.current);
      reboteTimeoutRef.current = null;
    }
  }, []);

  /**
   * Abre la ventana del popup y le aplica la geometría.
   *
   * El nombre es nuevo en cada intento (ver `popupName`) y por eso la ventana
   * nace same-origin, que es lo que deja `ajustarVentana` hacer su trabajo. Antes
   * de abrir, se cierra la del intento anterior: sin nombre nuevo se acumularían
   * ventanas y sin esto se quedarían colgadas.
   */
  const abrirPopup = useCallback(
    (providerId: OAuthProviderId, ventana: PopupVentana): Window | null => {
      intentoRef.current += 1;
      popupVivoRef.current?.close();

      const popup = window.open(
        'about:blank',
        popupName(providerId, intentoRef.current),
        popupFeatures(ventana, window.screen),
      );
      popupVivoRef.current = popup;
      ajustarVentana(popup, geometriaPopup(ventana, window.screen));
      return popup;
    },
    [],
  );

  /**
   * Cierre manual del popup (el cuarto final del flujo). La lógica —el poll, el
   * `focus` de la ventana y el margen de gracia que distingue "cerró mal" de
   * "terminó bien y el mensaje está viajando"— vive en `popup-watch.ts`.
   */
  const watchPopup = useCallback(
    (popup: Window): void => {
      stopWatching();
      watcherRef.current = observarCierrePopup(
        popup,
        () => receivedRef.current,
        () => {
          setBusy(false);
          onError(OAUTH_CANCELLED_MESSAGE);
        },
      );
    },
    [onError, setBusy, stopWatching],
  );

  /**
   * Mensajes del popup. Se validan los dos lados: el origen (same-origin) y el
   * tipo. Lo que no sea del contrato se ignora en silencio — `window` es un
   * canal de `postMessage` abierto, no una línea confiable.
   */
  const handleMessage = useCallback(
    (event: MessageEvent): void => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: unknown; code?: unknown } | null;
      if (typeof data !== 'object' || data === null) return;
      if (
        data.type !== OAUTH_MESSAGE_PENDING &&
        data.type !== OAUTH_MESSAGE_DONE &&
        data.type !== OAUTH_MESSAGE_ERROR
      ) {
        return;
      }

      receivedRef.current = true;
      stopWatching();

      void (async (): Promise<void> => {
        if (data.type === OAUTH_MESSAGE_ERROR) {
          const code =
            typeof data.code === 'string' && isOAuthErrorCode(data.code) ? data.code : 'invalid';
          setBusy(false);
          onError(OAUTH_ERROR_MESSAGES[code]);
          return;
        }

        if (data.type === OAUTH_MESSAGE_PENDING) {
          router.refresh();
          const pending = await getOAuthPending();
          if (pending === null) {
            // El ticket entró pero no dejó pendiente válido (expiró o la cookie
            // no se pudo escribir). Fail-closed: no se abre el alta a medias.
            setBusy(false);
            onError(OAUTH_ERROR_MESSAGES.expired);
            return;
          }
          setBusy(false);
          onPending(pending);
          return;
        }

        // `oauth-done`: la señal sola no alcanza, se verifica la sesión.
        if (await leerSesion()) {
          router.refresh();
          onSuccess();
          return;
        }
        setBusy(false);
        onError(OAUTH_ERROR_MESSAGES.invalid);
      })();
    },
    [onError, onPending, onSuccess, router, setBusy, stopWatching],
  );

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopWatching();
    };
  }, [handleMessage, stopWatching]);

  /** Manda el popup a la URL que devolvió el `signIn`, o vuelve al error. */
  const sendPopup = useCallback(
    (popup: Window | null, url: string | null): void => {
      if (url === null) {
        popup?.close();
        setBusy(false);
        onError(OAUTH_CONNECT_ERROR_MESSAGE);
        return;
      }
      // Absoluta siempre: el popup arrancó en `about:blank`, así que una URL
      // relativa no tendría contra qué resolverse.
      const destino = new URL(url, window.location.origin).href;
      if (popup === null) {
        // Bloqueador de popups (o móvil sin opener): fallback redirect (§5.6
        // paso 8). Pierde los filtros (limitación conocida, ver cabecera).
        window.location.assign(destino);
        return;
      }
      popup.location.href = destino;
    },
    [onError, setBusy],
  );

  const start = useCallback(
    (providerId: OAuthProviderId): void => {
      if (busy) return;
      receivedRef.current = false;
      stopWatching();
      setProvider(providerId);
      setBusy(true);

      // 1) Ventana VACÍA y sincrónica, dentro del gesto del click. Centrada y
      //    con espacio: acá el usuario sí tiene que elegir su cuenta, tanto en
      //    Google como en Facebook. El centro se calcula y además se reafirma
      //    con `moveTo`, porque `windowFeatures` no es confiable (ver
      //    `ajustarVentana`).
      const popup = abrirPopup(providerId, 'login');
      if (popup !== null) watchPopup(popup);

      // 2) Recién ahora el `signIn`: el listener de `message` ya está
      //    registrado (montaje del hook), así que el popup tiene a quién avisar.
      //
      // `callbackUrl: '/oauth/finish'` es lo que hace que **la ventana se
      // cierre sola también cuando la cuenta YA existe**. Sin esto, Auth.js
      // redirige el popup a `window.location.href` (la home) y queda ahí
      // mostrando la página mientras la ventana principal espera un mensaje que
      // nunca llega — el modal se queda en "Conectando con Google…" para
      // siempre. Con `/oauth/finish` el popup cae en la ruta que, sin ticket y
      // con sesión, avisa `oauth-done` y se cierra (medido).
      //
      // Para el usuario NUEVO no cambia nada: ahí lo que manda es el ticket que
      // devuelve `callbacks.signIn`, que pisa cualquier `callbackUrl`.
      void signIn(providerId, { redirect: false, callbackUrl: OAUTH_FINISH_PATH })
        .catch(() => null)
        .then((res) =>
          sendPopup(popup, res !== null && typeof res.url === 'string' ? res.url : null),
        );
    },
    [abrirPopup, busy, sendPopup, setBusy, stopWatching, watchPopup],
  );

  const completePending = useCallback(
    async (providerId: OAuthProviderId, values: OAuthCompletionValues): Promise<void> => {
      if (busy || values.gender === undefined) return;
      receivedRef.current = false;
      stopWatching();
      setProvider(providerId);
      setBusy(true);

// El rebote también necesita su popup en el gesto del submit: la Server
      // Action es un `await` y después el navegador bloquearía la ventana.
      //
      // La ventana depende del proveedor (paso 6): el rebote de Google vuelve
      // solo con el `login_hint`, así que va de 1px fuera de pantalla y no le
      // saca el foco a la principal; el de Facebook muestra un consentimiento
      // que hay que aceptar, así que va centrada y con espacio, como la primera.
      const rebote: PopupVentana = reboteDe(providerId);
      const popup = abrirPopup(providerId, rebote);
      if (rebote === 'rebote-silencioso') dejarPopupAtrás(popup);
      if (popup !== null) watchPopup(popup);

      /**
       * Cortafuegos: si no llega `oauth-done` ni `oauth-error`, la ventana se
       * cierra y el modal avisa. Sin esto el modal queda en "Creando…" para
       * siempre cuando el proveedor no devuelve nada. El plazo depende de la
       * ventana: el rebote silencioso debería tardar ~1s, pero el interactivo
       * tiene que darle al usuario tiempo real para leer y aceptar.
       */
      reboteTimeoutRef.current = window.setTimeout(
        () => {
          reboteTimeoutRef.current = null;
          if (receivedRef.current) return;
          stopWatching();
          popup?.close();
          setBusy(false);
          onError(OAUTH_ERROR_MESSAGES.invalid);
        },
        rebote === 'rebote-silencioso'
          ? OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_SILENCIOSO
          : OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_INTERACTIVO,
      );

      const guardado = await completeOAuthPending({
        age: values.age,
        gender: values.gender,
        // Vacío = "no lo toqué": en el servidor gana el del proveedor.
        ...(values.surname.trim() !== '' ? { surname: values.surname.trim() } : {}),
      }).catch(() => null);

      if (guardado === null || !guardado.ok) {
        popup?.close();
        setBusy(false);
        onError(guardado === null ? OAUTH_ERROR_MESSAGES.invalid : guardado.error);
        return;
      }

      // Vuelta del rebote: el proveedor ya tiene sesión del primer intento y el
      // backend ve el pendiente `ready`, así que crea la cuenta y deja caer el
      // popup en `/oauth/finish`, que avisa `oauth-done`. En Google el
      // `login_hint` es lo que evita que vuelva a abrir el selector de cuenta
      // (ver `authorizationParamsForRebounce`); Facebook no tiene equivalente y
      // por eso su rebote necesita ventana (ver `reboteDe`).
      const res = await signIn(
        providerId,
        { redirect: false, callbackUrl: OAUTH_FINISH_PATH },
        authorizationParamsForRebounce(providerId, values.email),
      )
        .catch(() => null)
        .then((r) => (r !== null && typeof r.url === 'string' ? r.url : null));

      sendPopup(popup, res);
    },
    [abrirPopup, busy, onError, sendPopup, setBusy, stopWatching, watchPopup],
  );

  return { provider, start, completePending };
}