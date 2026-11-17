# Estándares de Calidad de Código para Groasis

Este documento establece los estándares, patrones y convenciones de calidad de código que deben seguirse en el proyecto Groasis. Estos estándares buscan garantizar consistencia, mantenibilidad y calidad en todo el código del proyecto.

Los agentes deben seguir estos estándares al crear o modificar código, y el agente Reviewer los utilizará para evaluar la calidad del trabajo realizado.

---

## 1. Estructura de Carpetas

La estructura de carpetas debe reflejar una arquitectura monolito modular con separación clara de responsabilidades basada en el dominio técnico y de negocio.

### 1.1. Estructura Estándar

```
src/
├── app/                    # Next.js App Router (layouts, pages, route handlers)
│   ├── (auth)/             # Rutas de autenticación (públicas)
│   ├── (dashboard)/        # Rutas protegidas del dashboard
│   ├── (portal-cliente)/   # Rutas públicas del portal cliente
│   ├── api/                # API Routes
│   │   ├── auth/           # Auth.js handlers
│   │   └── webhooks/       # Webhooks externos
│   ├── layout.tsx          # Layout raíz
│   ├── page.tsx            # Página de inicio
│   └── globals.css         # Estilos globales
├── components/             # Componentes de UI reutilizables
│   ├── ui/                 # Primitives del system design propio (button, input, etc.) — NO shadcn
│   ├── atoms/              # Componentes atómicos simples
│   ├── molecules/          # Grupos de átomos
│   ├── organisms/          # Grupos de moléculas
│   └── templates/          # Plantillas de página
├── hooks/                  # Custom React hooks
├── lib/                    # Lógica de aplicación y utilidades
│   ├── auth/               # Configuración y lógica de Auth.js
│   ├── prisma/             # Configuración y cliente Prisma
│   ├── tenant/             # Helpers de resolución de tenant y RLS
│   ├── validators/         # Schemas de validación (Zod)
│   ├── utils/              # Funciones utilitarias generales
│   └── ...                 # Otros módulos de dominio
├── generated/              # Código generado (no editar manualmente)
│   └── prisma-client/      # Cliente Prisma generado
├── types/                  # Tipos TypeScript compartidos
└── proxy.ts                # Next.js 16 middleware (edge runtime)
```

### 1.2. Reglas de Estructura

1. **No modificar archivos generados**: Los archivos en `src/generated/` son generados por Prisma y nunca deben modificarse manualmente.

2. **Separación de preocupaciones**: Cada carpeta debe tener una responsabilidad clara y bien definida.

3. **Agrupar por tipo vs. dominio**: 
   - En `lib/`: Agrupar por tipo técnico (auth, prisma, tenant, validators, utils)
   - En `components/`: Agrupar por complejidad/átomos (ui, atoms, molecules, organisms, templates)
   - En `app/`: Agrupar por ruta/experiencia de usuario (auth, dashboard, portal-cliente)

4. **Evitar carpetas vacías**: No crear carpetas que no vayan a contener archivos inmediatamente.

5. **Nombres de archivos y carpetas**: regla completa en §2.1 (fuente única de la convención): kebab-case para archivos y carpetas, con la excepción de componentes React en PascalCase definida allí.

### 1.3. Excepciones Documentadas

- `src/proxy.ts`: Ubicado en la raíz de `src/` porque es un archivo especial de Next.js middleware que necesita estar en esa ubicación específica.
- `src/app/layout.tsx` y `src/app/page.tsx`: Archivos especiales de Next.js App Router.

### 1.4. Patrones Estructurales Obligatorios

Los siguientes patrones son **exigibles** en todo el código. Su incumplimiento es hallazgo del reviewer.

#### 1.4.1. Barrel Files para Grupos Relacionados

