/**
 * Contrato compartido del flujo OAuth de usuarios nuevos (architecture.md §5.6)
 * que pueden importar tanto el servidor como el cliente: rutas, códigos de error
 * y tipos de mensaje `postMessage`.
 *
 * Vive separado de `oauth-pending.ts` a propósito: aquel módulo usa
 * `next-auth/jwt` (cripto de servidor) y no debe entrar al bundle del cliente.
 * Acá solo hay constantes y tipos.
 */

/** Ruta pública y liviana a la que vuelve el popup. */
export const OAUTH_FINISH_PATH = '/oauth/finish';

/**
 * Códigos de error que viajan al popup (`#e=<code>`) y que el modal traduce a
 * mensajes. `'expired'`/`'invalid'` los emite la ruta `/oauth/finish`;
 * `'existing-account'` y `'profile'` los emite `callbacks.signIn` (§5.6, paso 7).
 */
export const OAUTH_ERROR_CODES = ['existing-account', 'profile', 'expired', 'invalid'] as const;
export type OAuthErrorCode = (typeof OAUTH_ERROR_CODES)[number];

/** Valida un código de error recibido por la URL antes de reenviarlo al opener. */
export function isOAuthErrorCode(value: string): value is OAuthErrorCode {
  return (OAUTH_ERROR_CODES as readonly string[]).includes(value);
}

/**
 * Tipos de mensaje del popup hacia el opener (AuthModal). Emisor y receptor
 * validan `event.origin === window.location.origin` (solo same-origin).
 */
export const OAUTH_MESSAGE_PENDING = 'groasis:oauth-pending';
export const OAUTH_MESSAGE_DONE = 'groasis:oauth-done';
export const OAUTH_MESSAGE_ERROR = 'groasis:oauth-error';

export type OAuthMessageType =
  | typeof OAUTH_MESSAGE_PENDING
  | typeof OAUTH_MESSAGE_DONE
  | typeof OAUTH_MESSAGE_ERROR;

/** Payload de `postMessage`. `code` solo aplica a `OAUTH_MESSAGE_ERROR`. */
export interface OAuthMessage {
  type: OAuthMessageType;
  code?: OAuthErrorCode;
}
