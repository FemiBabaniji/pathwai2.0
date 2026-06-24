-- ============================================================================
-- 069: Portal template versions
-- ============================================================================
-- Adds:
-- - portal_template_versions
-- - active draft / published pointers on portal_templates
-- - one-time backfill from portal_templates.draft / published

CREATE TABLE IF NOT EXISTS public.portal_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_template_id UUID NOT NULL REFERENCES public.portal_templates(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  version INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  template_json JSONB NOT NULL
    CHECK (jsonb_typeof(template_json) = 'object'),
  branding_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(branding_json) = 'object'),
  schema_version INT NOT NULL DEFAULT 1,
  notes TEXT,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (portal_template_id, version),
  CHECK (version > 0),
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

ALTER TABLE public.portal_templates
  ADD COLUMN IF NOT EXISTS active_draft_version_id UUID REFERENCES public.portal_template_versions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS active_published_version_id UUID REFERENCES public.portal_template_versions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS portal_template_versions_template_status_idx
  ON public.portal_template_versions (portal_template_id, status, version DESC);

CREATE INDEX IF NOT EXISTS portal_template_versions_tenant_status_idx
  ON public.portal_template_versions (tenant_id, status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS portal_template_versions_one_published_per_template_idx
  ON public.portal_template_versions (portal_template_id)
  WHERE status = 'published';

DROP TRIGGER IF EXISTS portal_template_versions_updated_at ON public.portal_template_versions;
CREATE TRIGGER portal_template_versions_updated_at
  BEFORE UPDATE ON public.portal_template_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.portal_template_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portal_template_versions_tenant_member_access ON public.portal_template_versions;
CREATE POLICY portal_template_versions_tenant_member_access ON public.portal_template_versions
  FOR ALL
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DO $$
DECLARE
  template_row RECORD;
  v_published_version_id UUID;
  v_draft_version_id UUID;
  v_draft_version_number INT;
BEGIN
  FOR template_row IN
    SELECT
      id,
      tenant_id,
      version,
      draft,
      published,
      branding,
      published_at,
      published_by,
      created_by
    FROM public.portal_templates
  LOOP
    IF template_row.published IS NULL THEN
      v_draft_version_number := GREATEST(COALESCE(template_row.version, 1), 1);

      INSERT INTO public.portal_template_versions (
        portal_template_id,
        tenant_id,
        version,
        status,
        template_json,
        branding_json,
        schema_version,
        created_by
      ) VALUES (
        template_row.id,
        template_row.tenant_id,
        v_draft_version_number,
        'draft',
        COALESCE(template_row.draft, '{}'::jsonb),
        COALESCE(template_row.branding, '{}'::jsonb),
        1,
        template_row.created_by
      )
      ON CONFLICT (portal_template_id, version) DO UPDATE
        SET status = EXCLUDED.status,
            template_json = EXCLUDED.template_json,
            branding_json = EXCLUDED.branding_json,
            updated_at = now()
      RETURNING id INTO v_draft_version_id;

      UPDATE public.portal_templates
      SET active_draft_version_id = v_draft_version_id,
          active_published_version_id = NULL
      WHERE id = template_row.id;
    ELSE
      INSERT INTO public.portal_template_versions (
        portal_template_id,
        tenant_id,
        version,
        status,
        template_json,
        branding_json,
        schema_version,
        published_at,
        published_by,
        created_by
      ) VALUES (
        template_row.id,
        template_row.tenant_id,
        1,
        'published',
        COALESCE(template_row.published, template_row.draft, '{}'::jsonb),
        COALESCE(template_row.branding, '{}'::jsonb),
        1,
        COALESCE(template_row.published_at, now()),
        template_row.published_by,
        template_row.created_by
      )
      ON CONFLICT (portal_template_id, version) DO UPDATE
        SET status = 'published',
            template_json = EXCLUDED.template_json,
            branding_json = EXCLUDED.branding_json,
            published_at = COALESCE(public.portal_template_versions.published_at, EXCLUDED.published_at),
            published_by = COALESCE(public.portal_template_versions.published_by, EXCLUDED.published_by),
            updated_at = now()
      RETURNING id INTO v_published_version_id;

      IF template_row.draft IS DISTINCT FROM template_row.published THEN
        v_draft_version_number := GREATEST(COALESCE(template_row.version, 2), 2);

        INSERT INTO public.portal_template_versions (
          portal_template_id,
          tenant_id,
          version,
          status,
          template_json,
          branding_json,
          schema_version,
          created_by
        ) VALUES (
          template_row.id,
          template_row.tenant_id,
          v_draft_version_number,
          'draft',
          COALESCE(template_row.draft, '{}'::jsonb),
          COALESCE(template_row.branding, '{}'::jsonb),
          1,
          template_row.created_by
        )
        ON CONFLICT (portal_template_id, version) DO UPDATE
          SET status = EXCLUDED.status,
              template_json = EXCLUDED.template_json,
              branding_json = EXCLUDED.branding_json,
              updated_at = now()
        RETURNING id INTO v_draft_version_id;
      ELSE
        v_draft_version_id := v_published_version_id;
      END IF;

      UPDATE public.portal_templates
      SET active_draft_version_id = v_draft_version_id,
          active_published_version_id = v_published_version_id
      WHERE id = template_row.id;
    END IF;
  END LOOP;
END $$;
