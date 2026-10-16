import { cookies } from 'next/headers';

import {
  decodeOAuthPending,
  encodeOAuthPending,
  OAUTH_PENDING_COOKIE,
  OAUTH_PENDING_COOKIE_MAX_AGE_S,
  type OAuthPending,
} from '@/lib/auth/oauth-pending';

/**
 * Acceso a la cookie httpOnly `groasis_oauth_pending` (architecture.md §5.6).
 *
 * Solo se puede llamar desde un contexto de servidor con request (Server
 * Action, Route Handler). Lectura y escritura están separadas del núcleo puro
 * (`oauth-pending.ts`) para que ese núcleo sea testeable sin request.
 *
 * La cookie es `httpOnly` + `SameSite=Lax` + `Secure` en prod, con `Path=/` y
 * 15 min de vida. No lleva tokens OAuth: solo el perfil + los datos que el
 * usuario completó, cifrados (JWE con `AUTH_SECRET`).
 */

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/** Lee y valida el pendiente. `null` si no hay cookie, expiró o es inválida. */
export async function readOAuthPendingCookie(): Promise<OAuthPending | null> {
  const cookieStore = await cookies();
  return decodeOAuthPending(cookieStore.get(OAUTH_PENDING_COOKIE)?.value);
}

/**
 * Guarda el pendiente. Devuelve `false` si no se pudo cifrar (falta
 * `AUTH_SECRET`); en ese caso el flujo se corta sin escribir nada.
 */
export async function writeOAuthPendingCookie(
  payload: OAuthPending,
  maxAgeS: number = OAUTH_PENDING_COOKIE_MAX_AGE_S,
): Promise<boolean> {
  const token = await encodeOAuthPending(payload, maxAgeS);
  if (!token) return false;
  const cookieStore = await cookies();
  cookieStore.set(OAUTH_PENDING_COOKIE, token, cookieOptions(maxAgeS));
  return true;
}

/** Borra el pendiente (single-use tras crear el User). */
export async function clearOAuthPendingCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(OAUTH_PENDING_COOKIE);
}
