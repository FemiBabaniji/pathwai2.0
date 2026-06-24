-- ============================================================================
-- 171: Accelerator sidebar count gated fields
-- ============================================================================
-- Extends the shared sidebar count RPC with the active gated-field count used
-- by the founder-audit rollout.

CREATE OR REPLACE FUNCTION public.accelerator_sidebar_count_inputs(
  p_tenant_id UUID
)
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH directory_count AS (
    SELECT COALESCE(
      (
        SELECT projection.record_count
        FROM public.accelerator_tenant_index_projections AS projection
        WHERE projection.tenant_id = p_tenant_id
      ),
      (
        SELECT COUNT(*)::INTEGER
        FROM public.engagements AS engagement
        WHERE engagement.tenant_id = p_tenant_id
          AND engagement.phase <> 'archived'
      )
    ) AS value
  ),
  ask_count AS (
    SELECT COUNT(*)::INTEGER AS value
    FROM public.accelerator_ask_threads AS thread
    WHERE thread.tenant_id = p_tenant_id
  ),
  gated_count AS (
    SELECT COUNT(*)::INTEGER AS value
    FROM public.accelerator_field_access_gates AS gate
    WHERE gate.tenant_id = p_tenant_id
      AND gate.cleared_at IS NULL
  ),
  questionnaire_templates AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'questionnaireSlug', template.questionnaire_slug,
          'kind', template.kind,
          'deliveryMode', template.delivery_mode
        )
        ORDER BY template.updated_at DESC
      ),
      '[]'::jsonb
    ) AS value
    FROM public.accelerator_questionnaire_templates AS template
    WHERE template.tenant_id = p_tenant_id
  ),
  questionnaire_automation_campaign_count AS (
    SELECT COUNT(*)::INTEGER AS value
    FROM public.accelerator_founder_campaign_templates AS template
    WHERE template.tenant_id = p_tenant_id
      AND template.purpose = 'update_request'
      AND COALESCE(template.metadata_json ->> 'source', '') = 'questionnaire_automation'
      AND template.template_key <> template.purpose
      AND COALESCE(template.metadata_json ->> 'questionnaireTemplateSlug', '') <> ''
  )
  SELECT jsonb_build_object(
    'askCount', COALESCE((SELECT value FROM ask_count), 0),
    'directoryCount', COALESCE((SELECT value FROM directory_count), 0),
    'gatedCount', COALESCE((SELECT value FROM gated_count), 0),
    'questionnaireAutomationCampaignCount', COALESCE((SELECT value FROM questionnaire_automation_campaign_count), 0),
    'questionnaireTemplates', COALESCE((SELECT value FROM questionnaire_templates), '[]'::jsonb)
  );
$$;
