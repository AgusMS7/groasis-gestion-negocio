'use client';

/**
 * Groasis — Ripple (port de `js/button-base.js` de showcase-port, fiel).
 *
 * Reimplementa el TouchRipple del asset (ButtonBase-B4Ksym9Q.js) tal cual:
 *  - ripple centrado (teclado/foco) o en coordenadas del puntero;
 *  - delay de 80ms en touch, `ignoreNextTouch`, stop en release/fuera;
 *  - `is-leaving` (fade 550ms) y borrado del nodo a los 550ms;
 *  - pulsate en focus-visible y en Space keyup; Enter → click sin ripple.
 *    El teclado se puede desactivar (`keyboard: false`) para los controles que
 *    ya tienen su propio teclado nativo: es el caso del radio (ver el doc).
 * El CSS es el del port (`port.css`: .button-base__ripple*), solo con la
 * piel Groasis. Estructura y animaciones intactas.
 */

import { forwardRef, useEffect, useRef, type RefObject } from 'react';
import { cn } from '@/lib/utils';

const RIPPLE_DURATION = 550;

/**
 * Vida mínima de la tinta a plena entrada (ms). Los taps rápidos la
 * mataban antes de verse: el leave arrancaba con el enter a medias y el
 * pico de opacidad quedaba bajísimo (en el CTA no se notaba porque suma
 * tinta propia + flecha). Garantizar 250ms no cambia valores del port,
 * solo que el feedback sobreviva a cada tap.
 */
const RIPPLE_MIN_LIFE = 250;

function computeCenterSize(width: number, height: number): number {
  let d = Math.sqrt((2 * width * width + height * height) / 3);
  if (d % 2 === 0) d += 1;
  return d;
}

function isFocusVisible(el: HTMLElement): boolean {
  if (typeof el.matches === 'function') {
    return el.matches(':focus-visible');
  }
  return el.classList.contains('is-focus-visible');
}

