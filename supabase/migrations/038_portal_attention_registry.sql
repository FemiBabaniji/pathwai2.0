CREATE TABLE IF NOT EXISTS portal_attention_type_registry (
  key TEXT PRIMARY KEY
    CHECK (key IN (
      'forms',
      'messages',
      'files',
      'contracts',
      'billing',
      'approvals',
      'meetings',
      'tasks',
      'missing_info',
      'deliverables',
      'compliance',
      'onboarding'
    )),
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  source_label TEXT NOT NULL DEFAULT '',
  compact_definition JSONB NOT NULL DEFAULT '{}'::jsonb,
  expanded_definition JSONB NOT NULL DEFAULT '{}'::jsonb,
  supported_stages TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
    CHECK (supported_stages <@ ARRAY['discovery', 'recommendation', 'decision', 'delivery']::TEXT[]),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portal_attention_type_registry_active_sort_order
  ON portal_attention_type_registry(is_active, sort_order);

ALTER TABLE portal_attention_type_registry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Portal attention registry readable" ON portal_attention_type_registry;
CREATE POLICY "Portal attention registry readable"
  ON portal_attention_type_registry
  FOR SELECT
  USING (true);

INSERT INTO portal_attention_type_registry (
  key,
  label,
  description,
  source_label,
  compact_definition,
  expanded_definition,
  supported_stages,
  sort_order,
  is_active
)
VALUES
  (
    'forms',
    'Forms',
    'Structured forms that require client completion, confirmation, or review.',
    'Client-facing forms and structured intake responses',
    '{"renderer":"list_row","iconKey":"forms","defaultLabel":"Forms","defaultCta":"Open forms","defaultPrimary":true,"targetSection":"Forms"}'::jsonb,
    '{"renderer":"forms_panel","defaultTitle":"Forms that need your input","defaultBody":"Review required forms, complete missing answers, and keep the room moving.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'decision', 'delivery']::TEXT[],
    10,
    true
  ),
  (
    'messages',
    'Messages',
    'Client-visible conversation items that need reading or a reply.',
    'Room communication threads and unread client-visible messages',
    '{"renderer":"list_row","iconKey":"messages","defaultLabel":"Messages","defaultCta":"Open messages","targetSection":"Messages"}'::jsonb,
    '{"renderer":"messages_panel","defaultTitle":"Messages that need attention","defaultBody":"Surface unread questions, reply-needed threads, and the latest client-visible conversation context.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'decision', 'delivery']::TEXT[],
    20,
    true
  ),
  (
    'files',
    'Files',
    'Shared materials that require review, upload, or acknowledgement.',
    'Client-visible uploads, deliverables, and supporting materials',
    '{"renderer":"list_row","iconKey":"files","defaultLabel":"Files","defaultCta":"Open files","targetSection":"Files"}'::jsonb,
    '{"renderer":"files_panel","defaultTitle":"Files that need review","defaultBody":"Show newly shared files, required uploads, and the materials the client should review next.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'decision', 'delivery']::TEXT[],
    30,
    true
  ),
  (
    'contracts',
    'Contracts',
    'Agreements that are ready for review, signature, or countersignature.',
    'Contract lifecycle, signature state, and approval workflow',
    '{"renderer":"list_row","iconKey":"contracts","defaultLabel":"Contracts","defaultCta":"Open contracts","targetSection":"Contracts"}'::jsonb,
    '{"renderer":"contracts_panel","defaultTitle":"Contracts waiting on review or signature","defaultBody":"Keep agreement review, signature status, and contract readiness visible in one portal section.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['recommendation', 'decision', 'delivery']::TEXT[],
    40,
    true
  ),
  (
    'billing',
    'Billing',
    'Commercial items such as invoices, payment requests, or receipts.',
    'Invoice, payment, and billing events tied to the engagement',
    '{"renderer":"list_row","iconKey":"billing","defaultLabel":"Billing","defaultCta":"Open billing","defaultPrimary":true,"targetSection":"Billing"}'::jsonb,
    '{"renderer":"billing_panel","defaultTitle":"Billing items that need action","defaultBody":"Surface invoices, payment issues, receipts, and any billing step blocking the engagement.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['decision', 'delivery']::TEXT[],
    50,
    true
  ),
  (
    'approvals',
    'Approvals',
    'Recommendation, scope, or plan approvals awaiting client confirmation.',
    'Approval checkpoints and recommendation decisions',
    '{"renderer":"list_row","iconKey":"approvals","defaultLabel":"Approvals","defaultCta":"Review approval","defaultPrimary":true}'::jsonb,
    '{"renderer":"approvals_panel","defaultTitle":"Approvals waiting on the client","defaultBody":"Make proposal approval, scope confirmation, and recommendation acceptance visible as a first-class portal module.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['recommendation', 'decision']::TEXT[],
    60,
    true
  ),
  (
    'meetings',
    'Meetings',
    'Calls, checkpoints, or kickoff sessions that need booking or confirmation.',
    'Meeting scheduling, confirmations, and review checkpoints',
    '{"renderer":"list_row","iconKey":"meetings","defaultLabel":"Meetings","defaultCta":"View meeting"}'::jsonb,
    '{"renderer":"meetings_panel","defaultTitle":"Meetings and checkpoints","defaultBody":"Show upcoming reviews, booking actions, and schedule changes that need client attention.","defaultLayout":"half","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'delivery']::TEXT[],
    70,
    true
  ),
  (
    'tasks',
    'Tasks',
    'General client tasks not already represented by forms, files, or approvals.',
    'Client task list and pending follow-up actions',
    '{"renderer":"list_row","iconKey":"tasks","defaultLabel":"Tasks","defaultCta":"Open tasks","defaultPrimary":true}'::jsonb,
    '{"renderer":"tasks_panel","defaultTitle":"Tasks waiting on the client","defaultBody":"Show actionable follow-up items that do not naturally belong to forms, files, or billing.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'decision', 'delivery']::TEXT[],
    80,
    true
  ),
  (
    'missing_info',
    'Missing info',
    'Requested details or artifacts that are still blocking progress.',
    'Open requests for client context, uploads, or clarification',
    '{"renderer":"list_row","iconKey":"missing_info","defaultLabel":"Missing info","defaultCta":"Review requests"}'::jsonb,
    '{"renderer":"missing_info_panel","defaultTitle":"Information still needed","defaultBody":"Collect the exact details, uploads, and clarifications still blocking the next room step.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['discovery', 'recommendation', 'delivery']::TEXT[],
    90,
    true
  ),
  (
    'deliverables',
    'Deliverables',
    'Drafts, revisions, or final outputs that need review or acknowledgement.',
    'Draft and final deliverables shared in the portal',
    '{"renderer":"list_row","iconKey":"deliverables","defaultLabel":"Deliverables","defaultCta":"Open deliverables"}'::jsonb,
    '{"renderer":"deliverables_panel","defaultTitle":"Deliverables ready for review","defaultBody":"Promote reviewable outputs into their own expanded portal surface when they become the main client task.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['recommendation', 'delivery']::TEXT[],
    100,
    true
  ),
  (
    'compliance',
    'Compliance',
    'Verification or regulated workflow items such as policy acknowledgement or KYC.',
    'Compliance checks, verification steps, and policy acknowledgements',
    '{"renderer":"list_row","iconKey":"compliance","defaultLabel":"Compliance","defaultCta":"Review compliance"}'::jsonb,
    '{"renderer":"compliance_panel","defaultTitle":"Compliance items requiring action","defaultBody":"Keep regulated verification steps and acknowledgement tasks visible without mixing them into the main content widgets.","defaultLayout":"half","consumesPortalSpace":true}'::jsonb,
    ARRAY['decision', 'delivery']::TEXT[],
    110,
    true
  ),
  (
    'onboarding',
    'Onboarding',
    'Kickoff and setup actions required to start the active engagement cleanly.',
    'Kickoff checklists, setup tasks, and onboarding confirmations',
    '{"renderer":"list_row","iconKey":"onboarding","defaultLabel":"Onboarding","defaultCta":"Start onboarding","defaultPrimary":true}'::jsonb,
    '{"renderer":"onboarding_panel","defaultTitle":"Onboarding tasks to start the work","defaultBody":"Use a larger portal panel when kickoff and setup become the main client-facing workflow.","defaultLayout":"full","consumesPortalSpace":true}'::jsonb,
    ARRAY['decision', 'delivery']::TEXT[],
    120,
    true
  )
ON CONFLICT (key) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  source_label = EXCLUDED.source_label,
  compact_definition = EXCLUDED.compact_definition,
  expanded_definition = EXCLUDED.expanded_definition,
  supported_stages = EXCLUDED.supported_stages,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active,
  updated_at = now();

