/**
 * Groasis — Marcador `?oauth=pending` de la URL (fallback del popup,
 * architecture.md §5.6 paso 8).
 *
 * Cuando el popup es imposible (bloqueador, móvil sin opener), `/oauth/finish`
 * se carga en la ventana principal y vuelve a la home con `?oauth=pending`. Es
 * lo único que queda para que el modal sepa que hay un alta a medio hacer, y
 * es de **un solo uso**: si no se limpia, un refresh reintentaría el alta desde
 * el principio.
 *
 * Son dos funciones puras (sin `window`, sin router) justamente para poder
 * probar el marcador y su limpieza sin navegador: el filtro de la URL es
 * lógica, no infraestructura.
 */

/** Clave del marcador en la query. */
const OAUTH_PARAM = 'oauth';

/** Valor que significa "hay un alta pendiente de completar". */
const OAUTH_PENDING_VALUE = 'pending';

/** ¿La URL viene del fallback redirect con un alta pendiente? */
export function tieneMarcadorOAuthPending(search: string): boolean {
  return new URLSearchParams(search).get(OAUTH_PARAM) === OAUTH_PENDING_VALUE;
}

/**
 * La misma query sin el marcador. Devuelve `''` cuando no queda nada (para
 * armar `pathname + ''`), y conserva el resto de los filtros: el fallback los
 * pierde por otra razón (§5.6) y esta función no tiene que reproducirlas.
 */
export function limpiarMarcadorOAuthPending(search: string): string {
  const params = new URLSearchParams(search);
  if (params.get(OAUTH_PARAM) === OAUTH_PENDING_VALUE) {
    params.delete(OAUTH_PARAM);
  }
  const resto = params.toString();
  return resto === '' ? '' : `?${resto}`;
}