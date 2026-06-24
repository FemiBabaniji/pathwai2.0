-- ============================================================================
-- 061: Seed the hospitality ledger catalog for every existing tenant
-- ============================================================================
-- Populates slot definitions, document templates, and stage exit criteria for
-- HB's two customer types (corporate housing and short-term-rental owners)
-- plus the universal stakeholder/agreement/deal-state vocabulary.
--
-- The seed is wrapped in an idempotent function so future tenant provisioning
-- can call it too. The migration invokes the function for every tenant that
-- exists at migration time.

-- ══════════════════════════════════════════════════════════════════════════════
-- Seeder function
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.seed_hospitality_ledger_catalog(target_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- ────────────────────────────────────────────────────────────────────────
  -- Slot definitions — organized by display_group for the Ledger view
  -- ────────────────────────────────────────────────────────────────────────

  -- Identity & intake (universal, required by intake)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'client.company', 'Company / household',
      'Identity & intake', ARRAY['intake','qualification','proposal','negotiation','signed','delivery','completed','archived']::engagement_phase_enum[],
      'Legal/display name of the client entity.'),
    (target_tenant_id, 'client.contact_name', 'Primary contact',
      'Identity & intake', ARRAY['intake','qualification','proposal','negotiation','signed','delivery','completed','archived']::engagement_phase_enum[],
      'Person HB is corresponding with.'),
    (target_tenant_id, 'client.contact_email', 'Primary contact email',
      'Identity & intake', ARRAY['intake','qualification','proposal','negotiation','signed','delivery','completed','archived']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'client.customer_type', 'Customer type',
      'Identity & intake', ARRAY['intake','qualification','proposal','negotiation','signed','delivery','completed','archived']::engagement_phase_enum[],
      'Either "corporate" or "owner".'),
    (target_tenant_id, 'client.origin_channel', 'Origin channel',
      'Identity & intake', ARRAY['intake','qualification']::engagement_phase_enum[],
      'How the lead arrived (inbound, referral, broker, etc).')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Stay (corporate-specific — relocation / project bookings)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'stay.destination_city', 'Destination city',
      'Stay requirements', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      'Primary market (Toronto, Bogotá, etc).'),
    (target_tenant_id, 'stay.check_in_date', 'Check-in date',
      'Stay requirements', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stay.check_out_date', 'Check-out date',
      'Stay requirements', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stay.nights', 'Nights',
      'Stay requirements', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stay.team_size', 'Team size',
      'Stay requirements', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stay.budget_range', 'Budget range',
      'Stay requirements', ARRAY['qualification','proposal']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stay.nights_per_year', 'Nights per year',
      'Stay requirements', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      'For multi-booking accounts — total annual volume.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Property (owner-specific)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'property.address', 'Property address',
      'Property', ARRAY['qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'property.unit_count', 'Unit count',
      'Property', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'property.unit_types', 'Unit types',
      'Property', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      'Array of {bedrooms, bathrooms, sqft}.'),
    (target_tenant_id, 'property.neighborhood', 'Neighborhood',
      'Property', ARRAY['qualification','proposal']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'property.legal_owner', 'Legal owner',
      'Property', ARRAY['qualification','proposal','negotiation','signed']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'property.self_managed_revenue', 'Self-managed monthly revenue',
      'Property', ARRAY['qualification','proposal']::engagement_phase_enum[],
      'Owner-reported revenue under current self-management.'),
    (target_tenant_id, 'property.self_managed_occupancy', 'Self-managed occupancy',
      'Property', ARRAY['qualification','proposal']::engagement_phase_enum[],
      'Owner-reported occupancy rate, 0–1.'),
    (target_tenant_id, 'property.self_managed_fee_rate', 'Self-managed fee rate',
      'Property', ARRAY['qualification','proposal']::engagement_phase_enum[],
      'Current management fee percentage.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Stakeholders (universal)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'stakeholders.lead', 'Primary stakeholder',
      'Stakeholders', ARRAY['intake','qualification','proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stakeholders.decision_maker', 'Decision maker',
      'Stakeholders', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'stakeholders.legal', 'Legal reviewer',
      'Stakeholders', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      'MSA reviewer counterparty.'),
    (target_tenant_id, 'stakeholders.cfo_signoff', 'CFO / financial signoff',
      'Stakeholders', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      'Financial approver required before MSA countersignature.'),
    (target_tenant_id, 'stakeholders.property_manager', 'Property manager',
      'Stakeholders', ARRAY['qualification','proposal','signed','delivery']::engagement_phase_enum[],
      'Owner-side operational contact (owner flows).')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Deal state (universal)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'objections.primary', 'Primary objection',
      'Deal state', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      'Highest-priority concern raised by the client.'),
    (target_tenant_id, 'objections.secondary', 'Secondary objection',
      'Deal state', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'commitments.open', 'Open commitments',
      'Deal state', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      'Array of open {who, what, by_when}.'),
    (target_tenant_id, 'commitments.msa_review_deadline', 'MSA redline deadline',
      'Deal state', ARRAY['negotiation']::engagement_phase_enum[],
      'Client-committed date for returning MSA redlines.'),
    (target_tenant_id, 'commitments.response_deadline', 'Client response deadline',
      'Deal state', ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      NULL)
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Pricing & proposal
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'pricing.final', 'Final price',
      'Pricing & proposal', ARRAY['proposal','negotiation','signed','delivery']::engagement_phase_enum[],
      'Total dollar amount of the proposal (corporate: contract total; owner: annual net-to-owner projection).'),
    (target_tenant_id, 'pricing.currency', 'Currency',
      'Pricing & proposal', ARRAY['proposal','negotiation','signed']::engagement_phase_enum[],
      'ISO 4217 (USD, CAD, COP).'),
    (target_tenant_id, 'pricing.net_terms', 'Net terms',
      'Pricing & proposal', ARRAY['proposal','negotiation','signed']::engagement_phase_enum[],
      'Payment terms (Net 30, prepaid, etc).'),
    (target_tenant_id, 'proposal.projected_revenue', 'Projected monthly revenue (owner)',
      'Pricing & proposal', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'proposal.projected_occupancy', 'Projected occupancy (owner)',
      'Pricing & proposal', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'proposal.fee_rate', 'HB fee rate (owner)',
      'Pricing & proposal', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'proposal.net_to_owner', 'Projected net to owner',
      'Pricing & proposal', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      NULL)
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Agreement
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'agreement.msa_status', 'MSA status',
      'Agreement', ARRAY['negotiation','signed','delivery']::engagement_phase_enum[],
      'Enum: draft / in_review / approved / signed.'),
    (target_tenant_id, 'agreement.msa_version', 'MSA version',
      'Agreement', ARRAY['negotiation','signed','delivery']::engagement_phase_enum[],
      NULL),
    (target_tenant_id, 'agreement.redlines_disputed_clauses', 'Disputed clauses',
      'Agreement', ARRAY['negotiation']::engagement_phase_enum[],
      'Array of clause-names currently redlined.')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- Narrative (used by Generate tab, not by rules)
  INSERT INTO public.engagement_slot_definitions
    (tenant_id, slot_key, display_label, display_group, applicable_phases, description)
  VALUES
    (target_tenant_id, 'narrative.value_prop', 'Value proposition',
      'Narrative', ARRAY['proposal','negotiation']::engagement_phase_enum[],
      'Client-specific framing used in generated prose (fluid-mode templates).')
  ON CONFLICT (tenant_id, slot_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Document templates
  -- ────────────────────────────────────────────────────────────────────────

  -- Corporate templates
  INSERT INTO public.engagement_document_templates
    (tenant_id, template_key, display_name, description, mode, applicable_phases,
     required_slot_keys, optional_slot_keys, output_format, signable, signing_provider)
  VALUES
    (target_tenant_id, 'recap_email', 'Recap email',
      'Post-call recap summarizing what was discussed and committed.',
      'template_fill',
      ARRAY['qualification','proposal','negotiation']::engagement_phase_enum[],
      ARRAY['client.company','client.contact_name','commitments.open'],
      ARRAY['objections.primary','stakeholders.lead'],
      'markdown', false, NULL),
    (target_tenant_id, 'updated_proposal', 'Updated proposal',
      'Corporate housing proposal with pricing, dates, and stakeholder path.',
      'fluid',
      ARRAY['proposal','negotiation']::engagement_phase_enum[],
      ARRAY['client.company','stay.destination_city','stay.check_in_date','stay.check_out_date','stay.team_size','pricing.final','stakeholders.cfo_signoff','narrative.value_prop'],
      ARRAY['stay.budget_range','objections.primary','commitments.open'],
      'pdf', false, NULL),
    (target_tenant_id, 'msa_v3', 'MSA (redline response)',
      'Revised MSA incorporating client redlines.',
      'template_fill',
      ARRAY['negotiation']::engagement_phase_enum[],
      ARRAY['client.company','pricing.final','pricing.net_terms','agreement.redlines_disputed_clauses','stakeholders.legal','stakeholders.cfo_signoff'],
      ARRAY['commitments.msa_review_deadline'],
      'pdf', true, 'docusign'),
    (target_tenant_id, 'welcome_packet', 'Welcome packet',
      'Onboarding packet for the signing client.',
      'template_fill',
      ARRAY['signed','delivery']::engagement_phase_enum[],
      ARRAY['client.company','client.contact_name','stay.destination_city','stay.check_in_date','stay.check_out_date','stakeholders.lead'],
      ARRAY['stay.team_size'],
      'pdf', false, NULL)
  ON CONFLICT (tenant_id, template_key) DO NOTHING;

  -- Owner templates
  INSERT INTO public.engagement_document_templates
    (tenant_id, template_key, display_name, description, mode, applicable_phases,
     required_slot_keys, optional_slot_keys, output_format, signable, signing_provider)
  VALUES
    (target_tenant_id, 'property_analysis', 'Property analysis',
      'Owner-facing analysis: current self-managed performance vs HB projection.',
      'template_fill',
      ARRAY['qualification','proposal']::engagement_phase_enum[],
      ARRAY['client.company','property.address','property.self_managed_revenue','property.self_managed_occupancy','proposal.projected_revenue','proposal.projected_occupancy','proposal.fee_rate','proposal.net_to_owner'],
      ARRAY['property.unit_count','property.neighborhood'],
      'pdf', false, NULL),
    (target_tenant_id, 'management_proposal', 'Management proposal',
      'Owner-facing management agreement proposal with projected net-to-owner.',
      'fluid',
      ARRAY['proposal','negotiation']::engagement_phase_enum[],
      ARRAY['client.company','property.address','proposal.net_to_owner','proposal.fee_rate','stakeholders.decision_maker','narrative.value_prop'],
      ARRAY['property.unit_types','objections.primary'],
      'pdf', false, NULL),
    (target_tenant_id, 'management_agreement', 'Management agreement',
      'Signable property-management agreement.',
      'template_fill',
      ARRAY['negotiation']::engagement_phase_enum[],
      ARRAY['client.company','property.address','property.legal_owner','proposal.fee_rate','pricing.net_terms','stakeholders.decision_maker'],
      ARRAY[]::TEXT[],
      'pdf', true, 'docusign'),
    (target_tenant_id, 'onboarding_packet', 'Onboarding packet',
      'Owner onboarding: access, inspection, photography, listing timeline.',
      'template_fill',
      ARRAY['signed','delivery']::engagement_phase_enum[],
      ARRAY['client.company','property.address','stakeholders.property_manager'],
      ARRAY['property.unit_count'],
      'pdf', false, NULL)
  ON CONFLICT (tenant_id, template_key) DO NOTHING;

  -- ────────────────────────────────────────────────────────────────────────
  -- Stage exit criteria
  -- Universal gates — apply regardless of customer type. Per-type gates can
  -- be added later if we split the table on customer_type.
  -- ────────────────────────────────────────────────────────────────────────

  INSERT INTO public.engagement_stage_exit_criteria
    (tenant_id, from_phase, to_phase, required_slot_keys, required_template_keys, min_confidence, description)
  VALUES
    (target_tenant_id, 'intake', 'qualification',
      ARRAY['client.company','client.contact_email','client.customer_type'],
      ARRAY[]::TEXT[],
      0.700,
      'Before discovery can begin, we need who the client is, how to reach them, and which customer type.'),
    (target_tenant_id, 'qualification', 'proposal',
      ARRAY['client.company','stakeholders.lead'],
      ARRAY[]::TEXT[],
      0.700,
      'Before drafting a proposal, we need primary stakeholder identified. Customer-type-specific slots (stay.* or property.*) are checked at the template-readiness layer instead of the exit gate.'),
    (target_tenant_id, 'proposal', 'negotiation',
      ARRAY['pricing.final','stakeholders.cfo_signoff'],
      ARRAY[]::TEXT[],
      0.700,
      'Before entering redline territory, pricing must be final and the approval path on the client side must be known.'),
    (target_tenant_id, 'negotiation', 'signed',
      ARRAY['agreement.msa_status'],
      ARRAY[]::TEXT[],
      0.700,
      'Phase moves to signed only when MSA status reflects a countersigned agreement. A fully-signed deliverable should also exist; callers may enforce that via template_readiness separately.'),
    (target_tenant_id, 'signed', 'delivery',
      ARRAY[]::TEXT[],
      ARRAY[]::TEXT[],
      0.700,
      'No hard slot requirements — delivery is the operational phase after signing.'),
    (target_tenant_id, 'delivery', 'completed',
      ARRAY[]::TEXT[],
      ARRAY[]::TEXT[],
      0.700,
      'Operator-driven close. No automated gates.')
  ON CONFLICT (tenant_id, from_phase, to_phase) DO NOTHING;

END;
$$;

REVOKE ALL ON FUNCTION public.seed_hospitality_ledger_catalog(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seed_hospitality_ledger_catalog(UUID) TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- One-time backfill: seed only tenants flagged as hospitality
--
-- Targets (either condition enough):
--   • slug = 'thehospitalitybrand'   (HB's primary tenant)
--   • settings->>'vertical' = 'hospitality'   (future-proofing)
--
-- Additional hospitality tenants can be seeded later by calling
-- public.seed_hospitality_ledger_catalog(<tenant_id>) directly, or by
-- setting settings->>'vertical' = 'hospitality' and re-running this block
-- in a follow-up migration.
-- ══════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  t_id UUID;
BEGIN
  FOR t_id IN
    SELECT id FROM public.tenants
    WHERE slug = 'thehospitalitybrand'
       OR (settings ? 'vertical' AND settings->>'vertical' = 'hospitality')
  LOOP
    PERFORM public.seed_hospitality_ledger_catalog(t_id);
  END LOOP;
END;
$$;
