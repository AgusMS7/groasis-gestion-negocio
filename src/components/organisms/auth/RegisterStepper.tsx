'use client';

/**
 * Groasis — Stepper del alta de cuenta (extraído de `AuthModal.tsx`).
 *
 * Stepper vertical del port (asset 698). El contenido de cada paso cuelga de
 * SU rótulo y se pliega (`Collapse`), que es el orden del asset: label 0 →
 * contenido 0 → conector → label 1 → … `role="tablist"` del port FUERA: esto
 * no son tabs (nada es activable con flechas ni con Enter); la posición la
 * dice `aria-current`.
 *
 * **Controlado a propósito.** El padre tiene los valores, no el componente:
 * en el modal de auth el email y la contraseña son **compartidos** con la
 * vista de login, así que el estado vive arriba y el stepper sólo pinta y
 * navega. Eso además lo hace reutilizable para el alta de OAuth, donde los
 * pasos que el proveedor ya trajo entran por `completed` y los que no, se
 * piden.
 *
 * **El gesto es el del asset** (`Collapse` en `ui/Collapse.tsx`): el contenido
 * cuelga de su rótulo y se despliega midiendo su alto, con la duración
 * automática de MUI.
 *
 * Pie del paso en `StepActions.tsx`, icono en `StepIcon.tsx`, tipos y
 * constantes en `register-model.ts` (regla 1.4.3).
 *
 * **Pie del paso:** secundario a la izquierda, CTA a la derecha ocupando el
 * resto. Los dos en `medium`, que es el tamaño de los controles del 698
 * (`makeButton` del port no pasa `size`). Ojo: 36px es el valor del port y
 * queda por debajo del objetivo táctil de 44px que recomiendan las guías — es
 * la decisión del asset, no una recomendación propia.
 */

import { Fragment, useEffect, useRef } from 'react';
import { Collapse } from '@/components/ui/Collapse';
import { Radio } from '@/components/ui/Radio';
import { TextField } from '@/components/ui/TextField';
import { cn, esEmailTentativo } from '@/lib/utils';

import { StepActions } from './StepActions';
import { StepIcon } from './StepIcon';
import {
  GENDER_OPTIONS,
  LAST_REGISTER_STEP,
  REGISTER_STEPS,
  sanitizeAgeInput,
  type RegisterStepperProps,
} from './register-model';

