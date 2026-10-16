import Facebook from 'next-auth/providers/facebook';
import Google from 'next-auth/providers/google';

/**
 * Providers OAuth de Groasis, configurados con su mapeo de perfil.
 *
 * Es configuración PURA (no accede a la BD), por eso la comparten el
 * `config.ts` db-free (proxy/edge) y el `index.ts` Node. El detalle del flujo
 * vive en `architecture.md` §5.6 / `decisions.md` (2026-10-10).
 *
 * `profile()` es un override OBLIGATORIO, no una preferencia:
 * - Google usa el `defaultProfile` de Auth.js, que devuelve solo
 *   `id/name/email/image` y **descarta** `given_name`/`family_name`.
 * - Facebook pide por defecto solo `id,name,email,picture`.
 * `User.surname` es NOT NULL sin default: sin este mapeo, el primer login
 * social no tendría de dónde llenarlo. Aun así el apellido puede venir vacío
 * (cuentas sin él) → el paso de completado lo pide.
 */

type RawProfile = Record<string, unknown>;

/** Lee un string de un perfil OAuth crudo, normalizado (trim). */
function readString(profile: RawProfile, key: string): string {
  const value = profile[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Mapea el perfil OIDC de Google a `User`.
 * `given_name`/`family_name` llegan en el id_token con el scope default
 * (`openid profile email`). Si falta el nombre de pila se cae al display name.
 */
export function mapGoogleProfile(profile: RawProfile): { name: string; surname: string } {
  return {
    name: readString(profile, 'given_name') || readString(profile, 'name'),
    surname: readString(profile, 'family_name'),
  };
}

/** Mapea el perfil de Facebook a `User` (`first_name`/`last_name`). */
export function mapFacebookProfile(profile: RawProfile): { name: string; surname: string } {
  return {
    name: readString(profile, 'first_name') || readString(profile, 'name'),
    surname: readString(profile, 'last_name'),
  };
}

/**
 * Mapeo por provider. Lo usan los `profile()` de acá y `callbacks.signIn`
 * (que recibe el perfil crudo) para armar el ticket sin duplicar la regla.
 */
export function mapOAuthProfile(
  provider: string,
  profile: RawProfile,
): { name: string; surname: string } {
  return provider === 'facebook' ? mapFacebookProfile(profile) : mapGoogleProfile(profile);
}

export const oauthProviders = [
  Google({
    profile: (profile) => {
      const raw = profile as RawProfile;
      const { name, surname } = mapGoogleProfile(raw);
      return {
        id: readString(raw, 'sub') || readString(raw, 'id'),
        name,
        email: readString(raw, 'email'),
        image: readString(raw, 'picture'),
        surname,
      };
    },
  }),
  Facebook({
    // Pide el apellido además de los campos default (deep-merge de Auth.js:
    // conserva el endpoint y el `request` del provider).
    authorization: { params: { scope: 'email,public_profile' } },
    userinfo: {
      url: 'https://graph.facebook.com/me?fields=id,name,email,picture,first_name,last_name',
    },
    profile: (profile) => {
      const raw = profile as RawProfile;
      const { name, surname } = mapFacebookProfile(raw);
      const picture = raw.picture as { data?: { url?: string } } | undefined;
      return {
        id: readString(raw, 'id'),
        name,
        email: readString(raw, 'email'),
        image: typeof picture?.data?.url === 'string' ? picture.data.url : '',
        surname,
      };
    },
  }),
];
