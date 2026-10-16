'use client';

/**
 * Groasis — Contenido del modal de auth (login / alta / recuperación).
 *
 * Se monta **sólo con el modal abierto**: cada apertura arranca en `login`
 * limpio, sin efectos de reseteo (el `done` del padre se setea en handlers,
 * nunca en efectos).
 *
 * **Orden de cada vista:** credenciales → acción principal → (en login)
 * divider + OAuth → enlace a registro. Es el orden que siguen los formularios
 * de acceso, y pone el camino más corto arriba.
 *
 * **Login y recuperación: una pantalla, sin stepper** (decisión del usuario
 * 2026-10-05). El indicador anterior anunciaba "Paso 1 de 3" para un recorrido
 * de una sola pantalla, y contaba "Listo" como si fuera un paso — una
 * confirmación no es un paso.
 *
 * **Registro: un recorrido de 3 pasos** (decisión del usuario 2026-10-07), con
 * el stepper vertical del port (asset 698). Lo que el producto le suma al 698:
 * el paso **terminado muestra el valor que se puso** (`.step-value`). Sin eso,
 * colapsar el paso esconde lo que el usuario ya hizo.
 *
 * El stepper vive en `auth/RegisterStepper.tsx`, no acá: es controlado y
 * acepta pasos que ya vienen resueltos, para que el mismo componente sirva
 * también al alta por OAuth, que sólo pide lo que el proveedor no trae
 * (architecture.md §5.6). Acá quedan las **vistas** y el estado que comparten:
 * el email y la contraseña son de login y de alta a la vez, así que viven acá
 * arriba y el stepper los recibe por props.
 *
 * **El alta por OAuth no es otra vista**: es la misma vista de registro con
 * `completed`/`locked` (`oauth-steps.tsx`). Los tres caminos del modal —
 * credenciales, alta por email y OAuth — salen de acá; cada uno vive en su
 * hook, y este componente sólo compone y decide a qué vista se va.
 */

import { useCallback, useState } from 'react';

import { ForgotView } from './ForgotView';
import { LoginView } from './LoginView';
import { type RegisterValues } from './register-model';
import { RegisterStepper } from './RegisterStepper';
import { pasosBloqueados, pasosCompletados, primerPasoPendiente } from './oauth-steps';
import { useOAuthPopup } from './use-oauth-popup';
import { usePasswordAuth } from './use-password-auth';
import type { OAuthPendingPublic } from '@/lib/auth/oauth-pending';
import { esEmailTentativo } from '@/lib/utils';
import type { GenderValue } from '@/lib/validators/auth';

/** Vistas del modal: tareas distintas, no pasos de una sola tarea.
 *  `register` SÍ es un recorrido, y por eso es la única con indicador. */
export type AuthView = 'login' | 'register' | 'forgot';

/** Nombre accesible de cada vista. El que se ve está oculto (`hideTitle`). */
export const VIEW_TITLE: Record<AuthView, string> = {
  login: 'Entrar a Groasis',
  register: 'Crear tu cuenta en Groasis',
  forgot: 'Recuperar tu contraseña',
};

export interface AuthFlowProps {
  view: AuthView;
  onView: (view: AuthView) => void;
  /** Cargando: el estado vive en el padre porque la X del Dialog también lo usa. */
  busy: boolean;
  setBusy: (busy: boolean) => void;
  /**
   * Alta pendiente que llegó **por la URL** (`?oauth=pending`, fallback del
   * popup): es el estado inicial de este montaje. El que llega por `postMessage`
   * lo setea el flujo de acá, así que no hay dos copias del mismo dato:
   * `initialProfile` se lee una vez, al montar.
   */
  initialProfile: OAuthPendingPublic | null;
  onClose: () => void;
}

