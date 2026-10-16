'use client';

import { useEffect, useRef, useState } from 'react';

import { ingestOAuthTicket } from '@/lib/auth/actions';
import {
  isOAuthErrorCode,
  OAUTH_MESSAGE_DONE,
  OAUTH_MESSAGE_ERROR,
  OAUTH_MESSAGE_PENDING,
} from '@/lib/auth/oauth-messages';

/**
 * Ruta pública y liviana a la que vuelve el popup del OAuth (architecture.md
 * §5.6, pasos 4/6/8). No tiene tenant ni auth y no pinta producto: resuelve un
 * caso y se cierra.
 *
 * - `#t=<JWE>` (o `?t=` como fallback): ingesta el ticket → cookie
 *   `stage:'profile'` → avisa al opener (`groasis:oauth-pending`) y se cierra.
 * - `#e=<code>`: reenvía el error al opener (`groasis:oauth-error`).
 * - Sin ticket y con sesión: es la vuelta del rebote que creó la cuenta → avisa
 *   `groasis:oauth-done` y se cierra.
 * - Sin ticket y sin sesión: nadie que escuche → se pide volver a la pestaña
 *   principal (evita un callejón sin salida).
 *
 * Si la ventana principal es la que cargó esta ruta (fallback redirect, popup
 * bloqueado), en lugar de avisar se navega a la home con `?oauth=pending`.
 */
export default function OAuthFinishPage() {
  const [message, setMessage] = useState('Volviendo a Groasis…');
  const started = useRef(false);

  useEffect(() => {
    // Evita la doble ejecución de StrictMode en desarrollo.
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    const ticket = params.get('t') ?? query.get('t');
    const errorCode = params.get('e') ?? query.get('e');

    const origin = window.location.origin;
    const opener = window.opener as Window | null;

    const notify = (type: string, code?: string): void => {
      opener?.postMessage(code ? { type, code } : { type }, origin);
    };

    const closePopup = (): void => {
      window.close();
      // Si el navegador no permite cerrar (no era un popup real), se deja el
      // mensaje visible en vez de una pantalla en blanco.
      setMessage('Ya podés volver a Groasis.');
    };

    void (async () => {
      if (ticket) {
        const result = await ingestOAuthTicket(ticket);
        if (result.ok) {
          if (opener) {
            notify(OAUTH_MESSAGE_PENDING);
            closePopup();
          } else {
            window.location.replace(result.redirectTo);
          }
          return;
        }
        if (opener) {
          notify(OAUTH_MESSAGE_ERROR, result.error);
          closePopup();
        } else {
          setMessage('El registro expiró. Volvé a intentar con Google o Facebook.');
        }
        return;
      }

      if (errorCode && isOAuthErrorCode(errorCode)) {
        if (opener) {
          notify(OAUTH_MESSAGE_ERROR, errorCode);
          closePopup();
        } else {
          setMessage('No se pudo completar el ingreso. Volvé a intentarlo.');
        }
        return;
      }

      // Sin ticket: puede ser la vuelta del rebote que ya creó la cuenta.
      const session = await fetch('/api/auth/session')
        .then((response) => response.json())
        .catch(() => null);
      if (session?.user) {
        if (opener) {
          notify(OAUTH_MESSAGE_DONE);
          closePopup();
        } else {
          window.location.replace('/');
        }
        return;
      }

      setMessage('Volvé a la pestaña de Groasis para continuar.');
    })();
  }, []);

  return (
    <main role="status" aria-live="polite" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
      {message}
    </main>
  );
}
