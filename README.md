# Groasis - Gestión de Negocio

> **Un ERP ligero y completo para pymes, creado por un solo desarrollador apasionado por simplificar la gestión empresarial.**

---

## 📖 Descripción

**Groasis** es una aplicación web diseñada para ayudar a pequeñas y medianas empresas a administrar sus operaciones diarias de forma unificada: desde la gestión de clientes y proveedores, pasando por facturación y control de inventario, hasta reportes y análisis básicos. Construida con las mejores prácticas modernas, Groasis busca ser intuitiva, escalable y fácil de mantener.

> **Nota:** Este proyecto lo estoy desarrollando yo, **Agustín Sandoval**, como un esfuerzo personal para aprender, crear y ofrecer una herramienta útil a quien la necesite.

---

## 🚀 Características principales

- **Gestión de Clientes y Proveedores**: CRM básico con historial de interacciones.
- **Facturación y Cotizaciones**: Generación de PDFs, numeración automática, impuestos configurables.
- **Inventario**: Control de stock, alertas de bajo nivel, entradas/salidas.
- **Cuentas por Cobrar y Pagar**: Seguimiento de pagos, vencimientos y conciliación.
- **Reportes simples**: Ventas, compras, flujo de caja (exportables a CSV).
- **Autenticación segura**: NextAuth.js con soporte para email/password y OAuth (Google).
- **Multiempresa** (roadmap): capacidad de manejar varias compañías dentro de la misma instancia.
- **Responsiva y accesible**: Diseño con Tailwind CSS, funciona en móvil y escritorio.

---

## 🛠️ Stack tecnológico

| Área | Tecnología |
|------|------------|
| **Framework** | Next.js 14 (App Router) |
| **Lenguaje** | TypeScript |
| **ORM** | Prisma (PostgreSQL) |
| **Base de datos** | PostgreSQL (≥15) |
| **Estilos** | Tailwind CSS |
| **Autenticación** | NextAuth.js |
| **Estado del servidor** | React Query / SWR (según necesidad) |
| **Deploy** | Vercel (recomendado) o cualquier host Node.js |
| **Otros** | Zod (validación), date-fns, react-hook-form, shadcn/ui (componentes) |

---

## 📦 Cómo comenzar

1. **Clona el repositorio**
   ```bash
   git clone https://github.com/tu-usuario/groasis.git
   cd groasis
   ```

2. **Configura las variables de entorno**
   ```bash
   # Copia el ejemplo y edita con tus valores
   cp groasis-gestion-negocio/.env.example groasis-gestion-negocio/.env
   ```
   Edita `.env` con tu URL de PostgreSQL, secrets, etc.

3. **Instala dependencias**
   ```bash
   # Desde la raíz del monorepo (o directamente dentro de groasis-gestion-negocio)
   npm install   # o pnpm install / yarn
   ```

4. **Prepara la base de datos**
   ```bash
   npx prisma migrate dev --name init
   # Esto creará las tablas según el esquema en src/prisma/contract.prisma
   ```

5. **Ejecuta el proyecto en desarrollo**
   ```bash
   npm run dev   # dentro de groasis-gestion-negocio
   ```
   Abre <http://localhost:3000> en tu navegador.

6. **(Opcional) Ejecuta pruebas / lint**
   ```bash
   npm run lint
   npm run test   # si se agregan tests
   ```

---

## 🗺️ Roadmap / Próximos pasos

- **Fase 1**: Autenticación y gestión de usuarios (RBAC básico).
- **Fase 2**: Módulo de Clientes y Facturación (CRUD, PDF).
- **Fase 3**: Inventario y compras.
- **Fase 4**: Reportes y dashboards.
- **Fase 5**: Integraciones (bancos, correo electrónico, WhatsApp API).
- **Fase 6**: Multiempresa y roles avanzados.
- **Fase 7**: Optimización de rendimiento, testing e internacionalización (i18n).

---

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Siéntete libre de usarlo, modificarlo y compartirlo.

---

## 🙋‍♂️ Sobre mí

Hola, soy **Agustín Sandoval**, desarrollador full-stack autodidacta. Este proyecto nace de mi necesidad de aprender profundamente las tecnologías modernas y de crear algo que realmente pueda ser útil. Si tienes sugerencias, encuentras un bug o simplemente quieres charlar, ¡abre un issue o contactame por los canales del repositorio!

---

> **Gracias por visitar Groasis**. Espero que esta herramienta te sea tan útil como lo es para mí construírla.