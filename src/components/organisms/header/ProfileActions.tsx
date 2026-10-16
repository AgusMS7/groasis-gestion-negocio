'use client';

/**
 * Groasis — Acciones de perfil del header (extraído de `SiteHeader.tsx`).
 *
 * - Sin sesión → `Entrar / Crear cuenta` (abre `AuthModal`, Button del port:
 *   la única variación sobre la foto es el color —`white` → `primary` cuando
 *   la banda se vuelve sólida— y el estado sólido ya no necesita CSS: lo
 *   decide la prop).
 * - Con sesión → avatar + menú (`Mis reservas`/`Mi cuenta` deshabilitados
 *   hasta que existan sus rutas en M3/M5; `Dashboard` oculto hasta Fase 1
 *   con rol; `Cerrar sesión` funcional, conserva la URL).
 * El desplegable de perfil es un **Popover** del port (asset 714), no un
 * Menu. Comportamiento intacto: solo cambió el hogar.
 *
 * El modal no necesita saber nada del OAuth de usuario nuevo: se abre solo
 * cuando llega `?oauth=pending` (fallback del popup) desde adentro de
 * `AuthModal`. Ver la cabecera de `../auth/AuthModal.tsx`.
 */

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { CalendarDateIcon, LogoutIcon, UserRoundIcon } from '@/components/ui/icons';
import { Popover } from '@/components/ui/Popover';
import AuthModal from '../auth/AuthModal';

export interface HeaderSession {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface ProfileActionsProps {
  session: HeaderSession | null;
  /** La banda ya es sólida: el login pasa de `white` a `primary`. */
  solid: boolean;
}

export function ProfileActions({ session, solid }: ProfileActionsProps): React.JSX.Element {
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  /** El desplegable de perfil es un Popover del port (asset 714). */
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = session?.name?.trim() !== '' && session?.name != null ? session.name : (session?.email ?? 'Perfil');
  const initial = (displayName.trim()[0] ?? 'P').toUpperCase();
  /** Nombre para el encabezado: si no hay, el email ya ocupa su lugar. */
  const headerName = session?.name?.trim() !== '' && session?.name != null ? session.name : null;

  return (
    <>
      <div className="site-header__actions">
        {session === null ? (
          /* Button del port: la única variación sobre la foto es el color
             (`white` → `primary` cuando la banda se vuelve sólida). El
             estado sólido ya no necesita CSS: lo decide la prop. */
          <Button
            variant="outlined"
            color={solid ? 'primary' : 'white'}
            size="medium"
            className="site-header__login"
            onClick={() => setAuthOpen(true)}
          >
            Entrar / Crear cuenta
          </Button>
        ) : (
          /* El desplegable de perfil es un **Popover** del port (asset 714), no
             un Menu: el pedido fue usar el efecto y la viñeta del popover tal
             cual para mostrar las opciones. Anclado abajo y pegado al borde
             derecho del avatar (`side=bottom align=end`), que es la posición
             `top-*` del asset. */
          <Popover
            open={menuOpen}
            onOpenChange={setMenuOpen}
            triggerLabel={`Cuenta de ${displayName}`}
            trigger={<Avatar letter={initial} src={session.image} alt={displayName} size={32} />}
          >
            <ul className="popover-menu" role="menu" aria-label="Menú de cuenta">
              {/* Encabezado: confirma con qué cuenta estás (útil multi-cuenta).
                  `presentation`: informa, no se activa. */}
              <li role="presentation" className="popover-menu__header">
                <span className="popover-menu__name">{headerName ?? displayName}</span>
                {headerName !== null && session.email != null ? (
                  <span className="popover-menu__email">{session.email}</span>
                ) : null}
              </li>
              <li>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  aria-disabled="true"
                  disabled
                  onClick={() => undefined}
                >
                  <span className="menu-item__icon" aria-hidden="true">
                    <CalendarDateIcon />
                  </span>
                  <span>Mis reservas</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  aria-disabled="true"
                  disabled
                  onClick={() => undefined}
                >
                  <span className="menu-item__icon" aria-hidden="true">
                    <UserRoundIcon />
                  </span>
                  <span>Mi cuenta</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut({ callbackUrl: window.location.href }).then(() => router.refresh());
                  }}
                >
                  <span className="menu-item__icon" aria-hidden="true">
                    <LogoutIcon />
                  </span>
                  <span>Cerrar sesión</span>
                </button>
              </li>
            </ul>
          </Popover>
        )}
      </div>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
    </>
  );
}
