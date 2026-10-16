import { beforeEach, describe, expect, test } from 'vitest';

import {
  decodeOAuthPending,
  encodeOAuthPending,
  isOAuthProviderId,
  isSameOriginCallbackUrl,
  matchesOAuthIdentity,
  OAUTH_PENDING_COOKIE_MAX_AGE_S,
  oauthCompletionSchema,
  oauthFallbackRedirect,
  oauthFinishUrlWithError,
  oauthFinishUrlWithTicket,
  oauthPendingSchema,
  OAUTH_TICKET_MAX_AGE_S,
  toPublicPending,
  type OAuthPending,
  type OAuthPendingProfile,
  type OAuthPendingReady,
} from '@/lib/auth/oauth-pending';

const SECRET = 'test-secret-de-al-menos-32-caracteres-para-hmac';

const profilePending: OAuthPendingProfile = {
  stage: 'profile',
  provider: 'google',
  email: 'juan@example.com',
  name: 'Juan',
  surname: 'Pérez',
  nonce: 'nonce-1',
};

const readyPending: OAuthPendingReady = {
  ...profilePending,
  stage: 'ready',
  age: 34,
  gender: 'MALE',
};

beforeEach(() => {
  process.env.AUTH_SECRET = SECRET;
});

describe('encodeOAuthPending / decodeOAuthPending', () => {
  test('round-trip: el payload sobrevive el cifrado y la validación', async () => {
    const token = await encodeOAuthPending(profilePending);
    expect(token).toBeTruthy();

    const decoded = await decodeOAuthPending(token);
    expect(decoded).toEqual(profilePending);
  });

  test('round-trip del estado ready (con edad y género)', async () => {
    const token = await encodeOAuthPending(readyPending);
    const decoded = await decodeOAuthPending(token);
    expect(decoded).toEqual(readyPending);
  });

  test('sin AUTH_SECRET no encodea (fail-closed)', async () => {
    delete process.env.AUTH_SECRET;
    expect(await encodeOAuthPending(profilePending)).toBeNull();
  });

  test('token inválido o vacío devuelve null', async () => {
    expect(await decodeOAuthPending('no-es-un-jwe')).toBeNull();
    expect(await decodeOAuthPending('')).toBeNull();
    expect(await decodeOAuthPending(null)).toBeNull();
  });

  test('un ticket expirado devuelve null', async () => {
    // maxAge negativo deja el `exp` en el pasado (más allá de la tolerancia).
    const expired = await encodeOAuthPending(profilePending, -60);
    expect(expired).toBeTruthy();
    expect(await decodeOAuthPending(expired)).toBeNull();
  });

  test('un payload con forma inválida se descarta aunque el JWE sea válido', async () => {
    // El JWE es legítimo pero el contenido no cumple el contrato (edad fuera de rango).
    const token = await encodeOAuthPending({
      ...readyPending,
      age: 200,
    } as OAuthPending);
    expect(token).toBeTruthy();
    expect(await decodeOAuthPending(token)).toBeNull();
  });
});

describe('oauthPendingSchema', () => {
  test('rechaza provider desconocido', () => {
    const result = oauthPendingSchema.safeParse({ ...profilePending, provider: 'github' });
    expect(result.success).toBe(false);
  });

  test('rechaza nombre vacío', () => {
    const result = oauthPendingSchema.safeParse({ ...profilePending, name: '   ' });
    expect(result.success).toBe(false);
  });

  test('acepta email nulo (Facebook puede no devolverlo)', () => {
    const result = oauthPendingSchema.safeParse({ ...profilePending, email: null });
    expect(result.success).toBe(true);
  });

  test('rechaza callbackUrl absoluta (open redirect)', () => {
    const result = oauthPendingSchema.safeParse({
      ...profilePending,
      callbackUrl: 'https://evil.example.com',
    });
    expect(result.success).toBe(false);
  });

  test('rechaza callbackUrl protocol-relative (//host)', () => {
    const result = oauthPendingSchema.safeParse({
      ...profilePending,
      callbackUrl: '//evil.example.com',
    });
    expect(result.success).toBe(false);
  });

  test('acepta callbackUrl same-origin con filtros', () => {
    const result = oauthPendingSchema.safeParse({
      ...profilePending,
      callbackUrl: '/buscar?que=peluqueria&donde=palermo',
    });
    expect(result.success).toBe(true);
  });

  test('el estado ready exige edad y género', () => {
    const sinDatos = { ...profilePending, stage: 'ready', surname: 'Pérez' };
    expect(oauthPendingSchema.safeParse(sinDatos).success).toBe(false);
  });

  test('el estado ready exige apellido no vacío', () => {
    expect(oauthPendingSchema.safeParse({ ...readyPending, surname: '' }).success).toBe(false);
  });
});