| Grupo | Archivo Barrel | Qué Exporta |
|-------|----------------|-------------|
| Iconos SVG inline | `src/components/ui/icons.tsx` | Todos los iconos inline como componentes nombrados (`GpsIcon`, `CheckIcon`, `TrashIcon`, `BroomIcon`, etc.) |
| Hooks compartidos | `src/hooks/index.ts` (sólo si existe) | Hooks reutilizables. **Hoy no existe**: no se crea para cumplir esta tabla; cuando haya hooks con ≥2 consumidores se crea y se lista acá |
| Utils compartidas | `src/lib/utils.ts` | Funciones puras reutilizables (`keepFocusOnMouseDown`, `cn`, etc.) |
| Constantes de UI | `src/lib/ui-constants.ts` | Números mágicos nombrados (`PANEL_DUR`, `PILLS_DRAG_THRESHOLD_PX`, `FEEDBACK_DUR`, etc.) |
| Mocks | `src/lib/mock/index.ts` | Única importación pública de mocks (`mockTenants`, `runMockSearch`, etc.) |

**Regla**: No crear archivos individuales por icono/hook/utilidad. Agrupar en barrel file. Excepción: wrappers con lógica (ej: `ServiceIcon` que mapea `id → SVG`) viven en su propio archivo.

#### 1.4.2. Tipos Compartidos Centralizados

**Archivo**: `src/lib/types/<dominio>.ts` (ej: `search.ts`, `auth.ts`, `tenant.ts`)

**Regla** (decisión D-4, `decisions.md` 2026-11-16): `src/lib/types/` es el **módulo de
contrato del dominio** — tipos + vocabulario puro, sin dependencias. Admite tres
categorías y una prohibición:

1. **Tipos e interfaces** compartidos por **≥2 capas** (URL params + mock + API validator,
   o Server Component + Server Action + Client Component).
2. **Vocabulario cerrado**: constantes `as const` que definen uniones (p. ej.
   `SEARCH_PRIORITIES` → `SearchPriority`), su default y los mapas de etiquetas.
3. **Lógica pura sobre ese vocabulario**: derivación y ordenamiento (p. ej.
   `reordenarPrioridades`, `sortWithinBlock`) y **constantes de contrato del dominio**
   (p. ej. `SEARCH_PAGE_SIZE`).

**Prohibido cualquier import de runtime** (Zod, mock, React, Next, Prisma, `node:*` u otro
módulo de `src/lib`): sólo se admiten `import type` (el compilador los borra). Prueba de
bolsillo: el módulo tiene que poder importarse desde un Server Component **y** desde un
componente cliente sin arrastrar nada al bundle.

**No es la bolsa de utilidades.** Cada cosa tiene su hogar, y no se mezclan: utilidades
transversales en `lib/utils.ts`, formateadores de presentación en `lib/format.ts`,
vocabulario y aritmética de fechas/horas en `lib/dates.ts`. No duplicar definiciones.

#### 1.4.3. Extracción de Organismos Grandes

**Límite**: Organismo > **300 líneas** = extraer sub-componentes.

**Estructura objetivo**:
```
src/components/organisms/
├── hero/
│   ├── Hero.tsx              # <300 líneas, compone:
│   ├── HeroWhat.tsx          #   Qué (Autocomplete + chips)
│   ├── HeroWhere.tsx         #   Dónde (Autocomplete + GPS)
│   ├── HeroWhen.tsx          #   Cuándo (ButtonGroups + chips)
│   └── HeroCTA.tsx           #   CTA ámbar
├── header/
│   ├── SiteHeader.tsx        # <300 líneas, compone:
│   ├── HeaderSilhouette.tsx  #   SVG morph
│   ├── HeaderPills.tsx       #   Pills + drag
│   ├── HeaderBrand.tsx       #   Logo + wordmark
│   ├── HeaderProfile.tsx     #   Avatar + Popover
│   └── HeaderAuthModal.tsx   #   AuthModal
├── filters/
│   ├── FilterPanel.tsx       # <300 líneas, compone:
│   ├── FilterSection.tsx
│   ├── RangeControl.tsx
│   ├── DayStrip.tsx
│   ├── DayCalendar.tsx
│   ├── SuggestControl.tsx    # Extraído de FilterPanel
│   └── FilterFooter.tsx
└── ...
```

**Regla**: Cada sub-componente en su carpeta `organisms/<feature>/`. El organismo padre solo compone.

#### 1.4.4. Tokens: Una Sola Fuente de Verdad

