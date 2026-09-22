import { z } from 'zod';

/**
 * Groasis — Validación Zod para DISPONIBILIDAD / SLOTS (Fase 2, contrato draft).
 *
 * ENDPOINT propuesto:
 *   - GET /api/tenants/:slug/disponibilidad (o /api/slots)
 *
 * NO implementa el motor de disponibilidad: solo define la FIRMA del contrato
 * (entrada validada + respuesta) para que Frontend pueda maquetar contra él
 * y Developer lo implemente en Fase 2. El motor real calcula:
 *
 *   disponibilidad = horario del profesional (employeeHours/days)
 *                   − excepciones (exceptions)
 *                   − turnos reservados confirmados (bookings)
 *                   − duración del servicio (tenant_services.timeBlocks × bloque)
 *
 * con resultado en SLOTS CONCRETOS (no rangos): el backend resuelve hora.
 */

/** Días futuros que cubre el selector (ventana máxima pedible). */
export const SLOTS_WINDOW_DAYS = 14;

/** Horario "HH:mm" válido (00:00–23:59). */
export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida (formato HH:mm).');

/** Fecha ISO yyyy-mm-dd (permitida). */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (formato yyyy-mm-dd).');

/**
 * Query de slots.
 *
 * - `services`: lista de IDs de servicio (del catálogo global) que el cliente
 *   quiere combinar. El motor calcula la duración total como la suma de
 *   timeBlocks de cada tenant_services/employee_services (override por empleado).
 * - `desde`/`hasta`: rango de día. `hasta` opcional (default = desde + 7 días).
 * - `desdeHora`/`hastaHora`: rango de hora del día (filtro informativo, no
 *   bloquea: si no hay slot en el rango, se devuelve "lo más cercano").
 * - `profesionalId`: employee ID opcional (si el cliente pide "me atiende X").
 * - `incluirCercano`: flag para devolver el `closest` (slot más cercano al rango).
 */
export const slotsQuerySchema = z.object({
  slug: z.string().min(2).max(100),
  services: z.array(z.number().int().positive()).min(1, 'Elegí al menos un servicio.'),
  profesionalId: z.number().int().positive().optional(),
  desde: dateSchema,
  hasta: dateSchema.optional(),
  desdeHora: timeSchema.optional(),
  hastaHora: timeSchema.optional(),
  incluirCercano: z.boolean().optional().default(true),
});
export type SlotsQueryInput = z.input<typeof slotsQuerySchema>;
export type SlotsQueryValidated = z.output<typeof slotsQuerySchema>;

/** Un slot concreto (hora real resuelta por el backend). */
export interface SlotsResponseDTO {
  tenant: { id: number; slug: string; name: string; timezone: string };
  /** Profesionales que atienden la combinación (para el selector "Quién"). */
  employees: Array<{ employeeId: number; name: string }>;
  /**
   * Slots del día (string ISO). El backend ya respetó duración, horario y
   * solapamientos. La granlaula de bloques = BLOCK_DURATION_MINUTES (5 min).
   */
  slots: Array<{
    date: string; // yyyy-mm-dd
    time: string; // HH:mm — hora de INICIO
    employeeId: number;
    /** endAt real (inicio + duración de la combinación de servicios). */
    endTime: string; // HH:mm
  }>;
  /**
   * "Lo más cercano" al rango pedido cuando no hay encaje completo
   * (screens.md: "si no hay hueco: lo más cercano: Vie 12:30, nunca vacío seco").
   */
  closest?: {
    date: string;
    time: string; // HH:mm — hora de inicio
    employeeId: number;
    /** Distancia al rango pedido en minutos (para priorización/badge). */
    offsetMinutes: number;
  };
  /** Duración total de la combinación pedida (minutos). */
  totalDurationMinutes: number;
  /** Precio total de la combinación (suma de tenant_services.price). */
  totalPrice: number;
}