import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Facebook from 'next-auth/providers/facebook';

/**
 * Config de Auth.js SIN base de datos (para el proxy/edge y para separar
 * responsabilidades). Los providers OAuth requieren claves reales + redirect
 * URI en la consola del proveedor para funcionar.
 *
 * El provider Credentials (email+password) NO se define acá porque necesita
 * acceso a la BD (authorize() consulta User.passwordHash). Se agrega en
 * `index.ts` (runtime Node con el adapter de Prisma).
 */
export default {
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
  },
  providers: [Google, Facebook],
  callbacks: {
    // Con JWT, mantenemos el id del usuario (sub) en la sesión.
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
