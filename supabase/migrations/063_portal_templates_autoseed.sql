-- Auto-seed portal_templates for every tenant, on insert and for existing rows.
--
-- Migration 055 seeded the four hospitality templates via CROSS JOIN tenants,
-- so only tenants that existed at apply-time got the defaults. New tenants
-- provisioned afterwards landed in an empty template library. This migration
-- introduces a trigger so new tenants get the templates automatically, and
-- backfills any existing tenants that are still missing them.

CREATE OR REPLACE FUNCTION public.seed_portal_templates_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_owner UUID;
BEGIN
  SELECT owner_user_id INTO tenant_owner FROM tenants WHERE id = p_tenant_id;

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
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_portal_templates_after_tenant_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.seed_portal_templates_for_tenant(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tenants_seed_portal_templates_after_insert ON tenants;
CREATE TRIGGER tenants_seed_portal_templates_after_insert
  AFTER INSERT ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_portal_templates_after_tenant_insert();

-- Backfill existing tenants missing any portal_templates.
DO $$
DECLARE
  tenant_row RECORD;
BEGIN
  FOR tenant_row IN SELECT id FROM tenants LOOP
    PERFORM public.seed_portal_templates_for_tenant(tenant_row.id);
  END LOOP;
END $$;
