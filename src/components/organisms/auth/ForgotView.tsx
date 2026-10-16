'use client';

/**
 * Groasis — Vista de recuperación de contraseña del modal.
 *
 * **Diseñada, no implementada** (decisión del usuario 2026-10-05): no hay
 * proveedor de email instalado ni acción `forgotPassword`, así que el envío no
 * se puede hacer todavía. El aviso es explícito en vez de fingir que salió un
 * correo —y vive en la banda de error del modal, que no agranda el layout.
 *
 * Comparte el email con el login (está en el estado del padre): es la misma
 * acción de siempre, no un formulario aparte.
 */

import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/button';
import { esEmailTentativo } from '@/lib/utils';

export interface ForgotViewProps {
  email: string;
  onEmailChange: (value: string) => void;
  onUnavailable: () => void;
  onBack: () => void;
}

export function ForgotView({
  email,
  onEmailChange,
  onUnavailable,
  onBack,
}: ForgotViewProps): React.JSX.Element {
  const emailValid = esEmailTentativo(email);

  return (
    <>
      <p className="auth-note">
        Escribí tu correo y te enviamos un link para elegir una contraseña nueva.
      </p>
      <TextField
        id="auth-email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
      />
      <Button
        variant="contained"
        color="amber"
        size="large"
        className="auth-cta"
        disabled={!emailValid}
        onClick={onUnavailable}
      >
        Enviar link
      </Button>
      <Button variant="text" color="primary" size="medium" className="auth-back" onClick={onBack}>
        Volver
      </Button>
    </>
  );
}