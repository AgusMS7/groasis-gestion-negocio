/**
 * Groasis — Modelo del stepper del alta (tipos, constantes y paso pendiente).
 *
 * Extraído de `RegisterStepper.tsx` (regla 1.4.3: el organismo no puede pasar
 * las 300 líneas). Acá no hay JSX ni estado: solo la forma de los datos y el
 * cálculo de "por dónde se abre" cuando el proveedor ya trajo parte del alta.
 * Lo comparten `RegisterStepper` (pinta) y `oauth-steps` (decide qué pasos
 * bloquear para OAuth).
 */

import type { ReactNode } from 'react';

import type { GenderValue } from '@/lib/validators/auth';

/** Los rótulos de los tres pasos del alta. */
export const REGISTER_STEPS: readonly { label: string }[] = [
  { label: 'Tu cuenta' },
  { label: 'Tu nombre' },
  { label: 'Sobre vos' },
];

export const LAST_REGISTER_STEP = REGISTER_STEPS.length - 1;

/** Las 4 opciones del enum `Gender`, en el orden de `GENDERS`. */
export const GENDER_OPTIONS: { value: GenderValue; label: string }[] = [
  { value: 'MALE', label: 'Masculino' },
  { value: 'FEMALE', label: 'Femenino' },
  { value: 'NON_BINARY', label: 'No binario' },
  { value: 'UNDEFINED', label: 'Sin especificar' },
];

/** Campo que puede venir ya resuelto (proveedor OAuth) y no se edita. */
export type LockedField = 'email' | 'password' | 'name' | 'surname' | 'age' | 'gender';

/** Los valores del alta. El padre es el dueño. */
export interface RegisterValues {
  email: string;
  password: string;
  name: string;
  surname: string;
  age: string;
  gender: GenderValue | undefined;
}

export interface RegisterStepperProps {
  values: RegisterValues;
  onChange: (patch: Partial<RegisterValues>) => void;
  /** Paso activo (controlado: el padre abre donde corresponde). */
  step: number;
  onStepChange: (step: number) => void;
  /** Se dispara en el último paso, con el paso ya válido. */
  onSubmit: () => void;
  busy: boolean;
  /**
   * Pasos que ya vienen resueltos y **no se piden**: se muestran completados
   * con su valor y no renderizan campos. La clave es el índice del paso.
   * Con alta por email no se pasa ninguno (los tres se piden).
   */
  completed?: Partial<Record<number, ReactNode>>;
  /**
   * Campos que se muestran pero no se editan — el dato llegó del proveedor.
   * Distinto de `completed`: acá el paso **se sigue pidiendo**, solo que con
   * lo importante ya escrito (el caso "viene el nombre pero no el apellido":
   * el nombre se ve, el apellido se escribe).
   */
  locked?: Partial<Record<LockedField, boolean>>;
  /** "Atrás" en el primer paso: en el modal, volver al login. */
  onExit?: () => void;
  /** Texto del CTA en el último paso. */
  submitLabel?: string;
  /** Prefijo de los ids de los campos. */
  idPrefix?: string;
}

/**
 * El primer paso que hay que pedir: el que no viene en `completed`. Es donde
 * el padre tiene que abrir el stepper cuando el alta viene del proveedor.
 */
export function firstPendingStep(completed?: Partial<Record<number, ReactNode>>): number {
  const i = REGISTER_STEPS.findIndex((_, index) => completed?.[index] === undefined);
  return i === -1 ? 0 : i;
}

/**
 * Sanea lo tipeado en el campo edad: el `-` no entra ni tipeado ni pegado
 * (`-5` → `5`). Zod ya rechaza negativos y el CTA se bloquea, pero eso solo
 * se nota en el botón; acá el carácter directamente no llega al estado.
 */
export function sanitizeAgeInput(value: string): string {
  return value.replace(/-/g, '');
}
