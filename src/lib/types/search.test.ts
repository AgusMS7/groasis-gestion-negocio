import { describe, expect, test } from 'vitest';

import {
  DEFAULT_PRIORITY_ORDER,
  reordenarPrioridades,
  sortWithinBlock,
  type TarjetaOrdenable,
} from './search';

/**
 * La cascada con la clave elegida al frente (decisión 2026-10-19): la 1ª clave
 * manda y el resto desempata en su orden relativo. Es lo que aplica la
 * botonera `Priorizar por` del Explorer.
 */
describe('reordenarPrioridades', () => {
  test('una clave al frente conserva el orden relativo del resto', () => {
    expect(reordenarPrioridades('precio')).toEqual(['precio', 'rating', 'distancia', 'favoritas']);
    expect(reordenarPrioridades('distancia')).toEqual(['distancia', 'rating', 'precio', 'favoritas']);
    expect(reordenarPrioridades('favoritas')).toEqual(['favoritas', 'rating', 'precio', 'distancia']);
  });

  test('la clave que ya va al frente da la cascada default (nueva instancia)', () => {
    const cascada = reordenarPrioridades('rating');
    expect(cascada).toEqual([...DEFAULT_PRIORITY_ORDER]);
    // Nueva instancia a propósito: el estado local de la UI nunca comparte la
    // constante global por referencia.
    expect(cascada).not.toBe(DEFAULT_PRIORITY_ORDER);
  });
});

/** Una card mínima con nombre: el comparador sólo mira los campos del DTO. */
interface Tarjeta extends TarjetaOrdenable {
  nombre: string;
}

function card(over: Partial<Tarjeta> & { nombre: string }): Tarjeta {
  return {
    isFavorite: false,
    rating: undefined,
    ratingCount: undefined,
    precio: undefined,
    distanceKm: undefined,
    ...over,
  };
}

/**
 * El orden dentro de un bloque (`sortWithinBlock`): lo usan el mock (al
 * aplicar la cascada) y el Explorer (al re-priorizar en cliente) — la misma
 * función, para que no puedan separarse.
 */
describe('sortWithinBlock', () => {
  test('la 1ª clave de la cascada manda', () => {
    const cards = [
      card({ nombre: 'b', rating: 3 }),
      card({ nombre: 'a', rating: 5 }),
      card({ nombre: 'c', rating: 4 }),
    ];
    const orden = sortWithinBlock(cards, ['rating', 'precio']);
    expect(orden.map((c) => c.nombre)).toEqual(['a', 'c', 'b']);
  });

  test('la cascada desempata: sin rating mandan las que tienen', () => {
    const cards = [
      card({ nombre: 'sin', precio: 1000 }),
      card({ nombre: 'con', rating: 1, precio: 5000 }),
    ];
    // 'rating' no separa (1 vs undefined → el undefined va último), así que
    // el desempate real lo hace la 2ª clave.
    const orden = sortWithinBlock(cards, ['rating', 'precio']);
    expect(orden.map((c) => c.nombre)).toEqual(['con', 'sin']);
  });

  test('sin rating: la que tiene rating va primero, y el rating 0 no es ausencia', () => {
    const cards = [
      card({ nombre: 'cero', rating: 0, ratingCount: 3 }),
      card({ nombre: 'nada' }),
    ];
    const orden = sortWithinBlock(cards, ['rating']);
    expect(orden.map((c) => c.nombre)).toEqual(['cero', 'nada']);
  });

  test('las favoritas van primero cuando esa clave manda', () => {
    const cards = [
      card({ nombre: 'normal', rating: 5 }),
      card({ nombre: 'fav', rating: 1, isFavorite: true }),
    ];
    const orden = sortWithinBlock(cards, ['favoritas', 'rating']);
    expect(orden.map((c) => c.nombre)).toEqual(['fav', 'normal']);
  });

  test('el precio ausente va al final (no se trata como 0)', () => {
    const cards = [
      card({ nombre: 'sin' }),
      card({ nombre: 'con', precio: 12000 }),
    ];
    const orden = sortWithinBlock(cards, ['precio']);
    expect(orden.map((c) => c.nombre)).toEqual(['con', 'sin']);
  });

  test('no muta el array original', () => {
    const cards = [card({ nombre: 'b', rating: 1 }), card({ nombre: 'a', rating: 5 })];
    const copia = [...cards];
    sortWithinBlock(cards, ['rating']);
    expect(cards).toEqual(copia);
  });
});
