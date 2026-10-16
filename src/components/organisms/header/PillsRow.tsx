'use client';

/**
 * Groasis — Fila de chips de la pestaña del header (extraída de `SiteHeader.tsx`).
 *
 * Los chips salen de la **misma lista** que la hero (`useFiltrosActivos`):
 * mismo texto, mismo tacho, mismos filtros. Acá sólo se les pone el ícono de
 * cada sección.
 *
 * Fila con **difuminado en el borde que todavía tiene contenido** y
 * **arrastre con el mouse** (decisiones del usuario 2026-10-08). El scrolleo
 * ya era el nativo —la fila tiene `overflow-x: auto` sin barra—, así que con
 * rueda y dedo se veía; lo que faltaba era que el borde anunciara que había
 * más, y que con mouse se pudiera llegar. El borde se mide en JS porque "hay
 * más a la derecha" depende del ancho real, que cambia con cada chip y con
 * cada resize.
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useEffect, useRef, useState } from 'react';
import type { FiltroActivo } from '@/hooks/use-filtros-activos';
import { PILLS_DRAG_THRESHOLD_PX } from '@/lib/ui-constants';
import { Chip } from '@/components/ui/Chip';
import { TrashIcon } from '@/components/ui/icons';
import { ICONO_POR_SECCION } from './header-icons';

interface PillsRowProps {
  /** Chips de filtros activos (lista compartida con la hero). */
  activos: FiltroActivo[];
}

export function PillsRow({ activos }: PillsRowProps): React.JSX.Element {
  const pills = activos.map((f) => ({
    key: f.key,
    label: f.label,
    clear: f.clear,
    icon: ICONO_POR_SECCION[f.seccion],
  }));

  const [bordePills, setBordePills] = useState<'nada' | 'inicio' | 'medio' | 'fin'>('nada');
  const arrastreRef = useRef<{ x: number; y: number; scroll: number; movio: boolean } | null>(null);
  const [arrastrandoPills, setArrastrandoPills] = useState(false);
  const suprimirClickRef = useRef(false);
  const pillsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = pillsRef.current;
    if (el === null) return;
    const medir = (): void => {
      const max = el.scrollWidth - el.clientWidth;
      setBordePills(
        max <= 1 ? 'nada' : el.scrollLeft <= 1 ? 'inicio' : el.scrollLeft >= max - 1 ? 'fin' : 'medio',
      );
    };
    medir();
    el.addEventListener('scroll', medir, { passive: true });
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    for (const chip of Array.from(el.children)) ro.observe(chip);
    return () => {
      el.removeEventListener('scroll', medir);
      ro.disconnect();
    };
  }, [pills.length]);

  const pillsPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    const el = pillsRef.current;
    // Sólo mouse: con dedo el scrolleo nativo ya funciona y esto lo pelearía.
    if (el === null || e.pointerType !== 'mouse' || e.button !== 0) return;
    // Si no hay nada que scrollear, el gesto no arrastra: el click tiene que
    // seguir llegando al tacho de cada chip.
    if (el.scrollWidth <= el.clientWidth) return;
    arrastreRef.current = { x: e.clientX, y: e.clientY, scroll: el.scrollLeft, movio: false };
  };

  const pillsPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const estado = arrastreRef.current;
    const el = pillsRef.current;
    if (estado === null || el === null) return;
    const dx = e.clientX - estado.x;
    const dy = e.clientY - estado.y;
    // **8px de margen antes de que el gesto cuente** (decisión del usuario
    // 2026-10-08, "que se activate sólo cuando mantengo y arrastro"): con 4px
    // cualquier temblor de la mano al ir a borrar un chip corría la fila, y el
    // click terminaba en otro chip.
    if (!estado.movio && Math.abs(dx) < PILLS_DRAG_THRESHOLD_PX && Math.abs(dy) < PILLS_DRAG_THRESHOLD_PX) return;
    if (!estado.movio) {
      // **El eje se fija una vez** y el gesto se abandona si no es horizontal:
      // así arrastrar en vertical no mueve la fila ni compite con el scroll de
      // la página (que es lo nativo en una fila que scrollea).
      if (Math.abs(dx) <= Math.abs(dy)) {
        arrastreRef.current = null;
        return;
      }
      estado.movio = true;
      setArrastrandoPills(true);
      /* Pointer capture **recién cuando el gesto arrancó**, no en el
         `pointerdown`: si se captura desde el principio, el `pointerup` de un
         click limpio cae en la fila y el `click` se despacha al ancestro común
         —el tacho de cada chip dejaría de funcionar—. Con el gesto ya
         empezado da igual: el `click` que llega después se intercepta igual
         (`onClickCapture`). Sin esto, soltar fuera de la fila dejaba el estado
         `grabbing` pegado para siempre. */
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    el.scrollLeft = estado.scroll - dx;
  };

  const pillsPointerUp = (): void => {
    const estado = arrastreRef.current;
    arrastreRef.current = null;
    setArrastrandoPills(false);
    if (estado?.movio !== true) return;
    suprimirClickRef.current = true;
    // El `click` se dispara después del `pointerup`: la bandera se cae en el
    // frame siguiente para no comerse el siguiente click legítimo.
    window.requestAnimationFrame(() => {
      suprimirClickRef.current = false;
    });
  };

  const pillsClickCapture = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (!suprimirClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    suprimirClickRef.current = false;
  };

  return (
    <div
      ref={pillsRef}
      className="site-header__pills"
      role="group"
      aria-label="Filtros activos"
      data-borde={bordePills}
      data-arrastrando={arrastrandoPills ? 'si' : undefined}
      onPointerDown={pillsPointerDown}
      onPointerMove={pillsPointerMove}
      onPointerUp={pillsPointerUp}
      onPointerCancel={pillsPointerUp}
      onClickCapture={pillsClickCapture}
    >
      {pills.length === 0 ? (
        <span className="site-header__empty">Sin filtros</span>
      ) : (
        pills.map((p) => (
          <Chip key={p.key} size="small" selected={false} aria-label={`Quitar filtro ${p.label}`} onClick={p.clear}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {p.icon}
              {p.label}
              <TrashIcon />
            </span>
          </Chip>
        ))
      )}
    </div>
  );
}
