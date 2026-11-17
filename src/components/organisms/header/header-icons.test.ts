import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ICONO_POR_SECCION } from '@/components/organisms/header/header-icons';

/**
 * Groasis — Los íconos de las píldoras del header.
 *
 * El `d` de un ícono pertenece al `<path>`: un `<g d=…>` es inválido y el SVG
 * no se pinta (en un `<g>` el atributo no existe, así que no hay trazo). La
 * regresión no se ve en el type-check —es un atributo válido para React— y por
 * eso se fija acá: la píldora de "Franja" (filtro de hora) tiene que pintar su
 * reloj.
 *
 * Sin jsdom (el suite es `environment: 'node'`): el markup estático alcanza
 * para verificar la estructura del SVG.
 */
describe('ICONO_POR_SECCION', () => {
  test('la píldora de hora pinta el reloj en un <path>, no en un <g>', () => {
    const html = renderToStaticMarkup(ICONO_POR_SECCION.hora);
    expect(html).toContain('<svg');
    expect(html).toContain('<path');
    expect(html).not.toContain('<g d=');
    // El `d` es el del reloj del port (empieza en el círculo de 12px).
    expect(html).toMatch(/<path[^>]*d="M12 2C17\.5228/);
  });

  test('las demás secciones (menos Precio, que va sin ícono) también pintan', () => {
    for (const seccion of ['servicios', 'ubicacion', 'dia'] as const) {
      expect(renderToStaticMarkup(ICONO_POR_SECCION[seccion])).toContain('<path');
    }
    expect(ICONO_POR_SECCION.precio).toBeUndefined();
  });
});