describe('isOAuthProviderId', () => {
  // Regresión: el guard de `callbacks.signIn` filtró por `account.type === 'oauth'`
  // y dejó afuera a Google (que es `oidc`), rompiendo el primer login con
  // `error=Configuration`. El filtro correcto es por id de provider.
  test('acepta google y facebook', () => {
    expect(isOAuthProviderId('google')).toBe(true);
    expect(isOAuthProviderId('facebook')).toBe(true);
  });

  test('rechaza credentials, otros providers y valores no-string', () => {
    expect(isOAuthProviderId('credentials')).toBe(false);
    expect(isOAuthProviderId('github')).toBe(false);
    expect(isOAuthProviderId(undefined)).toBe(false);
    expect(isOAuthProviderId(null)).toBe(false);
  });
});

describe('isSameOriginCallbackUrl', () => {
  test('acepta paths internos y rechaza absolutas o protocol-relative', () => {
    expect(isSameOriginCallbackUrl('/')).toBe(true);
    expect(isSameOriginCallbackUrl('/buscar?que=x')).toBe(true);
    expect(isSameOriginCallbackUrl('https://groasis.com')).toBe(false);
    expect(isSameOriginCallbackUrl('//groasis.com')).toBe(false);
    expect(isSameOriginCallbackUrl('javascript:alert(1)')).toBe(false);
    expect(isSameOriginCallbackUrl('')).toBe(false);
  });
});

describe('matchesOAuthIdentity', () => {
  test('coincide con mismo provider y email', () => {
    expect(matchesOAuthIdentity(profilePending, 'google', 'juan@example.com')).toBe(true);
  });

  test('no coincide con otro provider', () => {
    expect(matchesOAuthIdentity(profilePending, 'facebook', 'juan@example.com')).toBe(false);
  });

  test('coincide cuando ambos emails son null', () => {
    const sinEmail = { ...profilePending, email: null };
    expect(matchesOAuthIdentity(sinEmail, 'google', null)).toBe(true);
  });

  test('no coincide si uno tiene email y el otro no', () => {
    const sinEmail = { ...profilePending, email: null };
    expect(matchesOAuthIdentity(sinEmail, 'google', 'juan@example.com')).toBe(false);
  });
});

describe('toPublicPending', () => {
  test('expone el perfil sin el nonce', () => {
    const publicPending = toPublicPending(profilePending);
    expect(publicPending).not.toHaveProperty('nonce');
    expect(publicPending).toEqual({
      stage: 'profile',
      provider: 'google',
      email: 'juan@example.com',
      name: 'Juan',
      surname: 'Pérez',
      age: undefined,
      gender: undefined,
      callbackUrl: undefined,
    });
  });

  test('expone edad y género en el estado ready', () => {
    const publicPending = toPublicPending(readyPending);
    expect(publicPending.age).toBe(34);
    expect(publicPending.gender).toBe('MALE');
  });
});

describe('URLs del flujo', () => {
  test('el ticket viaja en el fragmento, codificado', () => {
    expect(oauthFinishUrlWithTicket('a.b/c')).toBe('/oauth/finish#t=a.b%2Fc');
  });

  test('el error viaja como código', () => {
    expect(oauthFinishUrlWithError('existing-account')).toBe('/oauth/finish#e=existing-account');
  });

  test('el fallback vuelve a la home con el marcador', () => {
    expect(oauthFallbackRedirect()).toBe('/?oauth=pending');
    expect(oauthFallbackRedirect('/buscar?que=x')).toBe('/buscar?que=x&oauth=pending');
  });

  test('el fallback ignora una callbackUrl no same-origin', () => {
    expect(oauthFallbackRedirect('https://evil.example.com')).toBe('/?oauth=pending');
  });
});

describe('oauthCompletionSchema', () => {
  test('coacciona la edad numérica y valida género', () => {
    const result = oauthCompletionSchema.safeParse({ age: '34', gender: 'FEMALE' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.age).toBe(34);
  });

  test('rechaza edad fuera de rango y género inválido', () => {
    expect(oauthCompletionSchema.safeParse({ age: 130, gender: 'MALE' }).success).toBe(false);
    expect(oauthCompletionSchema.safeParse({ age: 30, gender: 'OTRO' }).success).toBe(false);
  });
});

describe('TTLs documentados', () => {
  test('el ticket dura 5 min y la cookie 15 min', () => {
    expect(OAUTH_TICKET_MAX_AGE_S).toBe(300);
    expect(OAUTH_PENDING_COOKIE_MAX_AGE_S).toBe(900);
  });
});
