import { describe, expect, test } from 'vitest';

import { limpiarMarcadorOAuthPending, tieneMarcadorOAuthPending } from './oauth-marker';

describe('marcador ?oauth=pending (fallback del popup OAuth)', () => {
  test('reconoce el marcador que deja /oauth/finish', () => {
    expect(tieneMarcadorOAuthPending('?oauth=pending')).toBe(true);
  });

  test('no lo confunde con otro valor de oauth ni con otra query', () => {
    expect(tieneMarcadorOAuthPending('?oauth=done')).toBe(false);
    expect(tieneMarcadorOAuthPending('?q=barberia')).toBe(false);
    expect(tieneMarcadorOAuthPending('')).toBe(false);
  });

  test('limpia el marcador y deja el resto de la query', () => {
    expect(limpiarMarcadorOAuthPending('?oauth=pending')).toBe('');
    expect(limpiarMarcadorOAuthPending('?oauth=pending&q=barberia')).toBe('?q=barberia');
    expect(limpiarMarcadorOAuthPending('?q=barberia&oauth=pending')).toBe('?q=barberia');
  });

  test('limpiar es idempotente y no pisa un oauth que no es el marcador', () => {
    expect(limpiarMarcadorOAuthPending(limpiarMarcadorOAuthPending('?oauth=pending'))).toBe('');
    expect(limpiarMarcadorOAuthPending('?oauth=otro')).toBe('?oauth=otro');
  });
});