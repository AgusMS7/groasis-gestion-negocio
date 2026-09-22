import { describe, expect, test } from 'vitest';
import {
  EMPTY_HERO_FILTERS,
  MAX_DONDE_LENGTH,
  parseHeroFilters,
  serializeHeroFilters,
  type HeroFilters,
} from './hero-params';

/**
 * Contrato único de la URL (fuente de verdad de M1): parseo fail-soft por
 * campo + serialización con merge. Líneas críticas del flujo Hero → URL.
 */

const base = (): HeroFilters => ({ ...EMPTY_HERO_FILTERS });

describe('parseHeroFilters', () => {
  test('URL vacía devuelve los filtros vacíos', () => {
    expect(parseHeroFilters(new URLSearchParams(''))).toEqual(EMPTY_HERO_FILTERS);
  });

  test('parámetros válidos completos', () => {
    const f = parseHeroFilters(
      new URLSearchParams(
        'servicios=1,2&donde=Palermo&dia=hoy&franja=tarde&lat=-34.6&lng=-58.4',
      ),
    );
    expect(f).toEqual({
      servicios: [1, 2],
      donde: 'Palermo',
      dia: 'hoy',
      franja: 'tarde',
      lat: -34.6,
      lng: -58.4,
    });
  });

  test('servicios: deduplica, descarta no-enteros/negativos y limita a 20', () => {
    const ids = Array.from({ length: 25 }, (_, i) => String(i + 1)); // 1..25
    const f = parseHeroFilters(new URLSearchParams(`servicios=${ids.join(',')},3,0,-2,1.5,abc`));
    expect(f.servicios).toHaveLength(20);
    expect(new Set(f.servicios).size).toBe(20);
    expect(f.servicios[0]).toBe(1);
    expect(f.servicios.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
  });

  test('donde en el límite se conserva y con más del límite se descarta SOLO ese campo', () => {
    const justo = 'a'.repeat(MAX_DONDE_LENGTH);
    expect(parseHeroFilters(new URLSearchParams(`donde=${justo}`)).donde).toBe(justo);

    const largo = 'a'.repeat(MAX_DONDE_LENGTH + 1);
    const f = parseHeroFilters(new URLSearchParams(`servicios=1&donde=${largo}&dia=hoy`));
    expect(f.donde).toBe('');
    // Fail-soft: los demás campos sobreviven.
    expect(f.servicios).toEqual([1]);
    expect(f.dia).toBe('hoy');
  });

  test('donde se recorta con trim', () => {
    expect(parseHeroFilters(new URLSearchParams('donde=%20%20Palermo%20')).donde).toBe('Palermo');
  });

  test('dia/franja inválidos se descartan sin tirar el resto', () => {
    const f = parseHeroFilters(
      new URLSearchParams('servicios=2&dia=mañana&franja=siesta&lat=-34&lng=-58'),
    );
    expect(f).toEqual({
      servicios: [2],
      donde: '',
      dia: undefined,
      franja: undefined,
      lat: -34,
      lng: -58,
    });
  });

  test('lat/lng fuera de rango se descartan de forma independiente', () => {
    const f1 = parseHeroFilters(new URLSearchParams('lat=999&lng=-58'));
    expect(f1.lat).toBeUndefined();
    expect(f1.lng).toBe(-58);

    const f2 = parseHeroFilters(new URLSearchParams('lat=-34&lng=-999'));
    expect(f2.lat).toBe(-34);
    expect(f2.lng).toBeUndefined();
  });

  test('coordenadas no numéricas o vacías se descartan', () => {
    const f = parseHeroFilters(new URLSearchParams('lat=abc&lng='));
    expect(f.lat).toBeUndefined();
    expect(f.lng).toBeUndefined();
  });
});

describe('serializeHeroFilters', () => {
  test('filtros vacíos limpian los params del hero y conservan el resto de la query', () => {
    const q = serializeHeroFilters(base(), new URLSearchParams('servicios=1&otro=abc'));
    expect(q).toBe('?otro=abc');
  });

  test('merge sobre query existente conserva los params de M2/M3', () => {
    const f: HeroFilters = { ...base(), servicios: [1, 2], donde: 'Caballito', dia: 'hoy' };
    const q = serializeHeroFilters(f, new URLSearchParams('favoritas=1&servicios=9'));
    // La coma la codifica URLSearchParams (%2C); al parsear se decodifica.
    expect(q).toBe('?favoritas=1&servicios=1%2C2&donde=Caballito&dia=hoy');
  });

  test('round-trip parse(serialize(f)) normaliza pero preserva el contenido', () => {
    const f: HeroFilters = {
      ...base(),
      servicios: [3, 1],
      donde: '  Recoleta  ',
      franja: 'noche',
      lat: -34.6,
      lng: -58.4,
    };
    const q = serializeHeroFilters(f, new URLSearchParams());
    const parsed = parseHeroFilters(new URLSearchParams(q.slice(1)));
    expect(parsed).toEqual({
      servicios: [3, 1],
      donde: 'Recoleta',
      dia: undefined,
      franja: 'noche',
      lat: -34.6,
      lng: -58.4,
    });
  });
});