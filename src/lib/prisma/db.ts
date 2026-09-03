import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma-client/client';

// Singleton del cliente Prisma 7 (que usa driver adapter a Neon/PostgreSQL).
// Se cachea en globalThis para evitar agotar conexiones en dev con hot-reload.
// En Next.js 16 (App Router) este cliente se usa en Server Components / Route
// Handlers / Server Actions.

// Prisma 7 requiere pasar un driver adapter al constructor (la URL de conexión
// ya no se declara en el schema). Usamos @prisma/adapter-pg contra Neon.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}
