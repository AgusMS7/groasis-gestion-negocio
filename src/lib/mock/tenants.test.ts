import { describe, expect, test } from 'vitest';
import { findTenantsByName } from './tenants';

/**
 * Lookup de la searchbar: busca locales por nombre y **no** filtra la lista
 * (decisión 2026-10-19). Sin coincidencias devuelve `[]`; la lista de cards no
 * cambia por esto (el caso borde reemplaza la vieja degradación por texto).
 */
describe('findTenantsByName', () => {
  test('matchea substring del nombre sin distinguir mayúsculas', () => {
    expect(findTenantsByName('cuchillo')).toEqual([
      { tenantId: 1, name: 'Barbería El Cuchillo', slug: 'el-cuchillo' },
    ]);
    // "La Cuchilla" no contiene "cuchillo" (termina en "illa").
    expect(findTenantsByName('CUCHILLO')).toHaveLength(1);
  });

  test('recorta el texto y devuelve coincidencias parciales', () => {
    expect(findTenantsByName('  corte ')).toEqual([
      { tenantId: 7, name: 'Corte & Cultura', slug: 'corte-cultura' },
    ]);
  });

  test('sin coincidencias devuelve lista vacía (la searchbar queda vacía)', () => {
    expect(findTenantsByName('peluquería nueva')).toEqual([]);
  });

  test('texto vacío o sólo espacios no busca nada', () => {
    expect(findTenantsByName('')).toEqual([]);
    expect(findTenantsByName('   ')).toEqual([]);
  });
});
