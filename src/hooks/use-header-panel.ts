'use client';

/**
 * Groasis — Máquina de apertura del panel de filtros del header (extraída de
 * `SiteHeader.tsx`).
 *
 * Dueña de `panelOpen` ("¿está montado el panel?") vs `expanded`
 * ("¿desplegado?", cambia en el primer frame del clic y gobierna el `d` de la
 * silueta, la rotación del ícono, su `aria-expanded` y su etiqueta), del
 * reveal por `clip-path`, del cierre con Escape y del cierre solo al volver a
 * la zona del hero. El despliegue congela el recorte visible y anima hacia
 * mostrar/ocultar con la curva del accordion 708: a diferencia de animar la
 * altura, no re-maqueta el contenido en cada frame (pinta, no calcula) —
 * fluido aun con el calendario montado.
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';
import {
  CLIP_HIDDEN,
  CLIP_SHOWN,
  HERO_CLOSE_MORPH,
  PANEL_DUR,
  PANEL_EASE,
} from '@/lib/ui-constants';

/**
 * Publica el alto del panel para que la sombra del header sepa hasta dónde bajar.
 * Se pone a 0 al cerrar: es lo que hace que la sombra vuelva a la banda en vez de
 * quedarse flotando donde estaba el panel.
 */
function setPanelHeight(header: HTMLElement | null, h: number): void {
  if (header !== null) header.style.setProperty('--panel-h', `${h}px`);
}

interface UseHeaderPanelArgs {
  /** Sin gesto suave (touch/reduced-motion): abrir/cerrar es snap binario. */
  smooth: boolean;
  /** Progreso del morph hero→header 0..1: bajo el umbral el panel se cierra solo. */
  morph: number;
  /** Repinta la silueta (vive en el header: mide la pestaña real). */
  applyShape: (open: boolean) => void;
  /** Header para publicar `--panel-h` (la sombra sigue al panel). */
  getHeader: () => HTMLElement | null;
  /** Devuelve el foco al sort (al cerrar con refoco). */
  focusSort: () => void;
}

interface UseHeaderPanelResult {
  panelOpen: boolean;
  expanded: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  panelClipRef: RefObject<HTMLDivElement | null>;
  openPanel: () => void;
  closePanel: (refocus: boolean) => void;
  togglePanel: () => void;
}

