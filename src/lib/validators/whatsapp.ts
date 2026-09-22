import { z } from 'zod';

/**
 * Groasis — Validación Zod del canal WHATSAPP sin cuenta (contrato draft).
 *
 * ALINEACIÓN CON LA VISIÓN: los canales pueden cambiar; la operación es una
 * sola. El cliente por WhatsApp es el MISMO cliente que reserva por web: la
 * identidad se resuelve por número de teléfono (`WhatsappContact.phoneNumber`)
 * y converge en la misma agenda (BookingSource.WHATSAPP).
 *
 * CONSTRAINT DEL PROYECTO: 100% gratuito. La decisión de canal de salida:
 *   - V1 (default recomendado): deep-link `wa.me/{Tenant.phone}?text=<contexto>`
 *     → el usuario le escribe DIRECTAMENTE al WhatsApp del negocio. CERO costo,
 *     CERO aprobación de Meta, sin webhook ni bot.
 *   - V2 (bot en el futuro): WhatsApp Cloud API (Meta) para recibir mensajes en
 *     la cuenta del negocio a través de Groasis. Requiere: cuenta Meta BSP,
 *     número verificado, webhook, y el bot pide mínimos EN EL CHAT (nunca forms).
 *     Costos → NO gratuito (Meta cobra por conversación); se evaluará si la
 *     visión lo justifica (Fase 5 del roadmap).
 *
 * Este archivo define la FORMA del contexto que viaja en el deep-link y la
 * identidad mínima que pedirá el bot, NO implementa el bot.
 */

/** Número de teléfono en formato E.164 internacional (+5491100000000). */
export const phoneNumberSchema = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'Número inválido (formato E.164: +5491112345678).');

/** Identidad MÍNIMA que pide el bot en el chat (decisión 2026-09-05). */
export const whatsappIdentitySchema = z.object({
  name: z.string().trim().min(1).max(100),
  surname: z.string().trim().min(1).max(100),
  age: z.number().int().min(0).max(120),
});
export type WhatsappIdentityInput = z.input<typeof whatsappIdentitySchema>;
export type WhatsappIdentityValidated = z.output<typeof whatsappIdentitySchema>;

/** Contexto que viaja en el deep-link wa.me (mensaje pre-armado). */
export const waMeContextSchema = z.object({
  /** Slug del tenant (origen de la card/popup). */
  tenant: z.string().min(2).max(100),
  /** Servicios elegidos (IDs). */
  servicios: z.array(z.number().int().positive()),
  /** Rango día/hora pedido (opcional). */
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  /** Profesional elegido (employee ID) si el cliente pidió uno. */
  profesionalId: z.number().int().positive().optional(),
});
export type WaMeContextInput = z.input<typeof waMeContextSchema>;
export type WaMeContextValidated = z.output<typeof waMeContextSchema>;

/**
 * Construct de wa.me: arma el destino y el mensaje con contexto.
 * - El bot pide en el chat los MÍNIMOS (nombre/apellido/edad — identidad del
 *   User), siguiendo la decisión de "formulario previo a WhatsApp DESCARTADO".
 * - `tenantPhone` (Tenant.phone, formato E.164) es el DESTINO del deep-link:
 *   wa.me abre el chat del negocio desde el WhatsApp del cliente.
 * - wa.me NO acepta el `+` del formato E.164 en el path: se normaliza en digits.
 */
export function buildWaMeUrl(context: WaMeContextValidated, tenantPhone: string): string {
  const { tenant, servicios, desde, hasta, hora, profesionalId } = context;

  const parts = [
    `Hola, quiero reservar en ${tenant}`,
    servicios.length > 0 ? `Servicios: ${servicios.join(', ')}` : undefined,
    desde ? `Desde ${desde}` : undefined,
    hora ? `a las ${hora}` : undefined,
    hasta ? `hasta ${hasta}` : undefined,
    profesionalId ? `Con el profesional ${profesionalId}` : undefined,
  ].filter(Boolean) as string[];

  const text = encodeURIComponent(parts.join(' · '));
  const digits = tenantPhone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${text}`;
}