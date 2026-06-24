-- Database-backed primitive function registry and tenant execution outputs.

CREATE TABLE IF NOT EXISTS public.accelerator_primitive_functions (
  function_id TEXT PRIMARY KEY,
  function_slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  function_family TEXT NOT NULL,
  runtime_adapter TEXT NOT NULL,
  execution_mode TEXT NOT NULL CHECK (execution_mode IN ('sync', 'temporal')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'deprecated')),
  input_schema_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(input_schema_json) = 'object'),
  output_schema_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(output_schema_json) = 'object'),
  mcp_delivery_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(mcp_delivery_json) = 'object'),
  required_capabilities_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(required_capabilities_json) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(function_id)) > 0),
  CHECK (length(trim(function_slug)) > 0),
  CHECK (length(trim(runtime_adapter)) > 0)
);

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_primitive_function_bindings (
  binding_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_slug TEXT NOT NULL,
  function_id TEXT NOT NULL REFERENCES public.accelerator_primitive_functions(function_id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'disabled')),
  runtime_config_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(runtime_config_json) = 'object'),
  connected_by_actor_id TEXT,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, function_id),
  CHECK (length(trim(tenant_id)) > 0),
  CHECK (length(trim(tenant_slug)) > 0)
);

CREATE TABLE IF NOT EXISTS public.accelerator_primitive_function_invocations (
  invocation_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_slug TEXT NOT NULL,
  function_id TEXT NOT NULL REFERENCES public.accelerator_primitive_functions(function_id) ON DELETE RESTRICT,
  binding_id TEXT NOT NULL REFERENCES public.accelerator_tenant_primitive_function_bindings(binding_id) ON DELETE RESTRICT,
  actor_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('started', 'succeeded', 'failed')),
  input_hash TEXT NOT NULL,
  input_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(input_json) = 'object'),
  output_hash TEXT,
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(output_json) = 'object'),
  output_ref TEXT,
  artifact_id TEXT,
  temporal_workflow_id TEXT,
  mcp_delivery_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(mcp_delivery_json) = 'object'),
  idempotency_key TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, function_id, idempotency_key),
  CHECK (length(trim(invocation_id)) > 0),
  CHECK (length(trim(input_hash)) > 0),
  CHECK (length(trim(idempotency_key)) > 0),
  CHECK (status <> 'succeeded' OR completed_at IS NOT NULL),
  CHECK (status <> 'failed' OR completed_at IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.accelerator_directory_app_artifacts (
  artifact_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_slug TEXT NOT NULL,
  function_id TEXT NOT NULL REFERENCES public.accelerator_primitive_functions(function_id) ON DELETE RESTRICT,
  invocation_id TEXT NOT NULL REFERENCES public.accelerator_primitive_function_invocations(invocation_id) ON DELETE RESTRICT,
  app_slug TEXT NOT NULL,
  route_path TEXT NOT NULL,
  scope_managed_object_id TEXT,
  scope_member_id TEXT,
  scope_primitive_run_id TEXT,
  profile_count INTEGER NOT NULL DEFAULT 0 CHECK (profile_count >= 0),
  artifact_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(artifact_json) = 'object'),
  status TEXT NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'published', 'archived')),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, app_slug, invocation_id),
  CHECK (length(trim(artifact_id)) > 0),
  CHECK (length(trim(route_path)) > 0)
);

ALTER TABLE public.accelerator_directory_app_artifacts
  ADD COLUMN IF NOT EXISTS scope_managed_object_id TEXT,
  ADD COLUMN IF NOT EXISTS scope_member_id TEXT,
  ADD COLUMN IF NOT EXISTS scope_primitive_run_id TEXT;

