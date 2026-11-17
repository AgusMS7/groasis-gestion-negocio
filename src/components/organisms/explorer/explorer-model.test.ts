import { describe, expect, test } from 'vitest';
import {
  bloquesDeLista,
  chipsDeServicios,
  estadoAhora,
  formatoDistancia,
  formatoPrecioCard,
  lineaDireccion,
  lineaDistancia,
  lineaRating,
  promesaDeTurnos,
  respuestaHorario,
  type ChipServicio,
} from '@/components/organisms/explorer/explorer-model';
import { ahoraEnLaPlata } from '@/lib/dates';
import type { ServicioElegido } from '@/lib/types/search';
import type { SearchResultCardDTO, TurnosDisponibles } from '@/lib/validators/search';

/**
 * Groasis — El modelo del Explorer, probado.
 *
 * Son funciones puras: el texto de la card y las reglas de contenido se
 * prueban sin React (el patrón `*-model.test.ts` que ya usa el repo:
 * `register-model`, `range-model`, `day-strip-model`).
 *
 * **El momento se recibe** (D-1, 2026-11-16): lo entrega `ahoraEnLaPlata`, el
 * único que lee el reloj, y `estadoAhora`/`respuestaHorario` no tienen reloj
 * propio. Los instantes de las pruebas son absolutos y el resultado no depende
 * de la zona del proceso: el suite se puede correr con `TZ=Asia/Tokyo` y sigue
 * dando lo mismo (la evidencia del hallazgo F-01).
 */

/* ---------------------------------------------------------------------------
 * Momentos (instantes UTC; `ahoraEnLaPlata` los proyecta a La Plata, UTC−3)
 * ------------------------------------------------------------------------ */

/** Domingo 15/11/2026 23:00 en La Plata (`2026-11-16T02:00:00Z`). */
const DOMINGO_23 = ahoraEnLaPlata(new Date('2026-11-16T02:00:00Z'));
/** Lunes 16/11/2026 10:00 en La Plata (`2026-11-16T13:00:00Z`). */
const LUNES_10 = ahoraEnLaPlata(new Date('2026-11-16T13:00:00Z'));
/** Lunes 16/11/2026 13:00 en La Plata (`2026-11-16T16:00:00Z`): el borde. */
const LUNES_13 = ahoraEnLaPlata(new Date('2026-11-16T16:00:00Z'));

const HORARIO_LUNES = [{ openTime: '09:00', closeTime: '13:00', days: ['MON'] }];
const HORARIO_DOMINGO = [{ openTime: '22:00', closeTime: '24:00', days: ['SUN'] }];

/* ---------------------------------------------------------------------------
 * La card de prueba
 * ------------------------------------------------------------------------ */

function card(over: Partial<SearchResultCardDTO> = {}): SearchResultCardDTO {
  return {
    tenantId: 1,
    slug: 'el-cuchillo',
    name: 'El Cuchillo',
    services: [],
    businessHours: HORARIO_LUNES,
    fit: 'full',
    isFavorite: false,
    location: { lat: -34.6, lng: -58.4 },
    ...over,
  };
}

describe('estadoAhora', () => {
  test('abierto cuando el ahora cae dentro de una franja', () => {
    expect(estadoAhora(HORARIO_LUNES, LUNES_10)).toBe('Abierto');
  });

  test('cerrado fuera de la franja (y antes de que abra)', () => {
    expect(estadoAhora(HORARIO_LUNES, DOMINGO_23)).toBe('Cerrado');
  });

  test('el borde: abre al minuto exacto y cierra al minuto exacto', () => {
    // 13:00 es el minuto de cierre: la franja es [09:00, 13:00).
    expect(estadoAhora(HORARIO_LUNES, LUNES_13)).toBe('Cerrado');
    expect(estadoAhora(HORARIO_LUNES, ahoraEnLaPlata(new Date('2026-11-16T12:00:00Z')))).toBe(
      'Abierto',
    );
  });

  test('un local sin horarios está cerrado', () => {
    expect(estadoAhora([], LUNES_10)).toBe('Cerrado');
  });

  test('el estado se calcula con la hora de La Plata, no con la del proceso', () => {
    // Domingo 23:00 en La Plata; en UTC serían las 02:00 del lunes.
    expect(estadoAhora(HORARIO_DOMINGO, DOMINGO_23)).toBe('Abierto');
    // Y el local que abre los lunes, a esa misma hora de La Plata, está cerrado.
    expect(estadoAhora(HORARIO_LUNES, DOMINGO_23)).toBe('Cerrado');
  });
});

describe('respuestaHorario', () => {
  test('abierto: dice a qué hora cierra', () => {
    expect(respuestaHorario('Abierto', HORARIO_LUNES, LUNES_10)).toBe('cierra 13:00');
  });

  test('cerrado: dice a qué hora abre hoy', () => {
    const horarios = [{ openTime: '14:00', closeTime: '20:00', days: ['MON'] }];
    expect(respuestaHorario('Cerrado', horarios, LUNES_10)).toBe('abre hoy 14:00');
  });

  test('cerrado: dice a qué hora abre mañana', () => {
    const horarios = [{ openTime: '09:00', closeTime: '13:00', days: ['TUE'] }];
    expect(respuestaHorario('Cerrado', horarios, LUNES_10)).toBe('abre mañana 09:00');
  });

  test('cerrado: dice a qué hora abre otro día (con el nombre del día)', () => {
    const horarios = [{ openTime: '09:00', closeTime: '13:00', days: ['WED'] }];
    expect(respuestaHorario('Cerrado', horarios, LUNES_10)).toBe('abre miércoles 09:00');
  });

  test('sin horarios que respondan: no hay segunda parte', () => {
    expect(respuestaHorario('Cerrado', [], LUNES_10)).toBeUndefined();
  });

  test('la próxima apertura es la más temprano del día', () => {
    const horarios = [
      { openTime: '18:00', closeTime: '20:00', days: ['MON'] },
      { openTime: '14:00', closeTime: '16:00', days: ['MON'] },
    ];
    expect(respuestaHorario('Cerrado', horarios, LUNES_10)).toBe('abre hoy 14:00');
  });
});

