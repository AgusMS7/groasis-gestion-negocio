import { headers } from 'next/headers';

import { db } from '@/lib/prisma/db';
import { Prisma } from '@/generated/prisma-client/client';
import { tenantIdSchema, tenantSlugSchema } from '@/lib/validators/tenant';
import {
  InvalidTenantIdError,
  InvalidTenantSlugError,
  MissingTenantContextError,
  TenantNotFoundError,
} from './errors';

/**
 * Resuelve el ID de un tenant a partir de su slug de URL.
 *
 * El slug es el identificador URL-friendly guardado en `Tenant.slug`
 * (p.ej. "mi-barberia" para `/mi-barberia/dashboard`), seteado por el proxy
 * en el header `x-tenant-slug`.
 *
 * **Complejidad:** 1 consulta `findUnique` sobre el índice único de `slug`
 * (`O(1)` index lookup). No es el bottleneck: en Neon free tier caben
 * ~36M de estos lookups/mes.
 *
 * @param slug - Slug de tenant a resolver. Debe cumplir el patrón
 *   `[a-z0-9][a-z0-9-]{1,99}`. Si no lo cumple, lanza `InvalidTenantSlugError`.
 * @returns El ID entero del tenant, o `null` si no existe ningún tenant
 *   con ese slug.
 * @throws {InvalidTenantSlugError} Si `slug` no cumple el formato esperado.
 */
export async function getTenantIdBySlug(slug: string): Promise<number | null> {
  if (!tenantSlugSchema.safeParse(slug).success) {
    throw new InvalidTenantSlugError(slug);
  }

  const tenant = await db.tenant.findUnique({
    where: { slug },
    select: { id: true },
  });
  return tenant?.id ?? null;
}

/**
 * El cliente de transacción usado por el callback de `$transaction`.
 * Tipo estable exportado por el cliente Prisma generado (a diferencia de
 * derivarlo de la firma de `db.$transaction`, que es frágil si cambia).
 */
type TxClient = Prisma.TransactionClient;

/**
 * Ejecuta un callback dentro de una transacción interactiva de Prisma con el
 * contexto RLS del tenant seteado via `SET LOCAL app.tenant_id`.
 *
 * Todas las queries dentro de `fn` corren sobre el cliente de transacción
 * (`tx`) y quedan automáticamente acotadas al tenant por las políticas RLS de
 * PostgreSQL.
 *
 * **Cómo funciona:**
 * 1. Abre una transacción interactiva (`$transaction`).
 * 2. Setea `app.tenant_id` en el GUC local de la transacción via
 *    `set_config(..., true)`.
 * 3. Llama a `fn(tx)`: todas las queries sobre `tx` quedan filtradas por RLS.
 * 4. COMMIT en éxito / ROLLBACK en error.
 *
 * **Importante:** `fn` DEBE usar el cliente `tx` (no el `db` global) para
 * toda query que necesite el scope del tenant. Las queries sobre el `db`
 * global se ejecutan fuera de la transacción y SIN el contexto RLS.
 *
 * **Comportamiento fail-closed:** si `app.tenant_id` no está seteado (o el
 * rol no tiene `BYPASSRLS`), la política RLS usa
 * `NULLIF(current_setting('app.tenant_id', true), '')::int` → `""` y `NULL`
 * se convierten en NULL → la política devuelve 0 filas (nunca datos de otro
 * tenant ni error). Ver `docs/decisions.md`.
 *
 * **Complejidad:** 1 `set_config` (el `fn(tx)` corre dentro de la misma
 * transacción). Costo por request en Neon free tier ~36M/mes.
 *
 * @param tenantId - ID entero positivo del tenant. Si no es válido, lanza
 *   `InvalidTenantIdError`.
 * @param fn - Callback que recibe el cliente de transacción `tx` y devuelve
 *   el resultado a propagar.
 * @returns El valor devuelto por `fn`.
 * @throws {InvalidTenantIdError} Si `tenantId` no es un entero positivo.
 *
 * @example
 * ```ts
 * const services = await withTenant(42, async (tx) => {
 *   return tx.tenantService.findMany({
 *     where: { active: true },
 *     include: { service: true },
 *   });
 * });
 * ```
 */
export async function withTenant<T>(
  tenantId: number,
  fn: (tx: TxClient) => Promise<T>,
): Promise<T> {
  if (!tenantIdSchema.safeParse(tenantId).success) {
    throw new InvalidTenantIdError(tenantId);
  }

  return db.$transaction(async (tx) => {
    // Setea el contexto del tenant para RLS.
    // `true` = is_local → scoped a esta transacción (seguro con PgBouncer).
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${String(tenantId)}, true)`;
    return fn(tx);
  });
}

/**
 * Convenience wrapper que lee el slug del tenant del header de la request
 * (seteado por el proxy), lo resuelve a un ID via una query directa, y envuelve
 * el callback en una transacción con scope RLS.
 *
 * Usar en Server Components, Server Actions y Route Handlers.
 *
 * **Flujo:**
 * 1. Lee `x-tenant-slug` de los headers (seteado por el proxy/Edge).
 * 2. `getTenantIdBySlug()` — un solo lookup indexado.
 * 3. `withTenant(id, fn)` — abre `$transaction` + `SET LOCAL app.tenant_id`.
 * 4. `fn(tx)` se ejecuta con el filtrado RLS activo.
 *
 * **Costo:** 1 lookup indexado + 1 `set_config` + las queries del callback.
 * En Neon free tier (~36M lookups/mes) no es el bottleneck.
 *
 * **Complejidad temporal:** O(1) lookup + O(fn). **Espacial:** O(fn).
 *
 * @param fn - Callback que recibe el cliente de transacción `tx`.
 * @returns El valor devuelto por `fn`.
 * @throws {MissingTenantContextError} Si no hay header `x-tenant-slug`
 *   (el proxy no corrió o no resolvió tenant para la ruta).
 * @throws {InvalidTenantSlugError} Si el slug del header no cumple el formato.
 * @throws {TenantNotFoundError} Si el slug no coincide con ningún tenant.
 *
 * @example
 * ```ts
 * // En un Server Component
 * const services = await withTenantContext(async (tx) => {
 *   return tx.tenantService.findMany({
 *     where: { active: true },
 *     include: { service: true },
 *   });
 * });
 * ```
 */
export async function withTenantContext<T>(
  fn: (tx: TxClient) => Promise<T>,
): Promise<T> {
  const headerStore = await headers();
  const slug = headerStore.get('x-tenant-slug');

  if (!slug) {
    throw new MissingTenantContextError();
  }

  const tenantId = await getTenantIdBySlug(slug);

  if (tenantId === null) {
    throw new TenantNotFoundError(slug);
  }

  return withTenant(tenantId, fn);
}
