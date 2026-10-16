import { describe, expect, test } from 'vitest';

import { calcularPaso, compareValues, flechasVivas } from './range-model';

const BASE = {
  min: 0,
  max: 50,
  base: 0,
  step: 1,
  estadoBaseInfinito: false,
  finEspejo: false,
  resolver: (texto: string): number | null => {
    const n = Number(texto);
    return Number.isNaN(n) ? null : n;
  },
};

describe('calcularPaso (decisiones del usuario con test)', () => {
  test('bajar desde el estado sin límite da el máximo permitido', () => {
    // El `∞` del extremo de fin: `−` no da 0 ("hasta 0 km" no muestra nada).
    expect(calcularPaso({ ...BASE, current: undefined, side: 1, delta: -1 })).toEqual({
      avanzo: true,
      valor: 50,
    });
  });

  test('subir desde el estado sin límite no avanza', () => {
    expect(calcularPaso({ ...BASE, current: undefined, side: 1, delta: 1 }).avanzo).toBe(false);
  });

  test('el primer + desde la base da el primer paso', () => {
    expect(calcularPaso({ ...BASE, current: undefined, side: 0, delta: 1 })).toEqual({
      avanzo: true,
      valor: 1,
    });
  });

  test('el primer + del día da hoy (base), no mañana', () => {
    expect(
      calcularPaso({ ...BASE, current: undefined, side: 0, delta: 1, base: 10, estadoBaseInfinito: true }),
    ).toEqual({ avanzo: true, valor: 10 });
  });

  test('un paso más allá del tope es el infinito (salvo espejo)', () => {
    expect(calcularPaso({ ...BASE, current: 50, side: 1, delta: 1 })).toEqual({
      avanzo: true,
      valor: undefined,
    });
    expect(calcularPaso({ ...BASE, current: 50, side: 1, delta: 1, finEspejo: true }).avanzo).toBe(false);
  });

  test('bajar al piso del día devuelve el infinito', () => {
    expect(
      calcularPaso({ ...BASE, current: 0, side: 0, delta: -1, estadoBaseInfinito: true }).avanzo,
    ).toBe(true);
    expect(
      calcularPaso({ ...BASE, current: 0, side: 0, delta: -1, estadoBaseInfinito: true }),
    ).toEqual({ avanzo: true, valor: undefined });
  });

  test('paso normal con clamp y sin avance en el tope de inicio', () => {
    expect(calcularPaso({ ...BASE, current: 5, side: 0, delta: 1 })).toEqual({ avanzo: true, valor: 6 });
    expect(calcularPaso({ ...BASE, current: 50, side: 0, delta: 1 }).avanzo).toBe(false);
    expect(calcularPaso({ ...BASE, current: 0, side: 0, delta: -1 }).avanzo).toBe(false);
  });

  test('si el resolver no entiende el número, no avanza', () => {
    expect(
      calcularPaso({ ...BASE, current: 5, side: 0, delta: 1, resolver: () => null }).avanzo,
    ).toBe(false);
  });
});

describe('flechasVivas', () => {
  test('inicio en base: + vive, − no', () => {
    expect(flechasVivas({ ...BASE, side: 0, current: undefined })).toEqual({ masVivo: true, menosVivo: false });
  });

  test('fin en infinito: + no vive, − sí', () => {
    expect(flechasVivas({ ...BASE, side: 1, current: undefined })).toEqual({ masVivo: false, menosVivo: true });
  });

  test('fin en tope (no espejo): + vive (va al infinito)', () => {
    expect(flechasVivas({ ...BASE, side: 1, current: 50 }).masVivo).toBe(true);
  });

  test('fin espejo en tope: + no vive', () => {
    expect(flechasVivas({ ...BASE, side: 1, current: 50, finEspejo: true }).masVivo).toBe(false);
  });

  test('fin espejo en su mínimo (día de inicio): − no vive', () => {
    expect(flechasVivas({ ...BASE, side: 1, current: 0, min: 0, finEspejo: true }).menosVivo).toBe(false);
  });
});

describe('compareValues', () => {
  test('números por valor, textos por orden, iguales a cero', () => {
    expect(compareValues(3, 10)).toBeLessThan(0);
    expect(compareValues('2026-01-02', '2026-01-10')).toBeLessThan(0);
    expect(compareValues(5, 5)).toBe(0);
  });
});
