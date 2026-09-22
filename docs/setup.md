# GROASIS [OS] — Setup y variables de entorno

Guía para levantar el proyecto en local y entender la configuración de entorno.
Cubre: variables `.env`, roles de BD y RLS, autenticación Auth.js v5, comandos útiles y el stack.

---

## 1. Clonar e instalar

```bash
git clone https://github.com/AgusMS7/groasis-gestion-negocio.git
cd groasis-gestion-negocio
npm install
```

Se necesita **Node 24+** (el proyecto usa Next.js 16, que corre en el runtime Node 24; las Actions del CI usan `setup-node@v5` con Node 24).

---

## 2. Variables de entorno (`.env`)

Copiá el ejemplo y completá con los valores reales:

```bash
cp .env.example .env
```

Nunca commitees el `.env` real. La lista de variables y su función:

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | ✅ | **Rol de aplicación** con RLS activo. Conexión **pooled** (host con `-pooler`). La usa el runtime (Prisma Client, `db:check`). |
| `DATABASE_URL_UNPOOLED` | ✅ | **Rol admin** `neondb_owner` con permisos DDL. Conexión directa (sin pooler). La usa Prisma CLI (`prisma.config.ts`) para migraciones. |
| `NEON_BRANCH` | ✅ | Rama de Neon sobre la que se trabaja (`production` por defecto). |
| `AUTH_SECRET` | ✅ | Clave para cifrar JWT y cookies. Larga y aleatoria (`openssl rand -base64 32`). **Mismo valor en local y en GitHub/CI.** |
| `AUTH_TRUST_HOST` | ⚠️ | `true` en desarrollo (Auth.js confía en localhost). En producción se setea `AUTH_URL`. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | ⭕ | OAuth de Google (requiere claves reales + redirect URI en la consola de Google). |
| `AUTH_FACEBOOK_ID` / `AUTH_FACEBOOK_SECRET` | ⭕ | OAuth de Facebook (requiere claves reales + redirect URI en Meta). |
| `AUTH_RESEND_KEY` | ⭕ | Email transaccional (solo si se usa envío para recuperación de contraseña). |
| `NODE_ENV` | ⭕ | `development` en local. |

> **OAuth sin claves:** si no configurás `AUTH_GOOGLE_*` / `AUTH_FACEBOOK_*`, el login social no estará operativo, pero el login por **email+contraseña (Credentials)** sí funciona. Los botones de Google/Facebook en `/login` requieren esas claves para funcionar.

> **Sobre `DATABASE_URL` y RLS (crítico):** RLS solo se aplica si el rol de conexión **no** tiene `BYPASSRLS`. `neondb_owner` (y los roles de la API de Neon) tienen `BYPASSRLS` y **ignoran las políticas de aislamiento**. Por eso el runtime usa un rol de aplicación **sin** BYPASSRLS (se crea vía SQL con `NOBYPASSRLS`, p.ej. `app_user`). Usar la URL de `neondb_owner` en runtime rompería el aislamiento por tenant. Ver `docs/architecture.md` (§ RLS) y `docs/decisions.md`.

---

## 3. Base de datos (Neon + Prisma 7)

- **Provider:** Neon PostgreSQL 18, servido por `@neon/config` + `@neon/env`.
- **ORM:** Prisma 7 estable, cliente único con driver adapter (`@prisma/adapter-pg`). El client se genera en `src/generated/prisma-client`.
- **Config CLI:** `prisma.config.ts` declara la URL de migraciones desde `DATABASE_URL_UNPOOLED` (rol admin, DDL). El runtime usa `src/lib/prisma/db.ts` con `process.env.DATABASE_URL` (rol de aplicación, RLS activo).

Comandos (`package.json`):

| Comando | Función |
|---|---|
| `npm run db:generate` | Regenera el Prisma Client. |
| `npm run db:push` | Empuja el schema a la BD (sin historial). |
| `npm run db:migrate` | Genera/aplica migraciones de desarrollo. |
| `npm run db:deploy` | Aplica migraciones existentes (producción/CI). |
| `npm run db:studio` | Abre Prisma Studio. |
| `npm run db:check` | Verifica conexión a Neon (`SELECT 1`) + schema sincronizado (tabla `user`). |

