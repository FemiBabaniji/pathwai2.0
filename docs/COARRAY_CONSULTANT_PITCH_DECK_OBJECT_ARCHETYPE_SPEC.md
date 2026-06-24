# CoArray Consultant Pitch Deck Object Archetype Spec

## Purpose

This archetype defines the first concrete CoArray operational object:

> A consultant forwards prospect/client context to CoArray. CoArray operators run the internal object runtime. The object moves through a controlled lifecycle, calls AI and integration primitives, emits a reviewed pitch-deck deliverable, and optionally launches a lightweight branded portal to collect missing context from the consultant's prospect/client.

The tenant does not configure the runtime. The tenant does not manage the object. The tenant receives the outcome.

This document is the yardstick. If a requested feature does not fit this object model, the model should be extended deliberately or the request should be rejected.

## Product Boundary

CoArray sells the delivered outcome:

- pitch deck,
- proposal deck,
- sales narrative,
- client-facing portal for data collection,
- optional CRM/document-system writeback.

CoArray does not sell:

- the runtime UI,
- a tenant dashboard,
- a no-code object builder,
- direct tenant primitive execution,
- runtime API access.

Only CoArray operators work inside the runtime.

## Object Definition

Object name:

```text
consultant_pitch_deck_object
```

Object class:

```text
deliverable_production
```

Primary job:

```text
Turn scattered consultant/prospect context into a reviewed, branded pitch-deck deliverable.
```

Canonical unit of work:

```text
one requested deliverable for one tenant and one prospect/client/opportunity
```

## Object Meta-Structure

Every object has:

```text
object_id
tenant_id
archetype_id
source_refs
external_identity_refs
current_state
required_fields
missing_fields
allowed_actions
policy_gates
primitive_runs
deliverables
portal_projection
writeback_receipts
audit_timeline
```

The object is not a portal record. The portal is one projection of the object.

## Source Inputs

Allowed source inputs:

```text
forwarded_email
manual_operator_upload
tenant_drive_folder
tenant_crm_record
prospect_portal_form
document_upload
meeting_notes
website_url
existing_deck
brand_assets
```

Preferred ingestion posture:

```text
store refs, hashes, redacted summaries, and extracted structured fields
avoid long-lived raw copies unless explicitly required for deliverable production
```

## Required Fields

### Tenant Fields

```text
tenant_name
tenant_industry
tenant_positioning
tenant_offer
tenant_brand_voice
tenant_logo_ref
tenant_brand_assets_ref
tenant_approval_contact
```

### Prospect / Client Fields

```text
prospect_name
prospect_company
prospect_role
prospect_industry
prospect_problem
prospect_goal
prospect_current_state
prospect_constraints
prospect_decision_timeline
```

### Deliverable Fields

```text
deliverable_type
deliverable_audience
deliverable_goal
deck_length_target
tone
must_include_points
must_avoid_points
source_material_refs
due_date
```

### Quality Fields

```text
evidence_refs
claim_confidence
missing_context_summary
operator_notes
review_status
approval_status
delivery_channel
```

## Lifecycle

The lifecycle is universal. The field requirements and primitives are archetype-specific.

```text
created
-> intake_partial
-> intake_complete
-> ready_for_processing
-> processing
-> awaiting_review
-> ready_to_emit
-> delivered
-> revision_requested
-> archived
```

## State Definitions

### `created`

Meaning:

```text
The tenant requested a pitch-deck deliverable, but source context has not been normalized.
```

Required fields:

```text
tenant_id
source_ref
request_received_at
requested_deliverable_type
```

Allowed actions:

```text
attach_source
classify_request
open_operator_review
```

Emitted projections:

```text
operator_queue_item
```

### `intake_partial`

Meaning:

```text
Some structured context exists, but required fields are missing.
```

Required fields:

```text
tenant_name
deliverable_type
source_material_refs
missing_fields
```

Allowed actions:

```text
extract_fields
request_missing_context
launch_collection_portal
attach_document
attach_crm_ref
```

