-- Tenant vertical presets for lifecycle/template seeding.
--
-- Until now, every tenant inherited hospitality-specific fleets and
-- portal_templates. This migration makes vertical-specific assets opt-in via
-- tenants.metadata->>'vertical', and provisions Cantova as the first
-- immigration tenant.

-- Backfill known hospitality tenants so they keep the old seeded behavior.
UPDATE tenants
SET metadata = COALESCE(metadata, '{}'::jsonb) || '{"vertical":"hospitality"}'::jsonb
WHERE slug IN ('hospitality-brand', 'thehospitalitybrand')
  AND COALESCE(metadata->>'vertical', '') = '';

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
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_portal_templates_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_owner UUID;
  tenant_vertical TEXT;
BEGIN
  SELECT owner_user_id, COALESCE(metadata->>'vertical', 'generic')
    INTO tenant_owner, tenant_vertical
  FROM tenants
  WHERE id = p_tenant_id;

  IF tenant_vertical = 'hospitality' THEN
    INSERT INTO portal_templates (
      tenant_id, fleet_id, slug, name, section, summary, is_planned,
      draft, published, published_at, published_by, created_by
    )
    SELECT
      p_tenant_id,
      (SELECT id FROM fleets f WHERE f.tenant_id = p_tenant_id AND f.slug = v.fleet_slug LIMIT 1),
      v.slug,
      v.name,
      v.section,
      v.summary,
      v.is_planned,
      v.draft,
      v.draft,
      now(),
      tenant_owner,
      tenant_owner
    FROM (
      VALUES
        (
          'corporate', 'corporate', 'Corporate Housing Template', 'Guests',
          'HR or procurement buyer placing multiple employees into corporate-stay inventory. Flow moves from intake through scoping and MSA to ongoing account management.',
          false,
          '{
            "stages":[
              {"slug":"intake","label":"Intake","role":"intake","widgets":["summary","data_grid","documents","next_steps"],"outputs":["market_availability_snapshot"]},
              {"slug":"scoping","label":"Scoping","role":"scoping","widgets":["summary","data_grid","documents","faq"],"outputs":["scoping_recap_memo","proposed_unit_portfolio"]},
              {"slug":"agreement","label":"Agreement","role":"decision","widgets":["documents","summary","next_steps","timeline"],"outputs":["master_service_agreement","commercial_appendix"]},
              {"slug":"account_hub","label":"Account Hub","role":"delivery","widgets":["summary","documents","action_registry","updates"],"outputs":["onboarding_deck","welcome_kit","invoice_schedule"]}
            ],
            "intakeFields":[
              {"key":"company","label":"Company","kind":"text","required":true,"source":"intake_form"},
              {"key":"contact_name","label":"Contact name","kind":"text","required":true,"source":"intake_form"},
              {"key":"contact_email","label":"Contact email","kind":"email","required":true,"source":"intake_form"},
              {"key":"markets","label":"Markets requested","kind":"multi_enum","required":true,"source":"intake_form"},
              {"key":"volume","label":"Placement volume","kind":"number","required":true,"source":"intake_form"},
              {"key":"avg_stay_length","label":"Average stay length","kind":"enum","required":true,"source":"intake_form"},
              {"key":"budget_band","label":"Budget band","kind":"enum","required":false,"source":"intake_form"},
              {"key":"timeline","label":"First-stay timeline","kind":"date","required":true,"source":"intake_form"},
              {"key":"special_requirements","label":"Special requirements","kind":"text","required":false,"source":"intake_form"}
            ],
            "documents":["market_availability_snapshot","scoping_recap_memo","master_service_agreement","onboarding_deck"],
            "enrichmentSources":["Internal inventory","LinkedIn company data","HR directory"]
          }'::jsonb
        ),
        (
          'owner', 'owners', 'Owner Acquisition Template', 'Ownership',
          'Property owner considering Horizon management. Flow surfaces a revenue projection, moves to management agreement, then onboards the unit to live status.',
          false,
          '{
            "stages":[
              {"slug":"inquiry","label":"Inquiry","role":"intake","widgets":["summary","data_grid","documents","next_steps"],"outputs":["owner_brief","property_summary","market_context_snapshot"]},
              {"slug":"revenue_fit","label":"Revenue Fit","role":"scoping","widgets":["summary","data_grid","documents"],"outputs":["revenue_pro_forma","comparable_units"]},
              {"slug":"management_agreement","label":"Management Agreement","role":"decision","widgets":["documents","summary","timeline"],"outputs":["management_agreement"]},
              {"slug":"unit_onboarding","label":"Unit Onboarding","role":"delivery","widgets":["summary","action_registry"],"outputs":["listing","insurance_binder","launch_schedule"]}
            ],
            "intakeFields":[
              {"key":"owner_name","label":"Owner name","kind":"text","required":true,"source":"intake_form"},
              {"key":"owner_email","label":"Owner email","kind":"email","required":true,"source":"intake_form"},
              {"key":"property_address","label":"Property address","kind":"address","required":true,"source":"intake_form"},
              {"key":"unit_size","label":"Unit size","kind":"enum","required":true,"source":"intake_form"},
              {"key":"furnishings","label":"Furnishings state","kind":"enum","required":true,"source":"intake_form"},
              {"key":"target_yield","label":"Target monthly yield","kind":"number","required":false,"source":"intake_form"},
              {"key":"exclusivity","label":"Willing to commit exclusivity?","kind":"enum","required":false,"source":"intake_form"}
            ],
            "documents":["owner_brief","property_summary","market_context_snapshot","revenue_pro_forma","management_agreement","listing"],
            "enrichmentSources":["MLS","AirDNA comps","Strata data"]
          }'::jsonb
        ),
        (
          'investor', 'investors', 'Investor Deal Template', 'Ownership',
          'Portfolio or building acquisition where Horizon is being assessed as operator. Flow moves from deal intake through deal-fit, term sheet, and building launch.',
          false,
          '{
            "stages":[
              {"slug":"deal_intake","label":"Deal Intake","role":"intake","widgets":["summary","data_grid","next_steps"],"outputs":["bogota_market_snapshot"]},
              {"slug":"deal_fit","label":"Deal Fit","role":"scoping","widgets":["summary","data_grid","documents"],"outputs":["portfolio_pro_forma","operator_thesis"]},
              {"slug":"term_sheet","label":"Term Sheet","role":"decision","widgets":["documents","summary","timeline"],"outputs":["operator_term_sheet"]},
              {"slug":"building_launch","label":"Building Launch","role":"delivery","widgets":["summary","data_grid"],"outputs":["launch_tracker","performance_dashboard"]}
            ],
            "intakeFields":[
              {"key":"investor_name","label":"Investor / fund","kind":"text","required":true,"source":"intake_form"},
              {"key":"deal_type","label":"Deal type","kind":"enum","required":true,"source":"intake_form"},
              {"key":"unit_count","label":"Unit count","kind":"number","required":true,"source":"intake_form"},
              {"key":"markets","label":"Markets","kind":"multi_enum","required":true,"source":"intake_form"},
              {"key":"target_close","label":"Target close date","kind":"date","required":false,"source":"intake_form"},
              {"key":"yield_threshold","label":"Yield threshold","kind":"number","required":false,"source":"intake_form"}
            ],
            "documents":["portfolio_pro_forma","operator_term_sheet","launch_tracker"],
            "enrichmentSources":["MLS / listing data","Seller disclosed operating data","Horizon pipeline"]
          }'::jsonb
        ),
        (
          'cleaner', 'cleaners', 'Cleaning Staff Template', 'Staff',
          'Turnover staff onboarding and scheduling. Template is planned; placeholder shape so the data map can be designed before the first real engagement.',
          true,
          '{
            "stages":[
              {"slug":"onboarding","label":"Onboarding","role":"intake","widgets":["summary","action_registry"],"outputs":["compliance_checklist"]},
              {"slug":"active","label":"Active","role":"delivery","widgets":["summary","data_grid","updates"],"outputs":["shift_schedule"]}
            ],
            "intakeFields":[
              {"key":"staff_name","label":"Staff name","kind":"text","required":true,"source":"intake_form"},
              {"key":"contact","label":"Contact","kind":"email","required":true,"source":"intake_form"},
              {"key":"markets","label":"Service markets","kind":"multi_enum","required":true,"source":"intake_form"},
              {"key":"availability","label":"Availability","kind":"enum","required":true,"source":"intake_form"}
            ],
            "documents":["compliance_checklist","shift_schedule"],
            "enrichmentSources":[]
          }'::jsonb
        )
    ) AS v(slug, fleet_slug, name, section, summary, is_planned, draft)
    ON CONFLICT (tenant_id, slug) DO NOTHING;
    RETURN;
  END IF;

  IF tenant_vertical = 'immigration' THEN
    INSERT INTO portal_templates (
      tenant_id, fleet_id, slug, name, section, summary, is_planned,
      draft, published, published_at, published_by, created_by
    )
    SELECT
      p_tenant_id,
      (SELECT id FROM fleets f WHERE f.tenant_id = p_tenant_id AND f.slug = 'immigration-cases' LIMIT 1),
      'immigration',
      'Immigration Client Portal',
      'Clients',
      'Client-facing immigration matter portal for assessment, retainer, documents, submission, IRCC updates, and aftercare.',
      false,
      '{
        "stages":[
          {"slug":"assessment","label":"Assessment","role":"intake","widgets":["summary","data_grid","documents","action_registry"],"outputs":["case_intake_brief","pathway_review_summary"]},
          {"slug":"documents","label":"Documents","role":"scoping","widgets":["summary","data_grid","documents","action_registry","next_steps"],"outputs":["document_checklist","retainer_package"]},
          {"slug":"submission","label":"Submission","role":"decision","widgets":["summary","documents","action_registry","timeline"],"outputs":["application_package","submission_confirmation"]},
          {"slug":"ircc_updates","label":"IRCC Updates","role":"delivery","widgets":["summary","documents","action_registry","updates"],"outputs":["ircc_update_log","decision_package","aftercare_checklist"]}
        ],
        "intakeFields":[
          {"key":"client_name","label":"Client name","kind":"text","required":true,"source":"intake_form"},
          {"key":"client_email","label":"Client email","kind":"email","required":true,"source":"intake_form"},
          {"key":"matter_type","label":"Matter type","kind":"enum","required":true,"source":"intake_form"},
          {"key":"target_pathway","label":"Target pathway","kind":"text","required":false,"source":"intake_form"},
          {"key":"country_of_residence","label":"Country of residence","kind":"text","required":false,"source":"intake_form"},
          {"key":"deadline_label","label":"Key deadline","kind":"text","required":false,"source":"intake_form"},
          {"key":"missing_inputs","label":"Missing inputs","kind":"text","required":false,"source":"internal"},
          {"key":"next_client_action","label":"Next client action","kind":"text","required":false,"source":"internal"}
        ],
        "documents":["case_intake_brief","pathway_review_summary","document_checklist","retainer_package","application_package","submission_confirmation","ircc_update_log","decision_package","aftercare_checklist"],
        "enrichmentSources":["Eligibility review","Document checklist builder","IRCC correspondence review"]
      }'::jsonb,
      '{
        "stages":[
          {"slug":"assessment","label":"Assessment","role":"intake","widgets":["summary","data_grid","documents","action_registry"],"outputs":["case_intake_brief","pathway_review_summary"]},
          {"slug":"documents","label":"Documents","role":"scoping","widgets":["summary","data_grid","documents","action_registry","next_steps"],"outputs":["document_checklist","retainer_package"]},
          {"slug":"submission","label":"Submission","role":"decision","widgets":["summary","documents","action_registry","timeline"],"outputs":["application_package","submission_confirmation"]},
          {"slug":"ircc_updates","label":"IRCC Updates","role":"delivery","widgets":["summary","documents","action_registry","updates"],"outputs":["ircc_update_log","decision_package","aftercare_checklist"]}
        ],
        "intakeFields":[
          {"key":"client_name","label":"Client name","kind":"text","required":true,"source":"intake_form"},
          {"key":"client_email","label":"Client email","kind":"email","required":true,"source":"intake_form"},
          {"key":"matter_type","label":"Matter type","kind":"enum","required":true,"source":"intake_form"},
          {"key":"target_pathway","label":"Target pathway","kind":"text","required":false,"source":"intake_form"},
          {"key":"country_of_residence","label":"Country of residence","kind":"text","required":false,"source":"intake_form"},
          {"key":"deadline_label","label":"Key deadline","kind":"text","required":false,"source":"intake_form"},
          {"key":"missing_inputs","label":"Missing inputs","kind":"text","required":false,"source":"internal"},
          {"key":"next_client_action","label":"Next client action","kind":"text","required":false,"source":"internal"}
        ],
        "documents":["case_intake_brief","pathway_review_summary","document_checklist","retainer_package","application_package","submission_confirmation","ircc_update_log","decision_package","aftercare_checklist"],
        "enrichmentSources":["Eligibility review","Document checklist builder","IRCC correspondence review"]
      }'::jsonb,
      now(),
      tenant_owner,
      tenant_owner
    ON CONFLICT (tenant_id, slug) DO NOTHING;
  END IF;
