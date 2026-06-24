CREATE TABLE IF NOT EXISTS public.accelerator_tenant_preset_registry (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  enabled_pages TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  theme_preset_key TEXT NOT NULL,
  shell_preset_key TEXT NOT NULL,
  workspace_structure_key TEXT NOT NULL,
  widget_set_key TEXT NOT NULL,
  documents_filter_capability_preset_key TEXT NOT NULL,
  documents_filter_system JSONB,
  terminology_profile_key TEXT NOT NULL,
  intake_mapping_profile_key TEXT NOT NULL,
  source_mapping_profile_key TEXT NOT NULL,
  notification_preset_key TEXT NOT NULL,
  capability_preset_key TEXT NOT NULL,
  security_profile TEXT NOT NULL,
  directory_access_policy TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT accelerator_tenant_preset_registry_key_not_blank
    CHECK (length(trim(key)) > 0),
  CONSTRAINT accelerator_tenant_preset_registry_name_not_blank
    CHECK (length(trim(name)) > 0),
  CONSTRAINT accelerator_tenant_preset_registry_documents_filter_system_shape
    CHECK (
      documents_filter_system IS NULL
      OR jsonb_typeof(documents_filter_system) = 'object'
    )
);

CREATE INDEX IF NOT EXISTS idx_accelerator_tenant_preset_registry_active
  ON public.accelerator_tenant_preset_registry(is_active, key);

ALTER TABLE public.accelerator_tenant_preset_registry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Accelerator tenant preset registry readable"
  ON public.accelerator_tenant_preset_registry;
CREATE POLICY "Accelerator tenant preset registry readable"
  ON public.accelerator_tenant_preset_registry
  FOR SELECT
  USING (true);

INSERT INTO public.accelerator_tenant_preset_registry (
  key,
  name,
  enabled_pages,
  theme_preset_key,
  shell_preset_key,
  workspace_structure_key,
  widget_set_key,
  documents_filter_capability_preset_key,
  documents_filter_system,
  terminology_profile_key,
  intake_mapping_profile_key,
  source_mapping_profile_key,
  notification_preset_key,
  capability_preset_key,
  security_profile,
  directory_access_policy,
  description,
  is_active
)
VALUES
  (
    'bfn_networking',
    'BFN Networking',
    ARRAY['directory', 'fleet', 'requests', 'results', 'campaigns', 'questionnaires', 'records', 'ask', 'rollout', 'settings']::TEXT[],
    'accelerator_editorial',
    'accelerator_editorial_shell',
    'founder_portfolio_editorial_v1',
    'accelerator_founder_portfolio_editorial_v1',
    'founder_portfolio_default_v1',
    NULL,
    'default_founder_networking_v1',
    'bfn_founder_intake_v1',
    'bfn_airtable_founder_intake_v1',
    'bfn_founder_notifications_v1',
    'networking_default',
    'standard',
    'member_or_portal_holder',
    'Editorial networking-first founder experience tuned for the BFN incubator.',
    true
  ),
  (
    'immigration_workspace_accelerator_v1',
    'Immigration Workspace',
    ARRAY['directory', 'fleet', 'requests', 'results', 'questionnaires', 'ask', 'rollout', 'settings']::TEXT[],
    'accelerator_editorial',
    'accelerator_editorial_shell',
    'immigration_reference_stack_v1',
    'immigration_workspace_matter_v2',
    'immigration_workspace_default_v1',
    NULL,
    'immigration_workspace_bracketed_v1',
    'bfn_founder_intake_v1',
    'bfn_airtable_founder_intake_v1',
    'bfn_founder_notifications_v1',
    'networking_default',
    'sensitive_documents',
    'member_or_portal_holder',
    'Accelerator-backed immigration workspace preset with bracketed client and matter terminology.',
    true
  ),
  (
    'generic_accelerator',
    'Generic Accelerator',
    ARRAY['directory', 'fleet', 'requests', 'results', 'campaigns', 'questionnaires', 'records', 'ask', 'rollout', 'settings']::TEXT[],
    'generic_founder_portfolio',
    'shared_founder_portfolio_shell',
    'generic_founder_portfolio_v1',
    'accelerator_founder_portfolio_v1',
    'founder_portfolio_default_v1',
    NULL,
    'default_founder_networking_v1',
    'generic_founder_networking_v1',
    'generic_airtable_founder_intake_v1',
    'generic_founder_notifications_v1',
    'networking_default',
    'standard',
    'tenant_members_only',
    'Shared baseline founder-networking product for accelerator tenants.',
    true
  )
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  enabled_pages = EXCLUDED.enabled_pages,
  theme_preset_key = EXCLUDED.theme_preset_key,
  shell_preset_key = EXCLUDED.shell_preset_key,
  workspace_structure_key = EXCLUDED.workspace_structure_key,
  widget_set_key = EXCLUDED.widget_set_key,
  documents_filter_capability_preset_key = EXCLUDED.documents_filter_capability_preset_key,
  documents_filter_system = EXCLUDED.documents_filter_system,
  terminology_profile_key = EXCLUDED.terminology_profile_key,
  intake_mapping_profile_key = EXCLUDED.intake_mapping_profile_key,
  source_mapping_profile_key = EXCLUDED.source_mapping_profile_key,
  notification_preset_key = EXCLUDED.notification_preset_key,
  capability_preset_key = EXCLUDED.capability_preset_key,
  security_profile = EXCLUDED.security_profile,
  directory_access_policy = EXCLUDED.directory_access_policy,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = now();