Emitted projections:

```text
operator_missing_context_panel
optional_prospect_collection_portal
tenant_request_summary
```

Timeout:

```text
if missing fields remain after 24 hours, escalate to operator
```

### `intake_complete`

Meaning:

```text
The object has enough context to attempt deck production.
```

Required fields:

```text
tenant_positioning
tenant_offer
prospect_problem
prospect_goal
deliverable_goal
deliverable_audience
source_material_refs
```

Allowed actions:

```text
validate_scope
score_context_quality
prepare_deck_plan
```

Policy gates:

```text
source refs must be accessible
required claims must have evidence refs or be marked assumption
```

### `ready_for_processing`

Meaning:

```text
The object passed scope and quality checks. AI/tool primitives may run.
```

Required fields:

```text
deck_plan
claim_inventory
evidence_refs
brand_assets_ref
```

Allowed actions:

```text
generate_outline
generate_slide_narrative
generate_visual_direction
assemble_deck_draft
```

Policy gates:

```text
no unsupported claims in generated copy
no raw source export to unapproved tools
```

### `processing`

Meaning:

```text
AI/tool primitives are producing the draft deliverable.
```

Required fields:

```text
active_primitive_run_ids
processing_started_at
```

Allowed actions:

```text
retry_failed_primitive
inspect_run
quarantine_output
continue_processing
```

Emitted projections:

```text
operator_run_timeline
draft_artifact_preview
```

Timeout:

```text
if processing exceeds expected SLA, escalate to operator
```

### `awaiting_review`

Meaning:

```text
A draft exists and needs CoArray operator review.
```

Required fields:

```text
draft_deck_ref
draft_summary
claim_confidence
evidence_refs
quality_checks
```

Allowed actions:

```text
approve_draft
request_revision
edit_operator_notes
rerun_section
reject_unsupported_claim
```

Policy gates:

```text
operator approval required before tenant delivery
unsupported claims must be removed or marked assumption
```

### `ready_to_emit`

Meaning:

```text
The reviewed deliverable is approved for tenant delivery.
```

Required fields:

```text
approved_deck_ref
delivery_channel
approval_actor
approval_timestamp
```

Allowed actions:

```text
deliver_to_tenant
writeback_delivery_receipt
publish_portal_projection
archive_draft_artifacts
```

Emitted projections:

```text
tenant_deliverable_link
delivery_email
optional_portal_update
optional_crm_writeback
```

### `delivered`

Meaning:

```text
The tenant has received the deliverable.
```

Required fields:

```text
delivery_receipt
delivered_at
delivered_by
final_deck_ref
```

Allowed actions:

```text
request_revision
collect_feedback
writeback_feedback
archive
```

Emitted projections:

```text
tenant_delivery_receipt
operator_completion_record
```

### `revision_requested`

Meaning:

```text
The tenant or operator requested changes after delivery or review.
```

Required fields:

```text
revision_reason
revision_requested_by
target_sections
```

Allowed actions:

```text
rerun_section
attach_additional_context
return_to_processing
cancel_revision
```

Next states:

```text
processing
awaiting_review
delivered
```

### `archived`

Meaning:

```text
The object is closed. It remains searchable by metadata, refs, and receipts.
```

Required fields:

```text
archive_reason
archive_timestamp
retention_policy
```

Allowed actions:

```text
restore_for_revision
export_audit_summary
```

## Primitive Library

### Intake Primitives

```text
consultant_pitch.classify_request
consultant_pitch.extract_source_fields
consultant_pitch.resolve_tenant_brand
consultant_pitch.resolve_prospect_identity
consultant_pitch.detect_missing_context
consultant_pitch.launch_collection_portal
consultant_pitch.capture_portal_submission
```

### Planning Primitives

```text
consultant_pitch.score_context_quality
consultant_pitch.build_claim_inventory
consultant_pitch.prepare_deck_plan
consultant_pitch.select_deck_template
consultant_pitch.map_evidence_to_sections
```

