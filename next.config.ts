import type { NextConfig } from "next";

// Dev desde el teléfono en la LAN (HMR cross-origin): Next lo exige explícito,
// si no bloquea /_next/hmr con "Blocked cross-origin request". El origen se lee
// de ALLOWED_DEV_ORIGIN (definilo en tu `.env`, ver `.env.example`) en vez de
// quedar fijo a la IP de una red concreta; sin la variable no habilita ninguno.
const allowedDevOrigin = process.env.ALLOWED_DEV_ORIGIN;

const nextConfig: NextConfig = {
  ...(allowedDevOrigin ? { allowedDevOrigins: [allowedDevOrigin] } : {}),
};

export default nextConfig;
