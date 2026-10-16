// Borra una cuenta de pruebas de la base de datos de desarrollo.
// NO es parte del producto: es limpieza de datos. La usan las verificaciones
// visuales del registro y del alta por OAuth —el camino feliz crea el usuario
// de verdad— y cualquiera que haya sembrado un alta a mano para probar.
//
//   npm run db:cleanup-test-user                 (por defecto nuevo@prueba.com)
//   npm run db:cleanup-test-user -- otro@correo.com
//   npm run db:cleanup-test-user -- list         (qué cuentas hay)
//   npm run db:cleanup-test-user -- all          (todas menos la de pruebas)
//
// Por qué existe el modo `all`: para probar el alta por OAuth hace falta que el
// usuario **no exista** (ni su `Account` de Google), porque con la cuenta ya
// creada el login social entra por el camino normal y nunca pasa por el paso de
// completado. Es lo mismo que borrar el correo a mano, pero sin acordarse del
// `@@unique([provider, providerAccountId])` que también hay que limpiar.
//
// Idempotente: si el correo no existe, no hace nada.
//
// Seguridad: es una herramienta de DESARROLLO. Se rehúsa a borrar si
// `NODE_ENV=production`, y el modo `all` pide confirmación interactiva antes
// de tocar la base (protege aunque el `.env` apunte a una rama de producción).

import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma-client/client';

const DEFAULT_EMAIL = 'nuevo@prueba.com';
/** La de `npm run db:seed`: `all` la respeta (es la handy para ver el header
 *  con sesión). Se puede cambiar por `SEED_ADMIN_EMAIL`. */
const SEED_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? 'admin@admin.com').toLowerCase();

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

/** true si el proceso está declarado como producción: el script se rehúsa. */
const esProduccion = (): boolean => process.env.NODE_ENV === 'production';

/**
 * Pregunta sí/no por consola. Sólo `s`, `si` o `sí` (sin importar mayúsculas)
 * confirman; cualquier otra respuesta cancela. El default seguro es NO borrar.
 */
async function confirmar(pregunta: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const respuesta = (await rl.question(pregunta)).trim().toLowerCase();
    return respuesta === 's' || respuesta === 'si' || respuesta === 'sí';
  } finally {
    rl.close();
  }
}

type Modo = 'borrar' | 'listar' | 'todos';

const arg = (process.argv[2] ?? '').trim().toLowerCase();
const modo: Modo = arg === 'list' ? 'listar' : arg === 'all' ? 'todos' : 'borrar';
const email = arg !== '' && modo === 'borrar' ? arg : DEFAULT_EMAIL;

async function listar(): Promise<void> {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      surname: true,
      age: true,
      createdAt: true,
      _count: { select: { accounts: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (users.length === 0) {
    console.log('[cleanup] no hay ninguna cuenta en la base');
    return;
  }
  console.log(`[cleanup] ${users.length} cuenta(s):`);
  for (const user of users) {
    const cuentas = user._count.accounts;
    const proveedores = cuentas === 0 ? '' : ` · ${cuentas} cuenta(s) de proveedor`;
    const fecha = user.createdAt.toISOString().slice(0, 10);
    console.log(`[cleanup]   ${user.email ?? '(sin email)'} · ${user.name} ${user.surname}, ${user.age} años · ${fecha}${proveedores}`);
  }
}

async function borrarUno(): Promise<void> {
  const found = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, _count: { select: { accounts: true } } },
  });
  if (found === null) {
    console.log(`[cleanup] no existe ${email}: nada que borrar`);
    return;
  }
  console.log(`[cleanup] ${found.email} (${found.id}) · accounts=${found._count.accounts}`);
  // Accounts/sessions cuelgan del user con cascade en el schema; si no, el
  // borrado falla y avisa en vez de dejar basura.
  await prisma.user.delete({ where: { id: found.id } });
  const after = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  console.log(`[cleanup] borrado: ${after === null ? 'OK, ya no está' : 'SIGUE EXISTENTE'}`);
}

async function borrarTodas(): Promise<void> {
  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  const borrables = users.filter((user) => (user.email ?? '').toLowerCase() !== SEED_EMAIL);
  if (borrables.length === 0) {
    console.log(`[cleanup] sólo queda ${SEED_EMAIL}: nada que borrar`);
    return;
  }
  console.log(`[cleanup] ${borrables.length} cuenta(s) a borrar (se conserva ${SEED_EMAIL}):`);
  for (const user of borrables) console.log(`[cleanup]   ${user.email ?? '(sin email)'}`);
  const confirmado = await confirmar(
    `[cleanup] ¿Borrar ${borrables.length} cuenta(s)? Se conserva ${SEED_EMAIL}. (sí/no) `,
  );
  if (!confirmado) {
    console.log('[cleanup] cancelado: no se borró ninguna cuenta');
    return;
  }
  // `deleteMany` dispara la misma FK `ON DELETE CASCADE` que el borrado de a
  // uno: se van Accounts, Favoritas, bookings y contactos del usuario.
  const { count } = await prisma.user.deleteMany({ where: { id: { in: borrables.map((user) => user.id) } } });
  console.log(`[cleanup] borradas ${count} cuenta(s)`);
}

async function main(): Promise<void> {
  if (modo === 'listar') return await listar();
  if (esProduccion()) {
    console.error('[cleanup] NODE_ENV=production: es un script de desarrollo, no se borra nada.');
    process.exitCode = 1;
    return;
  }
  if (modo === 'todos') return await borrarTodas();
  await borrarUno();
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (err: unknown) => { console.error('[cleanup] FALLO:', err); await prisma.$disconnect(); process.exitCode = 1; });