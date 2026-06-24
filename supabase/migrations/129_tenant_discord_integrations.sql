-- ============================================================================
-- 129: Tenant-scoped Discord operator connections
-- ============================================================================

CREATE TABLE IF NOT EXISTS tenant_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  credentials TEXT,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  lifecycle_state TEXT,
  readiness_reasons TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tenant_integrations_provider_check CHECK (provider IN ('discord')),
  CONSTRAINT tenant_integrations_tenant_provider_key UNIQUE (tenant_id, provider)
);

CREATE INDEX IF NOT EXISTS tenant_integrations_tenant_id_idx
  ON public.tenant_integrations(tenant_id);

ALTER TABLE public.tenant_integrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_integrations_admin_access ON public.tenant_integrations;
CREATE POLICY tenant_integrations_admin_access ON public.tenant_integrations
  FOR ALL USING (true)
  WITH CHECK (true);

DROP TRIGGER IF EXISTS update_tenant_integrations_updated_at ON public.tenant_integrations;
CREATE TRIGGER update_tenant_integrations_updated_at
  BEFORE UPDATE ON public.tenant_integrations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
