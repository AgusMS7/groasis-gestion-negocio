import { describe, expect, test } from 'vitest';
import { aEntradaMock } from '@/lib/mock/search-input';
import { addDaysISO, EMPTY_HERO_FILTERS, todayStr, type HeroFilters } from '@/lib/hero-params';
import { DEFAULT_PRIORITY_ORDER } from '@/lib/types/search';

/**
 * Groasis — El adaptador URL → mock de la búsqueda.
 *
 * Es la bisagra de la "regla 1:1" (mock → query real sin tocar la UI): traduce
 * los filtros de la URL (`desde/hasta`, `horaDesde/horaHasta`, `lat/lng`,
 * bounds) a la entrada del mock. Si esto se rompe, la pantalla no falla: pide
 * otra cosa y muestra resultados que no corresponden.
 */

const filtros = (over: Partial<HeroFilters> = {}): HeroFilters => ({
  ...EMPTY_HERO_FILTERS,
  ...over,
});

describe('aEntradaMock', () => {
  test('sin filtros: nada de rango, ni ubicación, ni bounds', () => {
    expect(aEntradaMock(filtros())).toEqual({
      serviceIds: [],
      priorizarPor: [...DEFAULT_PRIORITY_ORDER],
      soloFavoritas: false,
      favorites: new Set<number>(),
      userLocation: undefined,
      dayRange: undefined,
      timeRange: undefined,
      hastaKm: undefined,
      hastaPrecio: undefined,
      desdePrecio: undefined,
    });
  });

  test('un día puntual: un offset, sin tope (día solo)', () => {
    const entrada = aEntradaMock(filtros({ desde: todayStr() }));
    expect(entrada.dayRange).toEqual({ fromOffset: 0, toOffset: null });
  });

  test('un día puntual a futuro: el offset desde hoy', () => {
    const entrada = aEntradaMock(filtros({ desde: addDaysISO(todayStr(), 3) }));
    expect(entrada.dayRange).toEqual({ fromOffset: 3, toOffset: null });
  });

  test('rango de días: los dos offsets', () => {
    const entrada = aEntradaMock(
      filtros({ desde: addDaysISO(todayStr(), 1), hasta: addDaysISO(todayStr(), 5) }),
    );
    expect(entrada.dayRange).toEqual({ fromOffset: 1, toOffset: 5 });
  });

  test('un día pasado se recorta a hoy (el offset nunca es negativo)', () => {
    const entrada = aEntradaMock(filtros({ desde: addDaysISO(todayStr(), -4) }));
    expect(entrada.dayRange).toEqual({ fromOffset: 0, toOffset: null });
  });

  test('sólo hora: la franja va como rango horario, sin día', () => {
    const entrada = aEntradaMock(filtros({ horaDesde: '14:00', horaHasta: '19:00' }));
    expect(entrada.dayRange).toBeUndefined();
    expect(entrada.timeRange).toEqual({ from: '14:00', to: '19:00' });
  });

  test('sólo el piso horario: el tope va null (abierto hacia adelante)', () => {
    expect(aEntradaMock(filtros({ horaDesde: '14:00' })).timeRange).toEqual({
      from: '14:00',
      to: null,
    });
  });

  test('sólo el tope horario: el piso va null', () => {
    expect(aEntradaMock(filtros({ horaHasta: '19:00' })).timeRange).toEqual({
      from: null,
      to: '19:00',
    });
  });

  test('lat/lng incompletos: no hay centro (la distancia no se calcula)', () => {
    expect(aEntradaMock(filtros({ lat: -34.6 })).userLocation).toBeUndefined();
    expect(aEntradaMock(filtros({ lng: -58.4 })).userLocation).toBeUndefined();
    expect(aEntradaMock(filtros({ lat: -34.6, lng: -58.4 })).userLocation).toEqual({
      lat: -34.6,
      lng: -58.4,
    });
  });

  test('servicios y bounds pasan tal cual (los nombres de la URL, mapeados)', () => {
    const entrada = aEntradaMock(
      filtros({
        servicios: [2, 5],
        distanciaKm: 10,
        precioMin: 3000,
        precioMax: 9000,
      }),
    );
    expect(entrada.serviceIds).toEqual([2, 5]);
    expect(entrada.hastaKm).toBe(10);
    expect(entrada.desdePrecio).toBe(3000);
    expect(entrada.hastaPrecio).toBe(9000);
  });

  test('el localizador no entra en la búsqueda: `local` no filtra', () => {
    // "Buscar local" es un localizador (decisión D-2, 2026-11-16): la entrada
    // del mock es la MISMA con o sin local elegido.
    expect(aEntradaMock(filtros({ local: 'El Cuchillo' }))).toEqual(
      aEntradaMock(filtros({ local: undefined })),
    );
  });
});
