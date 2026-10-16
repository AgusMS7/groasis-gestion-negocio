'use client';

/**
 * Groasis — Resumen del paso "Tu cuenta" cuando el alta viene de OAuth.
 *
 * Es el nodo que el paso **completado** del stepper pinta en el slot de valor
 * (`.step-value`): el logo a color del proveedor (los mismos del port, asset
 * `632-social-icons`, que ya viven en `ui/social-icons`) adelante y el email
 * que trajo el proveedor. El logo no es decoración: es lo que le dice al
 * usuario "esta cuenta viene de Google/Facebook, no la escribiste acá"
 * (decisión del usuario 2026-10-10, `drafts.md` §10).
 *
 * Sin email el resumen cae al nombre del proveedor: un slot con sólo el ícono
 * no dice nada (y es el caso real de un Facebook sin email).
 */

import { FacebookIcon, GoogleIcon } from '@/components/ui/icons';
import { OAUTH_PROVIDER_LABEL } from './oauth-copy';
import type { OAuthProviderId } from '@/lib/auth/oauth-pending';

interface ProviderAccountProps {
  provider: OAuthProviderId;
  email: string | null;
}

export function ProviderAccount({ provider, email }: ProviderAccountProps): React.JSX.Element {
  const Logo = provider === 'google' ? GoogleIcon : FacebookIcon;
  return (
    <span className="step-account">
      <Logo size={16} />
      <span>{email ?? `Cuenta de ${OAUTH_PROVIDER_LABEL[provider]}`}</span>
    </span>
  );
}