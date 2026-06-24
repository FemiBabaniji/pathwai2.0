-- Retire render_templates.
--
-- The tenant-scoped portal_templates table (migration 055) replaces this
-- legacy consulting-era template registry. The render subsystem
-- (engagement_renders, render_builds, render_dependencies) stays in place:
-- only the template catalog and the engagement_renders.forked_from_template
-- lineage column are removed.

ALTER TABLE IF EXISTS engagement_renders
  DROP COLUMN IF EXISTS forked_from_template;

DROP TRIGGER IF EXISTS render_templates_updated_at ON render_templates;

DROP POLICY IF EXISTS "templates_select_public" ON render_templates;
DROP POLICY IF EXISTS "templates_insert_owner" ON render_templates;
DROP POLICY IF EXISTS "templates_update_owner" ON render_templates;
DROP POLICY IF EXISTS "templates_delete_owner" ON render_templates;

DROP TABLE IF EXISTS render_templates;
