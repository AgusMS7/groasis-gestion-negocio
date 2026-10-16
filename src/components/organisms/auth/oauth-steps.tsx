'use client';

/**
 * Groasis — Cómo se traduce un perfil pendiente de OAuth a los props del
 * stepper (architecture.md §5.6, paso 5).
 *
 * El alta por OAuth **no es otra vista**: es la misma vista de registro con
 * algunos pasos ya resueltos (`completed`) y algunos campos que se muestran
 * pero no se editan (`locked`).
 *
 * - **Paso 1 · Tu cuenta**: siempre resuelto, con el logo del proveedor y el
 *   email que trajo. El password no se pide: en OAuth no se elige.
 * - **Paso 2 · Tu nombre**: se completa **sólo si el apellido vino**. Los dos
 *   proveedores lo traen vacío con frecuencia (Google `defaultProfile` descarta
 *   `family_name`, Facebook no lo pide) y `User.surname` es `NOT NULL`: si se
 *   completara el paso en bloqueado sin apellido, la cuenta no podría crearse
 *   — es exactamente el bug que §5.6 arregla. Si vino vacío, el paso se pide
 *   con el nombre ya puesto y bloqueado (`drafts.md` §10).
 * - **Paso 3 · Sobre vos**: siempre se pide (edad + género). Ningún proveedor
 *   los entrega.
 *
 * Por eso `primerPasoPendiente` es 2 en el caso normal y 1 cuando faltó el
 * apellido: es el mismo cálculo de `firstPendingStep`.
 */

import { ProviderAccount } from './ProviderAccount';
import { firstPendingStep, type LockedField } from './register-model';
import type { OAuthPendingPublic } from '@/lib/auth/oauth-pending';

/** Pasos que ya vienen resueltos y no se piden. La clave es el índice. */
export function pasosCompletados(profile: OAuthPendingPublic): Partial<Record<number, React.ReactNode>> {
  const pasos: Partial<Record<number, React.ReactNode>> = {
    0: <ProviderAccount provider={profile.provider} email={profile.email} />,
  };
  if (profile.surname.trim() !== '') {
    pasos[1] = `${profile.name} ${profile.surname}`.trim();
  }
  return pasos;
}

/** Campos que se muestran pero no se editan: los trajo el proveedor. */
export function pasosBloqueados(profile: OAuthPendingPublic): Partial<Record<LockedField, boolean>> {
  return { name: true, ...(profile.surname.trim() !== '' ? { surname: true } : {}) };
}

/** El primer paso que hay que pedir: el que no vino resuelto. */
export function primerPasoPendiente(profile: OAuthPendingPublic): number {
  return firstPendingStep(pasosCompletados(profile));
}