import { describe, expect, test, vi } from 'vitest';
import { runMockSearch, type MockSearchInput, type PrioritizeKey } from './search';

/**
 * `runMockSearch` — forma del contrato de M3 (bloques fijos + orden por
 * `priorizarPor`). Los datos del mock son fijos (9 tenants), por lo que los
 * resultados se pueden aseverar de forma determinista. El ranking por rating
 * es estable: a igual rating, gana el que aparece antes en `mockTenants`.
 */

const DEFAULT_PRIORITY: PrioritizeKey = 'favoritas';

const baseInput = (partial?: Partial<MockSearchInput>): MockSearchInput => ({
  serviceIds: [],
  query: '',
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
    // yellow (partial): t2 (4.9) > t5 (4.6) > t8 (4.3)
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
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([2, 7, 1, 9, 4, 5, 3, 6, 8]);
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
    expect(r.parciales.map((c) => c.tenantId)).toEqual([2, 7, 1, 9, 4, 5]);
    expect(r.explorando).toHaveLength(0);
  });

  test('desdePrecio baja a explorando lo que queda por debajo del piso', () => {
    // Corte ≥ 3000: t6 (2800) y t8 (2500) quedan fuera de rango (no "falta algo").
    const r = runMockSearch(baseInput({ serviceIds: [1], desdePrecio: 3000 }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([2, 7, 1, 9, 4, 5, 3]);
    expect(r.parciales).toHaveLength(0);
    expect(r.explorando.map((c) => c.tenantId)).toEqual([6, 8]);
    expect(r.total).toBe(9);
  });

  test('piso y techo de precio conviven (t6 queda completo, t8 explorando)', () => {
    const r = runMockSearch(
      baseInput({ serviceIds: [1], desdePrecio: 2600, hastaPrecio: 3000 }),
    );
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([3, 6]);
    expect(r.parciales.map((c) => c.tenantId)).toEqual([2, 7, 1, 9, 4, 5]);
    expect(r.explorando.map((c) => c.tenantId)).toEqual([8]);
  });
});

describe('runMockSearch — búsqueda textual', () => {
  test('q solo matchea el nombre del local y lo que no matchea se degrada', () => {
    const r = runMockSearch(baseInput({ query: 'cuchillo' }));
    // "Barbería El Cuchillo" (t1) matchea; "La Cuchilla" no contiene "cuchillo".
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([1]);
    expect(r.parciales).toHaveLength(0);
    expect(r.explorando).toHaveLength(8);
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

  test('desdeKm baja a explorando lo que está más cerca que el piso', () => {
    // Piso disparador: nadie queda "en rango", pero nadie se excluye del total.
    const conUbicacion = runMockSearch(
      baseInput({
        serviceIds: [1],
        desdeKm: 1000,
        userLocation: { lat: -34.617, lng: -58.373 },
      }),
    );
    expect(conUbicacion.coincidencias).toHaveLength(0);
    expect(conUbicacion.explorando).toHaveLength(9);
    expect(conUbicacion.total).toBe(9);

    // Sin ubicación no hay distancia que comparar: el filtro informa, no excluye.
    const sinUbicacion = runMockSearch(baseInput({ serviceIds: [1], desdeKm: 1000 }));
    expect(sinUbicacion.coincidencias).toHaveLength(9);
  });

  test('priorizarPor precio ordena por total de los elegidos', () => {
    const r = runMockSearch(baseInput({ serviceIds: [1], priorizarPor: 'precio' }));
    expect(r.coincidencias.map((c) => c.tenantId)).toEqual([8, 6, 3, 1, 4, 2, 7, 5, 9]);
    expect(r.recomendada?.tenantId).toBe(8);
    expect(r.recomendada?.totalPrice).toBe(2500);
  });
});