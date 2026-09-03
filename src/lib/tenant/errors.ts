/**
 * Errores específicos del módulo de tenant.
 *
 * Siguen el estándar 5.2 de `docs/code-quality.md`: distinguen los escenarios
 * esperados de la resolución de tenant para que las capas superiores (Server
 * Components, Server Actions, Route Handlers) puedan manejarlos de forma
 * granular (p.ej. devolver 404, redirigir, loggear con contexto).
 */

/** Slug de tenant con formato inválido (no cumple el patrón de URL). */
export class InvalidTenantSlugError extends Error {
  constructor(slug: string) {
    super(
      `[tenant] Slug inválido: se esperaba "[a-z0-9][a-z0-9-]{1,99}" (recibido "${slug}").`,
    );
    this.name = 'InvalidTenantSlugError';
  }
}

/** tenantId inválido (debe ser un entero positivo). */
export class InvalidTenantIdError extends Error {
  constructor(tenantId: unknown) {
    super(`[tenant] tenantId inválido: se esperaba un entero positivo (recibido "${String(tenantId)}").`);
    this.name = 'InvalidTenantIdError';
  }
}

/** Falta el header `x-tenant-slug` (el proxy Edge no corrió / no resolvió tenant). */
export class MissingTenantContextError extends Error {
  constructor() {
    super(
      '[tenant] No hay contexto de tenant. ' +
        'Asegurate de que el proxy establezca el header x-tenant-slug para esta ruta.',
    );
    this.name = 'MissingTenantContextError';
  }
}

/** El slug existe y es válido, pero no coincide con ningún tenant registrado. */
export class TenantNotFoundError extends Error {
  constructor(slug: string) {
    super(
      `[tenant] No se encontró un tenant con slug "${slug}". ` +
        'Verificá que el tenant exista y que su slug sea correcto.',
    );
    this.name = 'TenantNotFoundError';
  }
}
