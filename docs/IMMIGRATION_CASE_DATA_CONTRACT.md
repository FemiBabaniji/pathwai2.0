# Immigration Case Data Contract

## Core rule

An immigration case is not one record. It is a matter graph anchored by `immigration_matters`, with adjacent workflow, evidence, activity, and experience ledgers.

The most important boundaries are:

- `immigration_requests` = outstanding asks we are sending to the client
- `immigration_documents` = real uploaded evidence and its review state
- `immigration_activity_events` = what happened
- `immigration_widget_ledger_entries` = how the runtime presents that state

Those domains must not be mixed together in widget projections.

## Authoritative buckets

### 1. Case identity

Source tables:

- `immigration_matters`
- `immigration_people`
- `immigration_family_memberships`

Canonical responsibility:

- who the case belongs to
- pathway, stream, file number, jurisdiction
- current stage and macro stage
- principal applicant, spouse, dependent graph

### 2. Workflow and asks

Source tables:

- `immigration_stage_states`
- `immigration_request_groups`
- `immigration_requests`
- `immigration_questionnaire_submissions`

Canonical responsibility:

- what stage the case is in
- what the client still needs to do
- whether an ask is `form`, `documents`, or `info`
- questionnaire submission status and normalization state

### 3. Evidence and review

Source tables:

- `immigration_documents`
- `immigration_review_tasks`
- `immigration_ai_artifacts`

Canonical responsibility:

- uploaded files
- verification/review outcomes
- review queues and follow-up work
- AI processing artifacts

### 4. Operator and client experience

Source tables:

- `immigration_operator_notes`
- `immigration_activity_events`
- `immigration_appointments`
- `immigration_widget_ledger_entries`

Canonical responsibility:

- consultant notes
- activity timeline
- call booking state
- widget visibility, stage gating, placement, and drill surface

## Widget source of truth

- `consultant_note` -> `immigration_operator_notes`, with `immigration_activity_events` as mirror/audit
- `case_summary` -> `immigration_matters` + active `immigration_stage_states`
- `action_items` -> `immigration_request_groups` + `immigration_requests`
- `stage_overview` -> `immigration_stage_states`
- `document_list` -> published/file-backed `immigration_documents` only
- `glance_metrics` -> projection over matter, requests, docs, and review counts
- `appointment_scheduler` -> `immigration_appointments`
- `family_checklist` -> `immigration_people` + per-person open requests + published docs
- `activity_feed` -> `immigration_activity_events`
- `journey_timeline` -> `immigration_stage_states` + `immigration_activity_events`

## Smart Intake canonical truth

Smart Intake metadata on `immigration_requests.metadata` is a projection convenience, not the deepest authority.

The canonical Smart Intake system is:

- `immigration_smart_intake_templates`
- `immigration_form_templates`
- `immigration_form_template_versions`
- `immigration_questionnaire_submissions`
- `immigration_profile_versions`
- `immigration_question_review_threads`
- `immigration_question_review_comments`
- `immigration_form_render_runs`
- `immigration_form_render_outputs`
- the canonical field catalog in `src/lib/immigration/smart-intakes/canonical-fields.ts`

Canonical Smart Intake rules:

- questionnaire metadata may summarize request status, but committed profile truth lives in `immigration_profile_versions`
- canonical field identity comes from `canonicalPath`, not from question labels
- review truth lives in question review threads/comments, not in request status alone
- render truth lives in render runs/outputs, not in request metadata alone
- a documents request remains a request until a real file-backed document exists

## Operator snapshot contract

The operator workspace snapshot now carries `canonicalData`, which groups the case into:

- `caseIdentity`
- `workflow`
- `evidence`
- `operatorExperience`
- `smartIntakes`

That payload is operator-only. The public portal snapshot must stay limited to client-safe projections.
