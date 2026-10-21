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
 * Composición en `header/`: `PillsRow` (chips + arrastre), `SortToggle`
 * (despliega), `ProfileActions` (login/popover/auth), `ShapeSvg` (la forma
 * blanca única), `PanelRegion` (panel + scrim). La máquina del panel vive en
 * `useHeaderPanel` (montado vs desplegado, reveal por `clip-path`, Escape,
 * cierre al subir al hero). Acá quedan el morph hero → header, la geometría
 * de la silueta y la composición.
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
import Link from 'next/link';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import type { HeroFilters } from '@/lib/hero-params';
import { SHAPE_OVERLAP, silhouettePath } from '@/lib/header-silhouette';
import { useHeroFilters } from '@/hooks/use-hero-filters';
import { useFiltrosActivos } from '@/hooks/use-filtros-activos';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import { useHeaderPanel } from '@/hooks/use-header-panel';
import { PANEL_DUR } from '@/lib/ui-constants';import { PillsRow } from './header/PillsRow';
import { SortToggle } from './header/SortToggle';
import { ProfileActions, type HeaderSession } from './header/ProfileActions';
import { ShapeSvg } from './header/ShapeSvg';
import { PanelRegion } from './header/PanelRegion';
import { cn } from '@/lib/utils';

interface SiteHeaderProps {
  id?: string;
  initialFilters: HeroFilters;
  session: HeaderSession | null;
}

/**
 * Variantes de la banda del header para el conmutador de desarrollo
 * (`?banda=<clave>`). El color va como triplo RGB porque el CSS lo usa en
 * `rgb(var(--banda-rgb) / …)`.
 */
const BANDAS: Record<string, { rgb: string; a: number; textoClaro: boolean }> = {
  s50: { rgb: '243 246 241', a: 0.8, textoClaro: false },
  s100: { rgb: '228 235 225', a: 0.8, textoClaro: false },
  s200: { rgb: '203 216 198', a: 0.8, textoClaro: false },
  's200-70': { rgb: '203 216 198', a: 0.7, textoClaro: false },
  's200-92': { rgb: '203 216 198', a: 0.92, textoClaro: false },
  blanco: { rgb: '255 255 255', a: 0.8, textoClaro: false },
  oscuro: { rgb: '32 42 30', a: 0.8, textoClaro: true },
};

export default function SiteHeader({
  id = 'site-header',
  initialFilters,
  session,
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
      if (svg !== null) svg.style.opacity = scrolled ? '1' : '0';    };
    update(window.scrollY);
    const unsub = scrollY.on('change', update);
    return unsub;
  }, [scrollY, smooth]);

  /**
   * Conmutador de color de la banda — **sólo en desarrollo**.
   *
   * `?banda=<clave>` cambia el color y la opacidad de la banda sobre la app
   * real (no un mock): el preview de `/preview/header` es una simplificación
   * y las comparaciones hay que hacerlas en el contexto de verdad. Las claves
   * están en `BANDAS`.
   */
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const clave = new URLSearchParams(window.location.search).get('banda');
    const op = clave !== null ? BANDAS[clave] : undefined;
    if (op === undefined) return;
    const header = headerRef.current;
    if (header === null) return;
    header.style.setProperty('--banda-rgb', op.rgb);
    header.style.setProperty('--banda-alfa', String(op.a));
    if (op.textoClaro) {
      header.style.setProperty('--banda-texto', '#FFFFFF');
      header.dataset.banda = clave ?? 'oscuro';
    } else {
      header.style.removeProperty('--banda-texto');
      delete header.dataset.banda;
    }
  }, []);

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
        <Link className="site-header__brand" href="/" aria-label="Groasis, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/isotipo.svg" alt="" width={28} height={28} aria-hidden="true" />
          <span className="site-header__wordmark">Groasis</span>
        </Link>

        {/* El fondo de la pestaña es SUPERFICIE, no control: no abre nada
            (decisión del usuario 2026-10-05). Sólo el botón sort despliega el
            panel. Antes esta caja tenía un `onClick` que además era un
            problema de accesibilidad — un `div` clickeable sin rol ni
            teclado—, y `cursor: pointer` prometería una acción que ya no
            existe. */}
        <div
          ref={quickRef}
          className="site-header__quick"
          aria-hidden={!solid}
          inert={!solid}
        >
          {/* El reveal del scroll va en un hijo INTERNO a propósito: la caja
              de afuera es la que se mide para dibujar la silueta, y si
              llevara el transform, `getBoundingClientRect()` devolvería una
              caja desplazada y la forma quedaría 8px desfasada del texto
              (el `ResizeObserver` no se dispara con transforms, así que no
              se corregía sola). */}
          <motion.div
            className="site-header__quick-inner"
            style={{ opacity: morph, y: (1 - morph) * 8 }}
          >
            <PillsRow activos={activos} />
            <SortToggle expanded={expanded} smooth={smooth} onToggle={togglePanel} buttonRef={sortRef} />
          </motion.div>
        </div>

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