export function RegisterStepper({
  values,
  onChange,
  step,
  onStepChange,
  onSubmit,
  busy,
  completed,
  locked,
  onExit,
  submitLabel = 'Crear cuenta',
  idPrefix = 'auth',
}: RegisterStepperProps): React.JSX.Element {
  const { email, password, name, surname, age, gender } = values;

  const emailRef = useRef<HTMLInputElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const ageRef = useRef<HTMLInputElement | null>(null);

  /**
   * Foco al primer campo del paso.
   *
   * No es un detalle: al apretar "Continuar" el botón que tenía el foco deja de
   * ser visible (su paso se pliega) y el foco se pierde — el teclado queda sin
   * contexto justo en el momento en que aparece un campo nuevo. Con `Enter`
   * (submit) pasa lo mismo.
   *
   * El foco se mueve en un efecto y no en el handler porque el pliegue del paso
   * anterior —y su `setTimeout`— corren después del clic.
   */
  useEffect(() => {
    const field = [emailRef, nameRef, ageRef][step]?.current;
    field?.focus();
  }, [step]);

  const emailValid = esEmailTentativo(email);
  // El login no exige mínimo (el `authorize` sólo compara el hash), pero el
  // REGISTRO sí: `registerSchema` pide 8. Por eso el gate del paso 1 usa 8, no
  // "distinto de vacío".
  const passwordOk = password.length >= 8;
  const ageNumber = Number(age);
  const ageOk = age.trim() !== '' && Number.isInteger(ageNumber) && ageNumber >= 0 && ageNumber <= 120;

  /** ¿Se puede seguir desde este paso? El CTA depende de esto, no al revés. */
  const stepValid = [
    emailValid && passwordOk,
    name.trim() !== '' && surname.trim() !== '',
    ageOk && gender !== undefined,
  ];

  /**
   * ¿Este paso se pide? `completed` lo trae ya resuelto: no tiene campos, se
   * muestra con su valor y no bloquea el avance.
   */
  const isCompleted = (i: number): boolean => completed?.[i] !== undefined;
  const isValid = (i: number): boolean => isCompleted(i) || stepValid[i];

  /**
   * Resumen del paso terminado: es lo que lo distingue de una lista de pasos.
   * Si vino resuelto, muestra lo que trajo el proveedor.
   */
  const stepSummary = (i: number): React.ReactNode => {
    const prefilled = completed?.[i];
    if (prefilled !== undefined) return prefilled;
    if (i === 0) return email.trim();
    if (i === 1) return `${name.trim()} ${surname.trim()}`.trim();
    const genderLabel = GENDER_OPTIONS.find((o) => o.value === gender)?.label ?? '';
    return [age.trim(), genderLabel].filter((s) => s !== '').join(' · ');
  };

  /** Avanza de paso, o crea la cuenta si ya estás en el último. */
  const advance = (): void => {
    if (busy || !isValid(step)) return;
    if (step < LAST_REGISTER_STEP) {
      onStepChange(step + 1);
      return;
    }
    onSubmit();
  };

  /**
   * Un `<form>` de verdad: el CTA es `type="submit"` y el contenido del paso es
   * su hijo, así que `Enter` en cualquier campo avanza o crea la cuenta.
   */
  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    advance();
  };

  /**
   * `Enter` hay que atenderlo a mano: los tres pasos están en el DOM (el pliegue
   * del port es `display: none`, no unmount), así que el form tiene **tres**
   * botones submit y el "por defecto" del navegador es el del paso 1. Con la
   * presentación implícita, `Enter` en el paso 3 dispararía el paso 1 — que
   * además está plegado. Se intercepta y se avanza el paso activo.
   */
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>): void => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    advance();
  };

  /** Atrás: en el paso 1 lo que hay atrás es el login, no un paso. */
  const back = (): void => {
    if (step === 0 && onExit !== undefined) {
      onExit();
      return;
    }
    onStepChange(Math.max(0, step - 1));
  };

  /**
   * "Atrás" se apaga solo: no hay a dónde volver cuando **ningún** paso
   * anterior se pide (o sea, cuando todos vienen resueltos del proveedor). No
   * es una regla aparte: sale de si hay algo editable antes.
   *
   * El paso 1 es el único caso aparte: ahí el botón no es "Atrás" sino "Ya
   * tengo cuenta" (el login, que es lo que hay atrás), así que lo que decide
   * es si el modal puede salir.
   *
   * Sin esto, volver desde un alta por OAuth con los pasos 1–2 ya resueltos
   * dejaba el stepper **sin ningún paso abierto** (todos completados, ninguno
   * activo): sin campos, sin CTA y sin salida. Se verificó en navegador.
   */
  const hayEditableAtras = REGISTER_STEPS.some((_, i) => i < step && !isCompleted(i));
  const backDisabled = step === 0 ? onExit === undefined : !hayEditableAtras;

  /** ¿El campo se pinta? Un paso completado no muestra nada que llenar. */
  const show = (i: number): boolean => !isCompleted(i);

  return (
    <form className="auth-steps" onSubmit={submit} onKeyDown={onKeyDown} noValidate>
      <ol className="stepper stepper--vertical" aria-label="Alta de cuenta">
        {REGISTER_STEPS.map((registerStep, i) => {
          const completedStep = i < step || isCompleted(i);
          const active = i === step && !isCompleted(i);
          return (
            <Fragment key={registerStep.label}>
              {i > 0 ? (
                /* El hilo entre rótulos: mismo `x` que el riel del contenido,
                   así que los pasos se leen como una sola línea. */
                <span className="step-connector" aria-hidden="true">
                  <span className="step-connector__line" />
                </span>
              ) : null}
              <li className="step" aria-current={active ? 'step' : undefined}>
                <span className="step-label">
                  <span className="step-label__icon">
                    <StepIcon index={i} active={active} completed={completedStep} />
                  </span>
                  <span className="step-label__body">
                    <span
                      className={cn(
                        'step-label__text',
                        (active || completedStep) && 'step-label__text--active',
                      )}
                    >
                      {registerStep.label}
                    </span>
                    {completedStep ? <span className="step-value">{stepSummary(i)}</span> : null}
                  </span>
                </span>
              </li>

              <Collapse open={active}>
                <div className="step-content">
                  {i === 0 && show(i) ? (
                    <>
                      <TextField
                        id={`${idPrefix}-email`}
                        label="Correo electrónico"
                        type="email"
                        autoComplete="email"
                        inputRef={emailRef}
                        readOnly={locked?.email === true}
                        value={email}
                        onChange={(e) => onChange({ email: e.target.value })}
                      />
                      <TextField
                        id={`${idPrefix}-password`}
                        label="Elegí una contraseña"
                        type="password"
                        autoComplete="new-password"
                        helperText="8 caracteres o más."
                        readOnly={locked?.password === true}
                        value={password}
                        onChange={(e) => onChange({ password: e.target.value })}
                      />
                    </>
                  ) : null}

                  {i === 1 && show(i) ? (
                    <>
                      <TextField
                        id={`${idPrefix}-name`}
                        label="Nombre"
                        autoComplete="given-name"
                        inputRef={nameRef}
                        readOnly={locked?.name === true}
                        value={name}
                        onChange={(e) => onChange({ name: e.target.value })}
                      />
                      <TextField
                        id={`${idPrefix}-surname`}
                        label="Apellido"
                        autoComplete="family-name"
                        readOnly={locked?.surname === true}
                        value={surname}
                        onChange={(e) => onChange({ surname: e.target.value })}
                      />
                    </>
                  ) : null}

                  {i === 2 && show(i) ? (
                    <>
                      <TextField
                        id={`${idPrefix}-age`}
                        label="Edad"
                        type="number"
                        autoComplete="off"
                        inputMode="numeric"
                        min={0}
                        inputRef={ageRef}
                        readOnly={locked?.age === true}
                        value={age}
                        onChange={(e) => onChange({ age: sanitizeAgeInput(e.target.value) })}
                      />
                      {/* Radios del port (404) con etiqueta (405) y el
                          `fieldset`/`legend` del `FormControl`: el nombre del
                          grupo y la navegación con flechas los da la
                          plataforma, cosa que el `ButtonGroup` anterior no
                          tenía. */}
                      <fieldset className="form-control auth-gender">
                        <legend className="form-label form-label--body2 form-label--margin-bottom-1">
                          Género
                        </legend>
                        <div className="form-group">
                          {GENDER_OPTIONS.map((option) => (
                            <Radio
                              key={option.value}
                              name={`${idPrefix}-gender`}
                              value={option.value}
                              label={option.label}
                              disabled={locked?.gender === true}
                              checked={gender === option.value}
                              onChange={() => onChange({ gender: option.value })}
                            />
                          ))}
                        </div>
                      </fieldset>
                    </>
                  ) : null}

                  <StepActions
                    backLabel={step === 0 ? 'Ya tengo cuenta' : 'Atrás'}
                    backDisabled={backDisabled}
                    onBack={back}
                    submitLabel={
                      busy ? 'Creando…' : i === LAST_REGISTER_STEP ? submitLabel : 'Continuar'
                    }
                    submitDisabled={busy || !isValid(i)}
                  />
                </div>
              </Collapse>
            </Fragment>
          );
        })}
      </ol>
    </form>
  );
}
