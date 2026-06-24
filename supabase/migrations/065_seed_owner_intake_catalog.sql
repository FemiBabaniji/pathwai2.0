-- ============================================================================
-- 065: Seed the owner-intake slot catalog and lead-nurture email templates
-- ============================================================================
-- Adds the 29 owner-intake slots (owner/property/ops/goals/qual/context) and
-- the 5 owner nurture email templates (owner_1..owner_5). Wrapped in an
-- idempotent seeder so future HB-like tenants can call it.
--
-- Also expands raw_observations.observation_type to cover intake forms,
-- portal interactions, and email-engagement webhooks so the packet can carry
-- them as first-class observation sources.

-- ══════════════════════════════════════════════════════════════════════════════
-- Expand raw_observations.observation_type — original CHECK only allowed
-- meeting_transcript / meeting_summary. Packet model needs more.
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.raw_observations
  DROP CONSTRAINT IF EXISTS raw_observations_observation_type_check;

ALTER TABLE public.raw_observations
  ADD CONSTRAINT raw_observations_observation_type_check
  CHECK (observation_type IN (
    'meeting_transcript',
    'meeting_summary',
    'intake_form_submission',
    'portal_upload',
    'portal_interaction',
    'email_engagement',
    'workflow_event'
  ));

CREATE OR REPLACE FUNCTION public.seed_owner_intake_catalog(target_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- ────────────────────────────────────────────────────────────────────────
  -- Owner profile (5)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'owner.name', 'Owner name',
      'Owner intake — Profile',
      ARRAY['intake','qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      'Person filling out intake (primary contact).'),
    (target_tenant_id, 'owner.email', 'Owner email',
      'Owner intake — Profile',
      ARRAY['intake','qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'owner.phone', 'Owner phone',
      'Owner intake — Profile',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'owner.entity_type', 'Entity type',
      'Owner intake — Profile',
      ARRAY['intake','qualification','proposal','negotiation','signed']::engagement_phase_enum[],
      'Enum: individual | llc | corporation | trust.'),
    (target_tenant_id, 'owner.decision_role', 'Decision role',
      'Owner intake — Profile',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: sole | shared | advisor_only.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Property (7)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'property.count', 'Number of properties',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Integer — how many units the owner holds.'),
    (target_tenant_id, 'property.type', 'Property type',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: condo | sfh | multifamily | boutique_hotel | mixed.'),
    (target_tenant_id, 'property.markets', 'Markets',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Array of "City, ST" strings.'),
    (target_tenant_id, 'property.tier', 'Property tier',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: luxury | premium | mid | economy — qualifies fit for HB''s premium positioning.'),
    (target_tenant_id, 'property.value_band', 'Portfolio value band',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: <500k | 500k-2m | 2m-5m | 5m-10m | 10m+.'),
    (target_tenant_id, 'property.ownership_structure', 'Ownership structure',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal','negotiation','signed']::engagement_phase_enum[],
      'Enum: direct | llc | fund | trust.'),
    (target_tenant_id, 'property.mortgage_status', 'Mortgage status',
      'Owner intake — Property',
      ARRAY['intake','qualification','proposal']::engagement_phase_enum[],
      'Enum: owned_outright | mortgaged | syndicated.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Current operation (6)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'ops.model', 'Current operation model',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: self_managed | str_platform_only | local_pm | national_pm | unoccupied.'),
    (target_tenant_id, 'ops.operator_name', 'Current operator name',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'String — populated only when ops.model is local_pm or national_pm.'),
    (target_tenant_id, 'ops.occupancy_rate', 'Current occupancy rate',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Percent 0–1 — owner-reported.'),
    (target_tenant_id, 'ops.adr', 'Current ADR',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Average daily rate in owner''s currency.'),
    (target_tenant_id, 'ops.annual_revenue_band', 'Annual revenue band',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum banded revenue range.'),
    (target_tenant_id, 'ops.pain_points', 'Pain points',
      'Owner intake — Current operation',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Multi-select: inconsistent_bookings | pricing | guest_issues | maintenance | reporting | owner_access | other.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Goals (4)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'goals.primary_outcome', 'Primary outcome',
      'Owner intake — Goals',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: maximize_revenue | reduce_effort | preserve_value | lifestyle_flex | exit_prep.'),
    (target_tenant_id, 'goals.personal_use_weeks', 'Personal use weeks',
      'Owner intake — Goals',
      ARRAY['intake','qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      'Integer — weeks per year the owner wants reserved for personal use.'),
    (target_tenant_id, 'goals.involvement_level', 'Desired involvement level',
      'Owner intake — Goals',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: full_handoff | monthly_reports | weekly_touch.'),
    (target_tenant_id, 'goals.timeline', 'Decision timeline',
      'Owner intake — Goals',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Enum: immediate | 30d | 60d | 90d | 6mo | exploring.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Qualification (4)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'qual.exclusivity_ok', 'Willing to sign exclusive',
      'Owner intake — Qualification',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Boolean.'),
    (target_tenant_id, 'qual.min_commitment_months', 'Minimum commitment months',
      'Owner intake — Qualification',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Integer.'),
    (target_tenant_id, 'qual.previous_operator_experience', 'Previous operator experience',
      'Owner intake — Qualification',
      ARRAY['intake','qualification','proposal']::engagement_phase_enum[],
      'Enum: none | one | multiple_switches.'),
    (target_tenant_id, 'qual.competitors_considered', 'Competitors considered',
      'Owner intake — Qualification',
      ARRAY['intake','qualification','proposal','negotiation']::engagement_phase_enum[],
      'Multi-select: sonder | vacasa | evolve | national_pm | local_pm | other.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Context (3)
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'context.source', 'Lead source',
      'Owner intake — Context',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      'Enum: referral | search | social | podcast | direct | other.'),
    (target_tenant_id, 'context.referrer_name', 'Referrer name',
      'Owner intake — Context',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      'String — populated when context.source = referral.'),
    (target_tenant_id, 'context.research_depth', 'Research depth',
      'Owner intake — Context',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      'Enum: just_looking | shortlisting | ready_to_decide.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Owner nurture email templates (5)
  -- Required-slot lists are the hard gates. Optional-slot lists carry the
  -- "any-of" signal for templates like owner_4_proof_points — the readiness
  -- pure function enforces the OR by reading metadata_json.any_of_optional.
  -- ────────────────────────────────────────────────────────────────────────
  INSERT INTO public.engagement_document_templates
    (tenant_id, template_key, display_name, description, mode, applicable_phases,
     required_slot_keys, optional_slot_keys, output_format, signable, metadata_json)
  VALUES
    (target_tenant_id, 'owner_1_intro', 'Owner email 1 — Intro',
      'First touch. Establishes HB, opens the door.',
      'template_fill',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      ARRAY['owner.name','property.type','property.tier'],
      ARRAY['property.markets','context.source'],
      'html', false,
      '{"sequence_position":1,"pacing_days_after":0}'::jsonb),
    (target_tenant_id, 'owner_2_value_prop', 'Owner email 2 — Value prop',
      'HB''s differentiation framed against the owner''s stated pain points.',
      'template_fill',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      ARRAY['owner.name','goals.primary_outcome','ops.pain_points'],
      ARRAY['property.tier'],
      'html', false,
      '{"sequence_position":2,"pacing_days_after":6}'::jsonb),
    (target_tenant_id, 'owner_3_case_study', 'Owner email 3 — Case study',
      'Matched case study based on tier + value band + market.',
      'template_fill',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      ARRAY['owner.name','property.tier','property.value_band','property.markets'],
      ARRAY['property.type'],
      'html', false,
      '{"sequence_position":3,"pacing_days_after":6}'::jsonb),
    (target_tenant_id, 'owner_4_proof_points', 'Owner email 4 — Proof points',
      'Numbers. Requires ops.model plus at least one revenue signal (ops.occupancy_rate OR ops.adr).',
      'template_fill',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      ARRAY['owner.name','ops.model'],
      ARRAY['ops.occupancy_rate','ops.adr','ops.annual_revenue_band'],
      'html', false,
      '{"sequence_position":4,"pacing_days_after":7,"any_of_optional":["ops.occupancy_rate","ops.adr"]}'::jsonb),
    (target_tenant_id, 'owner_5_soft_ask', 'Owner email 5 — Soft ask',
      'Timeline + exclusivity check, ask for a discovery call.',
      'template_fill',
      ARRAY['intake','qualification']::engagement_phase_enum[],
      ARRAY['owner.name','goals.timeline','qual.exclusivity_ok'],
      ARRAY['goals.involvement_level'],
      'html', false,
      '{"sequence_position":5,"pacing_days_after":7}'::jsonb)
  ON CONFLICT (tenant_id, template_key) DO NOTHING;

END;
$$;

REVOKE ALL ON FUNCTION public.seed_owner_intake_catalog(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seed_owner_intake_catalog(UUID) TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- One-time backfill: seed the HB tenant provisioned in migration 064 and any
-- hospitality-vertical tenants.
-- ══════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  t_id UUID;
BEGIN
  FOR t_id IN
    SELECT id FROM public.tenants
    WHERE slug IN ('hospitality-brand', 'thehospitalitybrand')
       OR (settings ? 'vertical' AND settings->>'vertical' = 'hospitality')
  LOOP
    PERFORM public.seed_owner_intake_catalog(t_id);
  END LOOP;
END;
$$;
