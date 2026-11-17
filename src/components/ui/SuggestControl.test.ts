import { describe, expect, test } from 'vitest';
import { opcionExacta } from '@/components/ui/SuggestControl';

/**
 * Groasis — La elección exacta del `SuggestControl` con `soloEleccion`.
 *
 * Es el caso de "escribir el nombre completo y dar Enter" (hallazgo F-22): el
 * texto que coincide con una opción tiene que **aplicarse**, no descartarse.
 * El descarte queda sólo para lo que no es una opción real.
 *
 * `opcionExacta` es la decisión, pura: el componente la usa en `commit` (blur),
 * y el Enter sin resaltado llega ahí por el `blur()` del campo.
 */
describe('opcionExacta', () => {
  const locales = ['El Cuchillo', 'La Navaja de Oro', 'Bigote Fino'];

  test('el nombre completo tipeado aplica el local (con su forma canónica)', () => {
    expect(opcionExacta('La Navaja de Oro', locales)).toBe('La Navaja de Oro');
  });

  test('no importan mayúsculas ni espacios de más', () => {
    expect(opcionExacta('  la navaja de oro ', locales)).toBe('La Navaja de Oro');
    expect(opcionExacta('BIGOTE FINO', locales)).toBe('Bigote Fino');
  });

  test('lo que no es una opción real no se aplica', () => {
    expect(opcionExacta('La Navaja', locales)).toBeUndefined();
    expect(opcionExacta('Peluquería del barrio', locales)).toBeUndefined();
  });

  test('vacío o sólo espacios no es una opción', () => {
    expect(opcionExacta('', locales)).toBeUndefined();
    expect(opcionExacta('   ', locales)).toBeUndefined();
  });

  test('sin opciones no hay nada que aplicar', () => {
    expect(opcionExacta('El Cuchillo', [])).toBeUndefined();
  });
});
