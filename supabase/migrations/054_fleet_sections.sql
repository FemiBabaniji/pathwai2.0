-- Group hospitality fleets into operator-facing sections.
-- Corporate belongs to the "Guests" section; Owners and Investors sit in the "Ownership" section;
-- Cleaners belongs to "Staff". Sections let new fleets (e.g. Direct Bookings, Maintenance)
-- join an existing group without UI changes.
--
-- Idempotent: uses JSONB merging that overwrites only the `section` key.
-- Depends on migration 053_hospitality_fleets.sql.

-- ══════════════════════════════════════════════════════════════════════════════
-- 1. Backfill metadata.section on existing hospitality fleets.
-- ══════════════════════════════════════════════════════════════════════════════

UPDATE fleets
SET metadata = COALESCE(metadata, '{}'::jsonb) || '{"section":"Guests"}'::jsonb
WHERE slug = 'corporate' AND is_system = false;

UPDATE fleets
SET metadata = COALESCE(metadata, '{}'::jsonb) || '{"section":"Ownership"}'::jsonb
WHERE slug IN ('owners', 'investors') AND is_system = false;

UPDATE fleets
SET metadata = COALESCE(metadata, '{}'::jsonb) || '{"section":"Staff"}'::jsonb
WHERE slug = 'cleaners' AND is_system = false;

-- ══════════════════════════════════════════════════════════════════════════════
-- 2. Update the new-tenant trigger so future tenants inherit the section tags.
--    Replaces the function from migration 053.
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
     '{"persona":"corporate","section":"Guests","tagline":"HR & procurement clients placing employees"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'owners', 'Owners',
     'Property owners evaluating Horizon management for their condo or unit inventory.',
     'custom', 'active', false, 20,
     '{"persona":"owner","section":"Ownership","tagline":"Property owners considering management"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'investors', 'Investors',
     'Portfolio investors assessing Horizon as operator for building- or portfolio-level deals.',
     'custom', 'active', false, 30,
     '{"persona":"investor","section":"Ownership","tagline":"Portfolio-level deals and building operators"}'::jsonb,
     NEW.owner_user_id),
    (NEW.id, 'cleaners', 'Cleaners',
     'Cleaning and turnover staff assignments, schedules, and on-site coordination.',
     'custom', 'draft', false, 40,
     '{"persona":"cleaner","section":"Staff","tagline":"Turnover staff, schedules, on-site coordination","planned":true}'::jsonb,
     NEW.owner_user_id)
  ON CONFLICT (tenant_id, slug) DO NOTHING;

  RETURN NEW;
END;
$$;
