/**
 * Groasis — Geometría de la silueta del header.
 *
 * La barra rápida y su panel son UNA sola forma blanca: un `<path>` que va del
 * techo de la pestaña hasta adentro del panel y se transforma interpolando el
 * `d`. Acá vive la geometría porque es aritmética pura — y porque su invariante
 * es invisible a los ojos en un test de render pero **no** a una aserción: ver
 * `header-silhouette.test.ts`.
 *
 * Nada de esto es JSX: `SiteHeader` la usa para pintar el `d` y para medir.
 */

/** Radio de las esquinas superiores de la pestaña → `--radius-sm` (DESIGN.md §9). */
export const TAB_R = 8;

/** Cuánta medida abre la boca hacia afuera. */
export const FLARE_X = 44;

/** Qué alto baja la curva (also la mitad del alto de la pestaña). */
export const FLARE_Y = 18;

/**
 * Cuánto entra la silueta dentro del panel: cierra la unión durante el morph.
 * Si llegara sólo al borde, al abrir se vería el borde del panel.
 */
export const SHAPE_OVERLAP = 24;

/**
 * El `d` de la silueta. Los dos estados (cerrado / abierto) tienen EXACTAMENTE
 * los mismos 14 comandos en el mismo orden — eso es lo que permite que el
 * navegador interpole el `d` sin saltos (SVG 2 §Paths: dos valores de `d` sólo
 * interpolan si tienen la misma estructura de comandos). Por eso los radios de
 * la boca van a 0 en vez de omitirse: si el comando faltara, no habría morph.
 *
 * **Lo que se interpola es UNA sola cantidad: `rx`.** Éste es el invariante que
 * sostiene el morph, y es la parte que hay que no romper:
 *
 * SVG escala por su cuenta los radios de un arco que no alcanzan para cerrar la
 * cuerda, y el resultado no es una interpolación. Con `yJoin` atado a `ry` (o con
 * `ry` y `yJoin` interpolándose por separado) la cuerda del arco queda fija en
 * `FLARE_Y` de alto mientras `ry` crece 0→`FLARE_Y`: para todo `t < 0.5` el radio
 * queda más chico que la mitad de la cuerda y el navegador lo agranda. Medido,
 * el ancho que pintaba el renderer daba 0 → 25.5 → 28.2 → 32.5 → 35.6 → **34.3**
 * → 34.9 → 39.8 → 44 para t = 0…1: subía, se achicaba y volvía a crecer. Un
 * bulto en el costado, no un gesto.
 *
 * Con `ry` Fijo en `FLARE_Y` y `yJoin` fijo en `yPanel - FLARE_Y`, la cuerda
 * siempre mide `FLARE_Y` de alto y el radio siempre la alcanza holgadamente
 * (`FLARE_Y >= FLARE_Y / 2`), para todo `t`. No hay corrección que el navegador
 * pueda hacer, y el único número que se mueve es el ancho: los costados se
 * abren y se cierran solos. La forma final abierta y la cerrada son las mismas
 * que con el radio interpolado — `rx = 0` es un arco degenerado, que SVG dibuja
 * como línea recta.
 *
 * Ojo con el `sweep-flag` de los dos arcos: los dos son `0`. Con el derecho en
 * `1` el navegador no encuentra la elipse, ajusta los radios por su cuenta y
 * del lado derecho sale un escalón en vez de la curva.
 */
export function silhouettePath(
  a: number,
  b: number,
  yTop: number,
  yPanel: number,
  width: number,
  open: boolean,
): string {
  const y0 = yTop + TAB_R;
  // ÚNICA cantidad que interpola el morph: el ancho de la boca.
  const rx = open ? FLARE_X : 0;
  // `ry` y `yJoin` NO dependen de `open`: son la curvatura del costado, y tiene
  // que ser la misma en los dos estados para que la cuerda nunca quede sin radio
  // que la cierre. Ver el invariante arriba y `header-silhouette.test.ts`.
  const ry = FLARE_Y;
  const yJoin = yPanel - FLARE_Y;
  const yBottom = yPanel + (open ? SHAPE_OVERLAP : 0);
  return [
    `M ${a} ${y0}`,
    `A ${TAB_R} ${TAB_R} 0 0 1 ${a + TAB_R} ${yTop}`,
    `L ${b - TAB_R} ${yTop}`,
    `A ${TAB_R} ${TAB_R} 0 0 1 ${b} ${y0}`,
    `L ${b} ${yJoin}`,
    `A ${rx} ${ry} 0 0 0 ${b + rx} ${yPanel}`,
    `L ${width} ${yPanel}`,
    `L ${width} ${yBottom}`,
    `L 0 ${yBottom}`,
    `L 0 ${yPanel}`,
    `L ${a - rx} ${yPanel}`,
    `A ${rx} ${ry} 0 0 0 ${a} ${yJoin}`,
    `L ${a} ${y0}`,
    'Z',
  ].join(' ');
}