'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { register } from '@/lib/auth/actions';

const GENDERS = [
  { value: 'MALE', label: 'Masculino' },
  { value: 'FEMALE', label: 'Femenino' },
  { value: 'NON_BINARY', label: 'No binario' },
  { value: 'UNDEFINED', label: 'Prefiero no decirlo' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setPending(true);
    try {
      const result = await register({
        email: String(formData.get('email') ?? ''),
        name: String(formData.get('name') ?? ''),
        surname: String(formData.get('surname') ?? ''),
        gender: String(formData.get('gender') ?? ''),
        age: Number(formData.get('age') ?? 0),
        password: String(formData.get('password') ?? ''),
        passwordConfirm: String(formData.get('passwordConfirm') ?? ''),
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      // Registro OK → sesión por Credentials y a /dashboard.
      const res = await signIn('credentials', {
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
        redirect: false,
      });
      if (res?.ok) {
        router.push('/dashboard');
        router.refresh();
      } else {
        setError('Cuenta creada. Iniciá sesión con tus datos.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border p-6">
        <h1 className="text-xl font-semibold text-center">Crear cuenta</h1>

        <form action={handleSubmit} className="flex flex-col gap-3">
          <input name="name" required placeholder="Nombre" className="rounded-md border px-3 py-2" />
          <input name="surname" required placeholder="Apellido" className="rounded-md border px-3 py-2" />
          <div className="flex gap-3">
            <select name="gender" required className="flex-1 rounded-md border px-3 py-2">
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
            <input
              name="age"
              type="number"
              min={0}
              max={120}
              required
              placeholder="Edad"
              className="w-20 rounded-md border px-3 py-2"
            />
          </div>
          <input name="email" type="email" required placeholder="Email" className="rounded-md border px-3 py-2" />
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Contraseña (mín. 8 caracteres)"
            className="rounded-md border px-3 py-2"
          />
          <input
            name="passwordConfirm"
            type="password"
            required
            minLength={8}
            placeholder="Repetir contraseña"
            className="rounded-md border px-3 py-2"
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={pending} className="rounded-md bg-black px-3 py-2 text-white disabled:opacity-60">
            {pending ? 'Creando...' : 'Registrarme'}
          </button>
        </form>

        <p className="text-sm text-center">
          ¿Ya tenés cuenta?{' '}
          <a href="/login" className="underline">
            Iniciá sesión
          </a>
        </p>
      </div>
    </main>
  );
}
