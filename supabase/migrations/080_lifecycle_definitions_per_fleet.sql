-- ============================================================================
-- 080: Lifecycle definitions per fleet / audience
-- ============================================================================
-- Locks hospitality lifecycle definitions to fleets, reseeds per-audience
-- definitions, and promotes the cleaners audience out of placeholder mode.

ALTER TABLE public.lifecycle_definitions
  ADD COLUMN IF NOT EXISTS fleet_id UUID REFERENCES public.fleets(id) ON DELETE CASCADE;

ALTER TABLE public.lifecycle_definitions
  DROP CONSTRAINT IF EXISTS lifecycle_definitions_record_type_check;

ALTER TABLE public.lifecycle_definitions
  ADD CONSTRAINT lifecycle_definitions_record_type_check
  CHECK (record_type IN (
    'owner_property',
    'corporate_account',
    'investor_inquiry',
    'cleaner_assignment',
    'immigration_case'
  ));

ALTER TABLE public.lifecycle_records
  DROP CONSTRAINT IF EXISTS lifecycle_records_record_type_check;

ALTER TABLE public.lifecycle_records
  ADD CONSTRAINT lifecycle_records_record_type_check
  CHECK (record_type IN (
    'owner_property',
    'corporate_account',
    'investor_inquiry',
    'cleaner_assignment',
    'immigration_case'
  ));

CREATE INDEX IF NOT EXISTS lifecycle_definitions_tenant_fleet_idx
  ON public.lifecycle_definitions (tenant_id, fleet_id);

UPDATE public.lifecycle_definitions AS definition_row
SET fleet_id = fleet_row.id
FROM public.fleets AS fleet_row
WHERE definition_row.tenant_id = fleet_row.tenant_id
  AND definition_row.fleet_id IS NULL
  AND fleet_row.slug = CASE definition_row.slug
    WHEN 'owner' THEN 'owners'
    WHEN 'corporate' THEN 'corporate'
    WHEN 'investor' THEN 'investors'
    WHEN 'cleaner' THEN 'cleaners'
    WHEN 'immigration' THEN 'immigration-cases'
    ELSE NULL
  END;