| Token | Dónde Vive | Dónde NO Vive |
|-------|------------|---------------|
| Colores, radios, sombras, tipografía | `design-system/groasis/tokens.css` → `globals.css` | `port.css`, componentes |
| Motion (`--feedback-dur`, `--ease-feedback`) | `globals.css` / `tokens.css` | `port.css` |
| Shim del port (geometría, animaciones) | `port.css` | `globals.css` |

**Regla**: `port.css` solo **consume** tokens (via `var(--token)`), nunca los define. Excepción: shim de geometría del port que no tiene equivalente en design system.

#### 1.4.5. Constantes de UI Centralizadas

**Archivo**: `src/lib/ui-constants.ts`

**Regla**: Números mágicos en componentes → constante nombrada en `ui-constants.ts`.

```typescript
// src/lib/ui-constants.ts
export const PANEL_DUR = 300;
export const PANEL_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
export const PILLS_DRAG_THRESHOLD_PX = 8;
export const HERO_CLOSE_MORPH = 0.15;
export const FEEDBACK_DUR = 200;
export const EASE_FEEDBACK = 'cubic-bezier(0.0, 0, 0.2, 1)';
```

#### 1.4.6. Estructura de Carpetas por Feature (Organismos Complejos)

Para organismos > 300 líneas, usar carpeta por feature:

```
src/components/organisms/
├── hero/              # Hero + sub-componentes
├── header/            # SiteHeader + sub-componentes
├── filters/           # FilterPanel + sub-componentes
├── auth-modal/        # AuthModal
├── explorer/          # Explorer (cuando exista)
└── footer/            # SiteFooter
```

**Regla**: Organismos complejos = carpeta propia con sub-componentes. Primitivas (`ui/`) siguen planas.

---

## 2. Convenciones de Nomenclatura

### 2.1. Archivos y Carpetas

- **kebab-case** para archivos y carpetas: `tenant-utils.ts`, `auth-actions.ts`
- **PascalCase** para componentes React: `Button.tsx`, `LoginForm.tsx`
- **camelCase** para exportaciones e imports: `getTenantIdBySlug`, `withTenantContext`

### 2.2. Variables y Funciones

- **camelCase** para variables, funciones, parámetros: `tenantId`, `extractTenantSlug`, `isLoggedIn`
- **UPPER_SNAKE_CASE** para constantes: `DEFAULT_PAGE_SIZE`, `MAX_RETRIES`
- **Nombres descriptivos**: Evitar nombres genéricos como `data`, `info`, `tmp`. Usar nombres que indiquen propósito: `tenantSlug`, `isAuthenticated`, `formattedDate`

### 2.3. Componentes React

- **PascalCase** con extensión `.tsx`: `LoginForm.tsx`, `DashboardHeader.tsx`
- **Props interfaces** nombradas con el sufijo `Props`: `LoginFormProps`, `ButtonProps`
- **Event handlers** nombrados con prefijo `handle`: `handleSubmit`, `handleClick`, `handleChange`

### 2.4. Archivos de Prisma

- **schema.prisma**: Archivo único fuente de verdad del esquema de base de datos
- **prisma.config.ts**: Configuración de Prisma Migrate
- **Migraciones**: En `prisma/migrations/` con formato timestamp-descripción (ej: `20260903180000_add_tenant_slug_and_employee_tenantid`)

### 2.5. Tests

Cuando se implementen tests:
- **Archivos de test**: `.test.ts` o `.test.tsx` al lado del archivo bajo test
- **Nombre descriptivo**: `user-service.test.ts` describe qué se está testeando
- **Descripciones de test claras**: Usar `describe()` y `test()` con mensajes en español que expliquen el comportamiento esperado

---

## 3. TypeScript y Seguridad de Tipos

### 3.1. Configuración Estándar

El proyecto usa TypeScript con configuración estricta (`"strict": true` en tsconfig.json). Todas las nuevas adiciones deben mantener este nivel de estrictez.

### 3.2. Reglas de Tipado

