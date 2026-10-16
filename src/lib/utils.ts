import { clsx, type ClassValue } from "clsx"
import type * as React from "react"

/**
 * Une clases condicionales. SIN `tailwind-merge`: esta app trabaja con las
 * clases BEM del port (port.css) y tailwind-merge las rompe — por ejemplo
 * interpreta `text-field`, `text-field--outlined` y `text-field--full-width`
 * como duplicates del grupo `text-*` y descarta todos salvo el último (el
 * campo perdía borde, `position:relative` y la posición del popper). Las
 * variantes BEM son excluyentes y las utilities Tailwind se usan una sola
 * vez por elemento, así que clsx alcanza.
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/**
 * Keep-focus del port con mousedown (fiel a `js/autocomplete.js`): el
 * `mousedown` con `preventDefault()` retiene el foco en el input sin
 * cancelar el `click`, y —clave— sin cancelar el `mousedown` que el
 * `useRipple` necesita para arrancar la tinta. El `pointerdown` con
 * `preventDefault()` sí suprime los mouse de compatibilidad y mataba el
 * ripple con mouse (la tinta solo aparecía por touch). Por eso los
 * botones e indicadores de los desplegables usan `onMouseDown`, igual que
 * el asset. Hogar único: lo comparten `Autocomplete`, el Hero y el
 * `SuggestControl` del panel.
 */
export function keepFocusOnMouseDown(e: React.MouseEvent): void {
  e.preventDefault();
}

/**
 * Gate visual de email ("parece un email") para habilitar el CTA del modal.
 * La validación real vive en Zod (`validators/auth.ts`); esto solo decide si
 * el botón se puede apretar. Hogar único: lo usan las vistas del modal
 * (`AuthFlow`, `LoginView`, `ForgotView`, `RegisterStepper`).
 */
export function esEmailTentativo(email: string): boolean {
  return /.+@.+\..+/.test(email.trim());
}

/**
 * Lleva un popper recién abierto a la vista. En mobile el desplegable puede
 * quedar bajo el pliegue o tras el teclado: `block: 'nearest'` no mueve nada
 * si ya se ve (desktop inalterado) y respeta `prefers-reduced-motion`
 * (scroll instantáneo en ese caso). Llamar solo al abrir de cero, no al
 * revivir (selecciones sucesivas no deben re-scrollear).
 */
export function scrollPopperIntoView(el: HTMLElement | null): void {
  if (el === null || typeof window === 'undefined') return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}
