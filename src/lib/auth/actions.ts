'use server';

import bcrypt from 'bcryptjs';
import { db } from '@/lib/prisma/db';
import { registerSchema, type RegisterInput } from '@/lib/validators/auth';
import { Gender } from '@/generated/prisma-client/enums';

/**
 * Costo de hashing bcrypt. 12 es el mínimo recomendado por OWASP en 2026
 * para contraseñas de usuarios (costo 10 es vulnerable a GPU cracking).
 * Revisar el valor si cambian las recomendaciones de OWASP (ver
 * docs/decisions.md).
 */
const BCRYPT_COST = 12;

export type RegisterResult =
  | { ok: true; userId: string }
  | { ok: false; error: string };

/**
 * Registro por email+password. Crea el User (identidad global) con los 4
 * datos obligatorios + email + passwordHash (bcrypt). La verificación de
 * email es PASIVA (emailVerifiedAt queda null; opcional activarla luego).
 *
 * No se crea ningún Account/OAuth: el usuario entra por Credentials leyendo
 * User.passwordHash. La membresía a un tenant la asigna el Developer/Admin.
 *
 * La entrada se valida con el esquema Zod `registerSchema`
 * (src/lib/validators/auth.ts): los errores de validación devuelven
 * `{ ok: false, error }` con el primer mensaje (no lanzan excepción).
 *
 * @param input - Datos tal como llegan del formulario (strings del form).
 * @returns `{ ok: true; userId }` si se creó el usuario, o `{ ok: false; error }`
 *   si la validación falla o el email ya existe.
 */
export async function register(input: RegisterInput): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);

  if (!parsed.success) {
    // Devuelve el primer mensaje de error encontrado (UX: mensaje simple).
    const issues = parsed.error.issues;
    return { ok: false, error: issues[0]?.message ?? 'Datos inválidos.' };
  }

  const { email, name, surname, gender, age, password } = parsed.data;

  // Email único (el email es la fuente de identidad del login).
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return { ok: false, error: 'Ya existe una cuenta con ese email.' };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const user = await db.user.create({
    data: { email, name, surname, gender: gender as Gender, age, passwordHash },
    select: { id: true },
  });

  return { ok: true, userId: user.id };
}
