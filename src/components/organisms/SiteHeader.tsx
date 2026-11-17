'use client';

/**
 * Groasis — SiteHeader (M2, rediseño barra rápida 2026-09-24).
 *
 * Fila única fija: marca (isotipo + Groasis) | barra rápida central
 * (pills + botón sort adentro) | perfil. La barra es el summary del panel:
 * el fondo es superficie (no abre nada), el sort es el control accesible por
 * teclado; sin lupita ni chevron externo. El panel NO escribe la URL en vivo:
 * edita su borrador y lo aplica sólo el CTA `Mostrar N locales` (`applyDraft`,
 * un solo replace). Los filtros del centro son los mismos URL params del Hero
 * (se reflejan en vivo).
 *
 * Composición en `header/`: `HeaderBrand` (isotipo + wordmark), `HeaderQuick`
 * (la pestaña: `PillsRow` + `SortToggle`), `ProfileActions`
 * (login/popover/auth), `ShapeSvg` (la forma blanca única), `PanelRegion`
 * (panel + scrim) y `useBandaDev` (el conmutador `?banda=` de desarrollo). La
 * máquina del panel vive en `useHeaderPanel` (montado vs desplegado, reveal por
 * `clip-path`, Escape, cierre al subir al hero). Acá quedan el morph
 * hero → header, la geometría de la silueta y la composición.
 *
 * Morph hero → header (variante A acordada): con scroll, la caja central
 * entra (fade+rise) mientras el header pasa de transparente a sólido, con
 * umbral cuando la box del hero sale de vista. Desktop: continuo vía
 * `motion`; touch/reduced-motion: snap binario. El Hero no se toca.
 * Sin SSR mismatch: el estado inicial es transparente (igual al servidor).
 *
 * Forma y profundidad salen de tokens de la identidad (`DESIGN.md` §9/§10):
 * el radio de la pestaña es `--radius-lg` y la sombra del despliegue es
 * `--elev-float` (el mismo que el Menú del port). El login es el Button del
 * port, no un botón propio. Acá no queda ningún radio ni sombra propios.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import type { HeroFilters } from '@/lib/hero-params';
import { SHAPE_OVERLAP, silhouettePath } from '@/lib/header-silhouette';
import { useHeroFilters } from '@/hooks/use-hero-filters';
import { useFiltrosActivos } from '@/hooks/use-filtros-activos';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import { useHeaderPanel } from '@/hooks/use-header-panel';
import { PANEL_DUR } from '@/lib/ui-constants';
import { HeaderBrand } from './header/HeaderBrand';
import { HeaderQuick } from './header/HeaderQuick';
import { ProfileActions, type HeaderSession } from './header/ProfileActions';
import { ShapeSvg } from './header/ShapeSvg';
import { PanelRegion } from './header/PanelRegion';
import { useBandaDev } from './header/use-banda-dev';
import { cn } from '@/lib/utils';

interface SiteHeaderProps {
  id?: string;
  initialFilters: HeroFilters;
  session: HeaderSession | null;
  /**
   * Los nombres de los locales que sugiere "Buscar local" (los busca el
   * servidor: el header es cliente y no puede importar el mock).
   */
  nombresLocales: readonly string[];
}

/**
 * Variantes de la banda del header para el conmutador de desarrollo
 * (`?banda=<clave>`): viven en `header/use-banda-dev` (junto con el efecto
 * que las aplica), así el header solo compone.
 */

