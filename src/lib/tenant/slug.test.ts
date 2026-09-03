import { describe, expect, test } from 'vitest';

import {
  isValidTenantSlug,
  isValidTenantId,
  TENANT_SLUG_PATTERN,
} from './slug';

describe('isValidTenantSlug', () => {
  test.each([
    // Válidos
    ['mi-barberia', true],
    ['a', false], // muy corto (min 2 chars)
    ['ab', true],
    ['estetica-2024', true],
    ['clinic-23', true],
    ['a'.repeat(100), true],
    // Longitud límite: 100 chars OK, 101 no.
    ['x'.repeat(100), true],
    ['x'.repeat(101), false],
  ])('con slug "%s" devuelve %s', (slug, expected) => {
    expect(isValidTenantSlug(slug)).toBe(expected);
  });

  test('rechaza slugs inválidos', () => {
    expect(isValidTenantSlug('')).toBe(false);
    expect(isValidTenantSlug('-inicio-guion')).toBe(false); // no empieza con [a-z0-9]
    expect(isValidTenantSlug('Mayuscula')).toBe(false); // solo minúsculas
    expect(isValidTenantSlug('espacio en blanco')).toBe(false);
    expect(isValidTenantSlug('acentosñ')).toBe(false); // solo ASCII
    expect(isValidTenantSlug('guion_final_')).toBe(false); // guion bajo no permitido
    expect(isValidTenantSlug('a/b')).toBe(false); // slash no permitido
    expect(isValidTenantSlug('a.b')).toBe(false); // punto no permitido
  });
});

describe('TENANT_SLUG_PATTERN', () => {
  test('el patrón es exportado y es consistente con el proxy', () => {
    // Debe coincidir exactamente con la regex de src/proxy.ts (una sola fuente).
    expect(TENANT_SLUG_PATTERN).toEqual(/^[a-z0-9][a-z0-9-]{1,99}$/);
  });
});

describe('isValidTenantId', () => {
  test('acepta enteros positivos', () => {
    expect(isValidTenantId(1)).toBe(true);
    expect(isValidTenantId(42)).toBe(true);
  });

  test('rechaza valores no válidos', () => {
    expect(isValidTenantId(0)).toBe(false);
    expect(isValidTenantId(-1)).toBe(false);
    expect(isValidTenantId(1.5)).toBe(false);
    expect(isValidTenantId(NaN)).toBe(false);
    expect(isValidTenantId(Infinity)).toBe(false);
    expect(isValidTenantId('42' as unknown)).toBe(false); // string no tipado
    expect(isValidTenantId(null as unknown)).toBe(false);
    expect(isValidTenantId(undefined as unknown)).toBe(false);
    expect(isValidTenantId({} as unknown)).toBe(false);
  });
});