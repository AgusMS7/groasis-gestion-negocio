import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { tenantSlugSchema } from '@/lib/validators/tenant';
import authConfig from '@/lib/auth/config';

/**
 * Proxy (ex-middleware, Next.js 16). Corre en el EDGE → NO puede usar Prisma
 * ni la BD. Por eso usa SOLO authConfig (db-free): lee el JWT de la cookie.
 *
 * Responsabilidades (decisión 2026-09-22 — "Limpieza del middleware — rutas
 * muertas", docs/decisions.md):
 * 1. Auth básica: la envoltura `auth()` decodifica el JWT y deja `req.auth`
 *    disponible; NO redirige a /login ni /dashboard (el login es un modal que
 *    se auto-gestiona; el dashboard es Fase 1).
 * 2. Tenant resolution: extrae el slug del path y lo inyecta como header
 *    para que los Server Components y API routes lo resuelvan (Edge no tiene
 *    acceso a Prisma/DB).
 *
 * Flujo del tenant:
 *   /mi-barberia/dashboard → slug = "mi-barberia"
 *   → inject x-tenant-slug: mi-barberia
 *   → withTenantContext() lee el slug, resuelve ID via getTenantIdBySlug(),
 *     envuelve la query en $transaction con SET LOCAL app.tenant_id
 */
const { auth } = NextAuth(authConfig);

/**
 * Extracts the tenant slug from the URL path.
 *
 * Path patterns:
 *   /mi-barberia/dashboard        → "mi-barberia"
 *   /mi-barberia/bookings         → "mi-barberia"
 *   /mi-barberia/api/services     → "mi-barberia"
 *   /dashboard (no tenant)        → null
 *
 * Slugs are lowercase alphanumeric with hyphens (validated by regex).
 */
function extractTenantSlug(pathname: string): string | null {
  // Skip empty or root paths
  if (!pathname || pathname === '/') return null;

  // Remove leading slash, take the first segment
  const firstSegment = pathname.split('/')[1];

  // Tenant slugs: lowercase letters, numbers, hyphens only, 2-100 chars
  // (schema Zod compartido con la capa de aplicación en
  //  src/lib/validators/tenant.ts, para mantener una sola fuente de verdad).
  if (firstSegment && tenantSlugSchema.safeParse(firstSegment).success) {
    return firstSegment;
  }

  return null;
}

export const proxy = auth((req) => {
  const { nextUrl } = req;

  // Tenant resolution: extrae el slug del path y lo inyecta como header.
  // withTenantContext() lo resuelve a un tenant ID en cada Server Component /
  // API route (el Edge no puede acceder a Prisma). Sin redirecciones de auth:
  // el modal de login se gestiona solo (decisión 2026-09-22).
  const slug = extractTenantSlug(nextUrl.pathname);
  const response = NextResponse.next();

  if (slug) {
    response.headers.set('x-tenant-slug', slug);
  }

  return response;
});

export const config = {
  matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico).*)'],
};
