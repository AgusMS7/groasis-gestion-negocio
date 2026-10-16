import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import type { Adapter, AdapterUser } from 'next-auth/adapters';

import { db } from '@/lib/prisma/db';
import authConfig from './config';
import {
  encodeOAuthPending,
  isOAuthProviderId,
  matchesOAuthIdentity,
  OAUTH_TICKET_MAX_AGE_S,
  oauthFinishUrlWithError,
  oauthFinishUrlWithTicket,
} from './oauth-pending';
import { clearOAuthPendingCookie, readOAuthPendingCookie } from './oauth-pending-cookie';
import { mapOAuthProfile } from './providers';

/**
 * Auth.js principal (runtime Node — Server Actions, Route Handlers).
 * Combina el config db-free (OAuth + JWT) con el adapter de Prisma y el
 * provider Credentials (email+password), que necesita la BD.
 *
 * Credentials: el hash de la contraseña vive en `User.passwordHash`.
 * authorize() lo busca y valida con bcrypt. No usa el adapter (Auth.js v5
 * delega eso a nuestro authorize()).
 */
const credentialsProvider = Credentials({
  credentials: {
    email: { label: 'Email', type: 'email' },
    password: { label: 'Contraseña', type: 'password' },
  },
  /**
   * @note EXCEPCIÓN INTENCIONAL al patrón withTenant/RLS del proyecto.
   * `User` es una tabla GLOBAL (identidad, no tenant-scoped): por eso
   * authorize() consulta con `db.user` directo, sin withTenantContext().
   * Las políticas RLS no aplican a User. Si en el futuro se agrega un campo
   * tenant-scoped a User (p.ej. currentTenantId), esta query DEBE revisarse:
   * RLS devolvería 0 filas para el tenant empty context del login.
   */
  async authorize(credentials) {
    const email = typeof credentials?.email === 'string' ? credentials.email : null;
    const password = typeof credentials?.password === 'string' ? credentials.password : null;
    if (!email || !password) return null;

    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, surname: true, passwordHash: true },
    });
    if (!user || !user.passwordHash) return null;

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return null;

    return { id: user.id, email: user.email, name: `${user.name} ${user.surname}` };
  },
});

const baseAdapter = PrismaAdapter(db);

/**
 * Wrapper de `adapter.createUser` (architecture.md §5.6, decisiones 2026-10-10).
 *
 * El `PrismaAdapter` crea el User solo con lo que trae el `profile()` del
 * provider, pero el schema exige `surname/gender/age` NOT NULL sin default (y
 * usa `emailVerifiedAt`, no `emailVerified`). Acá se mergean los pendientes de
 * la cookie `stage:'ready'` — la cookie manda sobre lo del provider — y se crea
 * la fila completa.
 *
 * Fail-closed: sin un pendiente `ready` que corresponda al email que se está
 * creando **no hay INSERT** (nunca una cuenta incompleta). El `image` del
 * provider no se persiste: `User` no tiene esa columna; la foto viaja en el JWT
 * de la sesión (`callbacks.jwt` → `token.picture`).
 */
async function createUserWithPending(data: AdapterUser): Promise<AdapterUser> {
  const pending = await readOAuthPendingCookie();
  const email = typeof data.email === 'string' && data.email.length > 0 ? data.email : null;

  if (!pending || pending.stage !== 'ready' || (pending.email ?? null) !== email) {
    throw new Error(
      'No hay un registro OAuth pendiente válido para completar la cuenta.',
    );
  }

  const user = await db.user.create({
    data: {
      email,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : pending.name,
      surname: pending.surname,
      gender: pending.gender,
      age: pending.age,
      // La verificación de email es PASIVA por decisión de producto (nace null).
      emailVerifiedAt: null,
    },
  });

  try {
    // Single-use: el pendiente ya cumplió su función.
    await clearOAuthPendingCookie();
  } catch (error) {
    // No se puede fallar un login por una cookie que igual expira sola.
    console.error('[auth] No se pudo borrar la cookie OAuth pendiente', error);
  }

  // `emailVerified` es requerido por el contrato de AdapterUser; `email` puede
  // ser null en el schema (Facebook puede no devolverlo) y se normaliza acá.
  return { ...user, email: user.email ?? '', emailVerified: null };
}

const adapter: Adapter = {
  ...baseAdapter,
  createUser: createUserWithPending,
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter,
  ...authConfig,
  providers: [
    // Providers OAuth configurados (@/lib/auth/providers).
    ...(authConfig.providers ?? []),
    // Email+password (necesita BD).
    credentialsProvider,
  ],
  callbacks: {
    ...authConfig.callbacks,
    /**
     * Intercepción pre-creación del primer login OAuth (architecture.md §5.6):
     * - cuenta ya vinculada → `true` (login normal);
     * - email ya usado por otra identidad → `#e=existing-account` (sin auto-link);
     * - pendiente `ready` que corresponde → `true` (el wrapper `createUser` mergea);
     * - primer login → `#t=<ticket>`: no se crea nada, el popup vuelve a
     *   `/oauth/finish` con el perfil cifrado y el modal abre el paso que falte.
     * Nunca escribe la cookie (solo devuelve strings/boolean).
     */
    async signIn({ user, account, profile }) {
      // El filtro va por el **id del provider**, nunca por `account.type`:
      // Google es `oidc` y Facebook `oauth`, así que un guard por `type` deja
      // afuera a Google y el wrapper `createUser` termina tirando sin cookie
      // (Auth.js lo muestra como el error opaco `Configuration`).
      // Credentials queda afuera por su id.
      if (!account || !isOAuthProviderId(account.provider)) return true;
      const provider = account.provider;

      // Cuenta ya vinculada: login normal. Un pendiente ronco, si existe,
      // expira solo y no interviene.
      const linked = await db.account.findUnique({
        where: {
          provider_providerAccountId: {
            provider,
            providerAccountId: account.providerAccountId,
          },
        },
        select: { id: true },
      });
      if (linked) return true;

      const rawProfile = (profile ?? {}) as Record<string, unknown>;
      const { name, surname } = mapOAuthProfile(provider, rawProfile);
      const email = typeof user.email === 'string' && user.email.length > 0 ? user.email : null;

      // Ya existe una identidad con ese email (registro por credenciales u otro
      // provider). `allowDangerousEmailAccountLinking` sigue `false`: no se
      // auto-linkea, se devuelve un error honesto.
      if (email && (await db.user.findUnique({ where: { email }, select: { id: true } }))) {
        return oauthFinishUrlWithError('existing-account');
      }

      // Segundo paso del OAuth: el usuario ya completó edad/género/apellido.
      const pending = await readOAuthPendingCookie();
      if (pending?.stage === 'ready' && matchesOAuthIdentity(pending, provider, email)) {
        return true;
      }

      // Primer login: no se crea nada todavía. Sin nombre no hay perfil válido.
      if (!name) return oauthFinishUrlWithError('profile');

      const ticket = await encodeOAuthPending(
        {
          stage: 'profile',
          provider,
          email,
          name,
          surname,
          nonce: crypto.randomUUID(),
        },
        OAUTH_TICKET_MAX_AGE_S,
      );
      if (!ticket) return oauthFinishUrlWithError('profile');

      return oauthFinishUrlWithTicket(ticket);
    },
    /**
     * Solo destinos same-origin: `/oauth/finish` (popup) y la home con
     * `?oauth=pending` (fallback redirect, §5.6 paso 8). Cualquier URL externa
     * cae a `baseUrl`.
     */
    async redirect({ url, baseUrl }) {
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
  },
});
