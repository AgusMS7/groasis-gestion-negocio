// prisma.config.ts — Configuración de Prisma CLI (Prisma 7).
// La URL de conexión se mueve aquí (ya no se declara en schema.prisma).
// Uso recomendado: ejecutar los comandos desde la raíz del repo (npx prisma ...)
// para que la config se detecte automáticamente.

import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Prisma CLI (migraciones, db pull) usa el rol admin `neondb_owner` via
// DATABASE_URL_UNPOOLED, porque las migraciones ejecutan DDL (ALTER TABLE, etc.)
// que `app_user` (rol de aplicacion sin BYPASSRLS) no puede ejecutar.
//
// El CLIENTE de Prisma en runtime NO usa esta URL: se construye en
// `src/lib/prisma/db.ts` con el driver adapter y process.env.DATABASE_URL, que
// apunta a `app_user` para que el aislamiento RLS por tenant se aplique.

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL_UNPOOLED'),
  },
});
