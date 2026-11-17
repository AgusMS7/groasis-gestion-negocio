import { describe, expect, test, vi } from 'vitest';
import { DEFAULT_PRIORITY_ORDER } from '@/lib/types/search';
import { runMockSearch, type MockSearchInput } from './search';

/**
 * `runMockSearch` — forma del contrato de M3 (bloques fijos + cascada de
 * `priorizarPor`). Los datos del mock son fijos (9 tenants), por lo que los
 * resultados se pueden aseverar de forma determinista. A igual rating gana
 * quien tiene más reseñas (`ratingCount`); el último desempate es el orden
 * estable del mock.
 */

const DEFAULT_PRIORITY: MockSearchInput['priorizarPor'] = [...DEFAULT_PRIORITY_ORDER];

const baseInput = (partial?: Partial<MockSearchInput>): MockSearchInput => ({
  serviceIds: [],
  priorizarPor: DEFAULT_PRIORITY,
  soloFavoritas: false,
  favorites: new Set<number>(),
  ...partial,
});

describe('runMockSearch — bloques base (sin filtros)', () => {
  test('asigna fit por semáforo y ordena dentro de cada bloque', () => {
    const r = runMockSearch(baseInput());

    // green (full): t7 (4.9) > t1 (4.8) > t4 (4.7)
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([7, 1, 4]);
    // yellow (partial): t2 (4.9) > t5 (4.6) > t8 (sin rating, último)
    expect(r.parciales.map((c) => c.tenantId)).toEqual([2, 5, 8]);
    // gray (exploring): t9 (4.8) > t3 (4.5) > t6 (4.4)
    expect(r.explorando.map((c) => c.tenantId)).toEqual([9, 3, 6]);
    expect(r.recomendada?.tenantId).toBe(7);
    expect(r.total).toBe(9);
  });

  test('responde con la forma del contrato real (nextCursor null en mock)', () => {
    const r = runMockSearch(baseInput());
    expect(r).toHaveProperty('nextCursor', null);
    expect(Array.isArray(r.coincidencias)).toBe(true);
  });
});

