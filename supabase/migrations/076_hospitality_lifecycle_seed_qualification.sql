-- ============================================================================
-- 076: Seed hospitality qualification domains into lifecycle definitions
-- ============================================================================
-- Adds qualificationDomains, qualificationGate, and domainPriority to the
-- existing hospitality lifecycle definitions so PR 2 can project from
-- assessments instead of hardcoded heuristics alone.

UPDATE public.lifecycle_definition_versions AS version_row
SET definition_json = version_row.definition_json || CASE definition_row.slug
  WHEN 'owner' THEN
    '{
      "qualificationDomains": [
        {
          "key": "legal_viability",
          "label": "Legal viability",
          "summary": "Can the property operate under the intended rental model?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false, "actionLabel": "Proceed" },
            { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
            { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
            { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to legal blocker", "customerLabel": "We found a legal blocker", "requestedActionType": "review" }
          ]
        },
        {
          "key": "design_potential",
          "label": "Design potential",
          "summary": "Do we have enough visual/context evidence to assess fit?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_photos", "label": "Needs photos", "blocks": true, "actionLabel": "Upload property photos", "customerLabel": "Upload property photos", "requestedEvidenceTypes": ["property_photos"], "requestedActionType": "upload" },
            { "key": "needs_design_consult", "label": "Needs design consult", "blocks": true, "actionLabel": "Book a design consult", "customerLabel": "Book a design consult", "requestedActionType": "booking" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
          ]
        },
        {
          "key": "financial_upside",
          "label": "Financial upside",
          "summary": "Is there enough upside to move forward confidently?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_revenue_evidence", "label": "Needs revenue evidence", "blocks": true, "actionLabel": "Upload revenue evidence", "customerLabel": "Upload revenue evidence", "requestedEvidenceTypes": ["revenue_statement"], "requestedActionType": "upload" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review financial fit", "customerLabel": "We need to review financial fit", "requestedActionType": "review" }
          ]
        },
        {
          "key": "readiness_status",
          "label": "Readiness",
          "summary": "How ready is this engagement to move into launch preparation?",
          "decisions": [
            { "key": "fast_track", "label": "Fast track", "blocks": false },
            { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
            { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining launch inputs", "customerLabel": "Send the remaining launch inputs", "requestedActionType": "message" },
            { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
          ]
        }
      ],
      "qualificationGate": {
        "stageOnAllNonBlocking": "qualified",
        "stageOnAnyBlocking": "action_needed",
        "stageOnAnyTerminal": "submitted"
      },
      "domainPriority": ["legal_viability", "financial_upside", "design_potential", "readiness_status"]
    }'::jsonb
  WHEN 'corporate' THEN
    '{
      "qualificationDomains": [
        {
          "key": "legal_viability",
          "label": "Legal viability",
          "summary": "Can the stay request operate under the intended compliance model?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false, "actionLabel": "Proceed" },
            { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
            { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
            { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to legal blocker", "customerLabel": "We found a legal blocker", "requestedActionType": "review" }
          ]
        },
        {
          "key": "design_potential",
          "label": "Inventory fit",
          "summary": "Do we have enough inventory evidence to finalize the stay fit?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_photos", "label": "Needs shortlist evidence", "blocks": true, "actionLabel": "Upload shortlist examples", "customerLabel": "Upload shortlist examples", "requestedEvidenceTypes": ["property_photos"], "requestedActionType": "upload" },
            { "key": "needs_design_consult", "label": "Needs scoped review", "blocks": true, "actionLabel": "Book a scoped review", "customerLabel": "Book a scoped review", "requestedActionType": "booking" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
          ]
        },
        {
          "key": "financial_upside",
          "label": "Commercial fit",
          "summary": "Is the stay request commercially viable with the available evidence?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_revenue_evidence", "label": "Needs commercial evidence", "blocks": true, "actionLabel": "Upload commercial evidence", "customerLabel": "Upload commercial evidence", "requestedEvidenceTypes": ["revenue_statement"], "requestedActionType": "upload" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review commercial fit", "customerLabel": "We need to review commercial fit", "requestedActionType": "review" }
          ]
        },
        {
          "key": "readiness_status",
          "label": "Readiness",
          "summary": "How ready is the account to move into onboarding?",
          "decisions": [
            { "key": "fast_track", "label": "Fast track", "blocks": false },
            { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
            { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining launch inputs", "customerLabel": "Send the remaining launch inputs", "requestedActionType": "message" },
            { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
          ]
        }
      ],
      "qualificationGate": {
        "stageOnAllNonBlocking": "qualified",
        "stageOnAnyBlocking": "action_needed",
        "stageOnAnyTerminal": "submitted"
      },
      "domainPriority": ["legal_viability", "financial_upside", "design_potential", "readiness_status"]
    }'::jsonb
  WHEN 'investor' THEN
    '{
      "qualificationDomains": [
        {
          "key": "legal_viability",
          "label": "Legal viability",
          "summary": "Can the deal operate under the intended legal structure?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false, "actionLabel": "Proceed" },
            { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true, "actionLabel": "Upload compliance documents", "customerLabel": "Upload compliance documents", "requestedEvidenceTypes": ["permit", "hoa_document"], "requestedActionType": "upload" },
            { "key": "escalate", "label": "Escalate", "blocks": true, "actionLabel": "Request senior review", "customerLabel": "We need one more review", "requestedActionType": "review" },
            { "key": "stop", "label": "Stop", "blocks": true, "terminal": true, "actionLabel": "Decline due to legal blocker", "customerLabel": "We found a legal blocker", "requestedActionType": "review" }
          ]
        },
        {
          "key": "design_potential",
          "label": "Operating fit",
          "summary": "Do we have enough operating context to assess fit?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_photos", "label": "Needs property evidence", "blocks": true, "actionLabel": "Upload property evidence", "customerLabel": "Upload property evidence", "requestedEvidenceTypes": ["property_photos"], "requestedActionType": "upload" },
            { "key": "needs_design_consult", "label": "Needs operator review", "blocks": true, "actionLabel": "Book an operator review", "customerLabel": "Book an operator review", "requestedActionType": "booking" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review fit concerns", "customerLabel": "We need to review fit concerns", "requestedActionType": "review" }
          ]
        },
        {
          "key": "financial_upside",
          "label": "Financial upside",
          "summary": "Is there enough financial upside to proceed?",
          "decisions": [
            { "key": "ok", "label": "Proceed", "blocks": false },
            { "key": "needs_revenue_evidence", "label": "Needs revenue evidence", "blocks": true, "actionLabel": "Upload revenue evidence", "customerLabel": "Upload revenue evidence", "requestedEvidenceTypes": ["revenue_statement"], "requestedActionType": "upload" },
            { "key": "low_fit", "label": "Low fit", "blocks": true, "actionLabel": "Review financial fit", "customerLabel": "We need to review financial fit", "requestedActionType": "review" }
          ]
        },
        {
          "key": "readiness_status",
          "label": "Readiness",
          "summary": "How ready is the deal for launch planning?",
          "decisions": [
            { "key": "fast_track", "label": "Fast track", "blocks": false },
            { "key": "setup_heavy", "label": "Setup heavy", "blocks": false },
            { "key": "ready_with_inputs", "label": "Ready with inputs", "blocks": true, "actionLabel": "Send the remaining launch inputs", "customerLabel": "Send the remaining launch inputs", "requestedActionType": "message" },
            { "key": "hold", "label": "Hold", "blocks": true, "actionLabel": "Pause and review readiness", "customerLabel": "We need to pause and review readiness", "requestedActionType": "review" }
          ]
        }
      ],
      "qualificationGate": {
        "stageOnAllNonBlocking": "qualified",
        "stageOnAnyBlocking": "action_needed",
        "stageOnAnyTerminal": "submitted"
      },
      "domainPriority": ["legal_viability", "financial_upside", "design_potential", "readiness_status"]
    }'::jsonb
  ELSE '{}'::jsonb
END
FROM public.lifecycle_definitions AS definition_row
WHERE version_row.lifecycle_definition_id = definition_row.id
  AND definition_row.slug IN ('owner', 'corporate', 'investor');
