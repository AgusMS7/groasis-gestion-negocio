import { z } from 'zod';

/**
 * Groasis — Validación Zod del dominio de RESERVAS (contrato del cliente).
 *
 * ENDPOINTS propuestos (draft de contrato):
 *   - GET  /api/reservas/mis-reservas → listado de reservas del user con cuenta
 *   - POST /api/reservas/:id/cancelar → cancelación inicial (estado reservado)
 *
 * Características del contrato:
 *   - Solo USO PARA referencias: la sesión/Auth.js resuelve `userId` (cuid
 *     String); NUNCA viene del body del cliente.
 *   - ADMIN/STAFF no usan este contrato público: el dashboard agenda de
 *     Fase 1/2 tiene su propio camino (scope tenant vía RLS).
 *   - Los FILTROS los conserva el Frontend vía URL/localStorage (no van en el
 *     contrato de datos: a lo sumo `status` y `pagina` para paginar).
 */

/** Estados que el CLIENTE puede usar como filtro en "Mis reservas". */
export const clientBookingStatusFilterSchema = z.enum([
  'confirmed', // próximas/activas (incluye pending+confirmed+in_progress desde la óptica del cliente)
  'completed', // historial (completed + no_show)
  'cancelled', // canceladas por el cliente
]);

/** Página de "Mis reservas" (paginación simple por cursor de fecha). */
export const myBookingsQuerySchema = z.object({
  status: clientBookingStatusFilterSchema.optional(),
  /** Cursor opaco devuelto por el endpoint (para "ver más"). */
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type MyBookingsQueryInput = z.input<typeof myBookingsQuerySchema>;
export type MyBookingsQueryValidated = z.output<typeof myBookingsQuerySchema>;

/** Action de cancelar una reserva (path param :id de Booking). */
export const cancelBookingParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
/**
 * Motivo de cancelación POSIBLE (futuro). Por ahora se acepta la cancelación
 * sin motivo obligatorio; el campo queda preparado si el admin lo pide.
 */
export const cancelBookingBodySchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type CancelBookingInput = z.input<typeof cancelBookingParamsSchema>;

/** Entidad/Bookings visible para el cliente (Wire/DTO). */
export interface ClientBookingDTO {
  bookingId: number;
  tenantId: number;
  tenantName: string;
  tenantSlug: string;
  employeeName: string; // "Juan Pérez" (employee → user)
  /** ISO string del horario (startAt). El front decide formato/zona. */
  startAt: string;
  endAt: string;
  status: 'confirmed' | 'completed' | 'cancelled' | 'pending';
  source: 'web' | 'whatsapp' | 'manual';
  /** Detalle de servicios con precio y duración CONGELADOS. */
  services: Array<{
    serviceId: number;
    name: string;
    price: number; // Decimal serializado a number
    durationMinutes: number;
  }>;
  /** Suma de booking_services.price del turno (precio total congelado). */
  total: number;
  /** Cancelable: solo mientras status ∈ { pending, confirmed } y startAt futuro. */
  canCancel: boolean;
  /** Mensaje de cancelación posible (si canCancel=false). */
  cancellationReason?: 'started' | 'past' | 'final';
}