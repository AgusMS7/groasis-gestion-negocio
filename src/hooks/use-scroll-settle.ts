'use client';

/**
 * Groasis — Asistencia sutil al reposo hero→explorer (decisión usuario).
 *
 * La hero es binaria (100svh sin nada scrolleable adentro): se ve entera o
 * no se ve. Tres franjas (decisión usuario): el 25% superior sube siempre,
 * el 50% del medio detecta la dirección contra el último reposo real
 * (robusta a velocidad y pausas: subir termina de subir, bajar termina de
 * bajar; ante micro-deriva va al estado más cercano) y el 15% inferior
 * baja siempre.
 *
 * Sin snap mandatorio del port (no hay asset para esto y el mandatorio
 * secuestra el scroll, además de cortar el momentum en iOS): se espera al
 * fin del scroll (debounce) y se acomoda con animación propia, elegante
 * (hasta 600ms con la curva easeInOut del sistema, proporcional a
 * la distancia). La animación se aborta ante cualquier input (rueda, tacto,
 * teclado) para no pelear nunca con el usuario. Con
 * `prefers-reduced-motion` el hook no actúa y el reposo queda libre. Todas
 * las medidas son vivas (hero + explorer reales), así que acompaña `100svh`,
 * resize y rotación sin puntos fijos.
 */

import { useEffect } from 'react';

/** Fin de scroll: sin eventos por este tiempo, se considera reposo. */
const SETTLE_DEBOUNCE_MS = 150;
/**
 * Tres franjas sobre la hero (decisión usuario): 25% superior sube siempre,
 * 50% del medio detecta dirección, 25% inferior baja siempre.
 */
const TOP_ALWAYS_UP_RATIO = 0.25;
const BOTTOM_ALWAYS_DOWN_RATIO = 0.75;
/**
 * El destino del autoscroll es **el final de la imagen** (decisión del
 * usuario, 2026-10-21): la pantalla queda con el borde inferior de la hero
 * justo arriba, y ahí es donde el header aparece (desde el final de la
 * imagen). Antes el destino era "el explorer pegado debajo del header"
 * (`explorer.top - 64`), que dejaba al header sin armar al aterrizar.
 */
/** Movimiento neto mínimo desde el último reposo; debajo, va al más cercano. */
const DIRECTION_DEAD_ZONE_PX = 8;
/** Duración máxima de la acomodada (elegante, sin dormirse). */
const SETTLE_DURATION_MS = 600;
/** Duración mínima: los saltos cortos no se arrastran (proporcional). */
const SETTLE_MIN_DURATION_MS = 350;

/**
 * Curva easeInOut del sistema (`cubic-bezier(0.4, 0, 0.2, 1)`, la misma de
 * `--motion-easing-easeInOut`): Newton–Raphson con red de bisección,
 * implementación estándar.
 */
function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number): number => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number): number => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number): number => (3 * ax * t + 2 * bx) * t + cx;
  const solveX = (x: number): number => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return t;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    while (lo < hi) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-6) return t;
      if (x > v) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };
  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return sampleY(solveX(x));
  };
}

const easeInOut = cubicBezier(0.4, 0, 0.2, 1);

