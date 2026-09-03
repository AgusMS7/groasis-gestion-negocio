import { z } from 'zod';

/**
 * Esquemas de validación Zod del dominio de tenant.
 *
 * Son la ÚNICA fuente de verdad para la forma de un slug / id de tenant:
 * el proxy (Edge) los usa para decidir si el primer segmento del path es un
 * slug válido, y la capa de aplicación (`src/lib/tenant/index.ts`) los usa
 * para validar entrada antes de tocar la base de datos.
 *
 * Zod 4 es compatible con el runtime Edge del proxy (sin dependencias de Node).
 */

/**
 * Expresión regular canónica de un slug de tenant (path-based, estilo URL).
 *
 * - Empieza con letra minúscula o dígito.
 * - Sigue con letras minúsculas, dígitos o guiones.
 * - Longitud total: 2 a 100 caracteres.
 *
 * Se exporta de forma separada para poder usarla directamente en el proxy
 * (checkbox booleano) y como referente al definir el schema.
 */
export const TENANT_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,99}$/;

/** Longitud máxima de un slug de tenant. */
export const TENANT_SLUG_MAX_LENGTH = 100;

/** Schema de validación de un slug de tenant. */
export const tenantSlugSchema = z
  .string()
  .min(2, 'El slug debe tener al menos 2 caracteres.')
  .max(
    TENANT_SLUG_MAX_LENGTH,
    `El slug no puede superar los ${TENANT_SLUG_MAX_LENGTH} caracteres.`,
  )
  .regex(
    TENANT_SLUG_PATTERN,
    'El slug solo puede contener letras minúsculas, números y guiones, ' +
      'empezando por letra o número.',
  );

/** Schema de validación de un id de tenant (entero positivo). */
export const tenantIdSchema = z
  .number()
  .int('El id de tenant debe ser un número entero.')
  .positive('El id de tenant debe ser un número positivo.');