### Generation Primitives

```text
consultant_pitch.generate_outline
consultant_pitch.generate_slide_copy
consultant_pitch.generate_speaker_notes
consultant_pitch.generate_visual_brief
consultant_pitch.assemble_deck
consultant_pitch.run_quality_checks
```

### Review And Emission Primitives

```text
consultant_pitch.prepare_review_packet
consultant_pitch.apply_operator_revision
consultant_pitch.approve_deliverable
consultant_pitch.emit_tenant_delivery
consultant_pitch.writeback_delivery_receipt
consultant_pitch.archive_object
```

## Projection Targets

### Internal Operator Workspace

Always emitted.

Shows:

```text
current_state
missing_fields
allowed_actions
active_runs
draft_artifacts
quality_warnings
evidence_refs
next_operator_action
```

### Tenant Deliverable

Always emitted when approved.

Formats:

```text
pptx
pdf
google_slides_link
notion/doc link
email package
```

### Branded Collection Portal

Optional.

Used only when missing context requires input from the tenant's prospect/client.

Portal shows:

```text
requested fields
document upload
progress state
confirmation page
tenant brand skin
```

Portal cannot:

```text
mutate runtime state directly
show internal primitive runs
show operator notes
show object state machine
configure workflow
```

### External Writeback

Optional.

Targets:

```text
CRM opportunity note
Airtable row update
Drive folder artifact
email delivery receipt
project-management task
```

Required receipt:

```text
writeback_id
target_system
external_object_id
payload_hash
primitive_run_id
delivered_at
ack_status
```

## Operator Role

The operator is a production controller.

They do:

```text
inspect object state
resolve missing context
approve or reject primitive outputs
rerun failed primitives
apply light judgment
approve emissions
escalate ambiguous claims
```

They do not:

```text
write custom code
invent ad hoc portal actions
edit tenant schemas casually
deliver unsupported AI claims
let AI bypass primitives
```

## Drift Rules

These rules defend the archetype.

1. If a portal needs a new feature, teach the object to emit a new projection. Do not bolt custom behavior onto the portal.
2. If a tenant requests a custom field, map it to an existing archetype field first.
3. If a new field recurs across three tenants, consider adding it to the archetype.
4. If an AI tool wants to act directly, wrap it in a primitive.
5. If a deliverable output is useful twice, promote it to a projection target.
6. If an operator becomes tenant-specific, the archetype has drifted.
7. If state is represented by scattered booleans instead of lifecycle state, stop and refactor.
8. If raw data is stored for convenience, require a retention reason.
9. If a tenant asks for runtime visibility, offer delivery receipts, not runtime access.
10. If a workflow cannot be explained as state transition plus primitive, it does not belong yet.

## Minimal Implementation Slice

Build only this first:

```text
forwarded email/manual upload
-> created
-> intake_partial
-> missing context detection
-> optional collection portal
-> intake_complete
-> deck plan
-> deck draft artifact
-> operator review
-> delivered
```

Required projections:

```text
operator workspace card
missing-context portal
final deliverable package
delivery receipt
```

Required primitives:

```text
classify_request
extract_source_fields
detect_missing_context
prepare_deck_plan
generate_slide_copy
assemble_deck
run_quality_checks
approve_deliverable
emit_tenant_delivery
```

## Acceptance Test

A new operator should be able to process a sample object in under one week of training by following:

```text
current_state
missing_fields
allowed_actions
quality_warnings
next_operator_action
```

The operator should not need tenant-specific private knowledge to complete the sample object.

## Category Statement

This archetype proves the larger CoArray thesis:

> CoArray is a managed-object runtime for operational AI work. Each unit of work is represented as a typed, stateful object that moves through a controlled lifecycle, calls AI and integration primitives as it progresses, and emits whatever portal, deliverable, or writeback its current state requires.

For the first wedge, the unit of work is a consultant pitch-deck object.