describe('runMockSearch — servicios (el filtro informa, nunca excluye)', () => {
  test('un servicio que todos ofrecen mete a todos en coincidencias', () => {
    const r = runMockSearch(baseInput({ serviceIds: [1] }));
    // Cascada: rating alto primero y, a igual rating, más reseñas primero
    // (t7 4.9/312 antes que t2 4.9/210; t9 4.8/156 antes que t1 4.8/124).
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([7, 2, 9, 1, 4, 5, 3, 6, 8]);
    expect(r.parciales).toHaveLength(0);
    expect(r.explorando).toHaveLength(0);
  });

  test('un servicio exclusivo deja un solo full y el resto en explorando', () => {
    // Uñas (id 6) solo lo ofrece Atelier Capelli (t9).
    const r = runMockSearch(baseInput({ serviceIds: [6] }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([9]);
    expect(r.explorando).toHaveLength(8);
    expect(r.recomendada?.tenantId).toBe(9);
  });

  test('hastaPrecio degrada a parcial lo que supera el tope (nunca lo oculta)', () => {
    // Corte ≤ 3000: t3 (3000), t6 (2800), t8 (2500).
    const r = runMockSearch(baseInput({ serviceIds: [1], hastaPrecio: 3000 }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([3, 6, 8]);
    expect(r.parciales.map((c) => c.tenantId)).toEqual([7, 2, 9, 1, 4, 5]);
    expect(r.explorando).toHaveLength(0);
  });

  test('desdePrecio baja a explorando lo que queda por debajo del piso', () => {
    // Corte ≥ 3000: t6 (2800) y t8 (2500) quedan fuera de rango (no "falta algo").
    const r = runMockSearch(baseInput({ serviceIds: [1], desdePrecio: 3000 }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([7, 2, 9, 1, 4, 5, 3]);
    expect(r.parciales).toHaveLength(0);
    expect(r.explorando.map((c) => c.tenantId)).toEqual([6, 8]);
    expect(r.total).toBe(9);
  });

  test('piso y techo de precio conviven (t6 queda completo, t8 explorando)', () => {
    const r = runMockSearch(
      baseInput({ serviceIds: [1], desdePrecio: 2600, hastaPrecio: 3000 }),
    );
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([3, 6]);
    expect(r.parciales.map((c) => c.tenantId)).toEqual([7, 2, 9, 1, 4, 5]);
    expect(r.explorando.map((c) => c.tenantId)).toEqual([8]);
  });
});

describe('runMockSearch — nombre de local fuera del filtro', () => {
  test('el mock ya no degrada por texto: sin query, los 9 quedan igual', () => {
    // El lookup de la searchbar vive aparte (`findTenantsByName`); el input del
    // mock ni siquiera tiene un campo de texto.
    const r = runMockSearch(baseInput());
    expect(r.total).toBe(9);
    expect(r.explorando).toHaveLength(3);
  });
});

describe('runMockSearch — filtro de favoritas', () => {
  test('soloFavoritas recorta a las favoritas y conserva su clasificación', () => {
    // 3 y 6 eran gray; 8 era yellow (por semáforo de disponibilidad).
    const r = runMockSearch(baseInput({ soloFavoritas: true, favorites: new Set([3, 6, 8]) }));
    expect(r.total).toBe(3);
    expect(r.coincidencias).toHaveLength(0);
    expect(r.parciales.map((c) => c.tenantId)).toEqual([8]);
    expect(r.explorando.map((c) => c.tenantId)).toEqual([3, 6]);
    // Sin coincidencias, la recomendación cae al primer parcial (nunca vacía).
    expect(r.recomendada?.tenantId).toBe(8);
    expect(r.recomendada?.fit).toBe('partial');
  });
});

describe('runMockSearch — día y horario', () => {
  test('dayRange: los que no abren ese día van a explorando (lunes fijo)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-21T12:00:00')); // lunes
    try {
      const r = runMockSearch(baseInput({ dayRange: { fromOffset: 0, toOffset: 0 } }));
      // Cerrados el lunes: t3 (TUE-SAT), t5 (TUE-SAT), t8 (WED-SUN).
      expect(r.coincidencias.map((c) => c.tenantId)).toEqual([7, 1, 4]);
      expect(r.parciales.map((c) => c.tenantId)).toEqual([2]);
      expect(r.explorando.map((c) => c.tenantId)).toEqual([9, 5, 3, 6, 8]);
    } finally {
      vi.useRealTimers();
    }
  });

  test('timeRange: solo solapa quien tiene abierto el tramo', () => {
    // 20:00–21:00: único con cierre posterior es Corte & Cultura (t7, 08–21).
    const r = runMockSearch(
      baseInput({ timeRange: { from: '20:00', to: '21:00' } }),
    );
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([7]);
    expect(r.parciales).toHaveLength(0);
    expect(r.explorando).toHaveLength(8);
  });
});

describe('runMockSearch — distancia y priorización', () => {
  test('hastaKm deja solo a Don Bigote (t6) y le calcula la distancia', () => {
    const r = runMockSearch(
      baseInput({
        serviceIds: [1],
        hastaKm: 0.5,
        // Coordenadas de Don Bigote (Defensa 850).
        userLocation: { lat: -34.617, lng: -58.373 },
      }),
    );
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([6]);
    expect(r.explorando).toHaveLength(8);
    expect(r.recomendada?.distanceKm).toBeLessThan(0.01);
  });

  test('la distancia no tiene piso: se retiró desdeKm (decisión 2026-10-19)', () => {
    // Con hastaKm ausente la distancia no altera el fit, aun con ubicación.
    const r = runMockSearch(
      baseInput({ serviceIds: [1], userLocation: { lat: -34.617, lng: -58.373 } }),
    );
    expect(r.coincidencias).toHaveLength(9);
    expect(r.explorando).toHaveLength(0);
    expect(r.total).toBe(9);
  });

  test('priorizarPor precio ordena por el precio de la card (suma de los elegidos)', () => {
    const r = runMockSearch(baseInput({ serviceIds: [1], priorizarPor: ['precio'] }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([8, 6, 3, 1, 4, 2, 7, 5, 9]);
    expect(r.recomendada?.tenantId).toBe(8);
    expect(r.recomendada?.precio).toBe(2500);
  });

  test('la cascada desempata rating por ratingCount (no por orden del mock)', () => {
    // t7 y t2 empatan en 4.9; gana t7 por 312 reseñas vs 210. t9 y t1 empatan
    // en 4.8; gana t9 por 156 vs 124.
    const r = runMockSearch(baseInput({ serviceIds: [1] }));
    expect(r.coincidencias.slice(0, 4).map((c) => c.tenantId)).toEqual([7, 2, 9, 1]);
  });

  test('sin rating: la card no rompe y queda última al priorizar por rating', () => {
    // t8 no tiene rating (negocio nuevo): el DTO lo deja `undefined` y la
    // cascada lo manda al final de su bloque, nunca a 0/primero.
    const r = runMockSearch(baseInput({ priorizarPor: ['rating'] }));
    expect(r.parciales.map((c) => c.tenantId)).toEqual([2, 5, 8]);
    const sinRating = r.parciales.at(-1);
    expect(sinRating?.rating).toBeUndefined();
    expect(sinRating?.ratingCount).toBeUndefined();
  });

  test('fit > priorizar: una explorando mejor rankeada no salta a Recomendada', () => {
    // Solo t9 ofrece Uñas (full). t7 (4.9) queda explorando y encabeza su
    // bloque, pero la recomendación sale SIEMPRE del bloque de coincidencias.
    const r = runMockSearch(baseInput({ serviceIds: [6], priorizarPor: ['rating'] }));
    expect(r.recomendada?.tenantId).toBe(9);
    expect(r.recomendada?.fit).toBe('full');
    expect(r.explorando[0]?.tenantId).toBe(7);
  });
});

/**
 * Los tres datos que la card necesita y que NO son el `fit` global:
 * `precio` (la misma cifra que usa el filtro), `turnos` (el eje temporal, que
 * puede ser bueno aunque el fit global sea malo) y `address`.
 */
describe('runMockSearch — datos de la card', () => {
  test('sin rango elegido no hay `turnos` (la chapa muestra la respuesta del horario)', () => {
    const r = runMockSearch(baseInput());
    expect(r.coincidencias.every((c) => c.turnos === undefined)).toBe(true);
  });

  test('`turnos` distingue cobertura total, parcial y ninguna en la franja pedida', () => {
    // 09:00–18:00. t1 abre Lun–Vie 09:00–18:00 → cubre la franja entera.
    // t6 abre Lun–Vie 09:00–17:00 → la toca pero no la cubre.
    const r = runMockSearch(baseInput({ timeRange: { from: '09:00', to: '18:00' } }));
    const t1 = r.coincidencias.find((c) => c.tenantId === 1);
    const t6 = r.explorando.find((c) => c.tenantId === 6);
    expect(t1?.turnos).toBe('total');
    expect(t6?.turnos).toBe('parcial');
  });

  test('una franja sin cobertura deja a todos sin turnos', () => {
    const r = runMockSearch(baseInput({ timeRange: { from: '03:00', to: '04:00' } }));
    expect(r.coincidencias).toHaveLength(0);
    expect(r.explorando.every((c) => c.turnos === 'ninguno')).toBe(true);
  });

  test('con servicios elegidos el precio es la suma de los que el local ofrece', () => {
    const r = runMockSearch(baseInput({ serviceIds: [1] }));
    const t8 = [...r.coincidencias, ...r.parciales, ...r.explorando].find((c) => c.tenantId === 8);
    expect(t8?.precio).toBe(2500);
  });

  test('sin servicios elegidos el precio es el de entrada (lo más barato)', () => {
    const r = runMockSearch(baseInput());
    const t1 = r.coincidencias.find((c) => c.tenantId === 1);
    expect(t1?.precio).toBe(2000);
  });

  test('el precio que compara el filtro es el mismo que muestra la card', () => {
    // t1 cobra 3500 el servicio 1: con tope 2000 degrada a parcial (nunca
    // desaparece) y la card muestra ese mismo número.
    const r = runMockSearch(baseInput({ serviceIds: [1], hastaPrecio: 2000 }));
    const t1 = r.parciales.find((c) => c.tenantId === 1);
    expect(t1?.precio).toBe(3500);
    expect(t1?.fit).toBe('partial');
  });

  test('la dirección viaja, y un local sin calle no viene con un hueco', () => {
    const r = runMockSearch(baseInput());
    const t1 = r.coincidencias.find((c) => c.tenantId === 1);
    const t6 = r.explorando.find((c) => c.tenantId === 6);
    expect(t1?.address?.street).toBe('Av. Corrientes');
    expect(t1?.address?.streetNumber).toBe('1245');
    expect(t6?.address?.street).toBeUndefined();
    expect(t6?.address?.city).toBe('Buenos Aires');
  });
});