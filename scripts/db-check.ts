// db-check.ts — Verificación mínima de conexión a la base de datos (Fase 0).
// Uso: npm run db:check
// Confirma que Prisma 7 se conecta a Neon (via driver adapter) y que el schema
// de la BD está sincronizado.

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma-client/client';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // 1) Conexión y round-trip mínimo
  const res = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
  const ok = Array.isArray(res) && res[0]?.ok === 1;
  console.log(`[db:check] conexión OK (SELECT 1 -> ${JSON.stringify(res[0])})`);

  // 2) Tabla de usuarios mínima (schema sincronizado)
  const userCount = await prisma.user.count();
  console.log(`[db:check] tabla user: ${userCount} filas`);

  if (!ok) {
    console.error('[db:check] FALLO: SELECT 1 no devolvió 1');
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error('[db:check] ERROR de conexión:', err?.message ?? err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
