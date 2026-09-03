-- AlterTable: Add slug to Tenant (URL-friendly identifier for path-based resolution)
ALTER TABLE "Tenant" ADD COLUMN "slug" VARCHAR(100);

-- Backfill existing tenants: slug from lowercase name with spaces → hyphens
UPDATE "Tenant" SET "slug" = LOWER(REPLACE("name", ' ', '-'));

-- Make slug NOT NULL after backfill
ALTER TABLE "Tenant" ALTER COLUMN "slug" SET NOT NULL;

-- Unique index on slug (already created by Prisma @unique, but explicit for clarity)
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- AlterTable: Add tenantId to Employee (denormalized for RLS)
ALTER TABLE "Employee" ADD COLUMN "tenantId" INTEGER;

-- Backfill from UserTenant (Employee → UserTenant → tenantId)
UPDATE "Employee" e SET "tenantId" = ut."tenantId" FROM "UserTenant" ut WHERE e."userTenantId" = ut."id";

-- Make tenantId NOT NULL after backfill
ALTER TABLE "Employee" ALTER COLUMN "tenantId" SET NOT NULL;

-- FK to Tenant
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Index for RLS (tenantId as leader)
CREATE INDEX "Employee_tenantId_idx" ON "Employee"("tenantId");
