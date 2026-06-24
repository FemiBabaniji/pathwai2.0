-- Backfill stage-aware portfolio preview metadata into existing portal template drafts.
-- This supports the visual preview layer in /dashboard/portal-editor without changing
-- the top-level portal_templates table schema because draft/published are already JSONB.

UPDATE portal_templates
SET
  draft = draft || '{
    "portfolioPreview": [
      {
        "stageSlug": "intake",
        "surface": "request_summary",
        "eyebrow": "Corporate intake",
        "headline": "Prospect request lands as a branded response room, not a generic thank-you page.",
        "body": "Hospitality acknowledges the company, core markets, timeline, and placement volume immediately so the buyer sees momentum in minutes.",
        "ctaLabel": "Review request",
        "highlights": ["Company and contact captured", "Markets and budget framed", "Advisor introduction ready"]
      },
      {
        "stageSlug": "scoping",
        "surface": "availability_gallery",
        "eyebrow": "Scoping portfolio",
        "headline": "Recommended inventory and scoping context sit in one portfolio-style view.",
        "body": "This stage previews matched units, market coverage, and the scoping recap so the seller can move from discovery into a tailored proposal fast.",
        "ctaLabel": "Schedule scoping call",
        "highlights": ["Matched unit cards", "Neighborhood and rate framing", "Scoping recap and next steps"]
      },
      {
        "stageSlug": "agreement",
        "surface": "agreement_package",
        "eyebrow": "Commercial package",
        "headline": "Proposal and agreement artifacts are presented as one commercial package.",
        "body": "The operator can review proposal state, MSA readiness, and commercial appendices from the same decision-stage surface.",
        "ctaLabel": "Send proposal",
        "highlights": ["Proposal package visibility", "MSA readiness cues", "Decision-stage timeline"]
      },
      {
        "stageSlug": "account_hub",
        "surface": "account_overview",
        "eyebrow": "Account hub",
        "headline": "Once signed, the room shifts into an account portfolio instead of ending at the deal desk.",
        "body": "The post-signing view highlights onboarding, live documents, and ongoing account-management signals in the same workspace.",
        "ctaLabel": "Open account hub",
        "highlights": ["Onboarding deck and welcome kit", "Invoice and update surfaces", "Handoff from sales to account management"]
      }
    ]
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "portfolioPreview": [
        {
          "stageSlug": "intake",
          "surface": "request_summary",
          "eyebrow": "Corporate intake",
          "headline": "Prospect request lands as a branded response room, not a generic thank-you page.",
          "body": "Hospitality acknowledges the company, core markets, timeline, and placement volume immediately so the buyer sees momentum in minutes.",
          "ctaLabel": "Review request",
          "highlights": ["Company and contact captured", "Markets and budget framed", "Advisor introduction ready"]
        },
        {
          "stageSlug": "scoping",
          "surface": "availability_gallery",
          "eyebrow": "Scoping portfolio",
          "headline": "Recommended inventory and scoping context sit in one portfolio-style view.",
          "body": "This stage previews matched units, market coverage, and the scoping recap so the seller can move from discovery into a tailored proposal fast.",
          "ctaLabel": "Schedule scoping call",
          "highlights": ["Matched unit cards", "Neighborhood and rate framing", "Scoping recap and next steps"]
        },
        {
          "stageSlug": "agreement",
          "surface": "agreement_package",
          "eyebrow": "Commercial package",
          "headline": "Proposal and agreement artifacts are presented as one commercial package.",
          "body": "The operator can review proposal state, MSA readiness, and commercial appendices from the same decision-stage surface.",
          "ctaLabel": "Send proposal",
          "highlights": ["Proposal package visibility", "MSA readiness cues", "Decision-stage timeline"]
        },
        {
          "stageSlug": "account_hub",
          "surface": "account_overview",
          "eyebrow": "Account hub",
          "headline": "Once signed, the room shifts into an account portfolio instead of ending at the deal desk.",
          "body": "The post-signing view highlights onboarding, live documents, and ongoing account-management signals in the same workspace.",
          "ctaLabel": "Open account hub",
          "highlights": ["Onboarding deck and welcome kit", "Invoice and update surfaces", "Handoff from sales to account management"]
        }
      ]
    }'::jsonb
  END
WHERE slug = 'corporate';

