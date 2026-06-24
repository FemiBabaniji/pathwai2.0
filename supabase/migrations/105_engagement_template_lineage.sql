-- 105: Persist engagement template lineage.
--
-- Adds explicit portal template lineage directly onto engagements so
-- tenant-scoped portal creation can remain `tenant -> template -> fleet -> portal`.

ALTER TABLE public.engagements
  ADD COLUMN IF NOT EXISTS portal_template_id UUID,
  ADD COLUMN IF NOT EXISTS portal_template_version_id UUID;

DO $$ BEGIN
  ALTER TABLE public.engagements
    ADD CONSTRAINT engagements_portal_template_id_fkey
    FOREIGN KEY (portal_template_id) REFERENCES public.portal_templates(id) ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.engagements
    ADD CONSTRAINT engagements_portal_template_version_id_fkey
    FOREIGN KEY (portal_template_version_id) REFERENCES public.portal_template_versions(id) ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS engagements_portal_template_id_idx
  ON public.engagements (portal_template_id);

CREATE INDEX IF NOT EXISTS engagements_portal_template_version_id_idx
  ON public.engagements (portal_template_version_id);

CREATE OR REPLACE FUNCTION public.validate_engagement_template_lineage()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_vertical TEXT;
  template_row public.portal_templates%ROWTYPE;
  template_version_row public.portal_template_versions%ROWTYPE;
BEGIN
  IF NEW.tenant_id IS NOT NULL THEN
    SELECT COALESCE(metadata->>'vertical', 'generic')
      INTO tenant_vertical
    FROM public.tenants
    WHERE id = NEW.tenant_id;
  ELSE
    tenant_vertical := 'generic';
  END IF;

  IF tenant_vertical = 'accelerator' AND NEW.portal_template_version_id IS NULL THEN
    RAISE EXCEPTION 'Accelerator engagements require portal_template_version_id';
  END IF;

  IF NEW.portal_template_id IS NULL AND NEW.portal_template_version_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.portal_template_version_id IS NOT NULL THEN
    SELECT * INTO template_version_row
    FROM public.portal_template_versions
    WHERE id = NEW.portal_template_version_id;

    IF template_version_row.id IS NULL THEN
      RAISE EXCEPTION 'Portal template version % not found', NEW.portal_template_version_id;
    END IF;

    IF template_version_row.status <> 'published' THEN
      RAISE EXCEPTION 'Portal template version % must be published', NEW.portal_template_version_id;
    END IF;

    IF NEW.tenant_id IS NOT NULL AND template_version_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
      RAISE EXCEPTION 'Engagement tenant does not match portal template version tenant';
    END IF;

    IF NEW.portal_template_id IS NULL THEN
      NEW.portal_template_id := template_version_row.portal_template_id;
    ELSIF NEW.portal_template_id IS DISTINCT FROM template_version_row.portal_template_id THEN
      RAISE EXCEPTION 'Engagement template lineage does not match selected template version';
    END IF;
  END IF;

  IF NEW.portal_template_id IS NOT NULL THEN
    SELECT * INTO template_row
    FROM public.portal_templates
    WHERE id = NEW.portal_template_id;

    IF template_row.id IS NULL THEN
      RAISE EXCEPTION 'Portal template % not found', NEW.portal_template_id;
    END IF;

    IF NEW.tenant_id IS NOT NULL AND template_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
      RAISE EXCEPTION 'Engagement tenant does not match portal template tenant';
    END IF;

    IF NEW.fleet_id IS NOT NULL AND template_row.fleet_id IS NOT NULL AND template_row.fleet_id IS DISTINCT FROM NEW.fleet_id THEN
      RAISE EXCEPTION 'Engagement fleet does not match portal template fleet';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_engagement_template_lineage ON public.engagements;
CREATE TRIGGER validate_engagement_template_lineage
  BEFORE INSERT OR UPDATE ON public.engagements
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_engagement_template_lineage();