export function AuthFlow({
  view,
  onView,
  busy,
  setBusy,
  initialProfile,
  onClose,
}: AuthFlowProps): React.JSX.Element {
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState(initialProfile?.email ?? '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [surname, setSurname] = useState(initialProfile?.surname ?? '');
  const [age, setAge] = useState(initialProfile?.age !== undefined ? String(initialProfile.age) : '');
  const [gender, setGender] = useState<GenderValue | undefined>(initialProfile?.gender);
  /** Paso activo del registro. Los datos viven acá arriba, no en los campos:
   *  al cambiar de paso el contenido se desmonta y no se pierde nada. */
  const [registerStep, setRegisterStep] = useState(() =>
    initialProfile === null ? 0 : primerPasoPendiente(initialProfile),
  );
  /** Perfil que trajo el proveedor, o `null` si el alta es por email. */
  const [profile, setProfile] = useState<OAuthPendingPublic | null>(initialProfile);

  /** Cambiar de vista limpia el error: el de una vista no puede quedar
   *  colgando en la siguiente. */
  const go = useCallback(
    (next: AuthView): void => {
      setError(null);
      onView(next);
    },
    [onView],
  );

  const { login, createAccount } = usePasswordAuth({
    email,
    password,
    name,
    surname,
    age,
    gender,
    setBusy,
    setError,
    onEmailTaken: () => setRegisterStep(0),
  });

  /* -------------------------------------------------------------------------
     OAuth de usuario nuevo (architecture.md §5.6). Los handlers son cortos:
     la máquina (popup, mensajes, rebote) vive en `useOAuthPopup`.
     ------------------------------------------------------------------------- */

  /** Hay perfil pendiente: se precompleta el alta y se abre en el paso que falte. */
  const onOAuthPending = useCallback(
    (pending: OAuthPendingPublic): void => {
      setProfile(pending);
      setError(null);
      setEmail(pending.email ?? '');
      setPassword('');
      setName(pending.name);
      setSurname(pending.surname);
      setAge(pending.age !== undefined ? String(pending.age) : '');
      setGender(pending.gender);
      setRegisterStep(primerPasoPendiente(pending));
      onView('register');
    },
    [onView],
  );

  /**
   * Fallo o cancelación: banda de error y de vuelta al login. Los cuatro
   * finales terminan en el mismo estado, así que ningún intento queda a medias
   * y la home sigue intacta (los filtros viven en la URL y no se tocan).
   */
  const onOAuthError = useCallback(
    (message: string): void => {
      setError(message);
      onView('login');
    },
    [onView],
  );

  const { provider: oauthProvider, start: startOAuth, completePending } = useOAuthPopup({
    busy,
    setBusy,
    onPending: onOAuthPending,
    onSuccess: onClose,
    onError: onOAuthError,
  });

  const emailValid = esEmailTentativo(email);
  const credentialsFilled = emailValid && password !== '';

  /**
   * Lo mismo para el login: `Enter` entra por la presentación implícita del
   * `<form>` (un solo submit, así que no hace falta interceptarlo como en el
   * alta). El botón queda deshabilitado mientras `busy` o falten credenciales,
   * y un submit no puede saltar esa guarda: se repite acá para que el teclado no
   * sea una puerta atrás a un estado que el mouse no tiene.
   */
  const submitLogin = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (busy || !credentialsFilled) return;
    void login();
  };

  /**
   * Los valores del alta viven acá, no en el stepper: el email y la contraseña
   * son **compartidos** con la vista de login (arriba), así que el estado no
   * puede estar duplicado dentro del componente de pasos.
   */
  const registerValues: RegisterValues = { email, password, name, surname, age, gender };
  /**
   * `in` y no `!== undefined`: un `Partial` permite mandar `undefined` a
   * propósito para **limpiar** un campo, y con la comparación ese valor se
   * perdería en silencio (el tipo lo permite, el runtime lo descartaría).
   */
  const patchRegister = (patch: Partial<RegisterValues>): void => {
    if ('email' in patch) setEmail(patch.email as string);
    if ('password' in patch) setPassword(patch.password as string);
    if ('name' in patch) setName(patch.name as string);
    if ('surname' in patch) setSurname(patch.surname as string);
    if ('age' in patch) setAge(patch.age as string);
    if ('gender' in patch) setGender(patch.gender);
  };

  /** Último paso del alta: por email, o el relanzamiento del OAuth. */
  const submitRegister = (): void => {
    if (profile !== null) {
      void completePending(profile.provider, { age, gender, surname, email: profile.email });
      return;
    }
    void createAccount();
  };

  return (
    <div className="dialog-content auth">
      {error !== null ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}

      {view === 'login' ? (
        <LoginView
          email={email}
          password={password}
          busy={busy}
          connecting={busy ? oauthProvider : null}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={submitLogin}
          onOAuth={startOAuth}
          onForgot={() => go('forgot')}
          onRegister={() => go('register')}
        />
      ) : null}

      {view === 'register' ? (
        <RegisterStepper
          values={registerValues}
          onChange={patchRegister}
          step={registerStep}
          onStepChange={setRegisterStep}
          onSubmit={submitRegister}
          busy={busy}
          completed={profile === null ? undefined : pasosCompletados(profile)}
          locked={profile === null ? undefined : pasosBloqueados(profile)}
          onExit={() => go('login')}
        />
      ) : null}

      {view === 'forgot' ? (
        <ForgotView
          email={email}
          onEmailChange={setEmail}
          onUnavailable={() =>
            // Corto a propósito: el error vive en la banda de la X (2 líneas
            // máx.) y un texto largo se recortaría a mitad de palabra.
            setError('La recuperación por correo todavía no está disponible.')
          }
          onBack={() => go('login')}
        />
      ) : null}
    </div>
  );
}