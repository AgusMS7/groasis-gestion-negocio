'use client';

import { Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams, useRouter } from 'next/navigation';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';

  async function handleCredentials(formData: FormData) {
    const email = String(formData.get('email') ?? '');
    const password = String(formData.get('password') ?? '');
    const res = await signIn('credentials', { email, password, redirect: false });
    if (res?.ok) {
      router.push(callbackUrl);
      router.refresh();
    } else {
      alert('Credenciales inválidas.');
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border p-6">
      <h1 className="text-xl font-semibold text-center">Iniciar sesión</h1>

      <form action={handleCredentials} className="flex flex-col gap-3">
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className="rounded-md border px-3 py-2"
        />
        <input
          name="password"
          type="password"
          required
          placeholder="Contraseña"
          className="rounded-md border px-3 py-2"
        />
        <button type="submit" className="rounded-md bg-black px-3 py-2 text-white">
          Entrar
        </button>
      </form>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl })}
          className="rounded-md border px-3 py-2"
        >
          Continuar con Google
        </button>
        <button
          type="button"
          onClick={() => signIn('facebook', { callbackUrl })}
          className="rounded-md border px-3 py-2"
        >
          Continuar con Facebook
        </button>
      </div>

      <p className="text-sm text-center">
        ¿No tenés cuenta?{' '}
        <a href="/register" className="underline">
          Registrate
        </a>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
