// seed-admin.ts — Cuenta de prueba para desarrollo local.
//
// Uso: npm run db:seed
//
// Crea (o actualiza) una cuenta de pruebas con email + contraseña para poder
// recorrer el estado CON sesión iniciada — el header con el menú de perfil, el
// cierre de sesión, etc. — sin pasar por el formulario de registro.
//
// Decisiones que conviene conocer antes de tocar esto:
//
//  - **El login no exige mínimo de contraseña.** El registro sí (`registerSchema`
//    pide 8 caracteres), pero `authorize()` de Credentials solo hace
//    `bcrypt.compare` (`src/lib/auth/index.ts`). Por eso acá se puede sembrar
//    una contraseña corta que el formulario de alta jamás aceptaría: es una
//    credencial de pruebas, no un alta de usuario.
//  - **El email se compara exacto** (`findUnique({ where: { email } })`), sin
//    normalizar a minúsculas en `authorize()`. Hay que sembrarlo en minúsculas
//    y escribirlo así en el formulario.
//  - Se pasa por el mismo costo de bcrypt que el registro real (12), no por uno
//    más barato: un hash débil acá serviría solo para esta cuenta de pruebas.
//
// Idempotente: correrlo de nuevo actualiza el hash y los datos del mismo
// usuario, no crea duplicados.

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma-client/client';
import bcrypt from 'bcryptjs';

const BCRYPT_COST = 12; // Mismo que `src/lib/auth/actions.ts`.

const EMAIL = (process.env.SEED_ADMIN_EMAIL ?? 'admin@admin.com').toLowerCase();
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'admin';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(PASSWORD, BCRYPT_COST);

  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    // El registro real nunca escribe `emailVerifiedAt` para Credentials (no hay
    // verificación de email: el alta es directa), así que el seed tampoco.
    create: {
      email: EMAIL,
      name: 'Admin',
      surname: 'Pruebas',
      gender: 'UNDEFINED',
      age: 30,
      passwordHash,
    },
    update: { passwordHash },
    select: { id: true, email: true, name: true, surname: true },
  });

  console.log('[db:seed] cuenta de pruebas lista');
  console.log(`[db:seed]   email    : ${user.email}`);
  console.log(`[db:seed]   password : ${PASSWORD}`);
  console.log(`[db:seed]   nombre   : ${user.name} ${user.surname}`);
  console.log('[db:seed] Es una cuenta de PRUEBAS en la base de datos real: no la uses con datos verdaderos.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err: unknown) => {
    console.error('[db:seed] FALLO:', err);
    await prisma.$disconnect();
    process.exitCode = 1;
  });