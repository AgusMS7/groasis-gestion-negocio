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
  // Sin pages.signIn: el login es un MODAL auto-gestionado (decisión 2026-09-21);
  // no existe página /login (referencia muerta → 404). El proxy.ts no redirige a
  // ninguna ruta de auth; los guards de Fase 1 (dashboard) definirán su propio
  // target de signIn cuando existan. (D1 — limpieza de rutas muertas, 2026-09-22.)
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
