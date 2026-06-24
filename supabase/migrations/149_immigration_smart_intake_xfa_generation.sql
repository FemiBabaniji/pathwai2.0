CREATE TABLE IF NOT EXISTS public.immigration_form_xfa_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  form_template_version_id UUID NOT NULL REFERENCES public.immigration_form_template_versions(id) ON DELETE CASCADE,
  xfa_path_template TEXT NOT NULL,
  xfa_dataset_path TEXT,
  field_type TEXT NOT NULL DEFAULT 'text',
  repeat_mode TEXT NOT NULL DEFAULT 'single'
    CHECK (repeat_mode IN ('single', 'repeat_group', 'repeat_item')),
  is_required BOOLEAN NOT NULL DEFAULT false,
  ircc_validation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'verified', 'deprecated')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (form_template_version_id, xfa_path_template),
  CHECK (jsonb_typeof(ircc_validation_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_form_xfa_paths_form_idx
  ON public.immigration_form_xfa_paths (form_template_version_id, verification_status, created_at ASC);

ALTER TABLE public.immigration_form_render_runs
  ADD COLUMN IF NOT EXISTS run_kind TEXT NOT NULL DEFAULT 'generation'
    CHECK (run_kind IN ('generation', 'preview')),
  ADD COLUMN IF NOT EXISTS profile_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS mapping_snapshot_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS xfa_catalog_snapshot_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS validation_results_json JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.immigration_form_render_runs
  ADD CONSTRAINT immigration_form_render_runs_profile_snapshot_json_check
  CHECK (jsonb_typeof(profile_snapshot_json) = 'object');

ALTER TABLE public.immigration_form_render_runs
  ADD CONSTRAINT immigration_form_render_runs_mapping_snapshot_json_check
  CHECK (jsonb_typeof(mapping_snapshot_json) = 'array');

ALTER TABLE public.immigration_form_render_runs
  ADD CONSTRAINT immigration_form_render_runs_xfa_catalog_snapshot_json_check
  CHECK (jsonb_typeof(xfa_catalog_snapshot_json) = 'array');

ALTER TABLE public.immigration_form_render_runs
  ADD CONSTRAINT immigration_form_render_runs_validation_results_json_check
  CHECK (jsonb_typeof(validation_results_json) = 'array');

ALTER TABLE public.immigration_form_render_outputs
  DROP CONSTRAINT IF EXISTS immigration_form_render_outputs_output_type_check;

ALTER TABLE public.immigration_form_render_outputs
  ADD CONSTRAINT immigration_form_render_outputs_output_type_check
  CHECK (
    output_type IN (
      'pdf',
      'manifest',
      'field_write_preview',
      'zip',
      'warning_report',
      'xfa_dataset_preview',
      'form_fill_manifest',
      'validation_results'
    )
  );

ALTER TABLE public.immigration_form_xfa_paths ENABLE ROW LEVEL SECURITY;

CREATE POLICY immigration_form_xfa_paths_tenant_select
  ON public.immigration_form_xfa_paths
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_form_xfa_paths.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_form_xfa_paths_updated_at ON public.immigration_form_xfa_paths;
CREATE TRIGGER immigration_form_xfa_paths_updated_at
  BEFORE UPDATE ON public.immigration_form_xfa_paths
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

REVOKE DELETE, TRUNCATE ON TABLE
  public.immigration_form_render_runs,
  public.immigration_form_xfa_paths
FROM PUBLIC, anon, authenticated, service_role;
