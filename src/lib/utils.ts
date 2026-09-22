import { clsx, type ClassValue } from "clsx"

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
