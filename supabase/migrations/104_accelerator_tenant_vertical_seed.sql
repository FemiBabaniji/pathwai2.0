-- 104: Add accelerator tenant fleet seeding.
--
-- Extends the tenant vertical fleet trigger so accelerator tenants receive
-- startup-program fleet semantics instead of the generic sales pipeline.

CREATE OR REPLACE FUNCTION public.seed_hospitality_fleets_for_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_vertical TEXT;
BEGIN
  tenant_vertical := COALESCE(NEW.metadata->>'vertical', 'generic');

  IF tenant_vertical = 'hospitality' THEN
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
  ELSIF tenant_vertical = 'immigration' THEN
    INSERT INTO fleets (tenant_id, slug, name, description, category, status, is_system, sort_order, metadata, created_by)
    VALUES
      (NEW.id, 'immigration-cases', 'Immigration Cases',
       'Client matters for assessment, document collection, submission, IRCC updates, and aftercare.',
       'custom', 'active', false, 10,
       '{"vertical":"immigration","tagline":"Client immigration matters and case progression"}'::jsonb,
       NEW.owner_user_id)
    ON CONFLICT (tenant_id, slug) DO NOTHING;
  ELSIF tenant_vertical = 'accelerator' THEN
    INSERT INTO fleets (tenant_id, slug, name, description, category, status, is_system, sort_order, metadata, created_by)
    VALUES
      (NEW.id, 'portfolio', 'Portfolio',
       'Active startup portfolio grouped by cohort, program, and audience.',
       'custom', 'active', false, 10,
       '{"vertical":"accelerator","semanticRole":"active_portfolio","groupingModel":"cohort_program"}'::jsonb,
       NEW.owner_user_id),
      (NEW.id, 'alumni', 'Alumni',
       'Graduated or historical startup portfolios retained outside the active cohort roster.',
       'custom', 'active', false, 20,
       '{"vertical":"accelerator","semanticRole":"alumni_archive","groupingModel":"cohort_program"}'::jsonb,
       NEW.owner_user_id)
    ON CONFLICT (tenant_id, slug) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

INSERT INTO public.fleets (tenant_id, slug, name, description, category, status, is_system, sort_order, metadata, created_by)
SELECT
  t.id,
  seed.slug,
  seed.name,
  seed.description,
  'custom'::public.fleet_category_enum,
  'active'::public.fleet_status_enum,
  false,
  seed.sort_order,
  seed.metadata,
  t.owner_user_id
FROM public.tenants t
CROSS JOIN (
  VALUES
    (
      'portfolio',
      'Portfolio',
      'Active startup portfolio grouped by cohort, program, and audience.',
      10,
      '{"vertical":"accelerator","semanticRole":"active_portfolio","groupingModel":"cohort_program"}'::jsonb
    ),
    (
      'alumni',
      'Alumni',
      'Graduated or historical startup portfolios retained outside the active cohort roster.',
      20,
      '{"vertical":"accelerator","semanticRole":"alumni_archive","groupingModel":"cohort_program"}'::jsonb
    )
) AS seed(slug, name, description, sort_order, metadata)
WHERE COALESCE(t.metadata->>'vertical', '') = 'accelerator'
ON CONFLICT (tenant_id, slug) DO NOTHING;
