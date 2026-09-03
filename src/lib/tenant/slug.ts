/**
 * Reglas y utilidades de slugs de tenant, compartidas entre el proxy (Edge) y
 * la capa de aplicación (Node). Este módulo NO debe importar nada de Node ni
 * de Prisma para mantenerse compatible con el runtime Edge del proxy.
 */

/**
 * Expresión regular que valida un slug de tenant de URL (path-based).
 *
 * - Empieza con letra minúscula o dígito.
 * - Sigue con letras minúsculas, dígitos o guiones.
 * - Longitud total: 2 a 100 caracteres.
 *
 * Matchea la usada en `src/proxy.ts` -> `extractTenantSlug()`.
 */
export const TENANT_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,99}$/;

/** Longitud máxima de un slug de tenant. */
export const TENANT_SLUG_MAX_LENGTH = 100;

/** Devuelve `true` si el `slug` cumple el formato esperado. */
export function isValidTenantSlug(slug: string): boolean {
  return TENANT_SLUG_PATTERN.test(slug);
}

/** Devuelve `true` si el `value` es un entero positivo (id de tenant). */
export function isValidTenantId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}