UPDATE portal_templates
SET
  draft = draft || '{
    "portfolioPreview": [
      {
        "stageSlug": "inquiry",
        "surface": "request_summary",
        "eyebrow": "Owner inquiry",
        "headline": "Owner interest should feel like a premium advisory intake, not a lead form.",
        "body": "The workspace frames property details, owner goals, and early market context so Hospitality looks consultative from the first touch.",
        "ctaLabel": "Review owner brief",
        "highlights": ["Property summary", "Owner goals captured", "Market context started"]
      },
      {
        "stageSlug": "revenue_fit",
        "surface": "proposal_package",
        "eyebrow": "Revenue fit",
        "headline": "Revenue projections and comparable units become the proof surface for owner conversations.",
        "body": "This stage previews yield assumptions, comparable inventory, and management positioning in one decision-prep view.",
        "ctaLabel": "Share revenue fit",
        "highlights": ["Revenue pro forma", "Comparable units", "Management case"]
      },
      {
        "stageSlug": "management_agreement",
        "surface": "agreement_package",
        "eyebrow": "Management agreement",
        "headline": "Commercial terms and the management agreement should read as one clean owner package.",
        "body": "The operator sees agreement readiness, supporting timeline, and owner-facing commercial structure in a single view.",
        "ctaLabel": "Send agreement",
        "highlights": ["Management agreement state", "Commercial positioning", "Decision timeline"]
      },
      {
        "stageSlug": "unit_onboarding",
        "surface": "account_overview",
        "eyebrow": "Unit onboarding",
        "headline": "After signing, the workspace becomes the launch console for the unit.",
        "body": "This stage previews listing readiness, launch schedule, and operational handoff so owners stay confident after the sale closes.",
        "ctaLabel": "Open launch plan",
        "highlights": ["Listing prep", "Insurance and launch readiness", "Operational handoff"]
      }
    ]
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "portfolioPreview": [
        {
          "stageSlug": "inquiry",
          "surface": "request_summary",
          "eyebrow": "Owner inquiry",
          "headline": "Owner interest should feel like a premium advisory intake, not a lead form.",
          "body": "The workspace frames property details, owner goals, and early market context so Hospitality looks consultative from the first touch.",
          "ctaLabel": "Review owner brief",
          "highlights": ["Property summary", "Owner goals captured", "Market context started"]
        },
        {
          "stageSlug": "revenue_fit",
          "surface": "proposal_package",
          "eyebrow": "Revenue fit",
          "headline": "Revenue projections and comparable units become the proof surface for owner conversations.",
          "body": "This stage previews yield assumptions, comparable inventory, and management positioning in one decision-prep view.",
          "ctaLabel": "Share revenue fit",
          "highlights": ["Revenue pro forma", "Comparable units", "Management case"]
        },
        {
          "stageSlug": "management_agreement",
          "surface": "agreement_package",
          "eyebrow": "Management agreement",
          "headline": "Commercial terms and the management agreement should read as one clean owner package.",
          "body": "The operator sees agreement readiness, supporting timeline, and owner-facing commercial structure in a single view.",
          "ctaLabel": "Send agreement",
          "highlights": ["Management agreement state", "Commercial positioning", "Decision timeline"]
        },
        {
          "stageSlug": "unit_onboarding",
          "surface": "account_overview",
          "eyebrow": "Unit onboarding",
          "headline": "After signing, the workspace becomes the launch console for the unit.",
          "body": "This stage previews listing readiness, launch schedule, and operational handoff so owners stay confident after the sale closes.",
          "ctaLabel": "Open launch plan",
          "highlights": ["Listing prep", "Insurance and launch readiness", "Operational handoff"]
        }
      ]
    }'::jsonb
  END
WHERE slug = 'owner';

