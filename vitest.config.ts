import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // ESM + TypeScript nativos, sin jsdom (lógica de negocio / RLS).
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Evita que las advertencias de logs de Prisma enmascaren la salida.
    silent: false,
  },
  resolve: {
    alias: {
      // Replica la resolución de paths de tsconfig.json (`@/*` → `src/*`).
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});