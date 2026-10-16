/**
 * Groasis — Verificación de sesión desde el cliente.
 *
 * `/api/auth/session` es la **única** señal fiable de que el usuario quedó
 * adentro: `signIn(..., { redirect: false })` devuelve el status HTTP y a veces
 * lanza `TypeError` *después* de haber creado la cookie.
 *
 * OJO: sin sesión el server responde `200` con el cuerpo **`null`**, no `{}`
 * (medido). Acceder a `.user` sobre `null` revienta con TypeError y caía en el
 * `catch` genérico, que mostraba un mensaje falso.
 */

interface SessionPayload {
  user?: unknown;
}

export async function leerSesion(): Promise<boolean> {
  const r = await fetch('/api/auth/session', { credentials: 'same-origin' })
    .then((x) => x.json() as Promise<SessionPayload | null>)
    .catch(() => null);
  return r !== null && r.user !== undefined && r.user !== null;
}