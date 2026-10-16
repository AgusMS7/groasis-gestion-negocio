'use client';

/**
 * Groasis — Vista de login del modal (credenciales + OAuth).
 *
 * **Una pantalla, sin stepper** (decisión del usuario 2026-10-05): entrar es
 * una tarea de una sola pantalla, y un contador de pasos anunciaba un
 * recorrido que el usuario no estaba haciendo. El nombre accesible del modal
 * lo cambia el padre (`AuthModal`), que es el dueño del título del `Dialog`.
 *
 * Orden: credenciales → acción principal → divider + OAuth → enlace a registro.
 * Es el orden que siguen los formularios de acceso y pone el camino más corto
 * arriba.
 *
 * Los botones sociales llevan el logo a color del port y el fondo `soft`
 * teñido con su tono: el color de marca va en el logo, no en un bloque
 * saturado, para que el ámbar siga siendo lo único que pesa en la vista.
 *
 * Mientras hay un popup en vuelo el modal está en cargando: acá eso son el
 * `disabled` de los cuatro controles y el copy del botón del provider que se
 * está conectando (`useOAuthPopup`).
 */

import { FacebookIcon, GoogleIcon } from '@/components/ui/icons';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/button';
import { RippleButton } from '@/components/ui/Ripple';
import type { OAuthProviderId } from '@/lib/auth/oauth-pending';
import { esEmailTentativo } from '@/lib/utils';

import { oauthConnectingLabel, oauthContinueLabel } from './oauth-copy';

export interface LoginViewProps {
  email: string;
  password: string;
  busy: boolean;
  /** Proveedor del popup en vuelo: el que muestra el copy "Conectando con…". */
  connecting: OAuthProviderId | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  /** Submit del `<form>` de credenciales (el `Enter` llega por acá). */
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onOAuth: (provider: OAuthProviderId) => void;
  onForgot: () => void;
  onRegister: () => void;
}

export function LoginView({
  email,
  password,
  busy,
  connecting,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onOAuth,
  onForgot,
  onRegister,
}: LoginViewProps): React.JSX.Element {
  const emailValid = esEmailTentativo(email);
  const credentialsFilled = emailValid && password !== '';

  return (
    <>
      {/* Un `<form>` de verdad, como el del alta: el CTA es `type="submit"` y
          los campos son su contenido, así que `Enter` entra igual que el click.
          `noValidate` porque la validación es la del servidor (fuente única del
          mensaje). El enlace "Olvidé mi contraseña" queda dentro por **orden
          visual** y es `type="button"`: no dispara el submit. */}
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <TextField
          id="auth-email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
        />
        <TextField
          id="auth-password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
        />
        <RippleButton type="button" className="auth-link auth-link--end" onClick={onForgot}>
          Olvidé mi contraseña
        </RippleButton>
        {/* "Entrando…" sólo cuando el que está entrando es **este** botón.
            Durante el OAuth el modal también está en cargando, pero lo que se
            está esperando es al proveedor: decirlo acá sería una mentira, y
            encima el CTA ámbar es lo que más pesa de la vista. El progreso del
            popup lo dice su propio botón ("Conectando con Google…"). */}
        <Button
          type="submit"
          variant="contained"
          color="amber"
          size="large"
          className="auth-cta"
          disabled={busy || !credentialsFilled}
        >
          {busy && connecting === null ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      {/* El divisor separa "entrar con lo que ya tenés" de "entrar con una
          cuenta nueva": son dos decisiones distintas. El texto es sólo "o"
          porque los botones ya dicen "Continuar con…". */}
      <p className="auth-divider">
        <span>o</span>
      </p>

      <div className="auth-social">
        <Button
          variant="outlined"
          color="inherit"
          size="large"
          className="auth-social__btn"
          onClick={() => onOAuth('google')}
          disabled={busy}
        >
          <GoogleIcon />
          <span>
            {connecting === 'google'
              ? oauthConnectingLabel('google')
              : oauthContinueLabel('google')}
          </span>
        </Button>
        <Button
          variant="outlined"
          color="inherit"
          size="large"
          className="auth-social__btn"
          onClick={() => onOAuth('facebook')}
          disabled={busy}
        >
          <FacebookIcon />
          <span>
            {connecting === 'facebook' ? oauthConnectingLabel('facebook') : oauthContinueLabel('facebook')}
          </span>
        </Button>
      </div>

      <p className="auth-alt">
        ¿Primera vez?{' '}
        <RippleButton type="button" className="auth-link auth-link--inline" onClick={onRegister}>
          Creá tu cuenta
        </RippleButton>
      </p>
    </>
  );
}