export function useHeaderPanel({
  smooth,
  morph,
  applyShape,
  getHeader,
  focusSort,
}: UseHeaderPanelArgs): UseHeaderPanelResult {
  const [panelOpen, setPanelOpen] = useState(false);
  /** ¿La silueta está desplegada? Distinta de `panelOpen`, y no por capricho:
   *  `panelOpen` responde "¿está montado el panel?", así que al cerrar sigue en
   *  `true` los 300ms que dura el pliegue. `expanded` responde "¿desplegado?" y
   *  cambia en el primer frame del clic, así que es lo que gobierna el `d` de
   *  la silueta, la rotación del ícono, su `aria-expanded` y su etiqueta. */
  const [expanded, setExpanded] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  /** El `clip-path` del reveal vive en `.site-header__panel-inner` (el blanco y
   *  el recorte bajaron ahí para que la sombra del header no se cortara — ver
   *  `port.css`), así que el elemento que hay que animar es ÉSE, no el panel. */
  const panelClipRef = useRef<HTMLDivElement | null>(null);
  const panelTimer = useRef<number | null>(null);
  const statusRef = useRef<'closed' | 'opening' | 'open' | 'closing'>('closed');

  // Limpia el timer del Collapse al desmontar.
  useEffect(() => {
    return () => {
      if (panelTimer.current !== null) window.clearTimeout(panelTimer.current);
    };
  }, []);

  const animateClip = useCallback((show: boolean): number => {
    const el = panelClipRef.current;
    if (el === null) return 0;
    const current = getComputedStyle(el).clipPath;
    el.style.transition = '';
    el.style.clipPath = current === 'none' ? (show ? CLIP_SHOWN : CLIP_HIDDEN) : current;
    el.style.willChange = 'clip-path';
    void el.offsetHeight; // reflow: sin esto no corre la transición
    el.style.transition = `clip-path ${PANEL_DUR}ms ${PANEL_EASE}`;
    el.style.clipPath = show ? CLIP_SHOWN : CLIP_HIDDEN;
    return PANEL_DUR;
  }, []);

  const clearClip = useCallback((): void => {
    const el = panelClipRef.current;
    if (el === null) return;
    el.style.transition = '';
    el.style.clipPath = '';
    el.style.willChange = '';
  }, []);

  const openPanel = useCallback((): void => {
    if (panelTimer.current !== null) {
      window.clearTimeout(panelTimer.current);
      panelTimer.current = null;
    }
    statusRef.current = 'opening';
    setPanelOpen(true);
    applyShape(true);
    setExpanded(true);
    if (panelClipRef.current !== null) {
      // Reapertura a mitad de cierre (sigue montado): continúa el revelado
      // desde el recorte visible, sin saltos.
      const dur = animateClip(true);
      panelTimer.current = window.setTimeout(() => {
        clearClip();
        if (statusRef.current === 'opening') statusRef.current = 'open';
        panelTimer.current = null;
      }, dur);
    }
    // Recién montado: el layout-effect de abajo revela antes de pintar.
  }, [animateClip, clearClip, applyShape]);

  // Revela al montar, antes del primer pintado (sin flash).
  useIsomorphicLayoutEffect(() => {
    if (!panelOpen || !smooth || statusRef.current !== 'opening') return;
    const el = panelClipRef.current;
    if (el === null) return;
    el.style.transition = '';
    el.style.clipPath = CLIP_HIDDEN;
    el.style.willChange = 'clip-path';
    void el.offsetHeight; // reflow
    el.style.transition = `clip-path ${PANEL_DUR}ms ${PANEL_EASE}`;
    el.style.clipPath = CLIP_SHOWN;
    panelTimer.current = window.setTimeout(() => {
      clearClip();
      if (statusRef.current === 'opening') statusRef.current = 'open';
      panelTimer.current = null;
    }, PANEL_DUR);
  }, [panelOpen, smooth, clearClip]);

  const closePanel = useCallback(
    (refocus: boolean): void => {
      if (statusRef.current === 'closed' || statusRef.current === 'closing') {
        if (refocus) focusSort();
        return;
      }
      if (panelTimer.current !== null) {
        window.clearTimeout(panelTimer.current);
        panelTimer.current = null;
      }
      statusRef.current = 'closing';
      // La silueta se pliega con el panel; el panel sigue montado hasta que
      // termina el gesto, así que el `d` puede volver a "cerrada" ya.
      applyShape(false);
      setExpanded(false);
      // La sombra del header vuelve a la banda accompanyendo el pliegue: la
      // transición la hace el CSS sobre `top`, que lee `--panel-h`.
      setPanelHeight(getHeader(), 0);
      const panel = panelRef.current;
      if (!smooth || panel === null) {
        statusRef.current = 'closed';
        setPanelOpen(false);
        if (refocus) focusSort();
        return;
      }
      const dur = animateClip(false);
      panelTimer.current = window.setTimeout(
        () => {
          if (statusRef.current === 'closing') statusRef.current = 'closed';
          setPanelOpen(false);
          panelTimer.current = null;
        },
        dur,
      );
      if (refocus) focusSort();
    },
    [smooth, animateClip, applyShape, getHeader, focusSort],
  );

  const togglePanel = useCallback((): void => {
    const s = statusRef.current;
    if (s === 'open' || s === 'opening') closePanel(false);
    else openPanel();
  }, [openPanel, closePanel]);

  // El alto del panel se mide apenas monta (antes del primer pintado) y se
  // publica para la sombra del header. Con `offsetHeight` y no
  // `getBoundingClientRect()` porque esta caja no lleva transform.
  useIsomorphicLayoutEffect(() => {
    if (!panelOpen) return;
    setPanelHeight(getHeader(), panelRef.current?.offsetHeight ?? 0);
  }, [panelOpen, getHeader]);

  /**
   * El panel se cierra solo al volver a la zona del hero (decisión del usuario
   * 2026-10-05): si la banda ya está volviéndose transparente, un panel de
   * filtros abierto encima no tiene sentido — y además la pestaña baja 8px con
   * el reveal mientras el panel queda fijo en `top:64`, así que el panel
   * terminaba tapándole el borde.
   *
   * El umbral mira `morph` y no `scrollY`: es la misma señal que mueve el
   * reveal, así que no es una regla nueva ni depende de la altura de la
   * pantalla. `closePanel` es idempotente mientras cierra, así que raggiá el
   * morph que baja durante el propio gesto.
   */
  useEffect(() => {
    if (!panelOpen) return;
    if (morph < HERO_CLOSE_MORPH) closePanel(false);
  }, [panelOpen, morph, closePanel]);

  // Escape cierra el panel (el modal trae el suyo de la primitiva).
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panelOpen, closePanel]);

  return { panelOpen, expanded, panelRef, panelClipRef, openPanel, closePanel, togglePanel };
}
