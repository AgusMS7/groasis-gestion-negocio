import { describe, expect, it } from 'vitest';
import {
  onlyFavoritesSchema,
  toggleFavoriteQuerySchema,
  toggleFavoriteSchema,
} from './favorites';

describe('favorites validators', () => {
  describe('toggleFavoriteSchema', () => {
    it('acepta un tenantId entero positivo', () => {
      const res = toggleFavoriteSchema.safeParse({ tenantId: 42 });
      expect(res.success).toBe(true);
    });

    it('rechaza tenantId no numérico', () => {
      expect(toggleFavoriteSchema.safeParse({ tenantId: '42' }).success).toBe(false);
    });

    it('rechaza tenantId <= 0', () => {
      expect(toggleFavoriteSchema.safeParse({ tenantId: 0 }).success).toBe(false);
      expect(toggleFavoriteSchema.safeParse({ tenantId: -3 }).success).toBe(false);
    });
  });

  describe('toggleFavoriteQuerySchema', () => {
    it('convierte un string numérico a number', () => {
      const res = toggleFavoriteQuerySchema.safeParse({ tenantId: '42' });
      expect(res.success).toBe(true);
      if (res.success) expect(res.data.tenantId).toBe(42);
    });

    it('rechaza un string no numérico', () => {
      expect(toggleFavoriteQuerySchema.safeParse({ tenantId: 'abc' }).success).toBe(false);
    });
  });

  describe('onlyFavoritesSchema', () => {
    it('interpreta "true"/"1" como favoritas', () => {
      expect(onlyFavoritesSchema.safeParse({ favoritas: 'true' }).success).toBe(true);
      if (onlyFavoritesSchema.safeParse({ favoritas: '1' }).success) {
        expect(onlyFavoritesSchema.safeParse({ favoritas: '1' }).data?.favoritas).toBe(true);
      }
    });

    it('interpreta "false"/"0" como no-favoritas, y ausencia como false (por la transform)', () => {
      const res = onlyFavoritesSchema.safeParse({ favoritas: 'false' });
      expect(res.success).toBe(true);
      if (res.success) expect(res.data.favoritas).toBe(false);

      const absent = onlyFavoritesSchema.safeParse({});
      expect(absent.success).toBe(true);
      if (absent.success) expect(absent.data.favoritas).toBe(false);
    });
  });
});