1. **Tipar todo**: Nunca usar `any` excepto en casos excepcionales bien justificados y documentados.
2. **Interfaces explícitas**: Definir interfaces para objetos complejos en lugar de usar tipos anónimos.
3. **Tipos de retorno explícitos**: Siempre especificar el tipo de retorno de las funciones.
4. **Evitar casting innecesario**: No usar `as Type` o `<Type>` salvo que sea absolutamente necesario.
5. **Tipos de utilidad**: Aprovechar los tipos utilitarios de TypeScript (`Partial`, `Pick`, `Omit`, `Record`, etc.) cuando sea apropiado.

### 3.3. Patrones de Tipado en el Proyecto

#### 3.3.1. Entidades de Prisma

Las entidades generadas por Prisma ya vienen tipadas correctamente. Al trabajar con ellas:

```typescript
// ✅ CORRECTO: Usar los tipos generados
const user: User = await db.user.findUnique({ where: { id } });

// ✅ CORRECTO: Para arrays
const users: User[] = await db.user.findMany({ where: { active: true } });

// ❌ INCORRECTO: Evitar any
const user = await db.user.findUnique({ where: { id } }); // sin tipo
```

#### 3.3.2. Funciones y Hooks

```typescript
// ✅ CORRECTO: Tipado explícito de parámetros y retorno
export async function getTenantIdBySlug(slug: string): Promise<number | null> {
  const tenant = await db.tenant.findUnique({ where: { slug }, select: { id: true } });
  return tenant?.id ?? null;
}

// ✅ CORRECTO: Hooks personalizados
export function useAuth(): { user: User | null; isLoading: boolean } {
  // implementation
}
```

#### 3.3.3. Componentes React

```typescript
// ✅ CORRECTO: Interface para props
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link';
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';
}

// ✅ CORRECTO: Tipado de props en componente
function Button({ variant = 'default', size = 'default', ...props }: ButtonProps) {
  // implementation
}
```

### 3.4. Evitar

1. **`any` sin justificación**: Requerirá revisión especial durante code review.
2. **Tipos duplicados**: Si un tipo se usa en múltiples lugares, moverlo a `src/types/` o definirlo cerca de su uso principal.
3. **Tipos excesivamente complejos**: Simplificar tipos complejos dividiéndolos en interfaces más pequeñas y reutilizables.

---

## 4. Límites Arquitectónicos y Separación de Capas

El proyecto sigue una arquitectura de capas con responsabilidades bien definidas. Es crucial respetar estos límites para mantener la integridad del sistema.

### 4.1. Capas del Sistema

1. **Edge Runtime** (`src/proxy.ts`): 
   - Solo operaciones de strings, cookies, headers
   - **NO** acceso a base de datos, Prisma, o filesystem
   - Responsabilidades: Auth check, extracción de tenant slug, inyección de headers

2. **API Routes** (`src/app/api/`):
   - Acceso a base de datos permitido
   - Lógica de controladora mínima
   - Delegar lógica de negocio a capa de aplicación/lib

3. **Capa de Aplicación/Lib** (`src/lib/`):
   - Lógica de negocio pura
   - Acceso a base de datos mediante Prisma
   - No conocer detalles de HTTP o Next.js específico
   - Reutilizable entre API routes, Server Components, Server Actions

4. **Server Components/Server Actions** (`src/app/(*)/`):
   - Renderizado del lado del servidor
   - Pueden acceder directamente a la capa de aplicación
   - Manejo de estado y datos para UI

5. **Client Components** (marcados con `'use client'`):
   - Interactividad y estado del cliente
   - **NO** acceso directo a base de datos
   - Comunicación con servidor mediante API routes o Server Actions

### 4.2. Reglas de Dependencia

1. **El proxy NO puede importar de `lib/prisma/db.ts`**: Es edge runtime y no tiene acceso a Prisma.
2. **Las capas de aplicación (`lib/`) pueden importar entre sí**: Pero deben evitar dependencias circulares.
3. **Los componentes UI pueden usar hooks y utils**: Pero no deben acceder directamente a base de datos.
4. **Las API routes deben delegar a la capa de aplicación**: No contener lógica de negocio compleja directamente.

### 4.3. Ejemplos de Separación Correcta