UPDATE public.accelerator_directory_app_artifacts
  SET
    scope_managed_object_id = NULLIF(artifact_json #>> '{primitiveScope,managedObjectId}', ''),
    scope_member_id = NULLIF(artifact_json #>> '{primitiveScope,memberId}', ''),
    scope_primitive_run_id = NULLIF(artifact_json #>> '{primitiveScope,primitiveRunId}', '')
  WHERE
    scope_managed_object_id IS NULL
    AND scope_member_id IS NULL
    AND scope_primitive_run_id IS NULL;

CREATE INDEX IF NOT EXISTS accelerator_primitive_functions_status_idx
  ON public.accelerator_primitive_functions (status, function_family, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_tenant_primitive_bindings_tenant_idx
  ON public.accelerator_tenant_primitive_function_bindings (tenant_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_primitive_function_invocations_tenant_idx
  ON public.accelerator_primitive_function_invocations (tenant_id, function_id, started_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_directory_app_artifacts_tenant_idx
  ON public.accelerator_directory_app_artifacts (tenant_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_directory_app_artifacts_unscoped_idx
  ON public.accelerator_directory_app_artifacts (tenant_id, tenant_slug, app_slug, generated_at DESC)
  WHERE scope_managed_object_id IS NULL AND scope_member_id IS NULL AND scope_primitive_run_id IS NULL;

ALTER TABLE public.accelerator_primitive_functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tenant_primitive_function_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_primitive_function_invocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_directory_app_artifacts ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_primitive_functions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tenant_primitive_function_bindings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_primitive_function_invocations FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_directory_app_artifacts FROM anon, authenticated;

INSERT INTO public.accelerator_primitive_functions (
  function_id,
  function_slug,
  display_name,
  description,
  function_family,
  runtime_adapter,
  execution_mode,
  status,
  input_schema_json,
  output_schema_json,
  mcp_delivery_json,
  required_capabilities_json
) VALUES (
  'accelerator.directory_app.generate',
  'directory-app-generate',
  'Generate directory app',
  'Builds a tenant-scoped accelerator directory app artifact from the tenant directory runtime.',
  'directory_app',
  'accelerator.directory_app.generator.v1',
  'sync',
  'active',
  '{
    "type": "object",
    "required": ["tenantSlug"],
    "properties": {
      "tenantSlug": { "type": "string" },
      "appSlug": { "type": "string", "default": "directory" }
    },
    "additionalProperties": false
  }'::jsonb,
  '{
    "type": "object",
    "required": ["artifactId", "operatorRoutePath", "routePath", "profileCount"],
    "properties": {
      "artifactId": { "type": "string" },
      "operatorRoutePath": { "type": "string" },
      "routePath": { "type": "string" },
      "profileCount": { "type": "integer" },
      "tenantSlug": { "type": "string" }
    },
    "additionalProperties": true
  }'::jsonb,
  '{
    "legacyToolName": "execute_primitive_function",
    "toolName": "generate_directory_app",
    "structuredResult": "accelerator.primitive_function.execution_result",
    "outputRefKind": "directory_app_artifact"
  }'::jsonb,
  '["primitive.function.execute", "directory.app.generate"]'::jsonb
) ON CONFLICT (function_id) DO UPDATE SET
  function_slug = EXCLUDED.function_slug,
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  function_family = EXCLUDED.function_family,
  runtime_adapter = EXCLUDED.runtime_adapter,
  execution_mode = EXCLUDED.execution_mode,
  status = EXCLUDED.status,
  input_schema_json = EXCLUDED.input_schema_json,
  output_schema_json = EXCLUDED.output_schema_json,
  mcp_delivery_json = EXCLUDED.mcp_delivery_json,
  required_capabilities_json = EXCLUDED.required_capabilities_json,
  updated_at = now();

INSERT INTO public.accelerator_primitive_functions (
  function_id,
  function_slug,
  display_name,
  description,
  function_family,
  runtime_adapter,
  execution_mode,
  status,
  input_schema_json,
  output_schema_json,
  mcp_delivery_json,
  required_capabilities_json
) VALUES (
  'accelerator.member_objects.materialize',
  'member-objects-materialize',
  'Materialize member objects',
  'Creates tenant-scoped managed member objects from the tenant portfolio index so downstream app generators can project canonical member truth.',
  'member_objects',
  'accelerator.member_objects.materializer.v1',
  'sync',
  'active',
  '{
    "type": "object",
    "required": ["tenantSlug"],
    "properties": {
      "tenantSlug": { "type": "string" }
    },
    "additionalProperties": false
  }'::jsonb,
  '{
    "type": "object",
    "required": ["managedObjectCount", "managedObjectIds"],
    "properties": {
      "managedObjectCount": { "type": "integer" },
      "managedObjectIds": { "type": "array", "items": { "type": "string" } },
      "tenantSlug": { "type": "string" }
    },
    "additionalProperties": true
  }'::jsonb,
  '{
    "legacyToolName": "execute_primitive_function",
    "toolName": "materialize_member_objects",
    "structuredResult": "accelerator.primitive_function.execution_result",
    "outputRefKind": "managed_object_batch"
  }'::jsonb,
  '["primitive.function.execute", "managed_object.materialize"]'::jsonb
) ON CONFLICT (function_id) DO UPDATE SET
  function_slug = EXCLUDED.function_slug,
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  function_family = EXCLUDED.function_family,
  runtime_adapter = EXCLUDED.runtime_adapter,
  execution_mode = EXCLUDED.execution_mode,
  status = EXCLUDED.status,
  input_schema_json = EXCLUDED.input_schema_json,
  output_schema_json = EXCLUDED.output_schema_json,
  mcp_delivery_json = EXCLUDED.mcp_delivery_json,
  required_capabilities_json = EXCLUDED.required_capabilities_json,
  updated_at = now();

CREATE OR REPLACE FUNCTION public.record_accelerator_directory_app_generation(
  p_binding_id TEXT,
  p_tenant_id TEXT,
  p_tenant_slug TEXT,
  p_function_id TEXT,
  p_runtime_config_json JSONB,
  p_actor_id TEXT,
  p_invocation_id TEXT,
  p_input_hash TEXT,
  p_input_json JSONB,
  p_output_hash TEXT,
  p_output_json JSONB,
  p_output_ref TEXT,
  p_artifact_id TEXT,
  p_app_slug TEXT,
  p_route_path TEXT,
  p_profile_count INTEGER,
  p_artifact_json JSONB,
  p_mcp_delivery_json JSONB,
  p_idempotency_key TEXT,
  p_executed_at TIMESTAMPTZ
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_function public.accelerator_primitive_functions%ROWTYPE;
BEGIN
  SELECT *
    INTO v_function
    FROM public.accelerator_primitive_functions
    WHERE function_id = p_function_id
    FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Primitive function % was not found.', p_function_id;
  END IF;

  IF v_function.status <> 'active' THEN
    RAISE EXCEPTION 'Primitive function % is not active.', p_function_id;
  END IF;

  IF v_function.runtime_adapter <> 'accelerator.directory_app.generator.v1' THEN
    RAISE EXCEPTION 'Primitive function % is not handled by the directory app generator.', p_function_id;
  END IF;

  INSERT INTO public.accelerator_tenant_primitive_function_bindings (
    binding_id,
    tenant_id,
    tenant_slug,
    function_id,
    status,
    runtime_config_json,
    connected_by_actor_id,
    connected_at,
    updated_at
  ) VALUES (
    p_binding_id,
    p_tenant_id,
    p_tenant_slug,
    p_function_id,
    'connected',
    p_runtime_config_json,
    p_actor_id,
    p_executed_at,
    p_executed_at
  ) ON CONFLICT (tenant_id, function_id) DO UPDATE SET
    status = 'connected',
    tenant_slug = EXCLUDED.tenant_slug,
    runtime_config_json = EXCLUDED.runtime_config_json,
    connected_by_actor_id = EXCLUDED.connected_by_actor_id,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.accelerator_primitive_function_invocations (
    invocation_id,
    tenant_id,
    tenant_slug,
    function_id,
    binding_id,
    actor_id,
    status,
    input_hash,
    input_json,
    output_hash,
    output_json,
    output_ref,
    artifact_id,
    temporal_workflow_id,
    mcp_delivery_json,
    idempotency_key,
    started_at,
    completed_at,
    error_message,
    created_at,
    updated_at
  ) VALUES (
    p_invocation_id,
    p_tenant_id,
    p_tenant_slug,
    p_function_id,
    p_binding_id,
    p_actor_id,
    'succeeded',
    p_input_hash,
    p_input_json,
    p_output_hash,
    p_output_json,
    p_output_ref,
    p_artifact_id,
    NULL,
    p_mcp_delivery_json,
    p_idempotency_key,
    p_executed_at,
    p_executed_at,
    NULL,
    p_executed_at,
    p_executed_at
  ) ON CONFLICT (invocation_id) DO UPDATE SET
    status = 'succeeded',
    output_hash = EXCLUDED.output_hash,
    output_json = EXCLUDED.output_json,
    output_ref = EXCLUDED.output_ref,
    artifact_id = EXCLUDED.artifact_id,
    mcp_delivery_json = EXCLUDED.mcp_delivery_json,
    completed_at = EXCLUDED.completed_at,
    error_message = NULL,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.accelerator_directory_app_artifacts (
    artifact_id,
    tenant_id,
    tenant_slug,
    function_id,
    invocation_id,
    app_slug,
    route_path,
    scope_managed_object_id,
    scope_member_id,
    scope_primitive_run_id,
    profile_count,
    artifact_json,
    status,
    generated_at,
    created_at
  ) VALUES (
    p_artifact_id,
    p_tenant_id,
    p_tenant_slug,
    p_function_id,
    p_invocation_id,
    p_app_slug,
    p_route_path,
    NULLIF(p_artifact_json #>> '{primitiveScope,managedObjectId}', ''),
    NULLIF(p_artifact_json #>> '{primitiveScope,memberId}', ''),
    NULLIF(p_artifact_json #>> '{primitiveScope,primitiveRunId}', ''),
    p_profile_count,
    p_artifact_json,
    'generated',
    p_executed_at,
    p_executed_at
  ) ON CONFLICT (artifact_id) DO UPDATE SET
    route_path = EXCLUDED.route_path,
    scope_managed_object_id = EXCLUDED.scope_managed_object_id,
    scope_member_id = EXCLUDED.scope_member_id,
    scope_primitive_run_id = EXCLUDED.scope_primitive_run_id,
    profile_count = EXCLUDED.profile_count,
    artifact_json = EXCLUDED.artifact_json,
    status = 'generated',
    generated_at = EXCLUDED.generated_at;

  RETURN jsonb_build_object(
    'bindingId', p_binding_id,
    'invocationId', p_invocation_id,
    'artifactId', p_artifact_id,
    'functionId', p_function_id,
    'tenantId', p_tenant_id,
    'tenantSlug', p_tenant_slug,
    'operatorRoutePath', p_output_json->>'operatorRoutePath',
    'routePath', p_route_path,
    'profileCount', p_profile_count,
    'outputRef', p_output_ref,
    'status', 'succeeded'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_accelerator_directory_app_generation(
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  JSONB,
  TEXT,
  TEXT,
  TEXT,
  JSONB,
  TEXT,
  JSONB,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  INTEGER,
  JSONB,
  JSONB,
  TEXT,
  TIMESTAMPTZ
) TO service_role;
