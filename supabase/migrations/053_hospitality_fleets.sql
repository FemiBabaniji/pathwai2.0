-- Hospitality Brand fleets.
-- Seeds four business-line fleets (Corporate, Owners, Investors, Cleaners) for every existing tenant.
-- Also backfills engagement.persona and engagement.fleet_id for legacy hospitality-seed engagements
-- so the /dashboard/fleets page counts them under the correct fleet.
--
-- Idempotent: re-running is safe. ON CONFLICT (tenant_id, slug) DO NOTHING skips existing rows.
-- Depends on migration 052_engagement_persona.sql (adds engagements.persona).

-- ══════════════════════════════════════════════════════════════════════════════
-- 1. Seed hospitality fleets for every tenant that doesn't already have them.
-- ══════════════════════════════════════════════════════════════════════════════

INSERT INTO fleets (tenant_id, slug, name, description, category, status, is_system, sort_order, metadata, created_by)
SELECT
  t.id AS tenant_id,
  v.slug,
  v.name,
  v.description,
  'custom'::fleet_category_enum,
  v.status::fleet_status_enum,
  false,
  v.sort_order,
  v.metadata,
  t.owner_user_id
FROM tenants t
CROSS JOIN (
  VALUES
    ('corporate',
     'Corporate',
     'HR, relocation, and procurement teams placing employees through Horizon.',
     'active',
     10,
     '{"persona":"corporate","tagline":"HR & procurement clients placing employees"}'::jsonb),
    ('owners',
     'Owners',
     'Property owners evaluating Horizon management for their condo or unit inventory.',
     'active',
     20,
     '{"persona":"owner","tagline":"Property owners considering management"}'::jsonb),
    ('investors',
     'Investors',
     'Portfolio investors assessing Horizon as operator for building- or portfolio-level deals.',
     'active',
     30,
     '{"persona":"investor","tagline":"Portfolio-level deals and building operators"}'::jsonb),
    ('cleaners',
     'Cleaners',
     'Cleaning and turnover staff assignments, schedules, and on-site coordination.',
     'draft',
     40,
     '{"persona":"cleaner","tagline":"Turnover staff, schedules, on-site coordination","planned":true}'::jsonb)
) AS v(slug, name, description, status, sort_order, metadata)
ON CONFLICT (tenant_id, slug) DO NOTHING;

-- ══════════════════════════════════════════════════════════════════════════════
-- 2. Backfill engagements.persona for legacy hospitality-seed engagements.
--    Only sets persona where it's currently NULL so we don't overwrite later edits.
-- ══════════════════════════════════════════════════════════════════════════════

UPDATE engagements SET persona = 'corporate'
  WHERE persona IS NULL AND source = 'hospitality_demo_seed';

UPDATE engagements SET persona = 'corporate'
  WHERE persona IS NULL AND source = 'hospitality_corporate_seed';

UPDATE engagements SET persona = 'owner'
  WHERE persona IS NULL AND source = 'hospitality_owner_seed';

UPDATE engagements SET persona = 'investor'
  WHERE persona IS NULL AND source = 'hospitality_investor_seed';

-- ══════════════════════════════════════════════════════════════════════════════
-- 3. Backfill engagements.fleet_id from persona -> matching fleet in the same tenant.
--    Only sets fleet_id where it's currently NULL.
-- ══════════════════════════════════════════════════════════════════════════════

UPDATE engagements e
SET fleet_id = f.id
FROM fleets f
WHERE e.fleet_id IS NULL
  AND e.persona IS NOT NULL
  AND f.tenant_id = e.tenant_id
  AND f.slug = CASE e.persona
    WHEN 'corporate' THEN 'corporate'
    WHEN 'owner' THEN 'owners'
    WHEN 'investor' THEN 'investors'
    WHEN 'cleaner' THEN 'cleaners'
  END;

-- ══════════════════════════════════════════════════════════════════════════════
-- 4. Auto-seed hospitality fleets whenever a new tenant is created.
--    This keeps the fleet set consistent for new workspaces going forward.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.seed_hospitality_fleets_for_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO fleets (tenant_id, slug, name, description, category, status, is_system, sort_order, metadata, created_by)
  VALUES
    (NEW.id, 'corporate', 'Corporate',
     'HR, relocation, and procurement teams placing employees through Horizon.',
     'custom', 'active', false, 10,
     '{"persona":"corporate","tagline":"HR & procurement clients placing employees"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'owners', 'Owners',
     'Property owners evaluating Horizon management for their condo or unit inventory.',
     'custom', 'active', false, 20,
     '{"persona":"owner","tagline":"Property owners considering management"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'investors', 'Investors',
     'Portfolio investors assessing Horizon as operator for building- or portfolio-level deals.',
     'custom', 'active', false, 30,
     '{"persona":"investor","tagline":"Portfolio-level deals and building operators"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'cleaners', 'Cleaners',
     'Cleaning and turnover staff assignments, schedules, and on-site coordination.',
     'custom', 'draft', false, 40,
     '{"persona":"cleaner","tagline":"Turnover staff, schedules, on-site coordination","planned":true}'::jsonb,
     NEW.owner_user_id)
  ON CONFLICT (tenant_id, slug) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tenants_seed_hospitality_fleets_after_insert ON tenants;
CREATE TRIGGER tenants_seed_hospitality_fleets_after_insert
  AFTER INSERT ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_hospitality_fleets_for_tenant();