UPDATE portal_templates
SET
  draft = draft || '{
    "portfolioPreview": [
      {
        "stageSlug": "deal_intake",
        "surface": "request_summary",
        "eyebrow": "Deal intake",
        "headline": "Investor opportunities start with a room that frames the deal before the first committee discussion.",
        "body": "The workspace captures the deal thesis, market, and target close context so Hospitality looks prepared from the first interaction.",
        "ctaLabel": "Review deal brief",
        "highlights": ["Deal summary", "Market framing", "Initial investment context"]
      },
      {
        "stageSlug": "deal_fit",
        "surface": "proposal_package",
        "eyebrow": "Deal fit",
        "headline": "The portfolio pro forma becomes the visual center of the investor workflow.",
        "body": "This stage previews the operating thesis, financial model, and diligence posture in one investor-facing package.",
        "ctaLabel": "Share operating thesis",
        "highlights": ["Portfolio pro forma", "Operator thesis", "Fit assessment"]
      },
      {
        "stageSlug": "term_sheet",
        "surface": "agreement_package",
        "eyebrow": "Term sheet",
        "headline": "The decision stage should present terms, timing, and operator position as one investment package.",
        "body": "Hospitality can review term sheet state, approval posture, and key deal artifacts without splitting context across tools.",
        "ctaLabel": "Send term sheet",
        "highlights": ["Operator term sheet", "Decision timeline", "Investment artifacts"]
      },
      {
        "stageSlug": "building_launch",
        "surface": "account_overview",
        "eyebrow": "Building launch",
        "headline": "After execution, the room shifts into launch and operating visibility.",
        "body": "This stage previews launch tracking and portfolio performance so the investor workflow continues after signature.",
        "ctaLabel": "Open launch tracker",
        "highlights": ["Launch tracker", "Performance dashboard", "Operational handoff"]
      }
    ]
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "portfolioPreview": [
        {
          "stageSlug": "deal_intake",
          "surface": "request_summary",
          "eyebrow": "Deal intake",
          "headline": "Investor opportunities start with a room that frames the deal before the first committee discussion.",
          "body": "The workspace captures the deal thesis, market, and target close context so Hospitality looks prepared from the first interaction.",
          "ctaLabel": "Review deal brief",
          "highlights": ["Deal summary", "Market framing", "Initial investment context"]
        },
        {
          "stageSlug": "deal_fit",
          "surface": "proposal_package",
          "eyebrow": "Deal fit",
          "headline": "The portfolio pro forma becomes the visual center of the investor workflow.",
          "body": "This stage previews the operating thesis, financial model, and diligence posture in one investor-facing package.",
          "ctaLabel": "Share operating thesis",
          "highlights": ["Portfolio pro forma", "Operator thesis", "Fit assessment"]
        },
        {
          "stageSlug": "term_sheet",
          "surface": "agreement_package",
          "eyebrow": "Term sheet",
          "headline": "The decision stage should present terms, timing, and operator position as one investment package.",
          "body": "Hospitality can review term sheet state, approval posture, and key deal artifacts without splitting context across tools.",
          "ctaLabel": "Send term sheet",
          "highlights": ["Operator term sheet", "Decision timeline", "Investment artifacts"]
        },
        {
          "stageSlug": "building_launch",
          "surface": "account_overview",
          "eyebrow": "Building launch",
          "headline": "After execution, the room shifts into launch and operating visibility.",
          "body": "This stage previews launch tracking and portfolio performance so the investor workflow continues after signature.",
          "ctaLabel": "Open launch tracker",
          "highlights": ["Launch tracker", "Performance dashboard", "Operational handoff"]
        }
      ]
    }'::jsonb
  END
WHERE slug = 'investor';

UPDATE portal_templates
SET
  draft = draft || '{
    "portfolioPreview": [
      {
        "stageSlug": "onboarding",
        "surface": "request_summary",
        "eyebrow": "Staff onboarding",
        "headline": "Staff onboarding should feel structured and operational from the start.",
        "body": "The workspace frames compliance, market coverage, and early requirements so the operations team can move quickly.",
        "ctaLabel": "Review onboarding",
        "highlights": ["Compliance checklist", "Service markets", "Initial readiness"]
      },
      {
        "stageSlug": "active",
        "surface": "account_overview",
        "eyebrow": "Active staffing",
        "headline": "Once active, the room becomes a compact operating view for scheduling and updates.",
        "body": "This stage previews shift coverage, updates, and day-to-day operating state rather than proposal or agreement work.",
        "ctaLabel": "Open shift view",
        "highlights": ["Shift schedule", "Operational updates", "Coverage state"]
      }
    ]
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "portfolioPreview": [
        {
          "stageSlug": "onboarding",
          "surface": "request_summary",
          "eyebrow": "Staff onboarding",
          "headline": "Staff onboarding should feel structured and operational from the start.",
          "body": "The workspace frames compliance, market coverage, and early requirements so the operations team can move quickly.",
          "ctaLabel": "Review onboarding",
          "highlights": ["Compliance checklist", "Service markets", "Initial readiness"]
        },
        {
          "stageSlug": "active",
          "surface": "account_overview",
          "eyebrow": "Active staffing",
          "headline": "Once active, the room becomes a compact operating view for scheduling and updates.",
          "body": "This stage previews shift coverage, updates, and day-to-day operating state rather than proposal or agreement work.",
          "ctaLabel": "Open shift view",
          "highlights": ["Shift schedule", "Operational updates", "Coverage state"]
        }
      ]
    }'::jsonb
  END
WHERE slug = 'cleaner';
