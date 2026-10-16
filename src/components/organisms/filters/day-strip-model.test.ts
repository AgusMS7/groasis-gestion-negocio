import { describe, expect, test } from 'vitest';

import { clasesCelda, curvaRueda } from './day-strip-model';

describe('curvaRueda (slide con rebote)', () => {
  test('empieza en 0 y termina en 1', () => {
    expect(curvaRueda(0)).toBe(0);
    expect(curvaRueda(1)).toBeCloseTo(1, 10);
  });

  test('se pasa del destino a mitad del último tramo y vuelve', () => {
    // El pico del arco está a mitad del tramo [0.78, 1].
    expect(curvaRueda(0.89)).toBeGreaterThan(1);
  });

  test('es monótona en el tramo easeOut', () => {
    let anterior = -1;
    for (let p = 0; p <= 0.78; p += 0.02) {
      const v = curvaRueda(p);
      expect(v).toBeGreaterThanOrEqual(anterior);
      anterior = v;
    }
  });
});

describe('clasesCelda', () => {
  const base = {
    iso: '2026-10-16',
    dia: '16',
    weekday: 'VI',
    esHoy: false,
    mesNuevo: undefined,
    enRango: false,
    esInicio: false,
    esFin: false,
  };

  test('celda base sin estados', () => {
    expect(clasesCelda(base)).toBe('day-tape__cell');
  });

  test('acumula los estados que correspondan', () => {
    expect(clasesCelda({ ...base, enRango: true, esInicio: true, esHoy: true })).toBe(
      'day-tape__cell is-in-range is-start is-today',
    );
  });
});
