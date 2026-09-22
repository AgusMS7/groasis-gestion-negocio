import { z } from 'zod';

/**
 * Groasis — Validación Zod del dominio de FAVORITAS.
 *
 * ENDPOINT/ACCIÓN propuestos (draft de contrato, no implementado todavía):
 *   - POST   /api/favorites            → toggle favorito (crea o elimina)
 *   - GET    /api/favorites            → lista de favoritos del user
 *   - GET    /api/search?favoritas=1   → solo favoritas (filtro en búsqueda)
 *
 * Contrato de datos (ver sección 8 de docs/architecture.md):
 *   Favorita es un par único { userId (cuid String), tenantId (Int) }.
 *   Cualquier usuario logueado (client con cuenta) puede marcar preferencias
 *   de negocios; se guarda por usuario. NO es tenant-scoped (pertenece a la
 *   identidad global del cliente), por lo que NO lleva tenant_id propio ni RLS
 *   por tenant — el aislamiento lo da `userId`, que sale de la sesión.
 */

/** Id de un tenant (Int key — ver docs/data-layer.md §2.1). */
export const tenantIdSchema = z
  .number()
  .int('Id de negocio inválido.')
  .positive('Id de negocio inválido.');

/** Schema para Toggle de favorito (body de POST /api/favorites). */
export const toggleFavoriteSchema = z.object({
  tenantId: tenantIdSchema,
});

/** Mismo contrato, pero también acepta el id como string numérico (query). */
export const toggleFavoriteQuerySchema = z.object({
  tenantId: z
    .string()
    .regex(/^\d+$/, 'Id de negocio inválido.')
    .transform(Number),
});

/** Schema para el filtro "solo favoritas" de la búsqueda (query). */
export const onlyFavoritesSchema = z.object({
  favoritas: z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => v === 'true' || v === '1'),
});

// ---------------------------------------------------------------------------
// Tipos del contrato
// ---------------------------------------------------------------------------

/** Entrada cruda de un toggle (lo que envía el front). */
export type ToggleFavoriteInput = z.input<typeof toggleFavoriteSchema>;
/** Datos validados para persistir tras safeParse. */
export type ToggleFavoriteValidated = z.output<typeof toggleFavoriteSchema>;

/** Payload de respuesta de toggle (estado resultante). */
export interface ToggleFavoriteResult {
  tenantId: number;
  /** true = quedó como favorito; false = se quitó. */
  favorite: boolean;
}

/** Schema de salida de la lista de favoritos. */
export const favoriteListSchema = z.object({
  /** IDs de tenant favoritos (para resolver contra búsqueda/cards). */
  tenantIds: z.array(z.number().int().positive()),
  /** Total de favoritos (para "Mostrar más" de favoritas). */
  total: z.number().int().nonnegative(),
});
export type FavoriteListResult = z.output<typeof favoriteListSchema>;
