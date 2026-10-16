/**
 * Groasis — Copy del flujo OAuth de usuarios nuevos (architecture.md §5.6).
 *
 * Todo el texto que el modal dice sobre el OAuth vive acá, en un módulo sin
 * React y sin servidor: así el modal no decide nombres de proveedor ni redacta
 * mensajes, y los dos caminos que abren el modal (el popup y el fallback
 * `?oauth=pending`) muestran exactamente las mismas palabras.
 *
 * Los mensajes son cortos a propósito: van en la **banda de la X**, que recorta
 * a dos renglones (`port.css` §AUTH). Un texto largo no puede empujar el
 * contenido del modal.
 *
 * `OAuthProviderId` y `OAuthErrorCode` son **tipos**: el import se borra al
 * compilar, así que este módulo no arrastra `next-auth/jwt` (cripto de
 * servidor) al bundle del cliente.
 */

import type { OAuthErrorCode } from '@/lib/auth/oauth-messages';
import type { OAuthProviderId } from '@/lib/auth/oauth-pending';

/** Cómo se llama a cada proveedor en el texto del modal. */
export const OAUTH_PROVIDER_LABEL: Record<OAuthProviderId, string> = {
  google: 'Google',
  facebook: 'Facebook',
};

/** Etiqueta del botón social cuando está quieto. */
export function oauthContinueLabel(provider: OAuthProviderId): string {
  return `Continuar con ${OAUTH_PROVIDER_LABEL[provider]}`;
}

/**
 * Etiqueta del botón social con el popup abierto. El botón queda deshabilitado
 * con este texto: es lo que dice el modal entero durante la espera, sin sumar
 * una fila que agrande el layout.
 */
export function oauthConnectingLabel(provider: OAuthProviderId): string {
  return `Conectando con ${OAUTH_PROVIDER_LABEL[provider]}…`;
}

/**
 * Un mensaje por código del contrato (`groasis:oauth-error`). El código lo
 * emite el backend; el texto es de acá.
 */
export const OAUTH_ERROR_MESSAGES: Record<OAuthErrorCode, string> = {
  'existing-account': 'Email ya registrado. Probá con el método original.',
  profile: 'No pudimos leer tu perfil. Probá de nuevo.',
  expired: 'El registro expiró. Volvé a intentar.',
  invalid: 'No pudimos completar el ingreso. Probá de nuevo.',
};

/** El usuario cerró el popup a mano antes de que el proveedor conteste. */
export const OAUTH_CANCELLED_MESSAGE = 'Cancelaste el ingreso. Podés intentar de nuevo.';

/** El `signIn` no devolvió una URL a la que mandar el popup (red o proveedor). */
export const OAUTH_CONNECT_ERROR_MESSAGE = 'No se pudo conectar. Probá de nuevo.';