END;
$$;

-- Provision Cantova as an immigration tenant.
DO $$
DECLARE
  cantova_tenant_id UUID;
BEGIN
  INSERT INTO tenants (slug, name, status, settings, metadata)
  VALUES (
    'cantova',
    'Cantova',
    'active',
    '{"managementMode":"platform_managed","managedByPlatform":true}'::jsonb,
    '{"vertical":"immigration","notes":"Seeded by migration 067"}'::jsonb
  )
  ON CONFLICT (slug) DO UPDATE
    SET status = EXCLUDED.status,
        metadata = COALESCE(tenants.metadata, '{}'::jsonb) || '{"vertical":"immigration"}'::jsonb
  RETURNING id INTO cantova_tenant_id;

  IF cantova_tenant_id IS NULL THEN
    SELECT id INTO cantova_tenant_id FROM tenants WHERE slug = 'cantova';
  END IF;

  INSERT INTO tenant_domains (tenant_id, hostname, kind, is_primary, ssl_status, verified_at)
  VALUES (
    cantova_tenant_id,
    'cantova.coarray.com',
    'subdomain',
    true,
    'active',
    now()
  )
  ON CONFLICT (hostname) DO NOTHING;

  PERFORM public.seed_portal_templates_for_tenant(cantova_tenant_id);
END $$;
