'use client';

/**
 * Groasis — Alta y acceso por email + contraseña (sin OAuth).
 *
 * Vive aparte del componente porque es la otra mitad del modal y no su forma:
 * `AuthFlow` compone vistas, esto compone los dos caminos de la
 * `Credentials` de Auth.js. Los dos comparten los mismos valores (por eso
 * recibe `RegisterValues`), y los dos terminan con `signIn('credentials')`.
 *
 * El comentario largo del camino de login va acá porque explica **por qué** hay
 * dos intentos: no es redundancia, es una trampa medida de
 * `next-auth@5.0.0-beta.32`.
 */

import { signIn } from 'next-auth/react';

import { register } from '@/lib/auth/actions';
import type { GenderValue } from '@/lib/validators/auth';

import { leerSesion } from './session';

export interface UsePasswordAuthOptions {
  email: string;
  password: string;
  name: string;
  surname: string;
  age: string;
  gender: GenderValue | undefined;
  setBusy: (busy: boolean) => void;
  setError: (error: string | null) => void;
  /** El email repetido vive en el paso 1: hay que poder volver ahí. */
  onEmailTaken: () => void;
}

export interface PasswordAuthApi {
  /** Login por credenciales. */
  login: () => Promise<void>;
  /** Alta por email: crea el usuario y entra con la contraseña recién definida. */
  createAccount: () => Promise<void>;
}

/** A dónde vuelve el usuario después de entrar: la home con sus filtros. */
function currentPath(): string {
  const here = window.location.pathname + window.location.search;
  return here === '' ? '/' : here;
}

export function usePasswordAuth({
  email,
  password,
  name,
  surname,
  age,
  gender,
  setBusy,
  setError,
  onEmailTaken,
}: UsePasswordAuthOptions): PasswordAuthApi {
  /**
   * Login por email + contraseña, en dos caminos a propósito.
   *
   * `next-auth@5.0.0-beta.32` con `redirect: false` no manda `redirect` en el body: lo
   * desestructura y activa la cabecera `X-Auth-Return-Redirect: 1`, que hace que el server
   * responda JSON en vez de redirigir. Ese path falla de **dos** formas, ambas medidas:
   *
   *  1. `200` **sin `Set-Cookie`** → login "exitoso" sin sesión.
   *  2. Con la sesión ya creada, evalúa `new URL(data.url)` sobre un `data.url` `null` y
   *     **lanza `TypeError`**: el login había funcionado y el `catch` lo mostraba como
   *     "No se pudo entrar".
   *
   * Y con redirect (sin `redirect: false`) el login **fallido navega** a la página de
   * error de Auth.js — `/api/auth/error`, en inglés y sin modal —, que es peor: el usuario
   * pierde el formulario y no tiene cómo volver.
   *
   * Por eso: primero se intenta en modo modal (los errores se muestran acá, sin perder
   * nada), y si la sesión **de verdad** quedó —sea porque `ok`, sea porque `signIn` tiró
   * después de crearla— se repite el login por el path del redirect, que es el único que
   * escribe la cookie siempre (`302` + `Set-Cookie`, verificado en crudo). Los tres casos
   * quedan cubiertos y **el fallo nunca saca del modal**.
   */
  const login = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    const destino = currentPath();
    try {
      const res = await signIn('credentials', { redirect: false, email: email.trim(), password }).catch(() => null);
      // Ojo: `res.ok` es el **status HTTP**, y el server responde `200` también cuando
      // el login falla — en ese caso el error viaja en el body y `res.url` queda `null`
      // (`signIn` lo arma así). El discriminante real es `res.error`.
      const ok = res !== null && res.ok && res.error === undefined;
      const haySesion = ok || (await leerSesion());
      if (haySesion) {
        // Camino garantizado: este es el que deja la cookie.
        await signIn('credentials', { email: email.trim(), password, redirectTo: destino });
        return;
      }
      // No se distingue "no existe" de "clave mal" (`authorize` devuelve null en ambos).
      setError('Email o contraseña incorrectos.');
    } catch {
      setError('No se pudo entrar. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const createAccount = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const parsedAge = Number(age);
      const res = await register({
        email: email.trim(),
        password,
        passwordConfirm: password,
        name: name.trim(),
        surname: surname.trim(),
        // Si no es entero válido se manda 0 y el schema del servidor
        // devuelve el mensaje (fuente única de verdad de la validación).
        age: Number.isInteger(parsedAge) ? Math.min(Math.max(parsedAge, 0), 120) : 0,
        gender: gender ?? 'UNDEFINED',
      });
      if (!res.ok) {
        setError(res.error);
        // Al primer paso: el único rechazo que el cliente NO puede anticipar es
        // el correo repetido ("Ya existe una cuenta con ese email"), que vive
        // en el paso 1. Dejar el error en el paso 3 lo volvería inaccionable.
        onEmailTaken();
        return;
      }
      // Mismo camino que el login: redirect, no `redirect: false` (ver arriba).
      // Se entra con la contraseña que acaba de definirse.
      await signIn('credentials', {
        email: email.trim(),
        password,
        redirectTo: currentPath(),
      });
    } catch {
      setError('No se pudo crear la cuenta. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return { login, createAccount };
}