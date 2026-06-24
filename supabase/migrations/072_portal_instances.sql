-- ============================================================================
-- 072: Portal instances and instance versions
-- ============================================================================
-- Adds:
-- - portal_instances
-- - portal_instance_versions
-- Published portal authority moves here before later cutover from engagements.portal_state.

CREATE TABLE IF NOT EXISTS public.portal_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  portal_template_version_id UUID NOT NULL REFERENCES public.portal_template_versions(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'superseded', 'archived')),
  current_version INT NOT NULL DEFAULT 1,
  published_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(published_snapshot_json) = 'object'),
  last_projected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (current_version > 0)
);

CREATE TABLE IF NOT EXISTS public.portal_instance_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_instance_id UUID NOT NULL REFERENCES public.portal_instances(id) ON DELETE CASCADE,
  version INT NOT NULL,
  snapshot_json JSONB NOT NULL
    CHECK (jsonb_typeof(snapshot_json) = 'object'),
  projected_from_lifecycle_event_id UUID REFERENCES public.lifecycle_events(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (portal_instance_id, version),
  CHECK (version > 0)
);

CREATE INDEX IF NOT EXISTS portal_instances_engagement_status_idx
  ON public.portal_instances (engagement_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS portal_instances_lifecycle_record_idx
  ON public.portal_instances (lifecycle_record_id);

CREATE INDEX IF NOT EXISTS portal_instance_versions_instance_created_idx
  ON public.portal_instance_versions (portal_instance_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS portal_instances_one_published_per_engagement_idx
  ON public.portal_instances (engagement_id)
  WHERE status = 'published';

CREATE UNIQUE INDEX IF NOT EXISTS portal_instances_one_draft_per_engagement_idx
  ON public.portal_instances (engagement_id)
  WHERE status = 'draft';

DROP TRIGGER IF EXISTS portal_instances_updated_at ON public.portal_instances;
CREATE TRIGGER portal_instances_updated_at
  BEFORE UPDATE ON public.portal_instances
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.portal_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_instance_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portal_instances_access_policy ON public.portal_instances;
CREATE POLICY portal_instances_access_policy ON public.portal_instances
  FOR ALL
  USING (
    public.user_can_access_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_can_manage_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS portal_instance_versions_select_access ON public.portal_instance_versions;
CREATE POLICY portal_instance_versions_select_access ON public.portal_instance_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.portal_instances pi
      WHERE pi.id = portal_instance_id
        AND (
          public.user_can_access_live_deal_room(pi.tenant_id, pi.engagement_id)
          OR public.is_platform_admin()
        )
    )
  );

DROP POLICY IF EXISTS portal_instance_versions_insert_access ON public.portal_instance_versions;
CREATE POLICY portal_instance_versions_insert_access ON public.portal_instance_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.portal_instances pi
      WHERE pi.id = portal_instance_id
        AND (
          public.user_can_manage_live_deal_room(pi.tenant_id, pi.engagement_id)
          OR public.is_platform_admin()
        )
    )
  );

CREATE OR REPLACE FUNCTION public.validate_portal_instance_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  record_row public.lifecycle_records%ROWTYPE;
  template_version_row public.portal_template_versions%ROWTYPE;
BEGIN
  SELECT * INTO record_row
  FROM public.lifecycle_records
  WHERE id = NEW.lifecycle_record_id;

  IF record_row.id IS NULL THEN
    RAISE EXCEPTION 'Portal instance lifecycle record % not found', NEW.lifecycle_record_id;
  END IF;

  IF record_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Portal instance tenant does not match lifecycle record tenant';
  END IF;

  IF record_row.engagement_id IS DISTINCT FROM NEW.engagement_id THEN
    RAISE EXCEPTION 'Portal instance engagement does not match lifecycle record engagement';
  END IF;

  SELECT * INTO template_version_row
  FROM public.portal_template_versions
  WHERE id = NEW.portal_template_version_id;

  IF template_version_row.id IS NULL THEN
    RAISE EXCEPTION 'Portal template version % not found', NEW.portal_template_version_id;
  END IF;

  IF template_version_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Portal instance tenant does not match portal template version tenant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_portal_instance_links ON public.portal_instances;
CREATE TRIGGER validate_portal_instance_links
  BEFORE INSERT OR UPDATE ON public.portal_instances
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_portal_instance_links();
