import { handlers } from '@/lib/auth';

export const { GET, POST } = handlers;
// CRÍTICO: evita cache de sesión en Next 16.
export const dynamic = 'force-dynamic';