export function useScrollSettle(): void {
  useEffect(() => {
    if ('matchMedia' in window && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    let timer: number | null = null;
    let raf: number | null = null;
    /** Último reposo real: la dirección se mide contra él, no contra ms atrás. */
    let restY: number | null = null;
    /** Scrollbar nativa agarrada: no asistir hasta soltarla. */
    let scrollbarHeld = false;

    const stopAnimation = (): void => {
      if (raf !== null) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    };

    /** Acomodada animada; se aborta ante input del usuario. */
    const animateTo = (target: number): void => {
      stopAnimation();
      const from = window.scrollY;
      if (from === target) return;
      const duration = Math.min(
        SETTLE_DURATION_MS,
        SETTLE_MIN_DURATION_MS + Math.abs(target - from) * 0.5,
      );
      const start = window.performance.now();
      const abort = (): void => {
        // Al tomar el control, el reposo pasa a ser acá: la próxima
        // dirección se mide desde donde el usuario retomó.
        restY = window.scrollY;
        stopAnimation();
        window.removeEventListener('wheel', abort);
        window.removeEventListener('touchstart', abort);
        window.removeEventListener('keydown', abort);
        window.removeEventListener('mousedown', abort);
      };
      const frame = (now: number): void => {
        const progress = Math.min(1, (now - start) / duration);
        // `instant` a propósito: `auto` heredaría el `smooth` del CSS global
        // y cada frame pelearía con el anterior (lag y arrastre). La
        // suavidad la pone la curva, no el navegador.
        window.scrollTo({ top: from + (target - from) * easeInOut(progress), behavior: 'instant' });
        if (progress < 1) {
          raf = window.requestAnimationFrame(frame);
        } else {
          raf = null;
          // La animación terminó: registra el reposo para que la próxima
          // dirección no se mida contra un dato viejo.
          restY = target;
          window.removeEventListener('wheel', abort);
          window.removeEventListener('touchstart', abort);
          window.removeEventListener('keydown', abort);
          window.removeEventListener('mousedown', abort);
        }
      };
      window.addEventListener('wheel', abort, { passive: true });
      window.addEventListener('touchstart', abort, { passive: true });
      window.addEventListener('keydown', abort);
      // Agarrar la scrollbar (o clickear) a mitad de la acomodada también
      // es tomar el control: aborta.
      window.addEventListener('mousedown', abort);
      raf = window.requestAnimationFrame(frame);
    };

    const settle = (): void => {
      // Con la scrollbar agarrada no se asiste: una micro-pausa con el
      // botón apretado no es reposo. Se evalúa al soltar.
      if (scrollbarHeld) return;
      const hero = document.getElementById('hero');
      const explorer = document.getElementById('explorer');
      if (hero === null || explorer === null) return;
      const y = window.scrollY;
      // Sin referencia todavía (primer reposo): solo calibrar, sin asistir.
      // Así la primera dirección real ya tiene contra qué medirse.
      if (restY === null) {
        restY = y;
        return;
      }
      // Destino: el **tope del explorer** (= el final de la imagen). Es el
      // mismo aterrizaje del CTA y el punto donde el header termina de armarse;
      // no lleva margen: el explorer ya trae su aire arriba.
      const destY = explorer.getBoundingClientRect().top + y;
      if (destY <= 0) return;
      const heroRect = hero.getBoundingClientRect();
      const heroBottom = heroRect.bottom + y;
      const heroTop = heroBottom - heroRect.height;
      const upLine = heroTop + heroRect.height * TOP_ALWAYS_UP_RATIO;
      const downLine = heroTop + heroRect.height * BOTTOM_ALWAYS_DOWN_RATIO;
      // Lado explorer (incluido el destino exacto): no tocar, pero registrar
      // el reposo para medir la próxima dirección.
      if (y >= destY) {
        restY = y;
        return;
      }
      // 15% superior: sube siempre. 15% inferior: baja siempre.
      if (y <= upLine) {
        animateTo(0);
        return;
      }
      if (y >= downLine) {
        animateTo(Math.round(destY));
        return;
      }
      // 70% del medio: manda la dirección desde el último reposo; ante
      // micro-deriva, el estado más cercano.
      const delta = y - restY;
      const target =
        Math.abs(delta) < DIRECTION_DEAD_ZONE_PX
          ? y - upLine < destY - y
            ? 0
            : destY
          : delta > 0
            ? destY
            : 0;
      animateTo(Math.round(target));
    };

    const schedule = (): void => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        settle();
      }, SETTLE_DEBOUNCE_MS);
    };

    const onScroll = (): void => {
      // Los eventos del propio scroll programático (CTA, acomodada) no
      // reabren el ciclo: al terminar, el reposo cae fuera de la zona.
      if (raf !== null) return;
      schedule();
    };

    /**
     * La scrollbar nativa no es un elemento del DOM: se detecta por la
     * posición del pointer (fuera del ancho/alto útil). Mientras esté
     * agarrada no se asiste; al soltar se evalúa el reposo.
     */
    const onPointerDown = (e: PointerEvent): void => {
      if (
        e.clientX >= document.documentElement.clientWidth ||
        e.clientY >= document.documentElement.clientHeight
      ) {
        scrollbarHeld = true;
      }
    };

    const onPointerUp = (): void => {
      if (!scrollbarHeld) return;
      scrollbarHeld = false;
      schedule();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (timer !== null) window.clearTimeout(timer);
      stopAnimation();
    };
  }, []);
}
