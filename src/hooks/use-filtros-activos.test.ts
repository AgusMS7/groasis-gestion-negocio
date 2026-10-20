import { describe, expect, test, vi } from 'vitest';
import { filtrosActivos, type FiltrosActivosOps } from '@/hooks/use-filtros-activos';
import { EMPTY_HERO_FILTERS, type HeroFilters } from '@/lib/hero-params';

function opsFalsos(): FiltrosActivosOps {
  return {
    setServicios: vi.fn(),
    setDonde: vi.fn(),
    setDistanciaKm: vi.fn(),
    setRangoDias: vi.fn(),
    setRangoHoras: vi.fn(),
    setPrecioMin: vi.fn(),
    setPrecioMax: vi.fn(),
    setLocal: vi.fn(),
    clearLocation: vi.fn(),
  };
}

const filtros = (over: Partial<HeroFilters> = {}): HeroFilters => ({ ...EMPTY_HERO_FILTERS, ...over });

/**
 * La lista de filtros activos es lo que muestran **a la vez** la barra rápida y
 * la hero: si acá se arman dos listas distintas, el mismo filtro se lee de dos
 * maneras y un tacho limpia una cosa y la otra no. Estos tests fijan las dos
 * cosas: qué chips salen y qué limpia cada tacho.
 */
describe('filtrosActivos', () => {
  test('sin filtros no hay chips', () => {
    expect(filtrosActivos(filtros(), opsFalsos())).toEqual([]);
  });

  test('una línea por sección, en el orden del panel, y sólo las que tienen valor', () => {
    const chips = filtrosActivos(
      filtros({
        donde: 'Palermo',
        distanciaKm: 25,
        desde: '2026-10-08',
        hasta: '2026-10-20',
        horaDesde: '09:00',
        horaHasta: '18:00',
        precioMin: 1000,
        precioMax: 50000,
      }),
      opsFalsos(),
    );
    expect(chips.map((c) => [c.seccion, c.label])).toEqual([
      ['ubicacion', 'Palermo ≤ 25 km'],
      ['dia', '08 oct – 20 oct'],
      ['hora', '09:00 – 18:00'],
      ['precio', '$1.000 – $50.000'],
    ]);
  });

  test('Servicios es la excepción: un chip por servicio, no uno por sección', () => {
    const chips = filtrosActivos(filtros({ servicios: [1, 2, 3] }), opsFalsos());
    expect(chips.map((c) => [c.seccion, c.label])).toEqual([
      ['servicios', 'Corte'],
      ['servicios', 'Barba'],
      ['servicios', 'Cejas'],
    ]);
  });

  test('la coordenada del GPS es una ubicación igual, rotulada `Tu ubicación`', () => {
    const chips = filtrosActivos(filtros({ lat: -34.6, lng: -58.4, distanciaKm: 2 }), opsFalsos());
    expect(chips.map((c) => c.label)).toEqual(['Tu ubicación ≤ 2 km']);
  });

  test('el tacho de la ubicación limpia lugar, radio y coordenada (dos escrituras)', () => {
    const ops = opsFalsos();
    const chips = filtrosActivos(filtros({ donde: 'Palermo', distanciaKm: 25, lat: 1, lng: 2 }), ops);
    expect(chips).toHaveLength(1);
    chips[0].clear();
    expect(ops.setDonde).toHaveBeenCalledWith('');
    expect(ops.setDistanciaKm).toHaveBeenCalledWith(undefined);
    expect(ops.clearLocation).toHaveBeenCalled();
  });

  test('cada sección limpia sólo lo suyo', () => {
    const ops = opsFalsos();
    const chips = filtrosActivos(
      filtros({ desde: '2026-10-08', horaDesde: '09:00', horaHasta: '18:00', precioMax: 10000 }),
      ops,
    );
    const porSeccion = Object.fromEntries(chips.map((c) => [c.seccion, c.clear]));
    porSeccion.dia?.();
    expect(ops.setRangoDias).toHaveBeenCalledWith(undefined, undefined);
    expect(ops.setRangoHoras).not.toHaveBeenCalled();
    porSeccion.hora?.();
    expect(ops.setRangoHoras).toHaveBeenCalledWith(undefined, undefined);
    porSeccion.precio?.();
    // El precio es un rango: el tacho limpia piso **y** tope, como la escoba de
    // la sección del panel.
    expect(ops.setPrecioMax).toHaveBeenCalledWith(undefined);
    expect(ops.setPrecioMin).toHaveBeenCalledWith(undefined);
  });

  test('el chip de un servicio saca sólo ese servicio', () => {
    const ops = opsFalsos();
    const chips = filtrosActivos(filtros({ servicios: [1, 2] }), ops);
    chips[0]?.clear();
    expect(ops.setServicios).toHaveBeenCalledWith([2]);
  });

  test('"Buscar local" es un filtro más: chip con el nombre, tacho propio', () => {
    const ops = opsFalsos();
    const chips = filtrosActivos(filtros({ donde: 'Palermo', local: 'El Cuchillo' }), ops);
    expect(chips.map((c) => [c.seccion, c.label])).toEqual([
      ['ubicacion', 'Palermo'],
      ['local', 'El Cuchillo'],
    ]);
    chips[1]?.clear();
    expect(ops.setLocal).toHaveBeenCalledWith(undefined);
    // No toca los demás filtros: es un filtro más, no un reemplazo.
    expect(ops.setDonde).not.toHaveBeenCalled();
  });
});