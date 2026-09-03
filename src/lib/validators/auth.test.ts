import { describe, expect, test } from 'vitest';

import { registerSchema } from './auth';

const validInput = {
  email: '  USUARIO@Example.COM  ',
  name: '  Juan  ',
  surname: '  Perez  ',
  gender: 'MALE',
  age: 30,
  password: 'password123',
  passwordConfirm: 'password123',
};

// ---------- registerSchema: caso válido ----------

describe('registerSchema (válido)', () => {
  test('acepta datos válidos y normaliza email/name/surname', () => {
    const res = registerSchema.safeParse(validInput);
    expect(res.success).toBe(true);
    if (res.success) {
      // Transformaciones aplicadas por el schema.
      expect(res.data.email).toBe('usuario@example.com'); // trim + lowercase
      expect(res.data.name).toBe('Juan'); // trim
      expect(res.data.surname).toBe('Perez'); // trim
      expect(res.data.gender).toBe('MALE');
      expect(res.data.age).toBe(30);
    }
  });
});

// ---------- registerSchema: campos individuales ----------

describe('registerSchema (errores de campo)', () => {
  test('rechaza email inválido', () => {
    const res = registerSchema.safeParse({ ...validInput, email: 'no-es-email' });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0]?.message).toBe('Email inválido.');
  });

  test('rechaza nombre vacío', () => {
    const res = registerSchema.safeParse({ ...validInput, name: '   ' });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe('Nombre y apellido son obligatorios.');
    }
  });

  test('rechaza género no soportado', () => {
    const res = registerSchema.safeParse({ ...validInput, gender: 'ALIEN' });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0]?.message).toBe('Género inválido.');
  });

  test.each([[-1], [121], [1.5]])('rechaza edad inválida: %s', (age) => {
    const res = registerSchema.safeParse({ ...validInput, age });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0]?.message).toBe('Edad inválida.');
  });

  test('rechaza contraseña corta', () => {
    const res = registerSchema.safeParse({ ...validInput, password: 'corta' });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(
        'La contraseña debe tener al menos 8 caracteres.',
      );
    }
  });

  test('rechaza contraseñas que no coinciden', () => {
    const res = registerSchema.safeParse({
      ...validInput,
      passwordConfirm: 'otra-cosa',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe('Las contraseñas no coinciden.');
    }
  });
});
