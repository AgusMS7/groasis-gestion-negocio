import { describe, expect, test } from 'vitest';

import { geometriaPopup, popupFeatures, reboteDe } from './popup-window';

const PANTALLA = { availWidth: 1920, availHeight: 1080 };

describe('qué ventana usa cada viaje', () => {
  test('el primer login es siempre la ventana visible', () => {
    expect(geometriaPopup('login', PANTALLA)).toEqual({
      ancho: 520,
      alto: 680,
      left: 700,
      top: 200,
    });
  });

  test('el rebote de Google es el silencioso (1px, fuera de pantalla)', () => {
    // El `login_hint` hace que Google autorice solo: no hay nada que mirar.
    expect(reboteDe('google')).toBe('rebote-silencioso');
  });

  test('el rebote de Facebook es interactivo: pide consentimiento', () => {
    // Medido: Facebook muestra `flow=gdpr` y espera un click.
    expect(reboteDe('facebook')).toBe('rebote-interactivo');
  });

  test('el rebote interactivo va en el mismo lugar que el primer login', () => {
    // Si tiene que haber un click, tiene que estar donde la persona la espera.
    expect(geometriaPopup('rebote-interactivo', PANTALLA)).toEqual(
      geometriaPopup('login', PANTALLA),
    );
  });
});

describe('geometría del popup del OAuth', () => {
  test('el primer login va centrado y con espacio para trabajar', () => {
    const f = popupFeatures('login', PANTALLA);
    expect(f).toContain('width=520');
    expect(f).toContain('height=680');
    // Centrado calculado, no delegado en el navegador.
    expect(f).toContain('left=700');
    expect(f).toContain('top=200');
  });

  test('el rebote silencioso es de 1px y cae fuera de la pantalla', () => {
    const g = geometriaPopup('rebote-silencioso', PANTALLA);
    expect(g).toEqual({ ancho: 1, alto: 1, left: 1936, top: 16 });
    // `left` MAYOR que el ancho útil: es lo único que la vuelve invisible.
    expect(g.left).toBeGreaterThan(PANTALLA.availWidth);
  });

  test('el margen del rebote se cuenta hacia afuera', () => {
    const g = geometriaPopup('rebote-silencioso', { availWidth: 1000, availHeight: 800 });
    expect(g.left).toBe(1000 + 16);
    expect(g.top).toBe(16);
  });

  test('si la pantalla es más chica que la ventana, se pega al borde', () => {
    // Una posición negativa dejaría la ventana fuera de la pantalla.
    const g = geometriaPopup('login', { availWidth: 400, availHeight: 500 });
    expect(g.left).toBe(0);
    expect(g.top).toBe(0);
  });

  test('la ventana visible nunca pide más espacio del que hay', () => {
    const g = geometriaPopup('rebote-interactivo', { availWidth: 320, availHeight: 200 });
    expect(g.left).toBe(0);
    expect(g.top).toBe(0);
  });

  test('el popup necesita opener: nunca se manda noopener', () => {
    // Sin `window.opener` el popup no puede avisarle al modal por postMessage.
    expect(popupFeatures('login', PANTALLA)).toContain('popup=yes');
    expect(popupFeatures('login', PANTALLA)).not.toContain('noopener');
  });
});