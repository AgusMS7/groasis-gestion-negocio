/**
 * Groasis — Superficie de tipos del dominio.
 *
 * Punto único de import para los TIPOS de la capa de datos (entidades generadas
 * por Prisma y enums), más los marcadores de keyset y alcance de tenant que
 * documenta docs/data-layer.md (§1, §2).
 *
 * Por qué existe:
 * - Evita importar directamente desde `src/generated/prisma-client` (barrel
 *   generado, path largo y que cambia con el generador).
 * - Expone de forma explícita y chequeable los DOS keysets de id (Int vs cuid)
 *   y el marcador TenantScoped, para que el contrato de tipos sea verificable
 *   en el código y no solo un documento.
 *
 * Uso (regla de oro §1 de data-layer.md):
 *   import type { Tenant, Booking, Gender } from '@/lib/domain'
 *   import { Gender } from '@/lib/domain'  // si necesitás el valor en runtime
 *
 * Este archivo NO genera lógica de negocio; solo re-exporta y tipa.
 */

// ---- Entidades (tipos exactos generados por Prisma) ----
export type * from '@/generated/prisma-client/models'

// ---- Enums (tipos + valores en runtime, de Prisma) ----
export { TenantStatus, DayOfWeek, Gender, StaffRole, BookingStatus, BookingSource, ExceptionScope } from '@/generated/prisma-client/enums'
export type {
  TenantStatus as TenantStatusEnum,
  DayOfWeek as DayOfWeekEnum,
  Gender as GenderEnum,
  StaffRole as StaffRoleEnum,
  BookingStatus as BookingStatusEnum,
  BookingSource as BookingSourceEnum,
  ExceptionScope as ExceptionScopeEnum,
} from '@/generated/prisma-client/enums'

// ---------------------------------------------------------------------------
// Keysets de identificadores (docs/data-layer.md §2.1)
// ---------------------------------------------------------------------------

/**
 * Claves numéricas autoincrementales.
 * Es el keyset de las entidades de NEGOCIO por-tenant: Tenant, Service,
 * UserTenant, Employee, TenantService, EmployeeService, EmployeeHour(+Day),
 * Exception, Booking, BookingService, Address, MapsInfo, BusinessHour(+Day).
 */
export type IntKey = number

/**
 * Claves `cuid` (String) de IDENTIDAD global (Auth.js/PrismaAdapter).
 * User.id, Account.id, WhatsappContact.id — y TODAS las FKs hacia User.id
 * (UserTenant.userId, Booking.userId, WhatsappContact.userId) son String.
 */
export type CuidKey = string

// ---------------------------------------------------------------------------
// Alcance de tenant (docs/data-layer.md §2.2)
// ---------------------------------------------------------------------------

/**
 * Marca una entidad como TENANT-SCOPED: lleva su propio `tenantId` (Int), tiene
 * RLS ON, y NO debe consultarse sin contexto de tenant. Usado como utilidad de
 * documentación/tipado de contratos de feature.
 *
 * No es una clase ni genera runtime: es un marcador estructural (type-only).
 */
export type TenantScoped<TId extends IntKey = IntKey> = {
  /** Propietario del dato. Debés usar RLS (resolver el tenant antes de tocar la BD). */
  tenantId: TId
}