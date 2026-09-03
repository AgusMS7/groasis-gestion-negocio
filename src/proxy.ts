import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import authConfig from '@/lib/auth/config';

/**
 * Proxy (ex-middleware, Next.js 16). Corre en el EDGE → NO puede usar Prisma
 * ni la BD. Por eso usa SOLO authConfig (db-free): lee el JWT de la cookie.
 *
 * Responsabilidades (por ahora):
 * 1. Auth check global: no logueado → /login (con callbackUrl), salvo que la
 *    ruta sea de autenticación (/login, /register) o pública.
 * 2. Logueado y va a /login o /register → /dashboard.
 * 3. (Próximo paso) Resolución del tenant por path → inyección para RLS.
 */
const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const isAuthRoute =
    nextUrl.pathname === '/login' || nextUrl.pathname === '/register';

  // Logueado + va a login/register → dashboard (ya tiene sesión).
  if (isLoggedIn && isAuthRoute) {
    return NextResponse.redirect(new URL('/dashboard', nextUrl));
  }

  // No logueado + ruta protegida (no es login/register) → /login con callbackUrl.
  if (!isLoggedIn && !isAuthRoute) {
    const loginUrl = new URL('/login', nextUrl);
    loginUrl.searchParams.set('callbackUrl', nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // TODO: resolver tenantId del path e inyectarlo para RLS (sección siguiente).
  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico|$).*)'],
};
