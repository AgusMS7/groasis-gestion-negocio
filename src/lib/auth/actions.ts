'use server';

import bcrypt from 'bcryptjs';
import { db } from '@/lib/prisma/db';
import { Gender } from '@/generated/prisma-client/enums';

export type RegisterResult =
  | { ok: true; userId: string }
  | { ok: false; error: string };

const GENDERS: Gender[] = ['MALE', 'FEMALE', 'NON_BINARY', 'UNDEFINED'];

/**
 * Registro por email+password. Crea el User (identidad global) con los 4
 * datos obligatorios + email + passwordHash (bcrypt). La verificación de
 * email es PASIVA (emailVerifiedAt queda null; opcional activarla luego).
 *
 * No se crea ningún Account/OAuth: el usuario entra por Credentials leyendo
 * User.passwordHash. La membresía a un tenant la asigna el Developer/Admin.
 */
export async function register(
  input: {
    email: string;
    name: string;
    surname: string;
    gender: string;
    age: number;
    password: string;
    passwordConfirm: string;
  },
): Promise<RegisterResult> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const surname = input.surname.trim();
  const gender = input.gender as Gender;
  const age = Number(input.age);
  const password = input.password;
  const passwordConfirm = input.passwordConfirm;

  // Validaciones (mínimas; validación semántica completa en el cliente).
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Email inválido.' };
  }
  if (!name || !surname) {
    return { ok: false, error: 'Nombre y apellido son obligatorios.' };
  }
  if (!GENDERS.includes(gender)) {
    return { ok: false, error: 'Género inválido.' };
  }
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return { ok: false, error: 'Edad inválida.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  if (password !== passwordConfirm) {
    return { ok: false, error: 'Las contraseñas no coinciden.' };
  }

  // Email único (el email es la fuente de identidad del login).
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return { ok: false, error: 'Ya existe una cuenta con ese email.' };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await db.user.create({
    data: { email, name, surname, gender, age, passwordHash },
    select: { id: true },
  });

  return { ok: true, userId: user.id };
}