describe('promesaDeTurnos', () => {
  test('sin rango elegido no hay promesa', () => {
    expect(promesaDeTurnos(undefined)).toBeUndefined();
  });

  test('cobertura total: "Turnos para vos"', () => {
    expect(promesaDeTurnos('total')).toBe('Turnos para vos');
  });

  test('cobertura parcial y nula: la misma "no garantizada"', () => {
    expect(promesaDeTurnos('parcial' satisfies TurnosDisponibles)).toBe('Explorar turnos');
    expect(promesaDeTurnos('ninguno')).toBe('Explorar turnos');
  });
});

describe('chipsDeServicios', () => {
  const serviciosElegidos: ServicioElegido[] = [
    { id: 2, nombre: 'Barba' },
    { id: 9, nombre: 'Facial' },
  ];
  const cardConServicios = card({
    services: [
      { serviceId: 1, name: 'Corte', icon: 'scissors', price: 5000, durationMinutes: 30 },
      { serviceId: 2, name: 'Barba', icon: 'razor', price: 3500, durationMinutes: 20 },
    ],
  });

  test('los elegidos van primero, en su orden, con su estado', () => {
    const chips = chipsDeServicios(cardConServicios, serviciosElegidos);
    expect(chips.map((c) => [c.nombre, c.estado])).toEqual([
      ['Barba', 'elegido'],
      ['Facial', 'falta'],
      ['Corte', 'extra'],
    ]);
  });

  test('sin servicios elegidos, todos los del local son "extra"', () => {
    const chips = chipsDeServicios(cardConServicios, []);
    expect(chips.map((c) => [c.nombre, c.estado])).toEqual([
      ['Corte', 'extra'],
      ['Barba', 'extra'],
    ]);
  });

  test('el nombre del elegido sale del catálogo global si el local no lo tiene', () => {
    const chips = chipsDeServicios(cardConServicios, [{ id: 42, nombre: 'Color' }]);
    expect(chips[0]).toEqual({ serviceId: 42, nombre: 'Color', icon: 'scissors', estado: 'falta' });
  });
});

describe('bloquesDeLista', () => {
  test('sin resultados no hay bloques', () => {
    expect(bloquesDeLista({ coincidencias: [], parciales: [], explorando: [] })).toEqual([]);
  });

  test('un bloque por tramo, con su rótulo y sólo los que hay', () => {
    const completa = card();
    const parcial = card({ tenantId: 2, name: 'La Navaja', fit: 'partial' });
    const bloques = bloquesDeLista({ coincidencias: [completa], parciales: [parcial], explorando: [] });
    expect(bloques.map((b) => [b.clave, b.titulo, b.cards.length])).toEqual([
      ['total', 'Coincidencia total', 1],
      ['parcial', 'Coincidencia parcial', 1],
    ]);
  });
});

describe('lineaDireccion', () => {
  test('con calle: la calle primero', () => {
    const linea = lineaDireccion(
      card({ address: { street: 'Av. Corrientes', streetNumber: '1234', city: 'CABA' } }),
    );
    expect(linea).toBe('Av. Corrientes 1234');
  });

  test('sin dirección: la línea queda vacía (no se inventa)', () => {
    expect(lineaDireccion(card())).toBe('');
    expect(lineaDireccion(card({ address: {} }))).toBe('');
  });
});

describe('lineaRating', () => {
  test('sin rating: "Sin reseñas" (no es un 0)', () => {
    expect(lineaRating(card())).toBe('Sin reseñas');
  });

  test('con rating y sin reseñas: el número solo', () => {
    expect(lineaRating(card({ rating: 4.8 }))).toBe('4.8');
  });

  test('con rating y reseñas: el número y el conteo', () => {
    expect(lineaRating(card({ rating: 4.8, ratingCount: 124 }))).toBe('4.8 (124)');
  });

  test('un rating entero se muestra con un decimal', () => {
    expect(lineaRating(card({ rating: 5, ratingCount: 3 }))).toBe('5.0 (3)');
  });
});

describe('formatoDistancia y formatoPrecioCard', () => {
  test('la distancia, con coma decimal', () => {
    expect(formatoDistancia(1.24)).toBe('1,2 km');
  });

  test('sin distancia no hay línea (no se pone "0 km")', () => {
    expect(lineaDistancia(card())).toBeUndefined();
    expect(lineaDistancia(card({ distanceKm: 2 }))).toBe('2,0 km');
  });

  test('el precio, con el mismo formato que el filtro', () => {
    expect(formatoPrecioCard(8500)).toBe('$8.500');
  });
});

describe('los tipos que exporta el modelo', () => {
  test('el chip de servicio declara sus tres estados', () => {
    const estados: ChipServicio['estado'][] = ['elegido', 'falta', 'extra'];
    expect(estados).toHaveLength(3);
  });
});
