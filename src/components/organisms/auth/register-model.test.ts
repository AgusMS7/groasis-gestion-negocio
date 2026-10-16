import { describe, expect, test } from 'vitest';

import { firstPendingStep, sanitizeAgeInput } from './register-model';

describe('sanitizeAgeInput', () => {
  test('deja pasar dígitos y vacío', () => {
    expect(sanitizeAgeInput('')).toBe('');
    expect(sanitizeAgeInput('25')).toBe('25');
    expect(sanitizeAgeInput('0')).toBe('0');
  });

  test('el menos no entra ni tipeado ni pegado', () => {
    expect(sanitizeAgeInput('-')).toBe('');
    expect(sanitizeAgeInput('-5')).toBe('5');
    expect(sanitizeAgeInput('--3')).toBe('3');
  });

  test('no toca nada más (Zod valida el resto)', () => {
    expect(sanitizeAgeInput('12a')).toBe('12a');
  });
});

describe('firstPendingStep', () => {
  test('sin completados abre en el primero', () => {
    expect(firstPendingStep(undefined)).toBe(0);
  });

  test('salta los pasos que ya trajo el proveedor', () => {
    expect(firstPendingStep({ 0: 'a', 1: 'b' })).toBe(2);
  });
});