```typescript
// ✅ CORRECTO: src/lib/tenant/index.ts (capa de aplicación)
export async function withTenantContext<T>(
  fn: (tx: TxClient) => Promise<T>,
): Promise<T> {
  // Implementación que usa Prisma pero no conoce Next.js specifics
}

// ✅ CORRECTO: src/app/api/auth/[...nextauth]/route.ts (API Route)
import { handlers } from '@/lib/auth'; // Importa de capa de aplicación
export const { GET, POST } = handlers;

// ✅ CORRECTO: src/app/(dashboard)/dashboard/page.tsx (Server Component)
export default async function DashboardPage() {
  const session = await auth(); // Usa NextAuth
  // ... resto de la implementación
}

// ❌ INCORRECTO: Lógica de negocio en API route
// export const GET = async () => {
//   // NO poner lógica compleja de negocio aquí
//   const tenants = await db.tenant.findMany(); // ❌ Lógica de negocio en API route
//   return NextResponse.json(tenants);
// };
```

---

## 5. Manejo de Errores y Validación

### 5.1. Validación de Entrada

Todas las entradas de usuario deben ser validadas antes de ser procesadas.

#### 5.1.1. Uso de Zod

El proyecto usa Zod para validación. Todos los inputs de API routes, Server Actions y formularios deben ser validados con esquemas Zod.

```typescript
// ✅ CORRECTO: Definir esquema Zod
import { z } from 'zod';

const registerSchema = z.object({
  email: z.string().email('Email inválido'),
  name: z.string().min(1, 'Nombre es obligatorio'),
  surname: z.string().min(1, 'Apellido es obligatorio'),
  gender: z.enum(['MALE', 'FEMALE', 'NON_BINARY', 'UNDEFINED']),
  age: z.number().int().min(0).max(120, 'Edad debe estar entre 0 y 120'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  passwordConfirm: z.string()
}).refine((data) => data.password === data.passwordConfirm, {
  message: "Las contraseñas no coinciden",
  path: ["passwordConfirm"]
});

// ✅ CORRECTO: Usar en Server Action
export async function register(input: z.infer<typeof registerSchema>): Promise<RegisterResult> {
  // La validación ocurre automáticamente gracias al tipo
  const validatedInput = registerSchema.parse(input);
  // ... resto de la lógica
}
```

#### 5.1.2. Validación en Capa de Aplicación

Nunca confiar únicamente en la validación del frontend. Siempre validar en la capa de aplicación.

### 5.2. Manejo de Errores

1. **Errores esperados**: Devolver tipos de resultado específicos (como `RegisterResult`) en lugar de lanzar excepciones para casos de uso esperados.
2. **Errores inesperados**: Lanzar excepciones apropiadas y permitir que los boundaries de error de Next.js las manejen.
3. **No silenciar errores**: Nunca usar try/catch vacío o ignorar errores sin al menos loggedoarlos.
4. **Mensajes de error en español**: Todos los mensajes de error destinados al usuario deben estar en español.

### 5.3. Patrón de Resultado

Para operaciones que pueden fallar de manera esperada, usar el patrón de resultado:

```typescript
// ✅ CORRECTO: Tipo de resultado estándar
export type OperationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

// ✅ CORRECTO: Uso en función
export async function createTenant(data: TenantData): Promise<OperationResult<Tenant>> {
  try {
    const tenant = await db.tenant.create({ data });
    return { ok: true, data: tenant };
  } catch (error) {
    if (error.code === 'P2002') { // Unique constraint violation
      return { ok: false, error: 'Ya existe un tenant con ese slug' };
    }
    return { ok: false, error: 'Error al crear el tenant' };
  }
}
```

---

## 6. Patrones de Base de Datos y Prisma

### 6.1. Uso del Cliente Prisma

1. **Singleton**: Usar siempre la instancia singleton exportada desde `src/lib/prisma/db.ts`.
2. **Transacciones para RLS**: Siempre usar `withTenant()` o `withTenantContext()` para consultas que necesiten aislamiento de tenant.
3. **Evitar consultas en bucles**: Agrupar operaciones cuando sea posible.
4. **Selectividad**: Siempre especificar qué campos se necesitan con `select()` o `include()` en lugar de obtener todo el objeto.

