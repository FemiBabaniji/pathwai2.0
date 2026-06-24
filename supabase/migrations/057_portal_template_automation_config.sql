-- Backfill listenerConfig + automationConfig into seeded hospitality templates.
-- This keeps the portal editor and room hydration path aligned without waiting
-- for each template to be re-saved manually.

UPDATE portal_templates
SET
  draft = draft || '{
    "listenerConfig": [
      {
        "id": "corporate-intake-form",
        "name": "Corporate intake form",
        "stageSlug": "intake",
        "sourceKind": "intake_form",
        "summary": "Website or Tally submissions hydrate the request summary and create the first prospect workspace.",
        "visibility": "editor_summary",
        "enabled": true
      },
      {
        "id": "corporate-scoping-transcript",
        "name": "Scoping transcript feed",
        "stageSlug": "scoping",
        "sourceKind": "meeting_transcript",
        "summary": "Discovery-call transcripts flow into the engine so recap, risk, and action-item signals can update the workspace.",
        "visibility": "inspector_only",
        "enabled": true
      },
      {
        "id": "corporate-signature-status",
        "name": "Agreement signature status",
        "stageSlug": "agreement",
        "sourceKind": "signature_status",
        "summary": "Signature completion and countersignature state stay backend-owned and only surface as agreement readiness to operators.",
        "visibility": "backend_only",
        "enabled": true
      },
      {
        "id": "corporate-account-activity",
        "name": "Account activity feed",
        "stageSlug": "account_hub",
        "sourceKind": "account_activity",
        "summary": "Post-signing account activity keeps onboarding, invoicing, and upcoming-arrival state visible in one place.",
        "visibility": "inspector_only",
        "enabled": true
      }
    ],
    "automationConfig": [
      {
        "id": "corporate-welcome-email",
        "name": "Prospect welcome email",
        "stageSlug": "scoping",
        "triggerType": "stage_entered",
        "triggerLabel": "When the scoping workspace opens",
        "actionType": "send_email_to_client",
        "actionLabel": "Send the branded welcome email with the portal link",
        "channel": "email",
        "visibility": "editor_summary",
        "enabled": true,
        "lastRunLabel": "Runs immediately after room creation",
        "lastStatus": "success"
      },
      {
        "id": "corporate-advisor-alert",
        "name": "Assigned advisor alert",
        "stageSlug": "scoping",
        "triggerType": "stage_entered",
        "triggerLabel": "When a new corporate request is converted into a workspace",
        "actionType": "post_to_slack",
        "actionLabel": "Notify the assigned Hospitality advisor in Slack",
        "channel": "slack",
        "visibility": "editor_summary",
        "enabled": true,
        "lastRunLabel": "Runs immediately after room creation",
        "lastStatus": "success"
      },
      {
        "id": "corporate-scoping-followup",
        "name": "Scoping recap follow-up",
        "stageSlug": "scoping",
        "triggerType": "signal_appeared",
        "triggerLabel": "When scoping-call signals are extracted",
        "actionType": "send_email_to_operator",
        "actionLabel": "Send the processed recap and action items to the advisor",
        "channel": "workspace",
        "visibility": "inspector_only",
        "enabled": true,
        "lastRunLabel": "Waits for transcript processing",
        "lastStatus": "pending"
      },
      {
        "id": "corporate-proposal-dispatch",
        "name": "Proposal dispatch",
        "stageSlug": "agreement",
        "triggerType": "signal_appeared",
        "triggerLabel": "When the proposal package is approved",
        "actionType": "send_email_to_client",
        "actionLabel": "Email the tailored proposal package to the prospect",
        "channel": "email",
        "visibility": "editor_summary",
        "enabled": true,
        "lastRunLabel": "Queues after proposal approval",
        "lastStatus": "idle"
      },
      {
        "id": "corporate-account-launch",
        "name": "Account handoff",
        "stageSlug": "account_hub",
        "triggerType": "stage_entered",
        "triggerLabel": "When the signed account enters Account Hub",
        "actionType": "send_email_to_operator",
        "actionLabel": "Alert ops and account management that the account is live",
        "channel": "workspace",
        "visibility": "editor_summary",
        "enabled": true,
        "lastRunLabel": "Queues after agreement completion",
        "lastStatus": "idle"
      }
    ]
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "listenerConfig": [
        {
          "id": "corporate-intake-form",
          "name": "Corporate intake form",
          "stageSlug": "intake",
          "sourceKind": "intake_form",
          "summary": "Website or Tally submissions hydrate the request summary and create the first prospect workspace.",
          "visibility": "editor_summary",
          "enabled": true
        },
        {
          "id": "corporate-scoping-transcript",
          "name": "Scoping transcript feed",
          "stageSlug": "scoping",
          "sourceKind": "meeting_transcript",
          "summary": "Discovery-call transcripts flow into the engine so recap, risk, and action-item signals can update the workspace.",
          "visibility": "inspector_only",
          "enabled": true
        },
        {
          "id": "corporate-signature-status",
          "name": "Agreement signature status",
          "stageSlug": "agreement",
          "sourceKind": "signature_status",
          "summary": "Signature completion and countersignature state stay backend-owned and only surface as agreement readiness to operators.",
          "visibility": "backend_only",
          "enabled": true
        },
        {
          "id": "corporate-account-activity",
          "name": "Account activity feed",
          "stageSlug": "account_hub",
          "sourceKind": "account_activity",
          "summary": "Post-signing account activity keeps onboarding, invoicing, and upcoming-arrival state visible in one place.",
          "visibility": "inspector_only",
          "enabled": true
        }
      ],
      "automationConfig": [
        {
          "id": "corporate-welcome-email",
          "name": "Prospect welcome email",
          "stageSlug": "scoping",
          "triggerType": "stage_entered",
          "triggerLabel": "When the scoping workspace opens",
          "actionType": "send_email_to_client",
          "actionLabel": "Send the branded welcome email with the portal link",
          "channel": "email",
          "visibility": "editor_summary",
          "enabled": true,
          "lastRunLabel": "Runs immediately after room creation",
          "lastStatus": "success"
        },
        {
          "id": "corporate-advisor-alert",
          "name": "Assigned advisor alert",
          "stageSlug": "scoping",
          "triggerType": "stage_entered",
          "triggerLabel": "When a new corporate request is converted into a workspace",
          "actionType": "post_to_slack",
          "actionLabel": "Notify the assigned Hospitality advisor in Slack",
          "channel": "slack",
          "visibility": "editor_summary",
          "enabled": true,
          "lastRunLabel": "Runs immediately after room creation",
          "lastStatus": "success"
        },
        {
          "id": "corporate-scoping-followup",
          "name": "Scoping recap follow-up",
          "stageSlug": "scoping",
          "triggerType": "signal_appeared",
          "triggerLabel": "When scoping-call signals are extracted",
          "actionType": "send_email_to_operator",
          "actionLabel": "Send the processed recap and action items to the advisor",
          "channel": "workspace",
          "visibility": "inspector_only",
          "enabled": true,
          "lastRunLabel": "Waits for transcript processing",
          "lastStatus": "pending"
        },
        {
          "id": "corporate-proposal-dispatch",
          "name": "Proposal dispatch",
          "stageSlug": "agreement",
          "triggerType": "signal_appeared",
          "triggerLabel": "When the proposal package is approved",
          "actionType": "send_email_to_client",
          "actionLabel": "Email the tailored proposal package to the prospect",
          "channel": "email",
          "visibility": "editor_summary",
          "enabled": true,
          "lastRunLabel": "Queues after proposal approval",
          "lastStatus": "idle"
        },
        {
          "id": "corporate-account-launch",
          "name": "Account handoff",
          "stageSlug": "account_hub",
          "triggerType": "stage_entered",
          "triggerLabel": "When the signed account enters Account Hub",
          "actionType": "send_email_to_operator",
          "actionLabel": "Alert ops and account management that the account is live",
          "channel": "workspace",
          "visibility": "editor_summary",
          "enabled": true,
          "lastRunLabel": "Queues after agreement completion",
          "lastStatus": "idle"
        }
      ]
    }'::jsonb
  END
WHERE slug = 'corporate';

UPDATE portal_templates
SET
  draft = draft || '{
    "listenerConfig": [],
    "automationConfig": []
  }'::jsonb,
  published = CASE
    WHEN published IS NULL THEN NULL
    ELSE published || '{
      "listenerConfig": [],
      "automationConfig": []
    }'::jsonb
  END
WHERE slug IN ('owner', 'investor', 'cleaner');
