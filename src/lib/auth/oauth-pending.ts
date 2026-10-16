import { decode, encode } from 'next-auth/jwt';
import { z } from 'zod';

import { GENDERS, type GenderValue } from '@/lib/validators/auth';
import { OAUTH_FINISH_PATH, type OAuthErrorCode } from '@/lib/auth/oauth-messages';

/**
 * Núcleo PURO del flujo "OAuth usuarios nuevos — paso de completado"
 * (architecture.md §5.6 / decisions.md 2026-10-10).
 *
 * Acá vive el contrato de datos y la criptografía del pendiente; no toca
 * `next/headers` ni la BD (por eso es testeable en aislamiento). El acceso a la
 * cookie vive en `oauth-pending-cookie.ts` y las Server Actions en `actions.ts`.
 *
 * El ticket (fragmento `#t=<JWE>` que viaja al popup) y la cookie httpOnly
 * `groasis_oauth_pending` comparten forma: un payload cifrado (JWE A256CBC-HS512
 * con `AUTH_SECRET`, vía `next-auth/jwt`) con la máquina de estados
 * `stage: 'profile' → 'ready'`. Nunca viajan tokens OAuth.
 */

/** Nombre de la cookie httpOnly que guarda el pendiente. `salt` del JWE. */
export const OAUTH_PENDING_COOKIE = 'groasis_oauth_pending';

/** Proveedores OAuth soportados (mismos ids de Auth.js). */
export const OAUTH_PROVIDERS = ['google', 'facebook'] as const;
export type OAuthProviderId = (typeof OAUTH_PROVIDERS)[number];

/**
 * ¿El id es uno de los OAuth soportados? Se filtra por **id**, no por
 * `account.type`: Google es `oidc` y Facebook `oauth` — filtrar por `type`
 * deja a Google afuera del paso de completado (bug detectado en la prueba real:
 * `error=Configuration` al primer login Google).
 */
export function isOAuthProviderId(value: unknown): value is OAuthProviderId {
  return typeof value === 'string' && (OAUTH_PROVIDERS as readonly string[]).includes(value);
}

/** Vida del ticket en el fragmento: 5 min (architecture.md §5.6). */
export const OAUTH_TICKET_MAX_AGE_S = 300;
/** Vida de la cookie pendiente: 15 min, dentro del rango 600–900s documentado. */
export const OAUTH_PENDING_COOKIE_MAX_AGE_S = 900;

/**
 * La `callbackUrl` del pendiente solo puede ser un path same-origin: nunca una
 * URL absoluta ni `//host` (open redirect) ni un valor con scheme. Los filtros
 * del buscador viajan acá (preservación al volver).
 */
export function isSameOriginCallbackUrl(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//');
}

const callbackUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(512)
  .refine(isSameOriginCallbackUrl, 'La URL de retorno debe ser un path del mismo origen.');

const genderSchema = z
  .string()
  .refine((value): value is GenderValue => (GENDERS as readonly string[]).includes(value), {
    message: 'Género inválido.',
  });

/**
 * Campos comunes del pendiente. `name` es el nombre de pila (o el display name
 * como fallback) que trae el provider; `surname` puede venir vacío en `profile`
 * (Google/Facebook no lo garantizan) y por eso el paso de completado lo pide.
 */
const oauthPendingBaseSchema = z.object({
  provider: z.enum(OAUTH_PROVIDERS),
  email: z.string().trim().email().nullable(),
  name: z.string().trim().min(1).max(255),
  surname: z.string().trim().max(255),
  callbackUrl: callbackUrlSchema.optional(),
  nonce: z.string().trim().min(1).max(128),
});

/** Primer estado: el provider entregó el perfil; falta edad/género/apellido. */
export const oauthProfilePendingSchema = oauthPendingBaseSchema.extend({
  stage: z.literal('profile'),
});

/** Segundo estado: el usuario completó lo que faltaba; hay que crear la cuenta. */
export const oauthReadyPendingSchema = oauthPendingBaseSchema.extend({
  stage: z.literal('ready'),
  surname: z.string().trim().min(1).max(255),
  age: z.number().int().min(0).max(120),
  gender: genderSchema,
});

export const oauthPendingSchema = z.discriminatedUnion('stage', [
  oauthProfilePendingSchema,
  oauthReadyPendingSchema,
]);

