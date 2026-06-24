-- Authenticated member sessions may read founder-bank current aggregates, but
-- gated_json stays behind privileged server/service-role boundaries.
REVOKE SELECT ON TABLE public.accelerator_founder_profiles_current
  FROM authenticated, anon;
GRANT SELECT (
  founder_id,
  tenant_id,
  portal_id,
  schema_version,
  current_json,
  created_at,
  updated_at
) ON TABLE public.accelerator_founder_profiles_current
  TO authenticated, anon;

REVOKE SELECT ON TABLE public.accelerator_venture_profiles_current
  FROM authenticated, anon;
GRANT SELECT (
  venture_id,
  tenant_id,
  portal_id,
  schema_version,
  current_json,
  created_at,
  updated_at
) ON TABLE public.accelerator_venture_profiles_current
  TO authenticated, anon;

REVOKE SELECT ON TABLE public.accelerator_program_context_current
  FROM authenticated, anon;
GRANT SELECT (
  portal_id,
  tenant_id,
  founder_id,
  venture_id,
  schema_version,
  current_json,
  created_at,
  updated_at
) ON TABLE public.accelerator_program_context_current
  TO authenticated, anon;

REVOKE SELECT ON TABLE public.accelerator_relationship_context_current
  FROM authenticated, anon;
GRANT SELECT (
  portal_id,
  tenant_id,
  founder_id,
  venture_id,
  schema_version,
  current_json,
  created_at,
  updated_at
) ON TABLE public.accelerator_relationship_context_current
  TO authenticated, anon;
