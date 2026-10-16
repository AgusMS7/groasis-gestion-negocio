'use client';

/**
 * Groasis — Modal de login y registro (M2).
 *
 * Es el **padre**: Dueño del `Dialog` (que es quien tiene el nombre accesible
 * y la X) y del estado que las dos capas comparten — la vista y el cargando.
 *
 * **Login y recuperación: una pantalla, sin stepper** (decisión del usuario
 * 2026-10-05). El indicador anterior anunciaba "Paso 1 de 3" para el login,
 * que se resuelve en una pantalla, y contaba "Listo" como si fuera un paso —
 * una confirmación no es un paso.
 *
 * **Registro: un recorrido de 3 pasos** (decisión del usuario 2026-10-07), con
 * el stepper vertical del port (asset 698) en `auth/RegisterStepper.tsx`.
 *
 * **Por qué el cargando vive acá y no en el flujo.** Durante el OAuth el modal
 * queda en cargando con todos los controles apagados, **incluida la X**: si se
 * pudiera cerrar, el popup volvería sin contraparte y el usuario quedaría
 * esperando un resultado que nadie le muestra. El estado está acá porque el
 * `Dialog` —que pinta la X— es de este componente.
 *
 * **`?oauth=pending` (fallback del popup, architecture.md §5.6 paso 8).** Si el
 * navegador bloquea la ventana, `/oauth/finish` se carga en la pestaña principal
 * y vuelve a la home con ese marcador. El marcador se resuelve **en el cliente**,
 * acá, y no pasando props desde `page.tsx`: la cookie del pendiente es httpOnly
 * (el cliente no la lee nunca) pero sí la puede leer una Server Action
 * (`getOAuthPending`), así que el camino corto es una llamada en el montaje en
 * lugar de atravesar `page.tsx` → `SiteHeader` → `ProfileActions` → acá con una
 * prop que además tendría que serializar. Consecuencia: el modal **no** se abre
 * si `getOAuthPending()` devuelve `null`, y el marcador se limpia siempre, para
 * que un refresh no vuelva a disparar el alta.
 */

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Dialog } from '@/components/ui/Dialog';
import { getOAuthPending } from '@/lib/auth/actions';
import type { OAuthPendingPublic } from '@/lib/auth/oauth-pending';

import { AuthFlow, VIEW_TITLE, type AuthView } from './AuthFlow';
import { limpiarMarcadorOAuthPending, tieneMarcadorOAuthPending } from './oauth-marker';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AuthModal({ open, onOpenChange }: AuthModalProps): React.JSX.Element {
  const router = useRouter();
  const [view, setView] = useState<AuthView>('login');
  /** Cargando: la X del `Dialog` se apaga con él (ver cabecera). */
  const [busy, setBusy] = useState(false);
  /**
   * Alta pendiente que llegó **por la URL**. Se pasa al flujo como estado
   * inicial y se limpia al cerrar, así que la próxima apertura arranca limpio
   * aunque el usuario ya haya completado (o cancelado) el alta.
   */
  const [pendingFromUrl, setPendingFromUrl] = useState<OAuthPendingPublic | null>(null);

  /** Fallback redirect (§5.6 paso 8): llega con `?oauth=pending` y abre solo. */
  useEffect(() => {
    if (!tieneMarcadorOAuthPending(window.location.search)) return;

    // Si el modal se desmonta antes de que vuelva la Server Action, no se
    // toca estado ni router: sin esto, React avisa en desmontaje rápido.
    let cancelado = false;
    void (async (): Promise<void> => {
      const pending = await getOAuthPending();
      if (cancelado) return;
      router.replace(`${window.location.pathname}${limpiarMarcadorOAuthPending(window.location.search)}`);
      // Sin pendiente válido no hay nada que completar: no se abre el modal.
      if (pending === null) return;
      // La vista va con el perfil: no es una entrada más, es el alta del paso
      // que falta (el `RegisterStepper` abre en `primerPasoPendiente`).
      setPendingFromUrl(pending);
      setView('register');
      onOpenChange(true);
    })();
    return () => {
      cancelado = true;
    };
  }, [onOpenChange, router]);

/**
   * Cerrar limpia el estado compartido. Los dos resets son por la misma razón:
   *
 * - `busy`: el cierre **de éxito** llega con `busy` en `true` (el OAuth
 *   terminó, no terminó el modal). Sin el reset, la siguiente apertura arrancaba
 *   con la X apagada y todos los controles deshabilitados: un modal trabado.
 * - `view`: se vuelve a `login` acá y no en el `onOpenChange(true)` del
 *   `Dialog`, porque esa vía sólo la usa el propio `Dialog` — el botón del
 *   header abre el modal calling `onOpenChange(true)` directo, y sin este reset
 *   reabrir después de cerrar en el alta volvía a abrir en el alta (con el
 *   formulario vacío).
 */
const close = useCallback((): void => {
    setBusy(false);
    setView('login');
    setPendingFromUrl(null);
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          // Se resetea al ABRIR, nunca en un efecto: cada arranque vuelve a
          // `login` con el formulario limpio.
          setView('login');
          onOpenChange(true);
        } else if (!busy) {
          // Escape y click en el fondo llegan por acá: con un popup en vuelo el
          // modal no se cierra (mismo criterio que la X deshabilitada).
          close();
        }
      }}
      titleId="auth-title"
      title={VIEW_TITLE[view]}
      hideTitle
      closeDisabled={busy}
    >
      {open ? (
        <AuthFlow
          view={view}
          onView={setView}
          busy={busy}
          setBusy={setBusy}
          initialProfile={pendingFromUrl}
          onClose={close}
        />
      ) : null}
    </Dialog>
  );
}