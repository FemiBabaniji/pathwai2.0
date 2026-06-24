-- Repair portal instance contract columns required by state-engine provisioning.

ALTER TABLE public.accelerator_portal_instances
  ADD COLUMN IF NOT EXISTS access_mode TEXT NOT NULL DEFAULT 'relationship_tuples' CHECK (access_mode IN (
    'relationship_tuples',
    'selected_users',
    'tenant_members'
  )),
  ADD COLUMN IF NOT EXISTS selected_user_count INTEGER NOT NULL DEFAULT 0 CHECK (selected_user_count >= 0),
  ADD COLUMN IF NOT EXISTS access_policy_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS app_runtime_json JSONB,
  ADD COLUMN IF NOT EXISTS instantiated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

NOTIFY pgrst, 'reload schema';
