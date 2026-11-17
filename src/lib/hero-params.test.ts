import { describe, expect, test } from 'vitest';
import {
  EMPTY_HERO_FILTERS,
  MAX_DISTANCIA_KM,
  MAX_DONDE_LENGTH,
  MAX_PRECIO,
  MAX_RANGO_DIAS,
  addDaysISO,
  diaPresetRange,
  diffDays,
  formatDia,
  formatDiaCampo,
  formatFechaCampo,
  formatHora,
  formatPrecio,
  matchDiaPreset,
  matchSlotPreset,
  parseDiaCampo,
  parseFechaCampo,
  parseHeroFilters,
  parseHoraCampo,
  parseKmCampo,
  parsePrecioCampo,
  serializeHeroFilters,
  todayStr,
  type HeroFilters,
} from './hero-params';

/**
 * Contrato único de la URL (fuente de verdad): parseo fail-soft por
 * campo + serialización con merge + presets↔rangos. Líneas críticas del
 * flujo Hero → URL → panel → pills.
 */

const base = (): HeroFilters => ({ ...EMPTY_HERO_FILTERS });

describe('parseHeroFilters', () => {
  test('URL vacía devuelve los filtros vacíos', () => {
    expect(parseHeroFilters(new URLSearchParams(''))).toEqual(EMPTY_HERO_FILTERS);
  });

  test('parámetros válidos completos', () => {
    const f = parseHeroFilters(
      new URLSearchParams(
        'servicios=1,2&donde=Palermo&desde=2026-09-24&hasta=2026-09-27&horaDesde=14:00&horaHasta=19:00&lat=-34.6&lng=-58.4',
      ),
    );
    expect(f).toEqual({
      servicios: [1, 2],
      donde: 'Palermo',
      desde: '2026-09-24',
      hasta: '2026-09-27',
      horaDesde: '14:00',
      horaHasta: '19:00',
      lat: -34.6,
      lng: -58.4,
      distanciaKm: undefined,
      precioMin: undefined,
      precioMax: undefined,
    });
  });

  test('el rango de días se recorta contra MAX_RANGO_DIAS (URL a mano)', () => {
    // 24 → 24/12 son 31 días: entra entero.
    expect(parseHeroFilters(new URLSearchParams('desde=2026-11-24&hasta=2026-12-24')).hasta).toBe(
      '2026-12-24',
    );
    // 24 → 24/02 son 92 días: se recorta a 60 y se conserva el inicio.
    const largo = parseHeroFilters(new URLSearchParams('desde=2026-11-24&hasta=2027-02-24'));
    expect(largo.desde).toBe('2026-11-24');
    expect(largo.hasta).toBe('2027-01-22');
    expect(diffDays(largo.desde as string, largo.hasta as string)).toBe(MAX_RANGO_DIAS - 1);
    // Invertido (hasta < desde) sigue perdiendo el `hasta`, como antes.
    expect(parseHeroFilters(new URLSearchParams('desde=2026-11-24&hasta=2026-11-01')).hasta).toBeUndefined();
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
    const f = parseHeroFilters(new URLSearchParams(`servicios=1&donde=${largo}&desde=2026-09-24`));
    expect(f.donde).toBe('');
    // Fail-soft: los demás campos sobreviven.
    expect(f.servicios).toEqual([1]);
    expect(f.desde).toBe('2026-09-24');
  });

  test('donde se recorta con trim', () => {
    expect(parseHeroFilters(new URLSearchParams('donde=%20%20Palermo%20')).donde).toBe('Palermo');
  });

  test('fechas/horas inválidas se descartan sin tirar el resto', () => {
    const f = parseHeroFilters(
      new URLSearchParams('servicios=2&desde=2026-13-40&hasta=ayer&horaDesde=25:00&horaHasta=siesta&lat=-34&lng=-58'),
    );
    expect(f).toEqual({
      servicios: [2],
      donde: '',
      desde: undefined,
      hasta: undefined,
      horaDesde: undefined,
      horaHasta: undefined,
      lat: -34,
      lng: -58,
      distanciaKm: undefined,
      precioMin: undefined,
      precioMax: undefined,
    });
  });

  test('rangos invertidos pierden el hasta (queda puntual), no todo el filtro', () => {
    const f = parseHeroFilters(
      new URLSearchParams('desde=2026-09-27&hasta=2026-09-24&horaDesde=19:00&horaHasta=09:00'),
    );
    expect(f.desde).toBe('2026-09-27');
    expect(f.hasta).toBeUndefined();
    expect(f.horaDesde).toBe('19:00');
    expect(f.horaHasta).toBeUndefined();
  });

  test('params viejos dia/franja se descartan (eran M1 interino)', () => {
    const f = parseHeroFilters(new URLSearchParams('servicios=2&dia=hoy&franja=tarde'));
    expect(f.servicios).toEqual([2]);
    expect(f.desde).toBeUndefined();
    expect(f.horaDesde).toBeUndefined();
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

describe('presets y etiquetas', () => {
  test('diaPresetRange escribe hoy/mañana/semana/mes sobre el hoy dado', () => {
    expect(diaPresetRange('hoy', '2026-09-24')).toEqual({ desde: '2026-09-24' });
    expect(diaPresetRange('manana', '2026-09-24')).toEqual({ desde: '2026-09-25' });
    expect(diaPresetRange('semana', '2026-09-24')).toEqual({
      desde: '2026-09-24',
      hasta: '2026-09-30',
    });
    // "Este mes" = hoy hasta el último día del mes.
    expect(diaPresetRange('mes', '2026-09-24')).toEqual({ desde: '2026-09-24', hasta: '2026-09-30' });
    expect(diaPresetRange('mes', '2026-10-15')).toEqual({ desde: '2026-10-15', hasta: '2026-10-31' });
    // Si el mes ya se está acabando, "este mes" es hoy (no se inventa hacia atrás).
    expect(diaPresetRange('mes', '2026-09-30')).toEqual({ desde: '2026-09-30' });
  });

  test('matchDiaPreset reconoce presets y descarta rangos libres', () => {
    expect(matchDiaPreset('2026-09-24', undefined, '2026-09-24')).toBe('hoy');
    expect(matchDiaPreset('2026-09-24', '2026-09-30', '2026-09-24')).toBe('semana');
    expect(matchDiaPreset('2026-09-24', '2026-09-26', '2026-09-24')).toBeUndefined();
    expect(matchDiaPreset(undefined, undefined, '2026-09-24')).toBeUndefined();
  });

  test('matchSlotPreset reconoce franjas', () => {
    expect(matchSlotPreset('09:00', '12:00')).toBe('manana');
    expect(matchSlotPreset('12:00', '19:00')).toBe('tarde');
    expect(matchSlotPreset('19:00', '23:00')).toBe('noche');
    expect(matchSlotPreset('14:00', '19:00')).toBeUndefined();
    expect(matchSlotPreset('14:00', undefined)).toBeUndefined();
  });

  test('formatDia: preset o rango corto', () => {
    expect(formatDia('2026-09-24', undefined, '2026-09-24')).toBe('Hoy');
    expect(formatDia('2026-09-25', '2026-09-27', '2026-09-24')).toBe('vie 25 → dom 27');
    expect(formatDia('2026-09-25', undefined, '2026-09-24')).toBe('Mañana');
    expect(formatDia('2026-09-26', undefined, '2026-09-24')).toBe('sáb 26');
    expect(formatDia(undefined, undefined, '2026-09-24')).toBe('');
  });

  test('formatHora: franja, rango o puntual', () => {
    expect(formatHora('12:00', '19:00')).toBe('Tarde');
    expect(formatHora('14:00', '19:00')).toBe('14–19h');
    expect(formatHora('14:00', '14:00')).toBe('14h');
    expect(formatHora(undefined, undefined)).toBe('');
  });

  test('addDaysISO cruza mes y todayStr es hoy local', () => {
    expect(addDaysISO('2026-09-30', 1)).toBe('2026-10-01');
    expect(todayStr()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('serializeHeroFilters', () => {
  test('filtros vacíos limpian los params del hero y conservan el resto de la query', () => {
    const q = serializeHeroFilters(base(), new URLSearchParams('servicios=1&otro=abc'));
    expect(q).toBe('?otro=abc');
  });

  test('merge sobre query existente conserva los params de M2/M3', () => {
    const f: HeroFilters = { ...base(), servicios: [1, 2], donde: 'Caballito', desde: '2026-09-24' };
    const q = serializeHeroFilters(f, new URLSearchParams('favoritas=1&servicios=9'));
    // La coma la codifica URLSearchParams (%2C); al parsear se decodifica.
    expect(q).toBe('?favoritas=1&servicios=1%2C2&donde=Caballito&desde=2026-09-24');
  });

  test('round-trip parse(serialize(f)) normaliza pero preserva el contenido', () => {
    const f: HeroFilters = {
      ...base(),
      servicios: [3, 1],
      donde: '  Recoleta  ',
      horaDesde: '19:00',
      horaHasta: '23:00',
      lat: -34.6,
      lng: -58.4,
    };
    const q = serializeHeroFilters(f, new URLSearchParams());
    const parsed = parseHeroFilters(new URLSearchParams(q.slice(1)));
    expect(parsed).toEqual({
      servicios: [3, 1],
      donde: 'Recoleta',
      desde: undefined,
      hasta: undefined,
      horaDesde: '19:00',
      horaHasta: '23:00',
      lat: -34.6,
      lng: -58.4,
      distanciaKm: undefined,
      precioMin: undefined,
      precioMax: undefined,
    });
  });

  test('distancia/precio válidos se parsean', () => {
    const f = parseHeroFilters(new URLSearchParams('distancia=5&precio=6000'));
    expect(f.distanciaKm).toBe(5);
    expect(f.precioMax).toBe(6000);
  });

  test('distancia/precio inválidos se descartan sin tirar el resto', () => {
    const f = parseHeroFilters(
      new URLSearchParams('servicios=1&distancia=-3&precio=abc'),
    );
    expect(f.distanciaKm).toBeUndefined();
    expect(f.precioMax).toBeUndefined();
    expect(f.servicios).toEqual([1]);
  });

  test('distancia/precio fuera de tope o no-enteros se descartan', () => {
    // Los topes van por constante: el de precio subió a 100k (decisión del
    // usuario 2026-10-08), así que el valor "fuera de tope" se deriva de ella en
    // vez de tener un número fijo que envejece con cada cambio.
    const f = parseHeroFilters(
      new URLSearchParams(`distancia=${MAX_DISTANCIA_KM + 1}&precio=${MAX_PRECIO + 1}`),
    );
    expect(f.distanciaKm).toBeUndefined();
    expect(f.precioMax).toBeUndefined();

    const f2 = parseHeroFilters(new URLSearchParams('distancia=2.5&precio=10.5'));
    expect(f2.distanciaKm).toBeUndefined();
    expect(f2.precioMax).toBeUndefined();
  });

  test('serialize escribe distancia/precio y los borra cuando vacían', () => {
    const f: HeroFilters = {
      ...base(),
      distanciaKm: 5,
      precioMax: 6000,
    };
    const q = serializeHeroFilters(f, new URLSearchParams());
    expect(q).toBe('?distancia=5&precio=6000');

    const q2 = serializeHeroFilters(base(), new URLSearchParams('distancia=5&precio=1'));
    expect(q2).toBe('');
  });
});

/**
 * Piso de precio (`precioMin`): mismo fail-soft que los techos y la misma
 * regla de rangos invertidos que fechas/horas — se pierde el SEGUNDO término
 * (`precioMax`), nunca el piso. La distancia ya no tiene piso (decisión
 * 2026-10-19): `distanciaMin` se ignora al leer y se limpia al escribir.
 */
describe('piso de precio y distancia sin piso', () => {
  test('parsea piso y techo de precio juntos', () => {
    const f = parseHeroFilters(new URLSearchParams('precioMin=10000&precio=30000'));
    expect(f.precioMin).toBe(10000);
    expect(f.precioMax).toBe(30000);
  });

  test('rango de precio invertido pierde el techo, el piso sobrevive', () => {
    const f = parseHeroFilters(new URLSearchParams('precioMin=30000&precio=10000'));
    expect(f.precioMin).toBe(30000);
    expect(f.precioMax).toBeUndefined();
  });

  test('piso inválido se descarta sin tirar el resto', () => {
    const f = parseHeroFilters(new URLSearchParams('precioMin=abc&distancia=10'));
    expect(f.precioMin).toBeUndefined();
    expect(f.distanciaKm).toBe(10);
  });

  test('serialize escribe el piso y lo borra cuando vacía', () => {
    const f: HeroFilters = { ...base(), precioMin: 10000 };
    expect(serializeHeroFilters(f, new URLSearchParams())).toBe('?precioMin=10000');
    expect(serializeHeroFilters(base(), new URLSearchParams('precioMin=10'))).toBe('');
  });

  test('round-trip conserva el piso con el techo ausente', () => {
    const f: HeroFilters = { ...base(), precioMin: 5000 };
    const parsed = parseHeroFilters(
      new URLSearchParams(serializeHeroFilters(f, new URLSearchParams()).slice(1)),
    );
    expect(parsed.precioMin).toBe(5000);
    expect(parsed.precioMax).toBeUndefined();
  });

  test('distanciaMin y buscar viejos se ignoran y se limpian al escribir', () => {
    const f = parseHeroFilters(new URLSearchParams('distanciaMin=2&buscar=x&distancia=10'));
    expect(f.distanciaKm).toBe(10);
    const q = serializeHeroFilters(
      { ...base(), distanciaKm: 10 },
      new URLSearchParams('distanciaMin=2&buscar=x&distancia=10'),
    );
    expect(q).toBe('?distancia=10');
  });
});

describe('campos editables del panel (formato es-AR)', () => {
  test('formatPrecio/parsePrecioCampo son inversos sobre el valor guardado', () => {
    expect(formatPrecio(10000)).toBe('10.000');
    expect(formatPrecio(500)).toBe('500');
    expect(parsePrecioCampo('10.000')).toBe(10000);
    expect(parsePrecioCampo('10000')).toBe(10000);
    expect(parsePrecioCampo('')).toBeUndefined();
    expect(parsePrecioCampo('abc')).toBeUndefined();
  });

  test('formatFechaCampo/parseFechaCampo van y vuelven en dd/mm/aaaa', () => {
    expect(formatFechaCampo('2026-09-24')).toBe('24/09/2026');
    expect(formatFechaCampo(undefined)).toBe('');
    expect(parseFechaCampo('24/09/2026')).toBe('2026-09-24');
    expect(parseFechaCampo('31/02/2026')).toBeNull();
    expect(parseFechaCampo('24-09-2026')).toBeNull();
    expect(parseFechaCampo('')).toBeUndefined();
  });

  test('parseHoraCampo normaliza y marca lo inválido', () => {
    expect(parseHoraCampo('9')).toBe('09:00');
    expect(parseHoraCampo('14:30')).toBe('14:30');
    expect(parseHoraCampo('0900')).toBe('09:00');
    expect(parseHoraCampo('25:00')).toBeNull();
    expect(parseHoraCampo('')).toBeUndefined();
  });

  test('parseKmCampo no confunde el decimal con dígitos (2,5 ≠ 25 km)', () => {
    expect(parseKmCampo('10')).toBe(10);
    expect(parseKmCampo('2,5')).toBe(2.5);
    expect(parseKmCampo('2.5')).toBe(2.5);
    expect(parseKmCampo('10 km')).toBe(10);
    expect(parseKmCampo('')).toBeUndefined();
    expect(parseKmCampo('abc')).toBeUndefined();
  });

  test('el campo Día lleva dos cifras y resuelve el mes con el contexto', () => {
    expect(formatDiaCampo('2026-10-05')).toBe('05');
    expect(formatDiaCampo(undefined)).toBe('');
    // El día se resuelve dentro del mes del contexto (el otro extremo).
    expect(parseDiaCampo('5', '2026-10-28')).toBe('2026-10-05');
    expect(parseDiaCampo('28', '2026-10-05')).toBe('2026-10-28');
    expect(parseDiaCampo('', '2026-10-05')).toBeUndefined();
    // Sin contexto no hay fecha posible: se marca para corregir.
    expect(parseDiaCampo('5', undefined)).toBeNull();
    // Sólo dos cifras: `1/10` o `2026-10-05` no son el formato del campo.
    expect(parseDiaCampo('1/10', '2026-10-05')).toBeNull();
    // Día que no existe en ese mes → se recorta contra el último día.
    expect(parseDiaCampo('31', '2026-11-10')).toBe('2026-11-30');
    expect(parseDiaCampo('31', '2026-10-10')).toBe('2026-10-31');
  });
});

/**
 * `local` es el **localizador** de "Buscar local" (decisión D-2, 2026-11-16):
 * un campo nuevo del contrato de la URL que no tenía test. Fail-soft como
 * `donde`: trim al leer y al escribir, tope `MAX_DONDE_LENGTH` y vacío = sin
 * param (una URL a mano con `?local=` no deja un filtro fantasma).
 */
describe('local (el localizador de "Buscar local")', () => {
  test('round-trip parse(serialize(x)) === x', () => {
    const f: HeroFilters = { ...base(), local: 'El Cuchillo' };
    const q = serializeHeroFilters(f, new URLSearchParams());
    expect(q).toBe('?local=El+Cuchillo');
    expect(parseHeroFilters(new URLSearchParams(q.slice(1))).local).toBe('El Cuchillo');
  });

  test('con espacios alrededor se guarda recortado', () => {
    expect(parseHeroFilters(new URLSearchParams('local=%20%20El%20Cuchillo%20%20')).local).toBe(
      'El Cuchillo',
    );
    // Y al escribir también se recorta.
    const q = serializeHeroFilters({ ...base(), local: '  El Cuchillo  ' }, new URLSearchParams());
    expect(q).toBe('?local=El+Cuchillo');
  });

  test('más largo que MAX_DONDE_LENGTH se descarta (el resto de la URL sobrevive)', () => {
    const largo = 'a'.repeat(MAX_DONDE_LENGTH + 1);
    const f = parseHeroFilters(new URLSearchParams(`local=${largo}&donde=Palermo`));
    expect(f.local).toBeUndefined();
    expect(f.donde).toBe('Palermo');
  });

  test('en el tope exacto sobrevive', () => {
    const justo = 'a'.repeat(MAX_DONDE_LENGTH);
    expect(parseHeroFilters(new URLSearchParams(`local=${justo}`)).local).toBe(justo);
  });

  test('vacío o con espacios no deja `?local=` en la URL', () => {
    expect(parseHeroFilters(new URLSearchParams('local=')).local).toBeUndefined();
    expect(parseHeroFilters(new URLSearchParams('local=%20%20')).local).toBeUndefined();
    const q = serializeHeroFilters(
      { ...base(), local: '   ' },
      new URLSearchParams('local=El+Cuchillo'),
    );
    expect(q).toBe('');
  });
});