### 6.2. Patrones de Consultas

```typescript
// ✅ CORRECTO: Selectividad
const users = await db.user.findMany({
  where: { active: true },
  select: { id: true, name: true, email: true } // Solo lo necesario
});

// ✅ CORRECTO: Paginación cuando sea apropiado
const services = await db.tenantService.findMany({
  where: { tenantId, active: true },
  include: { service: true },
  take: 20,
  skip: (page - 1) * 20
});

// ✅ CORRECTO: Manejo de relaciones
const tenantWithServices = await db.tenant.findUnique({
  where: { id: tenantId },
  include: {
    tenantServices: {
      include: { service: true },
      where: { active: true }
    }
  }
});

// ❌ INCORRECTO: Sobrecarga de datos
const users = await db.user.findMany(); // Obtiene todos los campos de todos los usuarios
```

### 6.3. Manejo de Transacciones y RLS

Todas las operaciones que involucran datos tenant-scoped deben usar el contexto de tenant apropiado:

```typescript
// ✅ CORRECTO: Uso de withTenantContext
export async function getActiveServices(): Promise<TenantService[]> {
  return await withTenantContext(async (tx) => {
    return tx.tenantService.findMany({
      where: { active: true },
      include: { service: true }
    });
  });
}

// ✅ CORRECTO: Uso directo de withTenant cuando ya se tiene el ID
export async function getTenantServices(tenantId: number): Promise<TenantService[]> {
  return await withTenant(tenantId, async (tx) => {
    return tx.tenantService.findMany({
      where: { tenantId, active: true },
      include: { service: true }
    });
  });
}
```

### 6.4. Reglas de Esquema

1. **No modificar manualmente la tabla `_prisma_migrations`**: Es gestionada por Prisma Migrate.
2. **Siempre generar migraciones**: Los cambios de esquema deben hacerse mediante `prisma migrate dev` y luego aplicados con `prisma migrate deploy`.
3. **Respetar las decisiones de denormalización**: El `tenant_id` está denormalizado intencionalmente en tablas tenant-scoped por razones de rendimiento RLS. **NO eliminar estos campos** argumentando normalización.
4. **Índices leader en tenantId**: Todas las tablas tenant-scoped deben tener índices compuestos que comiencen con `tenantId` para optimizar las políticas RLS.

---

## 7. Pruebas y Verificación

El proyecto usa Vitest (unitarias e integración, lógica pura de `lib/`). Toda lógica
de aplicación nueva o modificada en `src/lib/` debe llegar con su `.test.ts` adyacente
(misma carpeta, mismo nombre base); lo mismo rige para la lógica pura de componentes en
`src/components/**/*-model.ts` (ej.: `explorer-model.ts`). Un cambio de contrato sin test
adjunto es un hallazgo del reviewer por sí mismo. Los tests que dependen de datos fijos
del mock declaran esa dependencia en su header y se actualizan cuando cambian los datos.

### 7.1. Tipos de Pruebas

1. **Pruebas unitarias**: Para funciones puras y lógica de negocio.
2. **Pruebas de integración**: Para flujo completo de API routes y operaciones de base de datos.
3. **Pruebas de extremo a extremo (E2E)**: Para flujos de usuario críticos (opcional en fases iniciales).

### 7.2. Frameworks Recomendados

- **Unitarias e integración**: Vitest o Jest
- **E2E**: Playwright o Cypress

### 7.3. Reglas de Pruebas

1. **Nombre descriptivo**: Las pruebas deben explicar qué se está testeando y qué se espera.
2. **Arrange-Act-Assert**: Estructura clara de pruebas.
3. **Mocks apropiados**: Mockear dependencias externas (como servicios de email o SMS) pero no la lógica de negocio.
4. **Cobertura significativa**: Apuntar a cobertura significativa de líneas críticas, no necesariamente 100%.
5. **Pruebas de frontera**: Incluir casos límite y valores inválidos.
6. **Constantes compartidas CSS↔JS = una sola fuente**: un valor que CSS y JS deben conocer
   (una duración, un breakpoint usado en `matchMedia`) no vive como dos literales que deban
   coincidir: sale de constante nombrada en `src/lib/ui-constants.ts` (§1.4.5) o del token
   CSS correspondiente.