CREATE OR REPLACE FUNCTION public.ensure_lifecycle_definition_version_for_fleet(
  p_tenant_id UUID,
  p_fleet_id UUID,
  p_slug TEXT,
  p_name TEXT,
  p_record_type TEXT,
  p_description TEXT,
  p_definition_json JSONB,
  p_created_by UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_definition_id UUID;
  v_version_id UUID;
BEGIN
  INSERT INTO public.lifecycle_definitions (
    tenant_id,
    fleet_id,
    slug,
    name,
    record_type,
    description,
    is_system,
    created_by
  ) VALUES (
    p_tenant_id,
    p_fleet_id,
    p_slug,
    p_name,
    p_record_type,
    p_description,
    true,
    p_created_by
  )
  ON CONFLICT (tenant_id, slug) DO UPDATE
    SET fleet_id = EXCLUDED.fleet_id,
        name = EXCLUDED.name,
        record_type = EXCLUDED.record_type,
        description = EXCLUDED.description,
        updated_at = now()
  RETURNING id INTO v_definition_id;

  INSERT INTO public.lifecycle_definition_versions (
    lifecycle_definition_id,
    tenant_id,
    version,
    status,
    definition_json,
    schema_version,
    published_at,
    published_by,
    created_by
  ) VALUES (
    v_definition_id,
    p_tenant_id,
    1,
    'published',
    p_definition_json,
    1,
    now(),
    p_created_by,
    p_created_by
  )
  ON CONFLICT (lifecycle_definition_id, version) DO UPDATE
    SET status = 'published',
        definition_json = EXCLUDED.definition_json,
        published_at = COALESCE(public.lifecycle_definition_versions.published_at, EXCLUDED.published_at),
        published_by = COALESCE(public.lifecycle_definition_versions.published_by, EXCLUDED.published_by),
        updated_at = now()
  RETURNING id INTO v_version_id;

  UPDATE public.lifecycle_definitions
  SET active_version_id = v_version_id
  WHERE id = v_definition_id;

  RETURN v_definition_id;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_lifecycle_definition_version_for_fleet(UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_lifecycle_definition_version_for_fleet(UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.normalize_hospitality_cleaner_defaults_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.fleets
  SET status = 'active',
      metadata = COALESCE(metadata, '{}'::jsonb) - 'planned'
  WHERE tenant_id = p_tenant_id
    AND slug = 'cleaners';

  UPDATE public.portal_templates
  SET is_planned = false,
      summary = 'Cleaner assignments move from onboarding through assignment, service completion, and invoicing in one live workspace.',
      draft = '{
        "stages":[
          {"slug":"onboarded","label":"Onboarded","role":"intake","widgets":["summary","action_registry"],"outputs":["compliance_checklist","availability_profile"]},
          {"slug":"assigned","label":"Assigned","role":"scoping","widgets":["summary","data_grid","updates"],"outputs":["assignment_brief","shift_schedule"]},
          {"slug":"in_service","label":"In Service","role":"delivery","widgets":["summary","action_registry","updates"],"outputs":["service_checklist","issue_log"]},
          {"slug":"completed","label":"Completed","role":"delivery","widgets":["summary","documents","updates"],"outputs":["completion_report","handoff_notes"]},
          {"slug":"invoiced","label":"Invoiced","role":"delivery","widgets":["summary","documents"],"outputs":["invoice","payout_record"]}
        ],
        "intakeFields":[
          {"key":"staff_name","label":"Staff name","kind":"text","required":true,"source":"intake_form"},
          {"key":"contact","label":"Contact","kind":"email","required":true,"source":"intake_form"},
          {"key":"markets","label":"Service markets","kind":"multi_enum","required":true,"source":"intake_form"},
          {"key":"availability","label":"Availability","kind":"enum","required":true,"source":"intake_form"},
          {"key":"license_status","label":"Compliance status","kind":"enum","required":false,"source":"internal"}
        ],
        "documents":["compliance_checklist","shift_schedule","completion_report","invoice"],
        "enrichmentSources":["Scheduling system","Ops dispatch","Completion verification"]
      }'::jsonb,
      published = '{
        "stages":[
          {"slug":"onboarded","label":"Onboarded","role":"intake","widgets":["summary","action_registry"],"outputs":["compliance_checklist","availability_profile"]},
          {"slug":"assigned","label":"Assigned","role":"scoping","widgets":["summary","data_grid","updates"],"outputs":["assignment_brief","shift_schedule"]},
          {"slug":"in_service","label":"In Service","role":"delivery","widgets":["summary","action_registry","updates"],"outputs":["service_checklist","issue_log"]},
          {"slug":"completed","label":"Completed","role":"delivery","widgets":["summary","documents","updates"],"outputs":["completion_report","handoff_notes"]},
          {"slug":"invoiced","label":"Invoiced","role":"delivery","widgets":["summary","documents"],"outputs":["invoice","payout_record"]}
        ],
        "intakeFields":[
          {"key":"staff_name","label":"Staff name","kind":"text","required":true,"source":"intake_form"},
          {"key":"contact","label":"Contact","kind":"email","required":true,"source":"intake_form"},
          {"key":"markets","label":"Service markets","kind":"multi_enum","required":true,"source":"intake_form"},
          {"key":"availability","label":"Availability","kind":"enum","required":true,"source":"intake_form"},
          {"key":"license_status","label":"Compliance status","kind":"enum","required":false,"source":"internal"}
        ],
        "documents":["compliance_checklist","shift_schedule","completion_report","invoice"],
        "enrichmentSources":["Scheduling system","Ops dispatch","Completion verification"]
      }'::jsonb
  WHERE tenant_id = p_tenant_id
    AND slug = 'cleaner';
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_lifecycle_definitions_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_vertical TEXT;
  tenant_owner UUID;
  owner_fleet_id UUID;
  corporate_fleet_id UUID;
  investor_fleet_id UUID;
  cleaner_fleet_id UUID;
  immigration_fleet_id UUID;
BEGIN
  SELECT owner_user_id, COALESCE(metadata->>'vertical', 'generic')
    INTO tenant_owner, tenant_vertical
  FROM public.tenants
  WHERE id = p_tenant_id;

  SELECT id INTO immigration_fleet_id
  FROM public.fleets
  WHERE tenant_id = p_tenant_id AND slug = 'immigration-cases'
  LIMIT 1;

  IF tenant_vertical = 'hospitality' THEN
    SELECT id INTO owner_fleet_id
    FROM public.fleets
    WHERE tenant_id = p_tenant_id AND slug = 'owners'
    LIMIT 1;

    SELECT id INTO corporate_fleet_id
    FROM public.fleets
    WHERE tenant_id = p_tenant_id AND slug = 'corporate'
    LIMIT 1;

    SELECT id INTO investor_fleet_id
    FROM public.fleets
    WHERE tenant_id = p_tenant_id AND slug = 'investors'
    LIMIT 1;

    SELECT id INTO cleaner_fleet_id
    FROM public.fleets
    WHERE tenant_id = p_tenant_id AND slug = 'cleaners'
    LIMIT 1;

    IF owner_fleet_id IS NOT NULL THEN
      PERFORM public.ensure_lifecycle_definition_version_for_fleet(
        p_tenant_id,
        owner_fleet_id,
        'owner',
        'Owner Hospitality Lifecycle',
        'owner_property',
        'Owner lifecycle from inquiry through revenue fit, agreement, onboarding, and active management.',
        '{
          "schemaVersion": 1,
          "stages": [
            { "key": "inquiry", "label": "Inquiry", "kind": "intake", "ownerSummary": "We are reviewing the property and confirming the best fit for management." },
            { "key": "revenue_fit", "label": "Revenue fit", "kind": "analysis", "ownerSummary": "The revenue model and market proof are ready for review." },
            { "key": "management_agreement", "label": "Management agreement", "kind": "agreement", "ownerSummary": "Review the management agreement and confirm the operating terms." },
            { "key": "unit_onboarding", "label": "Unit onboarding", "kind": "onboarding", "ownerSummary": "We are preparing the listing, launch, and operating handoff." },
            { "key": "active_management", "label": "Active management", "kind": "operations", "ownerSummary": "The property is live and the management relationship is in active operation." }
          ],
          "transitions": [
            { "from": "inquiry", "to": "revenue_fit", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
            { "from": "revenue_fit", "to": "management_agreement", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
            { "from": "management_agreement", "to": "unit_onboarding", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] },
            { "from": "unit_onboarding", "to": "active_management", "when": [{ "fact": "operations.first_booking.status", "op": "eq", "value": "accepted" }] }
          ],
          "qualificationDomains": [
            {
              "key": "legal_viability",
              "label": "Legal viability",
              "summary": "Can this engagement proceed under the intended legal and compliance structure?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
                { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
                { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to blocker", "customerLabel": "We found a blocker", "requestedActionType": "review" }
              ]
            },
            {
              "key": "fit_signal",
              "label": "Property fit",
              "summary": "Do we have enough property and market context to confirm fit?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_supporting_evidence", "label": "Needs supporting evidence", "blocks": true, "actionLabel": "Upload property evidence", "customerLabel": "Upload property evidence", "requestedEvidenceTypes": ["property_photos", "property_summary"], "requestedActionType": "upload" },
                { "key": "needs_review", "label": "Needs review", "blocks": true, "actionLabel": "Book a review", "customerLabel": "Book a review", "requestedActionType": "booking" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
              ]
            },
            {
              "key": "commercial_signal",
              "label": "Revenue fit",
              "summary": "Is there enough revenue proof to move into a management agreement?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_commercial_evidence", "label": "Needs commercial evidence", "blocks": true, "actionLabel": "Upload revenue evidence", "customerLabel": "Upload revenue evidence", "requestedEvidenceTypes": ["revenue_statement", "market_comp"], "requestedActionType": "upload" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review commercial fit", "customerLabel": "We need to review commercial fit", "requestedActionType": "review" }
              ]
            },
            {
              "key": "readiness_status",
              "label": "Readiness",
              "summary": "How ready is this property to move into launch preparation?",
              "decisions": [
                { "key": "fast_track", "label": "Fast track", "blocks": false },
                { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
                { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining inputs", "customerLabel": "Send the remaining inputs", "requestedActionType": "message" },
                { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
              ]
            }
          ],
          "qualificationGate": {
            "stageOnAllNonBlocking": "revenue_fit",
            "stageOnAnyBlocking": "inquiry",
            "stageOnAnyTerminal": "inquiry"
          },
          "domainPriority": ["legal_viability", "commercial_signal", "fit_signal", "readiness_status"],
          "nextActionRules": [],
          "blockerRules": [],
          "visibilityRules": [],
          "reminders": []
        }'::jsonb,
        tenant_owner
      );
    END IF;

    IF corporate_fleet_id IS NOT NULL THEN
      PERFORM public.ensure_lifecycle_definition_version_for_fleet(
        p_tenant_id,
        corporate_fleet_id,
        'corporate',
        'Corporate Hospitality Lifecycle',
        'corporate_account',
        'Corporate lifecycle from intro through commercial fit, agreement, onboarding, and active account use.',
        '{
          "schemaVersion": 1,
          "stages": [
            { "key": "intro", "label": "Intro", "kind": "intake", "ownerSummary": "We are reviewing the account context, booking volume, and travel requirements." },
            { "key": "commercial_fit", "label": "Commercial fit", "kind": "analysis", "ownerSummary": "Commercial terms and inventory fit are ready for review." },
            { "key": "master_agreement", "label": "Master agreement", "kind": "agreement", "ownerSummary": "Review the MSA, billing setup, and account terms." },
            { "key": "account_onboarding", "label": "Account onboarding", "kind": "onboarding", "ownerSummary": "We are preparing the first booking flow and account handoff." },
            { "key": "active_account", "label": "Active account", "kind": "operations", "ownerSummary": "The account is live and repeat bookings, invoicing, and growth are underway." }
          ],
          "transitions": [
            { "from": "intro", "to": "commercial_fit", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
            { "from": "commercial_fit", "to": "master_agreement", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
            { "from": "master_agreement", "to": "account_onboarding", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] },
            { "from": "account_onboarding", "to": "active_account", "when": [{ "fact": "booking.first.status", "op": "eq", "value": "confirmed" }] }
          ],
          "qualificationDomains": [
            {
              "key": "legal_viability",
              "label": "Legal viability",
              "summary": "Can this engagement proceed under the intended legal and compliance structure?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
                { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
                { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to blocker", "customerLabel": "We found a blocker", "requestedActionType": "review" }
              ]
            },
            {
              "key": "fit_signal",
              "label": "Account fit",
              "summary": "Do we have enough travel volume and inventory context to confirm fit?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_supporting_evidence", "label": "Needs supporting evidence", "blocks": true, "actionLabel": "Upload booking context", "customerLabel": "Upload booking context", "requestedEvidenceTypes": ["traveler_roster", "market_requirements"], "requestedActionType": "upload" },
                { "key": "needs_review", "label": "Needs review", "blocks": true, "actionLabel": "Book a review", "customerLabel": "Book a review", "requestedActionType": "booking" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
              ]
            },
            {
              "key": "commercial_signal",
              "label": "Commercial fit",
              "summary": "Is the commercial structure ready to move into a master agreement?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_commercial_evidence", "label": "Needs commercial evidence", "blocks": true, "actionLabel": "Upload commercial evidence", "customerLabel": "Upload commercial evidence", "requestedEvidenceTypes": ["pricing_sheet", "billing_terms"], "requestedActionType": "upload" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review commercial fit", "customerLabel": "We need to review commercial fit", "requestedActionType": "review" }
              ]
            },
            {
              "key": "readiness_status",
              "label": "Account readiness",
              "summary": "How ready is the account to move into onboarding and first booking?",
              "decisions": [
                { "key": "fast_track", "label": "Fast track", "blocks": false },
                { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
                { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining inputs", "customerLabel": "Send the remaining inputs", "requestedActionType": "message" },
                { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
              ]
            }
          ],
          "qualificationGate": {
            "stageOnAllNonBlocking": "commercial_fit",
            "stageOnAnyBlocking": "intro",
            "stageOnAnyTerminal": "intro"
          },
          "domainPriority": ["legal_viability", "commercial_signal", "fit_signal", "readiness_status"],
          "nextActionRules": [],
          "blockerRules": [],
          "visibilityRules": [],
          "reminders": []
        }'::jsonb,
        tenant_owner
      );
    END IF;

    IF investor_fleet_id IS NOT NULL THEN
      PERFORM public.ensure_lifecycle_definition_version_for_fleet(
        p_tenant_id,
        investor_fleet_id,
        'investor',
        'Investor Hospitality Lifecycle',
        'investor_inquiry',
        'Investor lifecycle from intro through diligence, commitment, reporting setup, and ongoing reporting.',
        '{
          "schemaVersion": 1,
          "stages": [
            { "key": "intro", "label": "Intro", "kind": "intake", "ownerSummary": "We are framing the opportunity, thesis, and access requirements." },
            { "key": "diligence", "label": "Diligence", "kind": "analysis", "ownerSummary": "The diligence room and operating thesis are ready for review." },
            { "key": "commitment", "label": "Commitment", "kind": "agreement", "ownerSummary": "Commitment paperwork and capital call mechanics are ready." },
            { "key": "reporting_setup", "label": "Reporting setup", "kind": "onboarding", "ownerSummary": "Reporting cadence, distribution timing, and tax setup are being prepared." },
            { "key": "ongoing_reporting", "label": "Ongoing reporting", "kind": "operations", "ownerSummary": "Quarterly reporting and capital performance updates are now the long-term relationship mode." }
          ],
          "transitions": [
            { "from": "intro", "to": "diligence", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
            { "from": "diligence", "to": "commitment", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
            { "from": "commitment", "to": "reporting_setup", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] },
            { "from": "reporting_setup", "to": "ongoing_reporting", "when": [{ "fact": "reporting.first_quarter.status", "op": "eq", "value": "delivered" }] }
          ],
          "qualificationDomains": [
            {
              "key": "legal_viability",
              "label": "Legal viability",
              "summary": "Can this engagement proceed under the intended legal and compliance structure?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
                { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
                { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to blocker", "customerLabel": "We found a blocker", "requestedActionType": "review" }
              ]
            },
            {
              "key": "fit_signal",
              "label": "Thesis fit",
              "summary": "Do we have enough context to confirm thesis alignment and diligence readiness?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_supporting_evidence", "label": "Needs supporting evidence", "blocks": true, "actionLabel": "Upload diligence context", "customerLabel": "Upload diligence context", "requestedEvidenceTypes": ["deal_brief", "market_model"], "requestedActionType": "upload" },
                { "key": "needs_review", "label": "Needs review", "blocks": true, "actionLabel": "Book a review", "customerLabel": "Book a review", "requestedActionType": "booking" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
              ]
            },
            {
              "key": "commercial_signal",
              "label": "Commitment fit",
              "summary": "Is the commitment structure ready to move into subscription docs?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_commercial_evidence", "label": "Needs commercial evidence", "blocks": true, "actionLabel": "Upload commitment evidence", "customerLabel": "Upload commitment evidence", "requestedEvidenceTypes": ["commitment_terms", "capital_plan"], "requestedActionType": "upload" },
                { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review commercial fit", "customerLabel": "We need to review commercial fit", "requestedActionType": "review" }
              ]
            },
            {
              "key": "readiness_status",
              "label": "Reporting readiness",
              "summary": "How ready is the relationship to move into reporting and distribution cadence?",
              "decisions": [
                { "key": "fast_track", "label": "Fast track", "blocks": false },
                { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
                { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining inputs", "customerLabel": "Send the remaining inputs", "requestedActionType": "message" },
                { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
              ]
            }
          ],
          "qualificationGate": {
            "stageOnAllNonBlocking": "diligence",
            "stageOnAnyBlocking": "intro",
            "stageOnAnyTerminal": "intro"
          },
          "domainPriority": ["legal_viability", "commercial_signal", "fit_signal", "readiness_status"],
          "nextActionRules": [],
          "blockerRules": [],
          "visibilityRules": [],
          "reminders": []
        }'::jsonb,
        tenant_owner
      );
    END IF;

    IF cleaner_fleet_id IS NOT NULL THEN
      PERFORM public.ensure_lifecycle_definition_version_for_fleet(
        p_tenant_id,
        cleaner_fleet_id,
        'cleaner',
        'Cleaner Hospitality Lifecycle',
        'cleaner_assignment',
        'Cleaner lifecycle from onboarding through assignment, service, completion, and invoicing.',
        '{
          "schemaVersion": 1,
          "stages": [
            { "key": "onboarded", "label": "Onboarded", "kind": "intake", "ownerSummary": "The cleaner is onboarded and ready for assignment." },
            { "key": "assigned", "label": "Assigned", "kind": "dispatch", "ownerSummary": "An assignment is confirmed and awaiting service start." },
            { "key": "in_service", "label": "In service", "kind": "operations", "ownerSummary": "The cleaner is actively servicing the assigned work." },
            { "key": "completed", "label": "Completed", "kind": "operations", "ownerSummary": "The assignment is complete and awaiting invoicing." },
            { "key": "invoiced", "label": "Invoiced", "kind": "billing", "ownerSummary": "The assignment has been invoiced and logged for payout." }
          ],
          "transitions": [
            { "from": "onboarded", "to": "assigned", "when": [{ "fact": "assignment.status", "op": "eq", "value": "confirmed" }] },
            { "from": "assigned", "to": "in_service", "when": [{ "fact": "assignment.status", "op": "eq", "value": "started" }] },
            { "from": "in_service", "to": "completed", "when": [{ "fact": "assignment.status", "op": "eq", "value": "completed" }] },
            { "from": "completed", "to": "invoiced", "when": [{ "fact": "invoice.status", "op": "eq", "value": "issued" }] }
          ],
          "qualificationDomains": [
            {
              "key": "compliance_readiness",
              "label": "Compliance readiness",
              "summary": "Is the cleaner cleared to take assignments?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["compliance_checklist"], "requestedActionType": "upload" },
                { "key": "hold", "label": "Hold", "blocks": true, "terminal": true, "actionLabel": "Hold assignment readiness", "customerLabel": "We need one more review", "requestedActionType": "review" }
              ]
            },
            {
              "key": "assignment_readiness",
              "label": "Assignment readiness",
              "summary": "Has the cleaner confirmed timing and availability for the assignment?",
              "decisions": [
                { "key": "ok", "label": "Proceed", "blocks": false },
                { "key": "needs_schedule_confirmation", "label": "Needs schedule confirmation", "blocks": true, "actionLabel": "Send schedule confirmation", "customerLabel": "Send schedule confirmation", "requestedActionType": "message" }
              ]
            }
          ],
          "qualificationGate": {
            "stageOnAllNonBlocking": "assigned",
            "stageOnAnyBlocking": "onboarded",
            "stageOnAnyTerminal": "onboarded"
          },
          "domainPriority": ["compliance_readiness", "assignment_readiness"],
          "nextActionRules": [],
          "blockerRules": [],
          "visibilityRules": [],
          "reminders": []
        }'::jsonb,
        tenant_owner
      );
    END IF;

    PERFORM public.normalize_hospitality_cleaner_defaults_for_tenant(p_tenant_id);
  ELSIF tenant_vertical = 'immigration' AND immigration_fleet_id IS NOT NULL THEN
    PERFORM public.ensure_lifecycle_definition_version_for_fleet(
      p_tenant_id,
      immigration_fleet_id,
      'immigration',
      'Immigration Matter Lifecycle',
      'immigration_case',
      'Client immigration matter lifecycle from assessment through documents, submission, and aftercare.',
      $immigration_lifecycle$
      {
        "schemaVersion": 1,
        "stages": [
          { "key": "assessment", "label": "Assessment", "kind": "intake", "ownerSummary": "We are reviewing your case and pathway fit." },
          { "key": "documents", "label": "Documents", "kind": "decision", "ownerSummary": "We are collecting and organizing the required documents." },
          { "key": "submission", "label": "Submission", "kind": "closing", "ownerSummary": "We are preparing or confirming the submission package." },
          { "key": "aftercare", "label": "Aftercare", "kind": "delivery", "ownerSummary": "We are guiding the next steps after submission or decision." }
        ],
        "transitions": [
          { "from": "assessment", "to": "documents", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
          { "from": "documents", "to": "submission", "when": [{ "fact": "documents.required.status", "op": "eq", "value": "complete" }] },
          { "from": "submission", "to": "aftercare", "when": [{ "fact": "matter.submission.status", "op": "in", "value": ["submitted", "decided"] }] }
        ],
        "nextActionRules": [],
        "blockerRules": [],
        "visibilityRules": [],
        "reminders": []
      }
      $immigration_lifecycle$::jsonb,
      tenant_owner
    );
  END IF;
END;
$$;

DO $$
DECLARE
  tenant_row RECORD;
BEGIN
  FOR tenant_row IN SELECT id FROM public.tenants LOOP
    PERFORM public.seed_lifecycle_definitions_for_tenant(tenant_row.id);
  END LOOP;
END $$;

UPDATE public.lifecycle_definitions
SET fleet_id = fleet_row.id
FROM public.fleets AS fleet_row
WHERE lifecycle_definitions.tenant_id = fleet_row.tenant_id
  AND lifecycle_definitions.fleet_id IS NULL
  AND fleet_row.slug = CASE lifecycle_definitions.slug
    WHEN 'owner' THEN 'owners'
    WHEN 'corporate' THEN 'corporate'
    WHEN 'investor' THEN 'investors'
    WHEN 'cleaner' THEN 'cleaners'
    WHEN 'immigration' THEN 'immigration-cases'
    ELSE NULL
  END;

ALTER TABLE public.lifecycle_definitions
  ALTER COLUMN fleet_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS lifecycle_definitions_tenant_fleet_unique_idx
  ON public.lifecycle_definitions (tenant_id, fleet_id);
