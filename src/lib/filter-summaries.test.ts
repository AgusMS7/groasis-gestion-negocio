import { describe, expect, test } from 'vitest';
import {
  resumenDia,
  resumenHora,
  resumenPrecio,
  resumenServicios,
  resumenUbicacion,
  resumenesParaChips,
  resumenesSecciones,
} from '@/lib/filter-summaries';

/**
 * El texto de los filtros activos es **contrato**: es lo que el usuario lee en
 * la línea de rótulo del panel y en los chips de la barra rápida y de la hero,
 * y las tres tienen que decir lo mismo (decisión del usuario 2026-10-08). Estos
 * tests fijan ese texto para que un cambio de formato no se cuelgue en una sola
 * superficie.
 */
describe('resumenUbicacion', () => {
  test('sin radio devuelve sólo la localidad', () => {
    expect(resumenUbicacion('Palermo', undefined, undefined)).toBe('Palermo');
  });

  test('sólo tope usa ≤ (antes el chip decía `Palermo <25 km`)', () => {
    expect(resumenUbicacion('Palermo', undefined, 25)).toBe('Palermo ≤ 25 km');
  });

  test('sólo piso usa ≥', () => {
    expect(resumenUbicacion('Palermo', 1, undefined)).toBe('Palermo ≥ 1 km');
  });

  test('los dos extremos van con guion corto y sin repetirlos', () => {
    expect(resumenUbicacion('Palermo', 1, 30)).toBe('Palermo 1–30 km');
  });

  test('sin ubicación no hay nada que resumir', () => {
    expect(resumenUbicacion('', undefined, undefined)).toBe('');
    // El radio sin origen tampoco: no se puede filtrar por distancia sin centro.
    expect(resumenUbicacion('', undefined, 25)).toBe('');
  });
});

describe('resumenDia', () => {
  test('un día puntual muestra el día y el mes', () => {
    expect(resumenDia('2026-10-08', undefined)).toBe('08 oct');
  });

  test('hasta igual a desde sigue siendo un día puntual (el espejo)', () => {
    expect(resumenDia('2026-10-08', '2026-10-08')).toBe('08 oct');
  });

  test('rango completo con guion corto', () => {
    expect(resumenDia('2026-10-08', '2026-10-20')).toBe('08 oct – 20 oct');
  });

  test('sin filtro no hay línea', () => {
    expect(resumenDia(undefined, undefined)).toBe('');
  });
});

describe('resumenHora', () => {
  test('franja con los dos extremos', () => {
    expect(resumenHora('09:00', '18:00')).toBe('09:00 – 18:00');
  });

  test('iguales es hora puntual', () => {
    expect(resumenHora('14:00', '14:00')).toBe('14:00');
  });

  test('un extremo solo dice Desde/Hasta', () => {
    expect(resumenHora('09:00', undefined)).toBe('Desde 09:00');
    expect(resumenHora(undefined, '18:00')).toBe('Hasta 18:00');
  });

  test('sin franja no hay línea', () => {
    expect(resumenHora(undefined, undefined)).toBe('');
  });
});

describe('resumenPrecio', () => {
  test('el $ va siempre (antes el rótulo decía `hasta 10.000`)', () => {
    expect(resumenPrecio(undefined, 10000)).toBe('Hasta $10.000');
    expect(resumenPrecio(1000, undefined)).toBe('Desde $1.000');
  });

  test('rango con miles es-AR', () => {
    expect(resumenPrecio(1000, 50000)).toBe('$1.000 – $50.000');
  });

  test('piso y tope iguales no se repiten', () => {
    expect(resumenPrecio(10000, 10000)).toBe('$10.000');
  });

  test('sin rango no hay línea', () => {
    expect(resumenPrecio(undefined, undefined)).toBe('');
  });
});

describe('resumenServicios', () => {
  test('cero, uno y varios', () => {
    expect(resumenServicios([])).toBe('');
    expect(resumenServicios(['Corte'])).toBe('Corte');
    expect(resumenServicios(['Corte', 'Barba', 'Color'])).toBe('Corte +2');
  });
});

describe('resumenesSecciones / resumenesParaChips', () => {
  const base = {
    donde: 'Palermo',
    distanciaMin: undefined as number | undefined,
    distanciaKm: undefined as number | undefined,
    desde: undefined as string | undefined,
    hasta: undefined as string | undefined,
    horaDesde: undefined as string | undefined,
    horaHasta: undefined as string | undefined,
    servicios: [] as string[],
    precioMin: undefined as number | undefined,
    precioMax: undefined as number | undefined,
  };

  test('el panel ve el texto tal cual, el chip con la inicial en mayúscula', () => {
    const input = { ...base, desde: '2026-10-08', horaHasta: '18:00' };
    expect(resumenesSecciones(input).hora).toBe('Hasta 18:00');
    // El chip va suelto, así que la primera letra se capitaliza: `Hasta` se
    // lee como etiqueta y no como cola de la línea de rótulo.
    expect(resumenesParaChips(input).hora).toBe('Hasta 18:00');
  });

  test('la localidad ya capitalizada no se toca', () => {
    expect(resumenesParaChips({ ...base, distanciaKm: 25 }).ubicacion).toBe('Palermo ≤ 25 km');
  });

  test('sin filtros, las cinco líneas vacías (y por lo tanto ningún chip)', () => {
    const r = resumenesSecciones({ ...base, donde: '' });
    expect([r.ubicacion, r.dia, r.hora, r.servicios, r.precio]).toEqual(['', '', '', '', '']);
  });
});