### 7.4. Verificación Continua

Antes de crear un PR, siempre ejecutar:
```bash
npm run type-check   # TypeScript
npm run lint         # ESLint
npm test             # Pruebas Vitest (obligatorio: el suite completo es el gate)
npm run build        # Build de Next.js
npm run db:check     # Verificación de conexión a base de datos
```

Verificación visual declarada (regla de la Skill `groasis-design`): todo cambio con
impacto visual exige declarar qué se verificó y qué no (qué device/reduced-motion se
pudo probar). Sin impacto visual, basta la compilación. El reviewer la exige antes de aprobar UI.

---

## 8. Estilos y Formato de Código

### 8.1. Formato

El proyecto usa la configuración por defecto de Next.js y Tailwind. Para formato consistente:

1. **Prettier**: Aunque no está explícitamente configurado, seguir las convenciones de formato de Next.js/Tailwind.
2. **Line length**: Máximo recomendado de 100 caracteres por línea.
3. **Indentación**: 2 espacios (configuración por defecto de TypeScript/JS en el proyecto).

### 8.2. Importaciones

Ordenar importaciones siguiendo esta secuencia:
1. Importaciones de Node.js (built-ins)
2. Importaciones de paquetes externos (npm)
3. Importaciones de archivos relativos del proyecto
4. Importaciones de tipos (cuando se usan solo para tipos)

Ejemplo:
```typescript
// Built-ins
import { headers } from 'next/headers';

// Paquetes externos
import { z } from 'zod';
import bcrypt from 'bcryptjs';

// Importaciones relativas
import { db } from '@/lib/prisma/db';
import authConfig from '@/lib/auth/config';

// Tipos (si se usan solo para tipos)
type { User } from '@/generated/prisma-client';
```

### 8.3. Comentarios

1. **Comentarios de propósito**: Explicar el *por qué*, no el *qué* (el código ya dice qué hace).
2. **TODOs y FIXMEs**: Usar con moderación y siempre con ticket de issue asociado cuando sea posible.
3. **Comentarios de documentación**: Usar JSDoc para funciones exportadas y componentes públicos.

### 8.4. CSS y `port.css`

El CSS del producto (`port.css`) se organiza en bloques con frontera explícita. Estas reglas
son exigibles a todo CSS nuevo y al bloque PRODUCTO; el CSS existente migra cuando cada pieza
se reescribe (no hay migración automática). Reglas citables por bloque/regla, nunca por
número de línea (los movimientos internos del archivo no deben invalidar una cita).

**Frontera PORT/PRODUCTO.** Tres clases de bloques, con apertura y cierre marcados en
comentarios:

| Bloque | Qué contiene | Regla |
|---|---|---|
| `SHIM` | Puente de tokens del port (geometría/motion sin equivalente en el design system) | Sólo consume `var(--token)`; nunca define tokens (§1.4.4) |
| `PORT — <hoja>` | Arte exportado de `showcase-port` (regenerado por `export-component.ps1`) | Hoja intacta; prohibido contenido de producto adentro; literales `#hex`/`rgba` crudos permitidos **sólo** acá |
| `PRODUCTO` | Piel y estructura de Groasis, escrita a mano; **bloque único**, al final, subdividido por áreas en comentarios internos | Consume tokens (`var(--<token>)`); `#hex`/`rgba` crudos prohibidos; sin clases sin uso |

- **Índice**: al inicio del archivo — lista de bloques en orden físico con su rango de líneas.
- **`SOURCE: <archivo>, <N> líneas`**: cabecera de cada bloque PORT. **Definición de N
  (obligatoria, única): N = líneas reales del bloque en `port.css`**, contadas desde la
  línea del marcador de apertura hasta la línea anterior al marcador de cierre (lo que
  mide el conteo: `línea de cierre − línea de apertura`), no las de la hoja original: es
  el único número chequeable en CI por los propios marcadores (`showcase-port/` vive
  fuera del repo). El conteo de la hoja original va en el `MANIFEST` del export (regla de
  export en la Skill `groasis-assets`).