> En CI se definen `DATABASE_URL` / `DATABASE_URL_UNPOOLED` a nivel de job con un **placeholder de generación** (`prisma generate` no conecta a la BD, basta con que la URL exista para que `prisma.config.ts` no falle). En PRs se sobrescriben con las URL reales de la rama preview de Neon.

---

## 4. Autenticación (Auth.js v5)

- **Estrategia de sesión:** JWT (`AUTH_SECRET`).
- **Providers:** Google, Facebook y Credentials (email+password con `bcryptjs`, costo 12).
- **Config separada:** `src/lib/auth/config.ts` (providers OAuth + callbacks JWT/session, sin BD) + `src/lib/auth/index.ts` (provider Credentials con `PrismaAdapter`, en runtime Node).
- **Proxy:** `src/proxy.ts` (Next.js 16) hace el auth check + identificación de tenant.
- Guía de OAuth:
  1. Crear credenciales OAuth en Google / Meta.
  2. Agregar el redirect URI de Auth.js: `http://localhost:3000/api/auth/callback/google` (local) y el de producción.
  3. Setear `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (y Facebook) en `.env` y en el CI/entorno de despliegue.

---

## 5. Correr el proyecto

```bash
npm run dev        # desarrollo
npm run build      # build de producción (requiere .env)
npm run start      # servidor tras build
```

Verificación de calidad:

```bash
npm run lint        # ESLint
npm run type-check  # tsc --noEmit
npm run test        # Vitest (45 tests: tenant + validators)
```

> **Nota:** los tests unitarios mockean la BD (`tenant/` y `validators/`). La validación RLS end-to-end real se hace vía el smoke test de PR (auto-deploy en branch preview de Neon) o manualmente con `db:check` contra la rama correspondiente.

---

## 6. Stack de UI

- **showcase-port** — plantilla de assets (vanilla, cero build). Export vía `tools/export-component.ps1` (ver `showcase-port/EXPORT.md`), nunca editar la plantilla como parte de tareas del producto.
- **Tokens Salvia/Ámbar** — paquete canónico `design-system/groasis/` (`tokens.css` valores, `DESIGN.md` prosa, `USAGE.md` reglas); `src/app/globals.css` reexpone las variables.
- **Tailwind v4** (`@tailwindcss/postcss`), config vía CSS (`@theme` + `@custom-variant dark` en `src/app/globals.css`).
- **Primitives accesibles:** `@base-ui/react` + componentes propios en `src/components/ui/` (**NO shadcn** — el registro de `components.json` fue eliminado el 2026-09-21).
- **Iconos:** SVG inline provenientes de showcase-port (`fill="currentColor"`, heredan tokens). **Prohibido** instalar librerías npm de iconos.

---

## 7. CI/CD

- `.github/workflows/ci.yml` (decisión **A1+B2**):
  - **PR** → branch preview de Neon (migraciones con `neondb_owner` + check RLS con `app_user`) + lint/type-check/test/build.
  - **Push a main** → solo calidad de código (lint/type-check/test/build).
- Actions `checkout`/`setup-node` en **v5** (Node 24).

---

## 8. Troubleshooting (resumen)

| Problema | Causa / Fix |
|---|---|
| `PrismaConfigEnvError` al correr Prisma CLI | Falta `DATABASE_URL_UNPOOLED` en `.env`. El `env()` de `prisma.config.ts` falla si no existe. |
| `db:check` falla | Verificar `DATABASE_URL` (rol de aplicación, pooled). Comprobar que la rama/schema de Neon está sync. |
| RLS no aplica | El rol de conexión tiene `BYPASSRLS` (p.ej. `neondb_owner`). El runtime debe usar rol sin BYPASSRLS (`app_user`). |
| AUTH_SECRET inconsistente entre local y prod | Debe ser el **mismo** en todos los entornos (cookies/sesiones se invalidan si cambia). |
| Login OAuth no redirige bien | Redirect URI mal configurada en la consola del proveedor (`/api/auth/callback/<provider>`). |