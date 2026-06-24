-- 106: Seed startup_portfolio templates for accelerator tenants.
--
-- Writes both the portal_templates row and its initial published template
-- version so accelerator portals can pin published lineage at creation time.

DO $$
DECLARE
  tenant_row RECORD;
  template_row RECORD;
  published_version_id UUID;
BEGIN
  FOR tenant_row IN
    SELECT id, owner_user_id
    FROM public.tenants
    WHERE COALESCE(metadata->>'vertical', '') = 'accelerator'
  LOOP
    INSERT INTO public.portal_templates (
      tenant_id,
      fleet_id,
      slug,
      name,
      section,
      summary,
      is_system,
      is_planned,
      draft,
      published,
      published_at,
      published_by,
      created_by,
      version
    )
    VALUES (
      tenant_row.id,
      (SELECT id FROM public.fleets f WHERE f.tenant_id = tenant_row.id AND f.slug = 'portfolio' LIMIT 1),
      'startup_portfolio',
      'Startup Portfolio',
      'Portfolio',
      'Startup portfolio page for incubator and accelerator tenants.',
      true,
      false,
      '{
        "schemaVersion": 1,
        "vertical": "accelerator",
        "sections": [
          { "id": "startup-hero", "kind": "hero", "eyebrow": "BFN incubator", "title": "Startup overview", "layout": "feature", "fieldKeys": ["startup_name", "one_liner", "stage", "location", "founded"] },
          { "id": "problem-solution", "kind": "content_band", "title": "Problem and solution", "eyebrow": "Narrative", "layout": "two-column", "fieldKeys": ["problem", "solution", "overview", "market"] },
          { "id": "traction-metrics", "kind": "metrics_grid", "title": "Traction", "eyebrow": "Proof points", "layout": "grid", "fieldKeys": ["traction_summary", "mrr", "arr", "users", "growth", "customers", "team_size"] },
          { "id": "team-and-advisors", "kind": "team_grid", "title": "Team and advisors", "eyebrow": "People", "layout": "grid", "fieldKeys": ["founders", "team", "advisors"] },
          { "id": "resources", "kind": "resource_shelf", "title": "Resources", "eyebrow": "Documents", "layout": "stack", "fieldKeys": ["deck", "documents", "resources", "website", "demo_url"] }
        ],
        "theme": {
          "background": "linear-gradient(180deg, #f6f0e4 0%, #fffaf2 56%, #fdf8ef 100%)",
          "surface": "#fffdf8",
          "surfaceAlt": "#f7efe1",
          "text": "#1f1b16",
          "mutedText": "#6e6256",
          "accent": "#9a3412",
          "accentSoft": "#f3d4bf",
          "border": "rgba(87, 53, 25, 0.16)",
          "headingFont": "\"Fraunces\", \"Times New Roman\", serif",
          "bodyFont": "\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
        },
        "widgetFamily": {
          "heroStyle": "editorial",
          "metricStyle": "cards",
          "resourceStyle": "shelf"
        },
        "labels": {
          "founders": "Founders",
          "traction": "Traction",
          "resources": "Resources"
        }
      }'::jsonb,
      '{
        "schemaVersion": 1,
        "vertical": "accelerator",
        "sections": [
          { "id": "startup-hero", "kind": "hero", "eyebrow": "BFN incubator", "title": "Startup overview", "layout": "feature", "fieldKeys": ["startup_name", "one_liner", "stage", "location", "founded"] },
          { "id": "problem-solution", "kind": "content_band", "title": "Problem and solution", "eyebrow": "Narrative", "layout": "two-column", "fieldKeys": ["problem", "solution", "overview", "market"] },
          { "id": "traction-metrics", "kind": "metrics_grid", "title": "Traction", "eyebrow": "Proof points", "layout": "grid", "fieldKeys": ["traction_summary", "mrr", "arr", "users", "growth", "customers", "team_size"] },
          { "id": "team-and-advisors", "kind": "team_grid", "title": "Team and advisors", "eyebrow": "People", "layout": "grid", "fieldKeys": ["founders", "team", "advisors"] },
          { "id": "resources", "kind": "resource_shelf", "title": "Resources", "eyebrow": "Documents", "layout": "stack", "fieldKeys": ["deck", "documents", "resources", "website", "demo_url"] }
        ],
        "theme": {
          "background": "linear-gradient(180deg, #f6f0e4 0%, #fffaf2 56%, #fdf8ef 100%)",
          "surface": "#fffdf8",
          "surfaceAlt": "#f7efe1",
          "text": "#1f1b16",
          "mutedText": "#6e6256",
          "accent": "#9a3412",
          "accentSoft": "#f3d4bf",
          "border": "rgba(87, 53, 25, 0.16)",
          "headingFont": "\"Fraunces\", \"Times New Roman\", serif",
          "bodyFont": "\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
        },
        "widgetFamily": {
          "heroStyle": "editorial",
          "metricStyle": "cards",
          "resourceStyle": "shelf"
        },
        "labels": {
          "founders": "Founders",
          "traction": "Traction",
          "resources": "Resources"
        }
      }'::jsonb,
      now(),
      tenant_row.owner_user_id,
      tenant_row.owner_user_id,
      1
    )
    ON CONFLICT (tenant_id, slug) DO UPDATE
      SET summary = EXCLUDED.summary,
          fleet_id = COALESCE(public.portal_templates.fleet_id, EXCLUDED.fleet_id),
          draft = COALESCE(public.portal_templates.draft, EXCLUDED.draft),
          published = COALESCE(public.portal_templates.published, EXCLUDED.published)
    RETURNING * INTO template_row;

    IF template_row.active_published_version_id IS NULL THEN
      UPDATE public.portal_template_versions
      SET status = 'archived'
      WHERE portal_template_id = template_row.id
        AND status = 'published';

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
      )
      VALUES (
        template_row.id,
        tenant_row.id,
        1,
        'published',
        template_row.published,
        '{}'::jsonb,
        1,
        COALESCE(template_row.published_at, now()),
        tenant_row.owner_user_id,
        tenant_row.owner_user_id
      )
      RETURNING id INTO published_version_id;

      UPDATE public.portal_templates
      SET active_published_version_id = published_version_id,
          active_draft_version_id = published_version_id
      WHERE id = template_row.id;
    END IF;
  END LOOP;
END $$;
