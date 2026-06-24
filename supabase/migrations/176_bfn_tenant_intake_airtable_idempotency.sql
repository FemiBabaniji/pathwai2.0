-- ============================================================================
-- 176: BFN tenant intake Airtable idempotency
-- ============================================================================
-- Duplicate Airtable automations for the same record should never attach the
-- same BFN tenant-intake source to multiple portals.

CREATE UNIQUE INDEX IF NOT EXISTS engagement_observation_sources_bfn_tenant_intake_ref_key
  ON public.engagement_observation_sources (tenant_id, source_kind, provider, connection_ref)
  WHERE source_kind = 'bfn_tenant_intake_airtable'
    AND provider = 'airtable_tenant_intake'
    AND connection_ref IS NOT NULL;
