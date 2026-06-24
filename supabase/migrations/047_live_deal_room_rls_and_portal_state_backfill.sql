-- ============================================================================
-- 047: Live deal room RLS and portal_state backfill
-- ============================================================================
-- Adds:
-- - helper functions for live deal room access and writes
-- - RLS policies for the new V1 tables
-- - updated_at triggers
-- - portal_state defaults for liveSignals and documentGeneration

CREATE OR REPLACE FUNCTION public.user_can_access_live_deal_room(
  target_tenant_id UUID,
  target_engagement_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.user_has_engagement_access(target_engagement_id)
    OR public.user_has_tenant_access(target_tenant_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.user_can_manage_live_deal_room(
  target_tenant_id UUID,
  target_engagement_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.user_has_tenant_role(target_tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR EXISTS (
      SELECT 1
      FROM public.engagements e
      WHERE e.id = target_engagement_id
        AND e.owner_id = auth.uid()
    );
END;
$$;

REVOKE ALL ON FUNCTION public.user_can_access_live_deal_room(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_can_manage_live_deal_room(UUID, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.user_can_access_live_deal_room(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_manage_live_deal_room(UUID, UUID) TO authenticated;

ALTER TABLE public.consent_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_observation_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raw_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intelligence_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_generation_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS consent_grants_select_access ON public.consent_grants;
CREATE POLICY consent_grants_select_access ON public.consent_grants
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS consent_grants_insert_editor_or_above ON public.consent_grants;
CREATE POLICY consent_grants_insert_editor_or_above ON public.consent_grants
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS consent_grants_update_editor_or_above ON public.consent_grants;
CREATE POLICY consent_grants_update_editor_or_above ON public.consent_grants
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS consent_grants_delete_owner_admin_only ON public.consent_grants;
CREATE POLICY consent_grants_delete_owner_admin_only ON public.consent_grants
  FOR DELETE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
  );

DROP POLICY IF EXISTS engagement_observation_sources_select_access ON public.engagement_observation_sources;
CREATE POLICY engagement_observation_sources_select_access ON public.engagement_observation_sources
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_observation_sources_insert_editor_or_above ON public.engagement_observation_sources;
CREATE POLICY engagement_observation_sources_insert_editor_or_above ON public.engagement_observation_sources
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_observation_sources_update_editor_or_above ON public.engagement_observation_sources;
CREATE POLICY engagement_observation_sources_update_editor_or_above ON public.engagement_observation_sources
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_observation_sources_delete_editor_or_above ON public.engagement_observation_sources;
CREATE POLICY engagement_observation_sources_delete_editor_or_above ON public.engagement_observation_sources
  FOR DELETE USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS raw_observations_select_access ON public.raw_observations;
CREATE POLICY raw_observations_select_access ON public.raw_observations
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS raw_observations_insert_editor_or_above ON public.raw_observations;
CREATE POLICY raw_observations_insert_editor_or_above ON public.raw_observations
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS raw_observations_update_editor_or_above ON public.raw_observations;
CREATE POLICY raw_observations_update_editor_or_above ON public.raw_observations
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS intelligence_signals_select_access ON public.intelligence_signals;
CREATE POLICY intelligence_signals_select_access ON public.intelligence_signals
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS intelligence_signals_insert_editor_or_above ON public.intelligence_signals;
CREATE POLICY intelligence_signals_insert_editor_or_above ON public.intelligence_signals
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS intelligence_signals_update_editor_or_above ON public.intelligence_signals;
CREATE POLICY intelligence_signals_update_editor_or_above ON public.intelligence_signals
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS document_generation_runs_select_access ON public.document_generation_runs;
CREATE POLICY document_generation_runs_select_access ON public.document_generation_runs
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS document_generation_runs_insert_editor_or_above ON public.document_generation_runs;
CREATE POLICY document_generation_runs_insert_editor_or_above ON public.document_generation_runs
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS document_generation_runs_update_editor_or_above ON public.document_generation_runs;
CREATE POLICY document_generation_runs_update_editor_or_above ON public.document_generation_runs
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP TRIGGER IF EXISTS consent_grants_updated_at ON public.consent_grants;
CREATE TRIGGER consent_grants_updated_at
  BEFORE UPDATE ON public.consent_grants
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS engagement_observation_sources_updated_at ON public.engagement_observation_sources;
CREATE TRIGGER engagement_observation_sources_updated_at
  BEFORE UPDATE ON public.engagement_observation_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS raw_observations_updated_at ON public.raw_observations;
CREATE TRIGGER raw_observations_updated_at
  BEFORE UPDATE ON public.raw_observations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS intelligence_signals_updated_at ON public.intelligence_signals;
CREATE TRIGGER intelligence_signals_updated_at
  BEFORE UPDATE ON public.intelligence_signals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS document_generation_runs_updated_at ON public.document_generation_runs;
CREATE TRIGGER document_generation_runs_updated_at
  BEFORE UPDATE ON public.document_generation_runs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

UPDATE public.engagements
SET portal_state = jsonb_set(
  jsonb_set(
    COALESCE(portal_state, '{}'::jsonb),
    '{liveSignals}',
    '{
      "processingState":"idle",
      "summarySignalIds":[],
      "riskSignalIds":[],
      "decisionSignalIds":[],
      "actionItemSignalIds":[],
      "latestStageSuggestionSignalId":null
    }'::jsonb || CASE
      WHEN jsonb_typeof(portal_state->'liveSignals') = 'object' THEN portal_state->'liveSignals'
      ELSE '{}'::jsonb
    END,
    true
  ),
  '{documentGeneration}',
  '{"defaultsByStage":{},"lastRunId":null}'::jsonb || CASE
    WHEN jsonb_typeof(portal_state->'documentGeneration') = 'object' THEN portal_state->'documentGeneration'
    ELSE '{}'::jsonb
  END,
  true
)
WHERE portal_state IS NULL OR jsonb_typeof(portal_state) = 'object';
