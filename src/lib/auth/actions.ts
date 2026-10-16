'use server';

import bcrypt from 'bcryptjs';
import { db } from '@/lib/prisma/db';
import { registerSchema, type RegisterInput } from '@/lib/validators/auth';
import { Gender } from '@/generated/prisma-client/enums';
import {
  decodeOAuthPending,
  oauthCompletionSchema,
  oauthFallbackRedirect,
  toPublicPending,
  type OAuthCompletionInput,
  type OAuthPendingPublic,
} from '@/lib/auth/oauth-pending';
import type { OAuthErrorCode } from '@/lib/auth/oauth-messages';
import {
  readOAuthPendingCookie,
  writeOAuthPendingCookie,
} from '@/lib/auth/oauth-pending-cookie';

/**
 * Costo de hashing bcrypt. 12 es el mínimo recomendado por OWASP en 2026
 * para contraseñas de usuarios (costo 10 es vulnerable a GPU cracking).
 * Revisar el valor si cambian las recomendaciones de OWASP (ver
 * docs/decisions.md).
 */
const BCRYPT_COST = 12;

export type RegisterResult =
  | { ok: true; userId: string }
  | { ok: false; error: string };

/**
 * Registro por email+password. Crea el User (identidad global) con los 4
 * datos obligatorios + email + passwordHash (bcrypt). La verificación de
 * email es PASIVA (emailVerifiedAt queda null; opcional activarla luego).
 *
 * No se crea ningún Account/OAuth: el usuario entra por Credentials leyendo
 * User.passwordHash. La membresía a un tenant la asigna el Developer/Admin.
 *
 * La entrada se valida con el esquema Zod `registerSchema`
 * (src/lib/validators/auth.ts): los errores de validación devuelven
 * `{ ok: false, error }` con el primer mensaje (no lanzan excepción).
 *
 * @param input - Datos tal como llegan del formulario (strings del form).
 * @returns `{ ok: true; userId }` si se creó el usuario, o `{ ok: false; error }`
 *   si la validación falla o el email ya existe.
 */
export async function register(input: RegisterInput): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);

  if (!parsed.success) {
    // Devuelve el primer mensaje de error encontrado (UX: mensaje simple).
    const issues = parsed.error.issues;
    return { ok: false, error: issues[0]?.message ?? 'Datos inválidos.' };
  }

  const { email, name, surname, gender, age, password } = parsed.data;

  // Email único (el email es la fuente de identidad del login).
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return { ok: false, error: 'Ya existe una cuenta con ese email.' };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const user = await db.user.create({
    data: { email, name, surname, gender: gender as Gender, age, passwordHash },
    select: { id: true },
  });

  return { ok: true, userId: user.id };
}

// ---------------------------------------------------------------------------
// OAuth usuarios nuevos — paso de completado (architecture.md §5.6)
// ---------------------------------------------------------------------------

/**
 * Ingesta el ticket de perfil que el popup trae en el fragmento
 * (`/oauth/finish#t=<JWE>`): valida el JWE + Zod y lo guarda como cookie
 * httpOnly `stage:'profile'`. A partir de acá el modal puede leer el perfil
 * (`getOAuthPending`) y pedir lo que falta.
 *
 * Devuelve un **código** (no un mensaje): `/oauth/finish` lo reenvía al opener
 * por `postMessage` y el modal lo traduce a texto.
 *
 * @param ticket - JWE emitido por `callbacks.signIn` (5 min de vida).
 */
export async function ingestOAuthTicket(
  ticket: string,
): Promise<{ ok: true; redirectTo: string } | { ok: false; error: OAuthErrorCode }> {
  // Un JWE legítimo entra holgado en 4 KB; más que eso es abuso.
  if (typeof ticket !== 'string' || ticket.length === 0 || ticket.length > 4096) {
    return { ok: false, error: 'invalid' };
  }

  const pending = await decodeOAuthPending(ticket);
  // El ticket solo puede traer el estado inicial (`profile`).
  if (!pending || pending.stage !== 'profile') {
    return { ok: false, error: 'expired' };
  }

  const stored = await writeOAuthPendingCookie(pending);
  if (!stored) {
    return { ok: false, error: 'invalid' };
  }

  // Fallback redirect (§5.6 paso 8): si `/oauth/finish` se cargó en la ventana
  // principal, se vuelve a la home con el marcador y el modal abre solo.
  return { ok: true, redirectTo: oauthFallbackRedirect(pending.callbackUrl) };
}

/**
 * Completa el pendiente con edad + género (+ apellido si el provider no lo
 * trajo) y lo pasa a `stage:'ready'`: el próximo rebote del OAuth ya puede
 * crear la cuenta (el wrapper `createUser` mergea esta cookie).
 *
 * @param input - Datos del paso 3 del modal (validados con Zod acá).
 */
export async function completeOAuthPending(
  input: OAuthCompletionInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = oauthCompletionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const pending = await readOAuthPendingCookie();
  if (!pending || pending.stage !== 'profile') {
    return { ok: false, error: 'El registro expiró. Volvé a intentar con Google o Facebook.' };
  }

  // El apellido del provider es "no confiable" (puede venir vacío): el del
  // formulario, si viene, manda; si no hay ninguno, no se puede crear la cuenta.
  const surname = parsed.data.surname?.trim() || pending.surname;
  if (!surname) {
    return { ok: false, error: 'El apellido es obligatorio.' };
  }

  const stored = await writeOAuthPendingCookie({
    ...pending,
    stage: 'ready',
    surname,
    age: parsed.data.age,
    gender: parsed.data.gender,
    callbackUrl: parsed.data.callbackUrl ?? pending.callbackUrl,
  });
  if (!stored) {
    return { ok: false, error: 'No se pudo guardar el registro. Probá de nuevo.' };
  }

  return { ok: true };
}

/**
 * Devuelve el pendiente (sin datos internos como el `nonce`) para que el modal
 * precomplete nombre/email y muestre el paso que falta. `null` si no hay
 * pendiente válido (no hay cookie, expiró o es inválida).
 */
export async function getOAuthPending(): Promise<OAuthPendingPublic | null> {
  const pending = await readOAuthPendingCookie();
  return pending ? toPublicPending(pending) : null;
}