export default function SiteHeader({
  id = 'site-header',
  initialFilters,
  session,
  nombresLocales,
}: SiteHeaderProps): React.JSX.Element {
  /* Sólo lo que usa el header. Los setters sobre lo aplicado (los que
     escribían los chips antes) ya no se piden uno por uno acá: los chips salen de
     `useFiltrosActivos`, que los recibe de **esta** misma instancia — es lo que
     hace que el tacho del chip sea idéntico en el header y en la hero, y que no
     haya una tercera copia del estado de filtros escribiendo la URL. */
  const hero = useHeroFilters(initialFilters);
  const { draft, isDirty, hayFiltros, draftApi, applyDraft, clearFiltros, locationStatus } = hero;

  const [solid, setSolid] = useState(false);
  /** Progreso del morph 0..1 (en touch/reduced-motion solo 0/1: snap). */
  const [morph, setMorph] = useState(0);
  const [coarse, setCoarse] = useState(false);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  /** El borde inferior de la foto (la hero): cuándo el header deja de tenerla detrás. */
  const bordeFotoRef = useRef(900);
  /** Cuándo se arma el header (banda + texto oscuro). */
  const sortRef = useRef<HTMLButtonElement | null>(null);
  const quickRef = useRef<HTMLDivElement | null>(null);
  const shapeRef = useRef<SVGPathElement | null>(null);
  const shapeSvgRef = useRef<SVGSVGElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  // **El borde inferior de la hero** es la única referencia del header: desde
  // ahí (y no antes) el header existe. Antes se medía contra el aterrizaje
  // del CTA, lo que dejaba la banda encendiéndose encima de la foto (verde
  // turbio) y al autoscroll aterrizando con el header sin armar.
  useEffect(() => {
    const measure = (): void => {
      const hero = document.getElementById('hero');
      const h = hero !== null ? hero.offsetHeight : window.innerHeight;
      bordeFotoRef.current = h;
      if (typeof window !== 'undefined' && 'matchMedia' in window) {
        setCoarse(window.matchMedia('(hover: none)').matches);
      }
    };
    measure();
    // La hero se mide **en vivo**: el `ResizeObserver` la re-mide cuando
    // cambia (contenido, fuentes, viewport), no sólo en el `resize`. Con una
    // sola medida al montar, el morph corría contra una hero que todavía no
    // estaba laid out.
    const hero = document.getElementById('hero');
    const ro = hero !== null ? new ResizeObserver(measure) : null;
    if (hero !== null) ro?.observe(hero);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const smooth = !coarse && reduceMotion !== true;

  useEffect(() => {
    const update = (y: number): void => {
      const borde = bordeFotoRef.current;
      // **El header tiene dos estados y el cambio es un estado, no una rampa**
      // (el patrón estándar de un header transparente sobre una hero):
      //  · sobre la hero: sin banda, texto **blanco**;
      //  · desde el final de la imagen: banda **cristal** (80% + blur) y texto
      //    **oscuro**.
      //
      // El corte es el **borde inferior de la imagen**: en ese instante la
      // foto deja de estar detrás del header, así que la banda puede ser
      // cristal (abajo ya hay contenido liso) y el texto puede ser oscuro.
      //
      // Y ese mismo punto es adonde landing el autoscroll y el CTA del hero
      // (`explorer.top`), así que **el header llega siempre terminado** —
      // nunca a medio construir. La zona del explorer lleva 64px de aire arriba
      // para que el primer resultado no quede bajo la banda.
      //
      // El texto cambia **de golpe** (si bajara junto con la banda habría un
      // tramo con texto claro sobre banda clara); la banda entra con 150ms.
      const scrolled = y >= borde;
      setSolid(scrolled);
      // La pestaña (la silueta) y su contenido aparecen con la banda.
      setMorph(scrolled ? 1 : 0);
      const header = headerRef.current;
      if (header !== null) {
        header.style.setProperty('--band-a', scrolled ? '1' : '0');
      }
      // La pestaña (la silueta) aparece con la banda.
      const svg = shapeSvgRef.current;
      if (svg !== null) svg.style.opacity = scrolled ? '1' : '0';
    };
    update(window.scrollY);
    const unsub = scrollY.on('change', update);
    return unsub;
  }, [scrollY, smooth]);

  /**
   * El conmutador de color de la banda (`?banda=<clave>`, sólo desarrollo)
   * vive en `header/use-banda-dev`: acá sólo se engancha.
   */
  useBandaDev(headerRef);

  /**
   * Pinta la silueta: mide la pestaña real (su ancho es flexible) y escribe el
   * `d`. Se aplica por style (`d: path(...)`) para que la transición de CSS lo
   * interpole; el atributo `d` del JSX queda como valor inicial para el primer
   * pintado y para los navegadores sin soporte de `d` como propiedad (ahí no
   * hay morph, pero la forma es la correcta).
   */
  const applyShape = useCallback((open: boolean): void => {
    const path = shapeRef.current;
    const header = headerRef.current;
    const tab = quickRef.current;
    if (path === null || header === null || tab === null) return;
    const h = header.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    const a = t.left - h.left;
    const b = t.right - h.left;
    const yTop = t.top - h.top;
    const yPanel = t.bottom - h.top;
    const svg = path.ownerSVGElement;
    if (svg !== null) {
      const w = Math.round(h.width);
      const hh = Math.round(yPanel + SHAPE_OVERLAP);
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      svg.setAttribute('width', String(w));
      svg.setAttribute('height', String(hh));
    }
    path.style.d = `path("${silhouettePath(a, b, yTop, yPanel, h.width, open)}")`;
  }, []);

  // Antes del primer pintado: sin esto la pestaña aparece sin blanco un frame.
  useIsomorphicLayoutEffect(() => {
    applyShape(false);
  }, [applyShape]);

  const getHeader = useCallback((): HTMLElement | null => headerRef.current, []);
  const focusSort = useCallback((): void => {
    sortRef.current?.focus({ preventScroll: true });
  }, []);

  const { panelOpen, expanded, panelRef, panelClipRef, closePanel, togglePanel } = useHeaderPanel({
    smooth,
    morph,
    applyShape,
    getHeader,
    focusSort,
  });

  // El `d` depende de la geometría de la pestaña (ancho flexible) y del header
  // (ancho de la ventana): si cambia alguna, el path se recalcula.
  useEffect(() => {
    const tab = quickRef.current;
    const header = headerRef.current;
    if (tab === null || header === null) return;
    const observer = new ResizeObserver(() => applyShape(expanded));
    observer.observe(tab);
    observer.observe(header);
    window.addEventListener('resize', () => applyShape(expanded));
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', () => applyShape(expanded));
    };
  }, [applyShape, expanded]);

  /** La geometría de la forma está en `@/lib/header-silhouette` (testeable). */

  /* Los chips de la barra rápida: **la misma lista que la hero** y el mismo
     texto que la línea de rótulo del panel (decisión del usuario 2026-10-08).
     La lógica vive una vez en `useFiltrosActivos`; `PillsRow` sólo le pone el
     ícono de cada sección. */
  const activos = useFiltrosActivos(hero);

  return (
    <motion.header
      ref={headerRef}
      id={id}
      aria-label="Encabezado del sitio"
      data-testid="zone-header"
      className={cn('site-header', solid && 'is-solid')}
      // `--panel-dur` viaja al CSS para que la sombra se mueva con el mismo
      // tiempo que el gesto del panel (un solo gesto). La opacidad de la banda
      // NO va acá: la escribe el handler de scroll por DOM (ver abajo), porque
      // `motion` no actualiza las custom properties en los renders siguientes.
      style={{ '--panel-dur': `${PANEL_DUR}ms` } as React.CSSProperties}
    >
      <ShapeSvg shapeRef={shapeRef} shapeSvgRef={shapeSvgRef} />
      <div className="site-header__row">
        <HeaderBrand />

        <HeaderQuick
          quickRef={quickRef}
          morph={morph}
          solid={solid}
          activos={activos}
          expanded={expanded}
          smooth={smooth}
          onToggle={togglePanel}
          sortRef={sortRef}
        />

        <ProfileActions session={session} solid={solid} />
      </div>

      <PanelRegion
        panelOpen={panelOpen}
        panelRef={panelRef}
        panelClipRef={panelClipRef}
        draft={draft}
        ops={draftApi}
        isDirty={isDirty}
        hayFiltros={hayFiltros}
        locationStatus={locationStatus}
        nombresLocales={nombresLocales}
        onApply={() => {
          // Un solo replace del borrador; el foco vuelve al sort (el
          // panel se pliega con el mismo gesto de siempre).
          applyDraft();
          closePanel(true);
        }}
        onClear={clearFiltros}
        onScrimClose={() => closePanel(false)}
      />
    </motion.header>
  );
}