- **Orden físico**: bloques PORT primero, PRODUCTO al final — un re-export agrega a la hoja
  correspondiente y nunca pisa producto.

**Escala de breakpoints.** Dos cortes, dirección única **mobile-first**:
`@media (min-width: 768px)` y `(min-width: 1024px)`. Prohibido el estilo off-by-one
(`max-width: 767px`) y mezclar direcciones para el mismo corte. Excepciones: sólo si están
registradas (en `decisions.md`) y listadas acá. Registradas: `1280` (quick-bar del
header, `.site-header__quick`; grilla de facetas del panel, `.filter-panel__facets`).
No son breakpoints y quedan fuera de la escala las media features de capacidad/estado
(`print`, `hover:*`, `pointer:*`, `prefers-reduced-motion*`): siempre permitidas. Los
bloques PORT conservan la escala de su hoja original (el 600/900 del port no se "corrige"
a mano: regla port-primero, hoja intacta). Un corte usado en `matchMedia` sale de constante
nombrada (§7.3 regla 6), nunca string literal repetido.

**Colores.** Color nuevo → token en `design-system/groasis/tokens.css` + `globals.css`. El
bloque PRODUCTO no lleva literales crudos; `#hex`/`rgba` sólo dentro de bloques PORT.

**Clases muertas.** El bloque PRODUCTO no conserva clases sin referencia en `src/`. Las de
los bloques PORT no se depuran a mano: se actualizan re-exportando o en la tarea de deuda
correspondiente. El andamiaje de demo del export (`.ac-demo--*`, `.demo-*`) es material del
port y no vuelve al bloque PRODUCTO. Detector: el guardrail `lint:css` de CI
(`scripts/check-css.mjs`; su modo y flags viven en el script y en
`.github/workflows/ci.yml`).

**Estado.** Código nuevo marca estado con atributos `data-*` (`data-state`,
`data-orientation`, …), no con clases `is-*` nuevas; las existentes migran cuando cada pieza
se reescribe.

---

## 9. Seguridad

### 9.1. Protección de Rutas

Todas las rutas que acceden a datos tenant-scoped deben estar protegidas por:
1. Auth check (en proxy o en el componente mismo)
2. Resolución de tenant y contexto RLS

### 9.2. Prevención de Inyecciones

Prisma parameterized queries protege contra SQL injection por defecto. Nunca concatenar valores de usuario en queries raw sin sanitización apropiada.

### 9.3. Manejo de Secrets

Nunca commitear secrets reales. Usar siempre variables de entorno y archivos `.env.example`.

### 9.4. Headers de Seguridad

Las rutas API deben incluir headers de seguridad apropiados cuando devuelvan datos sensibles.

---

## 10. Áreas de Mejora para Otros Agents

Basado en el análisis del proyecto, aquí están las áreas donde otros agentes pueden enfocarse para mejorar la calidad del código:

### 10.1. Completadas (archivadas)

Las tareas de mejora que originaron este documento (globals.css, setup, pruebas Vitest,
Zod como patrón único, validación en auth actions) están todas HECHAS. El detalle histórico
vive en `docs/history/history-2026-09.md`. No agregar acá nuevas tareas: el trabajo futuro va al
roadmap o a issues, no a este estándar.

### 10.2. Criterio para futuros agentes

Si el reviewer detecta un problema recurrente no cubierto por este estándar, lo propone como
ampliación del estándar (vía Planner y con aprobación del usuario), no como parche local.
El estándar crece por decisión, no por acumulación.

---

## 11. Conclusión

Estos estándares de calidad de código están diseñados para ser lo suficientemente flexibles para permitir la creatividad y el trabajo eficiente de los agentes, pero lo suficientemente estructurados para garantizar consistencia, mantenibilidad y calidad en todo el código del proyecto.

El agente Reviewer utilizará este documento como referencia para evaluar las contribuciones y señalar áreas de mejora. Los otros agentes deben usar este documento como guía al crear o modificar código.

Recuerde: El objetivo no es la perfección inmediata, sino una mejora continua y consistente en la calidad del código a medida que el proyecto evoluciona.

---
*Documento mantenido por el equipo de Groasis.*