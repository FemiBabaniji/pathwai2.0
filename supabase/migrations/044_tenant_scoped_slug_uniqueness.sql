-- ============================================================================
-- 044: Tenant-scoped slug uniqueness
-- ============================================================================
-- 043 introduced tenant-local unique indexes for clients and engagements.
-- Drop the legacy global unique constraints so different tenants can reuse
-- the same slugs, while keeping orphaned/null-tenant rows unique.

ALTER TABLE clients
  DROP CONSTRAINT IF EXISTS clients_slug_key;

ALTER TABLE engagements
  DROP CONSTRAINT IF EXISTS engagements_slug_key;

CREATE UNIQUE INDEX IF NOT EXISTS clients_null_tenant_slug_key
  ON clients(slug)
  WHERE tenant_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS engagements_null_tenant_slug_key
  ON engagements(slug)
  WHERE tenant_id IS NULL;
