-- Forward migration for directory app artifact scope columns after migration 211.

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

CREATE INDEX IF NOT EXISTS accelerator_directory_app_artifacts_unscoped_idx
  ON public.accelerator_directory_app_artifacts (tenant_id, tenant_slug, app_slug, generated_at DESC)
  WHERE scope_managed_object_id IS NULL AND scope_member_id IS NULL AND scope_primitive_run_id IS NULL;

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