export function useRipple(buttonRef: RefObject<HTMLElement | null>, opts?: { center?: boolean; keyboard?: boolean }): void {
  const center = opts?.center ?? false;
  /**
   * `keyboard: false` = sólo la tinta del puntero (y el pulsate de foco).
   *
   * Lo necesita el **radio**: el `keydown` de más abajo hace `preventDefault()`
   * en Space y el `keyup` dispara `button.click()`, y sobre un `<span>` que
   * envuelve un `<input type="radio">` eso anula el toggle nativo — el radio
   * deja de responder a Space/Enter. El port lo tiene decidido en su
   * `js/radio.js`: *"SIN el teclado de ButtonBase: el toggle nativo del radio
   * debe seguir respondiendo a Space/Enter con el grupo nativo"*.
   */
  const keyboard = opts?.keyboard ?? true;

  useEffect(() => {
    const button = buttonRef.current;
    if (button === null) return;

    const wrap = document.createElement('span');
    wrap.className = 'button-base__ripple-wrap';
    // El wrap va PRIMERO (detras del contenido), como en el asset.
    button.insertBefore(wrap, button.firstChild);

    const ripples: HTMLElement[] = [];
    const exiting: HTMLElement[] = [];
    let pending: (() => void) | null = null;
    let pendingTimer: number | null = null;
    let ignoreNextTouch = false;
    let focusVisible = false;

    const addRipple = (x: number, y: number, size: number, pulsate: boolean): void => {
      const ripple = document.createElement('span');
      ripple.className = 'button-base__ripple is-visible';
      ripple.dataset.born = String(Date.now());
      if (pulsate) ripple.classList.add('is-pulsate');
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.top = `${-(size / 2) + y}px`;
      ripple.style.left = `${-(size / 2) + x}px`;

      const child = document.createElement('span');
      child.className = 'button-base__ripple-child';
      if (pulsate) child.classList.add('is-pulsate');

      ripple.appendChild(child);
      wrap.appendChild(ripple);
      ripples.push(ripple);
    };

    const markLeaving = (ripple: HTMLElement): void => {
      // Si nació hace poco, espera a que complete la entrada: el fade
      // desde mitad de animación es lo que lo hacía invisible en taps.
      const born = Number(ripple.dataset.born ?? Date.now());
      const wait = Math.max(0, RIPPLE_MIN_LIFE - (Date.now() - born));
      window.setTimeout(() => {
        const child = ripple.firstChild;
        if (child !== null && child instanceof HTMLElement) child.classList.add('is-leaving');
        exiting.push(ripple);
        window.setTimeout(() => {
          const i = exiting.indexOf(ripple);
          if (i !== -1) exiting.splice(i, 1);
          if (ripple.parentNode !== null) ripple.parentNode.removeChild(ripple);
        }, RIPPLE_DURATION);
      }, wait);
    };

    const start = (event: { type: string; clientX?: number; clientY?: number; touches?: Array<{ clientX: number; clientY: number }> } | undefined, pulsate: boolean): void => {
      if (event !== undefined && event.type === 'mousedown' && ignoreNextTouch) {
        ignoreNextTouch = false;
        return;
      }
      if (event !== undefined && event.type === 'touchstart') ignoreNextTouch = true;

      const rect = wrap.getBoundingClientRect();
      const clientWidth = wrap.clientWidth || 0;
      const clientHeight = wrap.clientHeight || 0;

      let x: number;
      let y: number;
      if (
        center ||
        event === undefined ||
        (event.clientX === 0 && event.clientY === 0) ||
        (!event.clientX && (event.touches === undefined || event.touches.length === 0))
      ) {
        x = Math.round(rect.width / 2);
        y = Math.round(rect.height / 2);
      } else {
        const point = event.touches !== undefined && event.touches.length > 0 ? event.touches[0] : event;
        x = Math.round((point.clientX ?? 0) - rect.left);
        y = Math.round((point.clientY ?? 0) - rect.top);
      }

      let size: number;
      if (center) {
        size = computeCenterSize(rect.width, rect.height);
      } else {
        const distX = Math.max(Math.abs(clientWidth - x), x) * 2 + 2;
        const distY = Math.max(Math.abs(clientHeight - y), y) * 2 + 2;
        size = Math.sqrt(distX * distX + distY * distY);
      }

      if (event !== undefined && event.touches !== undefined && event.touches.length > 0) {
        if (pending === null) {
          pending = () => addRipple(x, y, size, pulsate);
          pendingTimer = window.setTimeout(() => {
            if (pending !== null) {
              pending();
              pending = null;
              pendingTimer = null;
            }
          }, 80);
        }
      } else {
        addRipple(x, y, size, pulsate);
      }
    };

    const stop = (event?: { type: string }): void => {
      if (pendingTimer !== null) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (event !== undefined && event.type === 'touchend' && pending !== null) {
        pending();
        pending = null;
        window.setTimeout(() => stop(), 0);
        return;
      }
      pending = null;
      if (ripples.length > 0) {
        const ripple = ripples.shift();
        if (ripple !== undefined) markLeaving(ripple);
      }
    };

    const pulsate = (): void => start(undefined, true);

    const onMouseDown = (e: MouseEvent): void => start({ type: 'mousedown', clientX: e.clientX, clientY: e.clientY }, false);
    const onMouseUp = (): void => stop({ type: 'mouseup' });
    const onMouseLeave = (e: MouseEvent): void => {
      stop({ type: 'mouseleave' });
      if (focusVisible) e.preventDefault();
    };
    const onContextMenu = (): void => stop({ type: 'contextmenu' });
    const onDragLeave = (): void => stop({ type: 'dragleave' });

    const onTouchStart = (e: TouchEvent): void => {
      const t = e.touches[0];
      start(
        { type: 'touchstart', touches: t !== undefined ? [{ clientX: t.clientX, clientY: t.clientY }] : [] },
        false,
      );
    };
    const onTouchMove = (): void => stop({ type: 'touchmove' });
    const onTouchEnd = (): void => stop({ type: 'touchend' });
    const onTouchCancel = (): void => stop({ type: 'touchcancel' });

    const onPointerUp = (): void => stop({ type: 'pointerup' });
    const onPointerCancel = (): void => stop({ type: 'pointercancel' });

    const onFocus = (e: FocusEvent): void => {
      // El `:focus-visible` se consulta en el root **y** en el elemento que
      // realmente quedó enfocado. Hace falta lo segundo para los controles
      // cuyo elemento interactivo es un descendiente (el radio: el `<input>`
      // nativo es el que tiene el foco y el root es un `<span>`), y como el
      // input es transparente su `outline` no se ve — sin esto el recorrido
      // con teclado no mostraba dónde estás (medido: 0 ripples al enfocar).
      const target = e.target instanceof HTMLElement ? e.target : button;
      if (isFocusVisible(button) || (target !== button && isFocusVisible(target))) {
        focusVisible = true;
        pulsate();
      }
    };
    const onBlur = (e: FocusEvent): void => {
      stop({ type: 'blur' });
      const target = e.target;
      if (target instanceof HTMLElement && !isFocusVisible(target)) focusVisible = false;
    };

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === ' ') {
        if (focusVisible && !e.repeat) {
          stop({ type: 'keydown' });
          start({ type: 'keydown', clientX: 0, clientY: 0 }, false);
        }
        e.preventDefault();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        button.click();
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.key === ' ') {
        if (focusVisible && !e.defaultPrevented) {
          stop({ type: 'keyup' });
          pulsate();
        }
        button.click();
      }
    };

    button.addEventListener('mousedown', onMouseDown);
    button.addEventListener('mouseup', onMouseUp);
    button.addEventListener('contextmenu', onContextMenu);
    button.addEventListener('dragleave', onDragLeave);
    button.addEventListener('mouseleave', onMouseLeave);
    button.addEventListener('touchstart', onTouchStart);
    button.addEventListener('touchmove', onTouchMove);
    button.addEventListener('touchend', onTouchEnd);
    button.addEventListener('touchcancel', onTouchCancel);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    button.addEventListener('focus', onFocus, true);
    button.addEventListener('blur', onBlur, true);
    if (keyboard) {
      button.addEventListener('keydown', onKeyDown);
      button.addEventListener('keyup', onKeyUp);
    }

    return () => {
      button.removeEventListener('mousedown', onMouseDown);
      button.removeEventListener('mouseup', onMouseUp);
      button.removeEventListener('contextmenu', onContextMenu);
      button.removeEventListener('dragleave', onDragLeave);
      button.removeEventListener('mouseleave', onMouseLeave);
      button.removeEventListener('touchstart', onTouchStart);
      button.removeEventListener('touchmove', onTouchMove);
      button.removeEventListener('touchend', onTouchEnd);
      button.removeEventListener('touchcancel', onTouchCancel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      // En captura también: el foco del `<input>` nativo del radio vive dentro
      // del root y el evento `focus` no burbujea (medido: con teclado, el radio
      // quedaba sin tinta de foco porque el listener del root no lo veía).
      button.removeEventListener('focus', onFocus, true);
      button.removeEventListener('blur', onBlur, true);
      if (keyboard) {
        button.removeEventListener('keydown', onKeyDown);
        button.removeEventListener('keyup', onKeyUp);
      }
      if (wrap.parentNode !== null) wrap.parentNode.removeChild(wrap);
    };
  }, [buttonRef, center, keyboard]);
}

export type RippleButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * Botón plano del port con ripple (X, chevrones y cruces de chips): conserva
 * la clase visual que se le pase y suma `button-base` para el TouchRipple.
 */
export const RippleButton = forwardRef<HTMLButtonElement, RippleButtonProps>(function RippleButton(
  { className, children, ...props },
  ref,
) {
  const innerRef = useRef<HTMLButtonElement | null>(null);
  useRipple((ref as React.RefObject<HTMLButtonElement | null> | null) ?? innerRef);

  return (
    <button
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref !== null)
          (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }}
      type="button"
      className={cn('button-base', className)}
      {...props}
    >
      {children}
    </button>
  );
});