export type OAuthPendingProfile = z.output<typeof oauthProfilePendingSchema>;
export type OAuthPendingReady = z.output<typeof oauthReadyPendingSchema>;
export type OAuthPending = z.output<typeof oauthPendingSchema>;

/** Entrada de `completeOAuthPending` (lo que completa el usuario en el modal). */
export const oauthCompletionSchema = z.object({
  age: z.coerce.number().int('Edad inválida.').min(0, 'Edad inválida.').max(120, 'Edad inválida.'),
  gender: genderSchema,
  surname: z.string().trim().max(255).optional(),
  callbackUrl: callbackUrlSchema.optional(),
});
export type OAuthCompletionInput = z.input<typeof oauthCompletionSchema>;

/** Datos del pendiente que puede ver el cliente (sin `nonce`, sin claims del JWE). */
export interface OAuthPendingPublic {
  stage: OAuthPending['stage'];
  provider: OAuthProviderId;
  email: string | null;
  name: string;
  surname: string;
  age?: number;
  gender?: GenderValue;
  callbackUrl?: string;
}

/** Proyecta el pendiente validado a su forma pública (lo que consume el modal). */
export function toPublicPending(pending: OAuthPending): OAuthPendingPublic {
  return {
    stage: pending.stage,
    provider: pending.provider,
    email: pending.email,
    name: pending.name,
    surname: pending.surname,
    age: pending.stage === 'ready' ? pending.age : undefined,
    gender: pending.stage === 'ready' ? pending.gender : undefined,
    callbackUrl: pending.callbackUrl,
  };
}

/** `AUTH_SECRET` en runtime (fail-closed: sin secreto no se emite ni lee nada). */
function authSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  return typeof secret === 'string' && secret.length > 0 ? secret : null;
}

/** Cifra un pendiente (ticket o cookie). Devuelve `null` si falta `AUTH_SECRET`. */
export async function encodeOAuthPending(
  payload: OAuthPending,
  maxAgeS: number = OAUTH_PENDING_COOKIE_MAX_AGE_S,
): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;
  return encode({ token: payload, secret, salt: OAUTH_PENDING_COOKIE, maxAge: maxAgeS });
}

/**
 * Descifra y valida un pendiente. Devuelve `null` si el JWE es inválido, está
 * expirado o el payload no satisface el contrato (fail-closed: nunca se crea
 * una cuenta a partir de datos dudosos).
 */
export async function decodeOAuthPending(
  token: string | null | undefined,
): Promise<OAuthPending | null> {
  const secret = authSecret();
  if (!secret || !token) return null;
  try {
    const decoded = await decode<OAuthPending>({
      token,
      secret,
      salt: OAUTH_PENDING_COOKIE,
    });
    const parsed = oauthPendingSchema.safeParse(decoded);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * El pendiente pertenece al mismo proveedor + email del perfil que está
 * entrando. Usado por `signIn` (¿dejo crear?) y por el wrapper `createUser`
 * (¿la cookie corresponde a este INSERT?).
 */
export function matchesOAuthIdentity(
  pending: OAuthPending,
  provider: string,
  email: string | null,
): boolean {
  return pending.provider === provider && (pending.email ?? null) === (email ?? null);
}

/** URL del popup cuando el login termina: `/oauth/finish#t=<JWE>`. */
export function oauthFinishUrlWithTicket(ticket: string): string {
  return `${OAUTH_FINISH_PATH}#t=${encodeURIComponent(ticket)}`;
}

/** URL del popup cuando algo falla: `/oauth/finish#e=<code>`. */
export function oauthFinishUrlWithError(code: OAuthErrorCode): string {
  return `${OAUTH_FINISH_PATH}#e=${code}`;
}

/**
 * Destino de vuelta a la app cuando `/oauth/finish` se carga en la ventana
 * principal (fallback redirect, §5.6 paso 8): la home con el marcador
 * `?oauth=pending`, preservando los filtros si el pendiente trae `callbackUrl`.
 */
export function oauthFallbackRedirect(callbackUrl?: string): string {
  const base = callbackUrl && isSameOriginCallbackUrl(callbackUrl) ? callbackUrl : '/';
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}oauth=pending`;
}
