import { describe, expect, test, vi, beforeEach } from 'vitest';

import {
  InvalidTenantSlugError,
  InvalidTenantIdError,
  MissingTenantContextError,
  TenantNotFoundError,
} from './errors';

// ---------- mocks ----------

// `vi.hoisted` declara referencias disponibles dentro de `vi.mock` (hoisteado).
const { mockFindUnique, mockExecuteRaw, mockTransaction, headerStore } = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
  mockExecuteRaw: vi.fn(),
  mockTransaction: vi.fn(),
  headerStore: new Map<string, string>(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn(() => Promise.resolve(headerStore)),
}));

vi.mock('@/lib/prisma/db', () => ({
  db: {
    tenant: {
      findUnique: mockFindUnique,
    },
    $transaction: mockTransaction,
  },
}));

// Importar después de configurar los mocks (vi.mock se hoistinga en Vitest).
import { getTenantIdBySlug, withTenant, withTenantContext } from './index';

beforeEach(() => {
  vi.clearAllMocks();
  headerStore.clear();
});

// ---------- getTenantIdBySlug ----------

describe('getTenantIdBySlug', () => {
  test('devuelve el tenantId cuando el slug existe', async () => {
    mockFindUnique.mockResolvedValue({ id: 42 });

    const result = await getTenantIdBySlug('mi-barberia');

    expect(result).toBe(42);
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { slug: 'mi-barberia' },
      select: { id: true },
    });
  });

  test('devuelve null cuando el slug no existe', async () => {
    mockFindUnique.mockResolvedValue(null);

    const result = await getTenantIdBySlug('no-existe');

    expect(result).toBeNull();
  });

  test('lanza InvalidTenantSlugError con slug vacío', async () => {
    await expect(getTenantIdBySlug('')).rejects.toThrow(InvalidTenantSlugError);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  test('lanza InvalidTenantSlugError con slug con formato inválido', async () => {
    await expect(getTenantIdBySlug('A_-espacio')).rejects.toThrow(InvalidTenantSlugError);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });
});

// ---------- withTenant ----------

describe('withTenant', () => {
  test('setea app.tenant_id en la transacción y ejecuta el callback', async () => {
    const fakeTx = { $executeRaw: mockExecuteRaw };
    // El mock simula el comportamiento real: `$transaction(fn)` llama a `fn(fakeTx)`.
    mockTransaction.mockImplementation(
      (fn: (tx: typeof fakeTx) => Promise<unknown>) => fn(fakeTx),
    );

    const callback = vi.fn().mockResolvedValue('resultado');
    const result = await withTenant(7, callback);

    expect(mockTransaction).toHaveBeenCalled();
    expect(mockExecuteRaw).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(fakeTx);
    expect(result).toBe('resultado');
  });

  test('lanza InvalidTenantIdError con tenantId = 0', async () => {
    await expect(withTenant(0, vi.fn())).rejects.toThrow(InvalidTenantIdError);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  test('lanza InvalidTenantIdError con tenantId negativo', async () => {
    await expect(withTenant(-5, vi.fn())).rejects.toThrow(InvalidTenantIdError);
  });

  test('lanza InvalidTenantIdError con NaN', async () => {
    await expect(withTenant(NaN, vi.fn())).rejects.toThrow(InvalidTenantIdError);
  });
});

// ---------- withTenantContext ----------

describe('withTenantContext', () => {
  test('resuelve el slug del header, busca el tenantId y ejecuta el callback', async () => {
    headerStore.set('x-tenant-slug', 'mi-salon');
    mockFindUnique.mockResolvedValue({ id: 99 });

    const fakeTx = { $executeRaw: mockExecuteRaw };
    mockTransaction.mockImplementation(
      (fn: (tx: typeof fakeTx) => Promise<unknown>) => fn(fakeTx),
    );

    const callback = vi.fn().mockResolvedValue({ count: 3 });
    const result = await withTenantContext(callback);

    expect(result).toEqual({ count: 3 });
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { slug: 'mi-salon' },
      select: { id: true },
    });
    expect(mockTransaction).toHaveBeenCalled();
  });

  test('lanza MissingTenantContextError cuando falta el header x-tenant-slug', async () => {
    // headerStore está vacío (beforeEach limpia)
    await expect(withTenantContext(vi.fn())).rejects.toThrow(MissingTenantContextError);
    expect(mockFindUnique).not.toHaveBeenCalled();
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  test('lanza TenantNotFoundError cuando el slug no existe en la BD', async () => {
    headerStore.set('x-tenant-slug', 'fantasma');
    mockFindUnique.mockResolvedValue(null);

    await expect(withTenantContext(vi.fn())).rejects.toThrow(TenantNotFoundError);
    expect(mockTransaction).not.toHaveBeenCalled();
  });
});
