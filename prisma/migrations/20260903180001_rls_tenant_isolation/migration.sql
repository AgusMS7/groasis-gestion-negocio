-- ============================================================================
-- RLS (Row-Level Security) — tenant isolation
-- ============================================================================
-- Each tenant-scoped table gets a symmetric policy:
--   USING  (read):  "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::int
--   WITH CHECK (write): same expression
--
-- IMPORTANTE sobre fail-closed (verificado en Neon 2026-09-03):
--   * current_setting('app.tenant_id', true) con flag "missing ok" devuelve NULL
--     cuando la variable NUNCA se seteo en la sesion.
--   * PERO en Neon, tras un set_config(..., true) en una transaccion previa y su COMMIT,
--     la variable QUEDA REGISTRADA en la sesion con valor "" (cadena vacia), NO como
--     inexistente. Entonces en la siguiente transaccion current_setting(..., true)
--     devuelve "" (no NULL).
--   * ""::int lanza "invalid input syntax for type integer" (error), rompiendo el
--     fail-closed esperado (0 filas).
--   * Solucion: NULLIF(current_setting(...), '')::int convierte "" y NULL a NULL
--     -> la politica evalua a NULL (no true) -> 0 filas -> fail-closed correcto sin error.
--
-- The app sets this variable inside each transaction via:
--   SELECT set_config('app.tenant_id', '<id>', true)
-- The third argument (is_local=true) scopes it to the current transaction only,
-- which is safe with PgBouncer transaction-mode pooling.
--
-- REQUISITO ROL (verificado 2026-09-03): la app DEBE conectarse con un rol de
-- aplicacion SIN `BYPASSRLS`. En Neon, `neondb_owner` (y roles creados via API/CLI)
-- tienen `BYPASSRLS=true` y IGNORAN todas las policies. Crear el rol con SQL:
--   CREATE ROLE app_user WITH LOGIN PASSWORD '...' NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB;
-- y otorgar permisos: GRANT USAGE ON SCHEMA public; GRANT SELECT,INSERT,UPDATE,DELETE
-- ON ALL TABLES IN SCHEMA public; GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public.
-- `neondb_owner` queda SOLO para migraciones/jobs admin.
--
-- Tables WITHOUT RLS (global, not tenant-scoped):
--   Tenant, Service, User, Account, VerificationToken, WhatsappContact
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
  tenant_scoped_tables TEXT[] := ARRAY[
    'UserTenant',
    'Employee',
    'TenantService',
    'EmployeeService',
    'EmployeeHour',
    'EmployeeHourDay',
    'Exception',
    'Booking',
    'BookingService',
    'Address',
    'MapsInfo',
    'BusinessHour',
    'BusinessHourDay'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_scoped_tables LOOP
    -- Enable RLS (disabled by default on new tables)
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);

    -- Force RLS (applies even to table owner / superuser).
    -- Without this, the owner bypasses policies.
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);

    -- Drop existing policy if any (idempotent for re-runs)
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', tbl);

    -- Create symmetric policy: USING (read) + WITH CHECK (write)
    -- Both use the same expression for consistency.
    -- NULLIF(..., '') convierte "" v NULL a NULL -> fail-closed (0 filas, sin error).
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I '
      'USING ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), '''')::int) '
      'WITH CHECK ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), '''')::int)',
      tbl
    );
  END LOOP;
END $$;
