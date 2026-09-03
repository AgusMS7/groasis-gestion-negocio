import { redirect } from 'next/navigation';
import { signOut } from '@/lib/auth';
import { auth } from '@/lib/auth';

export default async function DashboardPage() {
  const session = await auth();
  // El proxy ya protege, pero es buena práctica el guard en el server component.
  if (!session?.user) {
    redirect('/login');
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-gray-600">
        Hola, {session.user.name ?? session.user.email} — sesión iniciada (id: {session.user.id}).
      </p>

      <form
        action={async () => {
          'use server';
          await signOut({ redirectTo: '/login' });
        }}
        className="mt-6"
      >
        <button type="submit" className="rounded-md border px-4 py-2">
          Cerrar sesión
        </button>
      </form>

      <p className="mt-8 text-sm text-gray-400">
        Zona protegida. Próximos pasos: resolución de tenant + RLS.
      </p>
    </main>
  );
}
