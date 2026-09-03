import { describe, expect, test } from 'vitest';

import {
  tenantSlugSchema,
  tenantIdSchema,
  TENANT_SLUG_PATTERN,
  TENANT_SLUG_MAX_LENGTH,
} from './tenant';

// ---------- tenantSlugSchema ----------

describe('tenantSlugSchema', () => {
  test.each([
    // Válidos
    ['mi-barberia', true],
    ['ab', true],
    ['estetica-2024', true],
    ['clinic-23', true],
    // Longitud límite superior: 100 chars OK.
    ['x'.repeat(100), true],
    // Inválidos por longitud / formato
    ['a', false], // muy corto (min 2 chars)
    ['x'.repeat(101), false], // muy largo (max 100)
    ['', false],
    // Formato
    ['-inicio-guion', false], // no empieza con [a-z0-9]
    ['Mayuscula', false], // solo minúsculas
    ['espacio en blanco', false],
    ['acentosñ', false], // solo ASCII
    ['guion_final_', false], // guion bajo no permitido
    ['a/b', false], // slash no permitido
    ['a.b', false], // punto no permitido
  ])('con slug "%s" -> success=%s', (slug, expected) => {
    expect(tenantSlugSchema.safeParse(slug).success).toBe(expected);
  });

  test('mensajes de error en español', () => {
    const invalid = tenantSlugSchema.safeParse('MAYUSCULA');
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toContain('minúsculas');
    }

    const tooShort = tenantSlugSchema.safeParse('a');
    expect(tooShort.success).toBe(false);
    if (!tooShort.success) {
      expect(tooShort.error.issues[0]?.message).toContain('2 caracteres');
    }
  });
});

describe('TENANT_SLUG_PATTERN', () => {
  test('el patrón es exportado y es consistente con la forma del slug', () => {
    expect(TENANT_SLUG_PATTERN).toEqual(/^[a-z0-9][a-z0-9-]{1,99}$/);
    expect(TENANT_SLUG_MAX_LENGTH).toBe(100);
  });
});

// ---------- tenantIdSchema ----------

describe('tenantIdSchema', () => {
  test('acepta enteros positivos', () => {
    expect(tenantIdSchema.safeParse(1).success).toBe(true);
    expect(tenantIdSchema.safeParse(42).success).toBe(true);
  });

  test('rechaza valores no válidos', () => {
    expect(tenantIdSchema.safeParse(0).success).toBe(false);
    expect(tenantIdSchema.safeParse(-1).success).toBe(false);
    expect(tenantIdSchema.safeParse(1.5).success).toBe(false);
    expect(tenantIdSchema.safeParse(NaN).success).toBe(false);
    expect(tenantIdSchema.safeParse(Infinity).success).toBe(false);
    expect(tenantIdSchema.safeParse('42').success).toBe(false); // string
    expect(tenantIdSchema.safeParse(null).success).toBe(false);
    expect(tenantIdSchema.safeParse(undefined).success).toBe(false);
    expect(tenantIdSchema.safeParse({}).success).toBe(false);
  });

  test('mensajes de error en español', () => {
    const res = tenantIdSchema.safeParse(0);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toContain('positivo');
    }
  });
});
