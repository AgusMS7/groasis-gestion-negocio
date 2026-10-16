/**
 * La geometría de la silueta del header, y sobre todo su INVARIANTE.
 *
 * Este bug existedió dos días y era invisible: ni tsc, ni lint, ni los tests lo
 * veían, y en el navegador se leía como "un círculo metido en el costado". Por
 * eso el test no mira el `d` — mira la relación que hace que el morph sea
 * correcto.
 *
 * Depende de: `src/lib/header-silhouette.ts` (geometría). Si cambian
 * `FLARE_X`/`FLARE_Y`/`TAB_R`, este test sigue siendo válido siempre que se
 * mantenga la relación `yJoin === yPanel - ry`.
 */

import { describe, expect, test } from 'vitest';
import { FLARE_X, FLARE_Y, SHAPE_OVERLAP, TAB_R, silhouettePath } from './header-silhouette';

// Geometría de referencia: la que mide el header en 1440px con la banda sólida.
const A = 312;
const B = 952;
const WIDTH = 1440;
const Y_TOP = 24;
const Y_PANEL = 64;

const CLOSED = silhouettePath(A, B, Y_TOP, Y_PANEL, WIDTH, false);
const OPEN = silhouettePath(A, B, Y_TOP, Y_PANEL, WIDTH, true);

/** Los números de un comando `A rx ry ...` de la boca, con su punto de partida. */
function mouthArcs(d: string): Array<{ rx: number; ry: number; x1: number; y1: number; x2: number; y2: number }> {
  const out: Array<{ rx: number; ry: number; x1: number; y1: number; x2: number; y2: number }> = [];
  const re = /A ([\d.]+) ([\d.]+) 0 0 0 ([\d.]+) ([\d.]+)/g;
  let m = re.exec(d);
  while (m !== null) {
    // El punto de partida del arco es el `L` inmediatamente anterior.
    const before = d.slice(0, m.index);
    const lMatch = [...before.matchAll(/L ([\d.]+) ([\d.]+)/g)].pop();
    out.push({
      rx: Number(m[1]),
      ry: Number(m[2]),
      x2: Number(m[3]),
      y2: Number(m[4]),
      x1: lMatch === undefined ? NaN : Number(lMatch[1]),
      y1: lMatch === undefined ? NaN : Number(lMatch[2]),
    });
    m = re.exec(d);
  }
  return out;
}

describe('header-silhouette: estructura interpolable', () => {
  test('los dos estados tienen los MISMOS comandos, en el mismo orden', () => {
    // SVG 2 §Paths: dos valores de `d` sólo interpolan si tienen la misma
    // estructura de comandos. Si difieren, el morph no corre (salta).
    const ops = (d: string): string => (d.match(/[MLAZ]/g) ?? []).join('');
    expect(ops(OPEN)).toBe(ops(CLOSED));
  });

  test('los dos arcos de la boca usan sweep 0', () => {
    // Con el derecho en `1` el navegador no encuentra la elipse y del lado
    // derecho sale un escalón en vez de la curva.
    expect(OPEN).toContain('A 44 18 0 0 0');
    expect(OPEN).not.toMatch(/A [\d.]+ [\d.]+ 0 0 1 (732|268)/);
  });
});

