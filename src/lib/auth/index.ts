import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';

import { db } from '@/lib/prisma/db';
import authConfig from './config';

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

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  ...authConfig,
  providers: [
    // Providers OAuth del config (Google, Facebook).
    ...(authConfig.providers ?? []),
    // Email+password (necesita BD).
    credentialsProvider,
  ],
});
