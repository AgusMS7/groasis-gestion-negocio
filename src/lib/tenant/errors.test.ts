import { describe, expect, test } from 'vitest';

import {
  InvalidTenantSlugError,
  InvalidTenantIdError,
  MissingTenantContextError,
  TenantNotFoundError,
} from './errors';

describe('errores específicos de tenant', () => {
  test('InvalidTenantSlugError con un slug inválido, devuelve nombre y mensaje descriptivo', () => {
    const err = new InvalidTenantSlugError('WEIRD_SLUG');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('InvalidTenantSlugError');
    expect(err.message).toContain('WEIRD_SLUG');
    expect(err.message).toContain('Slug inválido');
  });

  test('InvalidTenantIdError con un tenantId no numérico', () => {
    const err = new InvalidTenantIdError('abc');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('InvalidTenantIdError');
    expect(err.message).toContain('abc');
  });

  test('MissingTenantContextError', () => {
    const err = new MissingTenantContextError();
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('MissingTenantContextError');
    expect(err.message).toContain('x-tenant-slug');
  });

  test('TenantNotFoundError con el slug', () => {
    const err = new TenantNotFoundError('no-existe');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('TenantNotFoundError');
    expect(err.message).toContain('no-existe');
  });

  test('todos extienden Error (subclases directas)', () => {
    expect(new InvalidTenantSlugError('x').constructor.name).toBe('InvalidTenantSlugError');
    expect(new InvalidTenantIdError(0).constructor.name).toBe('InvalidTenantIdError');
    expect(new MissingTenantContextError().constructor.name).toBe('MissingTenantContextError');
    expect(new TenantNotFoundError('x').constructor.name).toBe('TenantNotFoundError');
  });
});