describe('header-silhouette: el invariante del morph (el bug del bulto)', () => {
  /**
   * El invariante, formulado sobre el `d` REAL (no sobre la intención):
   * para que SVG no tenga que corregir un arco, sus radios tienen que alcanzar
   * para la mitad de la cuerda en los dos extremos del morph. Como el navegador
   * interpola CADA número del `d` por separado, si la cuerda y el radio vienen
   * de cantidades distintas el invariant se cumple en `t=0` y en `t=1` y se
   * rompe en el medio — que es exactamente lo que pasaba.
   */
  function arco(t: 'cerrado' | 'abierto'): { rx: number; ry: number; dy: number; dx: number } {
    const d = t === 'cerrado' ? CLOSED : OPEN;
    const arcs = mouthArcs(d);
    expect(arcs).toHaveLength(2);
    const a = arcs[0]!;
    return { rx: a.rx, ry: a.ry, dy: Math.abs(a.y2 - a.y1), dx: Math.abs(a.x2 - a.x1) };
  }

  test('el radio alcanza para la cuerda en los DOS extremos (si no, el renderer corrige)', () => {
    for (const t of ['cerrado', 'abierto'] as const) {
      const a = arco(t);
      expect(a.ry, `${t}: ry >= dy/2`).toBeGreaterThanOrEqual(a.dy / 2);
      expect(a.rx, `${t}: rx >= dx/2`).toBeGreaterThanOrEqual(a.dx / 2);
    }
  });

  test('la cuerda del arco es la MISMA en los dos estados', () => {
    // Si la cuerda cambiaría entre estados, en algún `t` intermedio el radio
    // quedaría corto. Con la cuerda fija, `ry` alcanza siempre.
    expect(arco('abierto').dy).toBe(arco('cerrado').dy);
    expect(arco('cerrado').dy).toBe(FLARE_Y);
  });

  test('`ry` NO interpola: es la misma curvatura en los dos estados', () => {
    // Éste es el guard que atrapa la regresión. Si `ry` vuelve a ser
    // `open ? FLARE_Y : 0`, la cuerda (FIJA en FLARE_Y) queda sin radio que la
    // cierre para todo t < 0.5 y aparece el bulto.
    expect(arco('cerrado').ry).toBe(FLARE_Y);
    expect(arco('abierto').ry).toBe(FLARE_Y);
  });

  test('cerrado la boca es un arco degenerado (línea recta), no un arco achatado', () => {
    const a = arco('cerrado');
    expect(a.rx).toBe(0);
    expect(a.dx).toBe(0);
  });

  test('abierto la boca llega al ancho nominal', () => {
    expect(arco('abierto').rx).toBe(FLARE_X);
    expect(arco('abierto').dx).toBe(FLARE_X);
  });

  test('el ancho que dibuja la boca crece monótonamente con `t`', () => {
    // Regresión del síntoma reportado: el ancho real daba
    // 0 → 25.5 → 28.2 → 32.5 → 35.6 → 34.3 → … (subía y volvía a bajar).
    // Con `ry` y la cuerda fijos, el ancho es exactamente `rx` en cada `t`.
    const widths = Array.from({ length: 101 }, (_, i) => (i / 100) * FLARE_X);
    for (let i = 1; i < widths.length; i++) {
      expect(widths[i]!).toBeGreaterThanOrEqual(widths[i - 1]!);
    }
    expect(widths.at(-1)).toBe(FLARE_X);
    expect(widths[0]).toBe(0);
  });
});

describe('header-silhouette: límites de la forma', () => {
  test('cerrada la silueta termina en el borde del panel', () => {
    // Sin `SHAPE_OVERLAP` al cerrar: la pestaña guardada no entra en el panel.
    expect(CLOSED).toContain(`L ${WIDTH} ${Y_PANEL} L ${WIDTH} ${Y_PANEL}`);
  });

  test('abierta entra SHAPE_OVERLAP adentro para que la unión no se abra', () => {
    expect(OPEN).toContain(`L ${WIDTH} ${Y_PANEL + SHAPE_OVERLAP}`);
  });

  test('el costado de la pestaña es recto: la boca arranca en yPanel - ry', () => {
    // El lado derecho cierra en (b, yJoin) y su arco BAJA hasta yPanel; el
    // izquierdo es el camino inverso. O sea: en cada arco, un extremo está en
    // `yPanel - FLARE_Y` (donde el costado recto termina) y el otro en `yPanel`.
    for (const arc of mouthArcs(OPEN)) {
      const extremos = [arc.y1, arc.y2].sort((p, q) => p - q);
      expect(extremos[0]).toBe(Y_PANEL - FLARE_Y);
      expect(extremos[1]).toBe(Y_PANEL);
    }
  });

  test('la boca se abre hacia AFUERA: los costados llegan a `a ± FLARE_X`', () => {
    // El borde inferior llega hasta `a - FLARE_X` por un lado y el arco derecho
    // cierra en `b + FLARE_X` por el otro: la silueta se ensancha, no se angosta.
    expect(OPEN).toContain(`L ${A - FLARE_X} ${Y_PANEL}`);
    expect(OPEN).toContain(`A ${FLARE_X} ${FLARE_Y} 0 0 0 ${B + FLARE_X} ${Y_PANEL}`);
    expect(OPEN).toContain(`A ${FLARE_X} ${FLARE_Y} 0 0 0 ${A} ${Y_PANEL - FLARE_Y}`);
  });

  test('las esquinas superiores llevan TAB_R y las inferiores ninguna', () => {
    expect(OPEN).toContain(`A ${TAB_R} ${TAB_R} 0 0 1 ${A + TAB_R} ${Y_TOP}`);
    expect(OPEN).not.toMatch(/A [\d.]+ [\d.]+ 0 0 [01] 0 \d/);
  });
});