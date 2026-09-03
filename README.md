# Groasis - Gestión de Negocio

> **Plataforma de gestión de agenda y reservas para barberías, peluquerías y estudios de estética.**

---

## 📖 Descripción

**Groasis** es una aplicación web que ayuda a negocios de estética y cuidado personal a administrar su operación diaria: agenda de turnos, disponibilidad de profesionales, catálogo de servicios y reservas online para clientes.

El proyecto separa la lógica en tres áreas bien definidas: un **portal de gestión (dashboard)** para el negocio, un **portal de cliente** para reservas, y la **autenticación** compartida.

> **Nota:** Proyecto desarrollado por **Agustín Sandoval** como esfuerzo personal de aprendizaje y construcción de una herramienta útil.

---

## ✂️ Características principales (roadmap)

- **Agenda y reservas**: gestión de turnos con profesionales, servicios y horarios.
- **Catálogo de servicios**: configuración de servicios y precios por negocio.
- **Profesionales**: gestión de empleados, sus horarios y los servicios que ofrecen.
- **Disponibilidad**: horarios del negocio, horarios por empleado y excepciones.
- **Portal de cliente**: reserva online de turnos.
- **Autenticación**: email/password y OAuth (Google, Facebook) con Auth.js.
- **Multiempresa**: un mismo usuario puede pertenecer a varios negocios con distintos roles.

> El detalle de fases y avance está en `docs/roadmap.md` y `docs/progress.md`.

---

## 🛠️ Stack tecnológico

| Área | Tecnología |
|------|------------|
| **Framework** | Next.js 16 (App Router) |
| **Lenguaje** | TypeScript |
| **ORM** | Prisma 7 (cliente + driver adapter) |
| **Base de datos** | Neon PostgreSQL (serverless) |
| **Estilos** | Tailwind CSS v4 |
| **Componentes** | shadcn/ui (base-nova, @base-ui/react) |
| **Autenticación** | Auth.js v5 (email/password + OAuth) |
| **Iconos** | lucide-react |

---

## 📦 Cómo comenzar

1. **Clona el repositorio**
   ```bash
   git clone https://github.com/AgusMS7/groasis-gestion-negocio.git
   cd groasis-gestion-negocio
   ```

2. **Configura las variables de entorno**
   ```bash
   cp .env.example .env
   ```
   Edita `.env` con tu `DATABASE_URL` de Neon y los secrets de autenticación.

3. **Instala dependencias**
   ```bash
   npm install
   ```

4. **Prepara la base de datos**
   ```bash
   npm run db:deploy   # aplica migraciones a la BD
   npm run db:generate # genera el cliente Prisma
   ```

5. **Verifica la conexión a la base de datos**
   ```bash
   npm run db:check
   ```

6. **Ejecuta el proyecto en desarrollo**
   ```bash
   npm run dev
   ```
   Abre <http://localhost:3000> en tu navegador.

---

## 🗺️ Documentación

La documentación del proyecto (visión, arquitectura, decisiones, requisitos, roadmap) vive en la carpeta `docs/` de la raíz del proyecto:

- `docs/vision.md` — visión del producto.
- `docs/architecture.md` — cómo está construido técnicamente el sistema.
- `docs/decisions.md` — decisiones tomadas y por qué.
- `docs/requirements.md` — requisitos funcionales y no funcionales.
- `docs/roadmap.md` — plan de fases.
- `docs/progress.md` — estado de avance.
- `docs/schema.dbml` — fuente de verdad del esquema de datos.

---

## 📄 Autoría y uso

Proyecto **personal** de **Agustín Sandoval**.

No está pensado para uso público ni para ser adoptado por terceros; es un proyecto de aprendizaje y desarrollo propio. **Reservados todos los derechos.**

---

> **Gracias por visitar Groasis.**
