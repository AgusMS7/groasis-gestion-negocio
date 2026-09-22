import { describe, expect, it } from 'vitest';
import {
  buildWaMeUrl,
  phoneNumberSchema,
  waMeContextSchema,
  whatsappIdentitySchema,
} from './whatsapp';

describe('whatsapp validators', () => {
  describe('phoneNumberSchema', () => {
    it('acepta E.164 (+5491112345678)', () => {
      expect(phoneNumberSchema.safeParse('+5491112345678').success).toBe(true);
    });

    it('rechaza sin +, con espacios o demasiado corto', () => {
      expect(phoneNumberSchema.safeParse('5491112345678').success).toBe(false);
      expect(phoneNumberSchema.safeParse('+11 1234').success).toBe(false);
      expect(phoneNumberSchema.safeParse('+123').success).toBe(false);
    });
  });

  describe('whatsappIdentitySchema (mínimos que pide el bot)', () => {
    it('acepta name/surname/age validos', () => {
      const res = whatsappIdentitySchema.safeParse({ name: 'Ana', surname: 'García', age: 24 });
      expect(res.success).toBe(true);
    });

    it('rechaza identidad incompleta', () => {
      expect(whatsappIdentitySchema.safeParse({ name: 'Ana', age: 24 }).success).toBe(false);
      expect(whatsappIdentitySchema.safeParse({ name: '', surname: 'G', age: 24 }).success).toBe(false);
    });
  });

  describe('waMeContextSchema', () => {
    it('acepta un contexto mínimo (solo tenant y servicios)', () => {
      const res = waMeContextSchema.safeParse({ tenant: 'barberia-lanus', servicios: [1, 2] });
      expect(res.success).toBe(true);
    });

    it('rechaza fecha/hora mal formadas', () => {
      expect(
        waMeContextSchema.safeParse({ tenant: 'x', servicios: [1], desde: '07-09-2026' }).success,
      ).toBe(false);
      expect(
        waMeContextSchema.safeParse({ tenant: 'x', servicios: [1], hora: '25:00' }).success,
      ).toBe(false);
    });
  });

  describe('buildWaMeUrl', () => {
    const base = { tenant: 'barberia-lanus', servicios: [1, 2] };
    const phone = '+5491161234567';

    it('arma wa.me con digits del negocio (sin +) y texto pre-armado', () => {
      const url = buildWaMeUrl(base, phone);
      expect(url).toMatch(/^https:\/\/wa\.me\/5491161234567\?text=/);
      expect(decodeURIComponent(url)).toContain('Hola, quiero reservar en barberia-lanus');
      expect(decodeURIComponent(url)).toContain('Servicios: 1, 2');
    });

    it('incluye rango día/hora y profesional cuando vienen', () => {
      const url = buildWaMeUrl(
        { ...base, desde: '2026-09-07', hora: '18:00', profesionalId: 3 },
        phone,
      );
      const msg = decodeURIComponent(url);
      expect(msg).toContain('Desde 2026-09-07');
      expect(msg).toContain('a las 18:00');
      expect(msg).toContain('Con el profesional 3');
    });
  });
});