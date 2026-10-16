import { z } from 'zod';

/**
 * Esquemas de validación Zod del dominio de autenticación (registro).
 *
 * Reemplaza la validación manual de `src/lib/auth/actions.ts` y es la única
 * forma de validar el input de registro en la capa de aplicación (nunca
 * confiar solo en la validación del cliente — estándar 5.1.2 de code-quality).
 */

/** Valores válidos del género (enum `Gender` de Prisma). */
export const GENDERS = ['MALE', 'FEMALE', 'NON_BINARY', 'UNDEFINED'] as const;

/**
 * Tipo del género. Derivado de `GENDERS` —la misma fuente que valida el schema—
 * para que el contrato de auth (las Actions de `lib/auth/actions.ts`) y la UI no
 * puedan desincronizarse del enum. Vive acá y no en un componente: lo consumen
 * las dos capas.
 */
export type GenderValue = (typeof GENDERS)[number];

/**
 * Schema de registro por email+password.
 *
 * - El email se normaliza (trim + minúsculas) al parsear.
 * - El género se valida contra los 4 valores de `GENDERS`.
 * - La edad es un entero entre 0 y 120.
 * - La contraseña debe tener al menos 8 caracteres y coincidir con su
 *   confirmación (refine a nivel de objeto).
 */
export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Email inválido.')
      .transform((v) => v.toLowerCase()),
    name: z.string().trim().min(1, 'Nombre y apellido son obligatorios.'),
    surname: z.string().trim().min(1, 'Nombre y apellido son obligatorios.'),
    gender: z
      .string()
      .refine((v) => (GENDERS as readonly string[]).includes(v), {
        message: 'Género inválido.',
      }),
    age: z
      .number()
      .int('Edad inválida.')
      .min(0, 'Edad inválida.')
      .max(120, 'Edad inválida.'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'Las contraseñas no coinciden.',
  });

/** Tipo de entrada del schema (antes de la normalización de parse). */
export type RegisterInput = z.input<typeof registerSchema>;

/** Tipo de salida del schema (tras normalizaciones como trim/lowercase). */
export type RegisterValidated = z.output<typeof registerSchema>;
