-- Follow-up transaction helpers for deferred audit item #4.
-- Supabase client calls cannot create a real multi-statement transaction from
-- application code, so the write clusters that need all-or-nothing semantics
-- live here as RPCs.

CREATE OR REPLACE FUNCTION public.tenant_onboarding_ensure_progress(
  p_tenant_id UUID
)
RETURNS public.tenant_onboarding_progress
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.tenant_onboarding_progress%ROWTYPE;
BEGIN
  INSERT INTO public.tenant_onboarding_progress (tenant_id)
  VALUES (p_tenant_id)
  ON CONFLICT (tenant_id) DO NOTHING;

  SELECT *
  INTO v_row
  FROM public.tenant_onboarding_progress
  WHERE tenant_id = p_tenant_id;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.tenant_onboarding_mark_step_complete(
  p_tenant_id UUID,
  p_step_key TEXT
)
RETURNS public.tenant_onboarding_progress
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.tenant_onboarding_progress%ROWTYPE;
BEGIN
  IF NULLIF(btrim(p_step_key), '') IS NULL THEN
    RAISE EXCEPTION 'tenant_onboarding_mark_step_complete requires a non-empty step key';
  END IF;

  PERFORM public.tenant_onboarding_ensure_progress(p_tenant_id);

  UPDATE public.tenant_onboarding_progress
  SET completed_step_keys = CASE
    WHEN completed_step_keys @> jsonb_build_array(p_step_key) THEN completed_step_keys
    ELSE completed_step_keys || jsonb_build_array(p_step_key)
  END
  WHERE tenant_id = p_tenant_id;

  SELECT *
  INTO v_row
  FROM public.tenant_onboarding_progress
  WHERE tenant_id = p_tenant_id;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.tenant_onboarding_set_completed_at_if_missing(
  p_tenant_id UUID,
  p_completed_at TIMESTAMPTZ DEFAULT now()
)
RETURNS public.tenant_onboarding_progress
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.tenant_onboarding_progress%ROWTYPE;
BEGIN
  PERFORM public.tenant_onboarding_ensure_progress(p_tenant_id);

  UPDATE public.tenant_onboarding_progress
  SET completed_at = COALESCE(completed_at, p_completed_at)
  WHERE tenant_id = p_tenant_id;

  SELECT *
  INTO v_row
  FROM public.tenant_onboarding_progress
  WHERE tenant_id = p_tenant_id;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.tenant_onboarding_set_banner_dismissal(
  p_tenant_id UUID,
  p_dismissed_banner_at TIMESTAMPTZ,
  p_metadata JSONB DEFAULT NULL
)
RETURNS public.tenant_onboarding_progress
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.tenant_onboarding_progress%ROWTYPE;
BEGIN
  PERFORM public.tenant_onboarding_ensure_progress(p_tenant_id);

  UPDATE public.tenant_onboarding_progress
  SET dismissed_banner_at = p_dismissed_banner_at,
      metadata = CASE
        WHEN p_metadata IS NULL THEN metadata
        ELSE p_metadata
      END
  WHERE tenant_id = p_tenant_id;

  SELECT *
  INTO v_row
  FROM public.tenant_onboarding_progress
  WHERE tenant_id = p_tenant_id;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.privacy_run_subject_export(
  p_tenant_id UUID,
  p_subject_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_email TEXT := lower(btrim(COALESCE(p_subject_email, '')));
  v_generated_at TIMESTAMPTZ := now();
  v_tenant_invitations_rows JSONB := '[]'::jsonb;
  v_tenant_invitations_count INTEGER := 0;
  v_membership_audit_rows JSONB := '[]'::jsonb;
  v_membership_audit_count INTEGER := 0;
  v_subject_consents_rows JSONB := '[]'::jsonb;
  v_subject_consents_count INTEGER := 0;
BEGIN
  IF v_email = '' THEN
    RAISE EXCEPTION 'privacy_run_subject_export requires a non-empty subject email';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb), COUNT(*)
  INTO v_tenant_invitations_rows, v_tenant_invitations_count
  FROM public.tenant_invitations t
  WHERE t.tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(t.email, ''))) = v_email;

  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb), COUNT(*)
  INTO v_membership_audit_rows, v_membership_audit_count
  FROM public.tenant_membership_audit_events t
  WHERE t.tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(t.subject_email, ''))) = v_email;

  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb), COUNT(*)
  INTO v_subject_consents_rows, v_subject_consents_count
  FROM public.subject_consents t
  WHERE t.tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(t.subject_email, ''))) = v_email;

  RETURN jsonb_build_object(
    'bundle',
    jsonb_build_object(
      'subjectEmail', v_email,
      'tenantId', p_tenant_id::text,
      'generatedAt', v_generated_at,
      'rows',
      jsonb_build_object(
        'tenant_invitations', v_tenant_invitations_rows,
        'tenant_membership_audit_events', v_membership_audit_rows,
        'subject_consents', v_subject_consents_rows
      )
    ),
    'scan',
    jsonb_build_array(
      jsonb_build_object('table', 'tenant_invitations', 'rowsAffected', v_tenant_invitations_count),
      jsonb_build_object('table', 'tenant_membership_audit_events', 'rowsAffected', v_membership_audit_count),
      jsonb_build_object('table', 'subject_consents', 'rowsAffected', v_subject_consents_count)
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.privacy_run_subject_deletion(
  p_tenant_id UUID,
  p_subject_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_email TEXT := lower(btrim(COALESCE(p_subject_email, '')));
  v_tenant_invitations_count INTEGER := 0;
  v_membership_audit_count INTEGER := 0;
  v_subject_consents_count INTEGER := 0;
BEGIN
  IF v_email = '' THEN
    RAISE EXCEPTION 'privacy_run_subject_deletion requires a non-empty subject email';
  END IF;

  UPDATE public.tenant_invitations
  SET email = '[REDACTED]',
      metadata = '{}'::jsonb
  WHERE tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(email, ''))) = v_email;
  GET DIAGNOSTICS v_tenant_invitations_count = ROW_COUNT;

  UPDATE public.tenant_membership_audit_events
  SET subject_email = '[REDACTED]'
  WHERE tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(subject_email, ''))) = v_email;
  GET DIAGNOSTICS v_membership_audit_count = ROW_COUNT;

  UPDATE public.subject_consents
  SET subject_email = '[REDACTED]',
      metadata = '{}'::jsonb
  WHERE tenant_id = p_tenant_id
    AND lower(btrim(COALESCE(subject_email, ''))) = v_email;
  GET DIAGNOSTICS v_subject_consents_count = ROW_COUNT;

  RETURN jsonb_build_object(
    'scan',
    jsonb_build_array(
      jsonb_build_object(
        'table', 'tenant_invitations',
        'rowsAffected', v_tenant_invitations_count,
        'redactedFields', jsonb_build_array('email', 'metadata')
      ),
      jsonb_build_object(
        'table', 'tenant_membership_audit_events',
        'rowsAffected', v_membership_audit_count,
        'redactedFields', jsonb_build_array('subject_email')
      ),
      jsonb_build_object(
        'table', 'subject_consents',
        'rowsAffected', v_subject_consents_count,
        'redactedFields', jsonb_build_array('subject_email', 'metadata')
      )
    ),
    'totalRowsRedacted',
    v_tenant_invitations_count + v_membership_audit_count + v_subject_consents_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.document_generation_start_run(
  p_tenant_id UUID,
  p_template_id TEXT,
  p_template_version TEXT,
  p_subject_kind TEXT,
  p_subject_id TEXT,
  p_triggered_by UUID DEFAULT NULL,
  p_payload_snapshot JSONB DEFAULT '{}'::jsonb,
  p_provider TEXT DEFAULT 'puppeteer',
  p_started_at TIMESTAMPTZ DEFAULT now()
)
RETURNS public.hospitality_document_runs
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.hospitality_document_runs%ROWTYPE;
BEGIN
  INSERT INTO public.hospitality_document_runs (
    tenant_id,
    template_id,
    template_version,
    subject_kind,
    subject_id,
    status,
    triggered_by,
    triggered_at,
    started_at,
    payload_snapshot,
    provider
  )
  VALUES (
    p_tenant_id,
    p_template_id,
    p_template_version,
    p_subject_kind,
    p_subject_id,
    'in_progress',
    p_triggered_by,
    p_started_at,
    p_started_at,
    COALESCE(p_payload_snapshot, '{}'::jsonb),
    COALESCE(NULLIF(p_provider, ''), 'puppeteer')
  )
  RETURNING *
  INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.document_generation_complete_run(
  p_run_id UUID,
  p_storage_bucket TEXT,
  p_storage_path TEXT,
  p_content_hash TEXT,
  p_byte_size BIGINT,
  p_payload_snapshot JSONB DEFAULT '{}'::jsonb,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_completed_at TIMESTAMPTZ DEFAULT now(),
  p_duration_ms INTEGER DEFAULT NULL,
  p_format TEXT DEFAULT 'pdf'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_run public.hospitality_document_runs%ROWTYPE;
  v_document public.generated_documents%ROWTYPE;
BEGIN
  SELECT *
  INTO v_run
  FROM public.hospitality_document_runs
  WHERE id = p_run_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'document_generation_complete_run could not find run %', p_run_id;
  END IF;

  INSERT INTO public.generated_documents (
    tenant_id,
    template_id,
    template_version,
    subject_kind,
    subject_id,
    storage_path,
    storage_bucket,
    content_hash,
    byte_size,
    format,
    generated_by,
    payload_snapshot,
    metadata
  )
  VALUES (
    v_run.tenant_id,
    v_run.template_id,
    v_run.template_version,
    v_run.subject_kind,
    v_run.subject_id,
    p_storage_path,
    p_storage_bucket,
    p_content_hash,
    p_byte_size,
    COALESCE(NULLIF(p_format, ''), 'pdf'),
    v_run.triggered_by,
    COALESCE(p_payload_snapshot, '{}'::jsonb),
    COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING *
  INTO v_document;

  UPDATE public.hospitality_document_runs
  SET status = 'success',
      document_id = v_document.id,
      completed_at = p_completed_at,
      duration_ms = p_duration_ms,
      error_message = NULL
  WHERE id = p_run_id
  RETURNING *
  INTO v_run;

  RETURN jsonb_build_object(
    'run', to_jsonb(v_run),
    'document', to_jsonb(v_document)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.document_generation_fail_run(
  p_run_id UUID,
  p_completed_at TIMESTAMPTZ DEFAULT now(),
  p_duration_ms INTEGER DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS public.hospitality_document_runs
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_run public.hospitality_document_runs%ROWTYPE;
BEGIN
  UPDATE public.hospitality_document_runs
  SET status = 'failed',
      completed_at = p_completed_at,
      duration_ms = p_duration_ms,
      error_message = p_error_message
  WHERE id = p_run_id
  RETURNING *
  INTO v_run;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'document_generation_fail_run could not find run %', p_run_id;
  END IF;

  RETURN v_run;
END;
$$;

CREATE OR REPLACE FUNCTION public.esign_create_envelope_draft(
  p_tenant_id UUID,
  p_document_id UUID DEFAULT NULL,
  p_subject_kind TEXT DEFAULT NULL,
  p_subject_id TEXT DEFAULT NULL,
  p_provider TEXT DEFAULT 'dropbox_sign',
  p_subject_email_to TEXT DEFAULT NULL,
  p_initiated_by UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS public.signature_envelopes
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.signature_envelopes%ROWTYPE;
BEGIN
  INSERT INTO public.signature_envelopes (
    tenant_id,
    document_id,
    subject_kind,
    subject_id,
    provider,
    status,
    subject_email_to,
    initiated_by,
    metadata
  )
  VALUES (
    p_tenant_id,
    p_document_id,
    p_subject_kind,
    p_subject_id,
    COALESCE(NULLIF(p_provider, ''), 'dropbox_sign'),
    'created',
    p_subject_email_to,
    p_initiated_by,
    COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING *
  INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.esign_finalize_envelope_creation(
  p_envelope_id UUID,
  p_provider_envelope_id TEXT,
  p_status TEXT,
  p_embed_url TEXT DEFAULT NULL,
  p_download_url TEXT DEFAULT NULL,
  p_audit_url TEXT DEFAULT NULL,
  p_signers JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_envelope public.signature_envelopes%ROWTYPE;
  v_signers JSONB := '[]'::jsonb;
BEGIN
  IF jsonb_typeof(COALESCE(p_signers, '[]'::jsonb)) <> 'array'
    OR jsonb_array_length(COALESCE(p_signers, '[]'::jsonb)) = 0 THEN
    RAISE EXCEPTION 'esign_finalize_envelope_creation requires at least one signer';
  END IF;

  UPDATE public.signature_envelopes
  SET provider_envelope_id = p_provider_envelope_id,
      status = p_status,
      embed_url = p_embed_url,
      download_url = p_download_url,
      audit_url = p_audit_url
  WHERE id = p_envelope_id
  RETURNING *
  INTO v_envelope;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'esign_finalize_envelope_creation could not find envelope %', p_envelope_id;
  END IF;

  WITH signer_input AS (
    SELECT
      s.role,
      s.email,
      NULLIF(s.full_name, '') AS full_name,
      COALESCE(NULLIF(s.status, ''), 'sent') AS status,
      s.ordering,
      row_number() OVER () AS fallback_ordering
    FROM jsonb_to_recordset(p_signers) AS s(
      role TEXT,
      email TEXT,
      full_name TEXT,
      status TEXT,
      ordering SMALLINT
    )
  ),
  inserted AS (
    INSERT INTO public.signature_signers (
      envelope_id,
      role,
      email,
      full_name,
      status,
      ordering
    )
    SELECT
      p_envelope_id,
      role,
      email,
      full_name,
      status,
      COALESCE(ordering, fallback_ordering::SMALLINT)
    FROM signer_input
    RETURNING to_jsonb(public.signature_signers.*) AS row_json
  )
  SELECT COALESCE(jsonb_agg(row_json), '[]'::jsonb)
  INTO v_signers
  FROM inserted;

  RETURN jsonb_build_object(
    'envelope', to_jsonb(v_envelope),
    'signers', v_signers
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.esign_mark_envelope_failed(
  p_envelope_id UUID,
  p_error_message TEXT
)
RETURNS public.signature_envelopes
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_row public.signature_envelopes%ROWTYPE;
BEGIN
  UPDATE public.signature_envelopes
  SET status = 'failed',
      metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('error', p_error_message)
  WHERE id = p_envelope_id
  RETURNING *
  INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'esign_mark_envelope_failed could not find envelope %', p_envelope_id;
  END IF;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.tenant_onboarding_ensure_progress(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tenant_onboarding_mark_step_complete(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tenant_onboarding_set_completed_at_if_missing(UUID, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tenant_onboarding_set_banner_dismissal(UUID, TIMESTAMPTZ, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.privacy_run_subject_export(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.privacy_run_subject_deletion(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.document_generation_start_run(UUID, TEXT, TEXT, TEXT, TEXT, UUID, JSONB, TEXT, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.document_generation_complete_run(UUID, TEXT, TEXT, TEXT, BIGINT, JSONB, JSONB, TIMESTAMPTZ, INTEGER, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.document_generation_fail_run(UUID, TIMESTAMPTZ, INTEGER, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.esign_create_envelope_draft(UUID, UUID, TEXT, TEXT, TEXT, TEXT, UUID, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.esign_finalize_envelope_creation(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.esign_mark_envelope_failed(UUID, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.tenant_onboarding_ensure_progress(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.tenant_onboarding_mark_step_complete(UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.tenant_onboarding_set_completed_at_if_missing(UUID, TIMESTAMPTZ) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.tenant_onboarding_set_banner_dismissal(UUID, TIMESTAMPTZ, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.privacy_run_subject_export(UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.privacy_run_subject_deletion(UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.document_generation_start_run(UUID, TEXT, TEXT, TEXT, TEXT, UUID, JSONB, TEXT, TIMESTAMPTZ) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.document_generation_complete_run(UUID, TEXT, TEXT, TEXT, BIGINT, JSONB, JSONB, TIMESTAMPTZ, INTEGER, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.document_generation_fail_run(UUID, TIMESTAMPTZ, INTEGER, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.esign_create_envelope_draft(UUID, UUID, TEXT, TEXT, TEXT, TEXT, UUID, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.esign_finalize_envelope_creation(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.esign_mark_envelope_failed(UUID, TEXT) TO authenticated, service_role;
