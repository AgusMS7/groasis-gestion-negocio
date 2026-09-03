// prisma.config.ts — Configuración de Prisma CLI (Prisma 7).
// La URL de conexión se mueve aquí (ya no se declara en schema.prisma).
// Uso recomendado: ejecutar los comandos desde la raíz del repo (npx prisma ...)
// para que la config se detecte automáticamente.

import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
