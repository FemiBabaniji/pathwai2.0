# CoArray BFN Founder Member Object Archetype Spec

## Purpose

This archetype defines the first BFN-specific managed object:

> A founder/member enters BFN through questionnaire intake, imported source data, portal updates, document uploads, or operator notes. CoArray operators run the internal managed-object runtime. The object moves through a controlled lifecycle, calls AI and integration primitives, emits BFN-branded portal surfaces, produces investor/sponsor/member deliverables, and keeps the member profile fresh through recurring questionnaires.

The tenant does not configure the runtime. BFN receives outcomes: cleaner member data, useful profiles, reports, matches, packets, and portals.

Only CoArray operators work inside the Production Console. BFN internal users can receive a Tenant Operations Console for live AI/tool integrations, sources, member/cohort/community context, runs, deliverables, brand/voice, inbound email, tool sessions, and MCP/runtime execution.

## Object Definition

Object name:

```text
bfn_founder_member_object
```

Object class:

```text
member_profile
```

Primary job:

```text
Represent one BFN founder/member as a stateful operational object that can collect missing data, enrich context, produce outputs, and stay fresh over time.
```

Canonical unit of work:

```text
one founder/member profile for one BFN tenant/program/cohort
```

## Object Meta-Structure

Every BFN founder/member object has:

```text
object_id
tenant_id
archetype_id
member_identity_refs
cohort_refs
source_refs
questionnaire_refs
document_refs
external_identity_refs
current_state
required_fields
missing_fields
allowed_actions
policy_gates
primitive_runs
portal_projection
deliverables
match_outputs
writeback_receipts
audit_timeline
freshness_state
```

The object is not the portal. The portal is one projection of the object.

## BFN Hierarchy Model

BFN data must be accessible as a hierarchy, not as disconnected member rows:

```text
BFN tenant / community
-> programs, cohorts, groups, segments
-> founder/member objects
-> member context
   -> identity and venture profile
   -> goals, asks, offers, and open-to signals
   -> questionnaires and source refs
   -> documents, decks, notes, and evidence
   -> intros, matches, mentor/investor/sponsor fit
   -> runs, deliverables, freshness, and missing fields
```

The Tenant Operations Console and MCP resources should expose three levels of understanding:

```text
per member = one founder/member's complete operational context
across members = searchable/comparable member index across needs, offers, stage, sector, and gaps
community-wide = aggregate BFN network understanding, cohort health, intro opportunities, sponsor/investor readiness, and stale-data risk
```

This hierarchy is part of the product. ChatGPT, Claude, Manus, or any future AI tool should connect to BFN through scoped MCP resources that preserve this structure.

## Backend-Only BFN Data Rule

BFN member, cohort, community, questionnaire, source, deliverable, connection, and note data lives in backend stores only.

Source code may define:

```text
bfn_founder_member_object archetype
field definitions
state definitions
questionnaire bindings
projection bindings
MCP resource schemas
MCP tool contracts
synthetic tests
```

Source code must not contain:

```text
real BFN member names
real BFN emails
real BFN companies
real cohort rosters
real questionnaire answers
real source excerpts
real deliverable contents
real portal URLs
real inbound addresses
real connection tokens
real operator notes
real sponsor, investor, or intro intelligence
```

All real BFN data is fetched through backend tenant-scoped APIs, source refs, object refs, context packets, or MCP resources. Demo and test records must be synthetic and visibly fake.

## Questionnaire System Role

Questionnaires are the key object-creation and object-advancement mechanism.

They are not generic forms. They are typed intake contracts:

```text
questionnaire template
-> request blocks
-> field bindings
-> source event
-> object creation or patch
-> missing-field recalculation
-> next allowed action
```

BFN questionnaire types:

```text
cohort_intake_questionnaire
profile_refresh_questionnaire
open_to_signals_questionnaire
mentor_match_questionnaire
investor_readiness_questionnaire
document_request_questionnaire
event_followup_questionnaire
quarterly_pulse_questionnaire
```

Rules:

- The first complete cohort/member intake can create the object.
- Later questionnaires patch the object through source events.
- Every questionnaire field must map to an object field, evidence ref, or allowed action.
- A questionnaire cannot ask for data the object archetype does not know how to use.
- Portal questionnaires ask only for missing or stale fields derived from object state.

## Source Inputs

Allowed source inputs:

```text
bfn_cohort_intake_questionnaire
bfn_recurring_questionnaire
portal_profile_update
document_upload
airtable_member_row
crm_member_record
operator_note
email_forward
mentor_feedback
intro_outcome
event_attendance
website_url
pitch_deck_ref
linkedin_url
calendar_booking_ref
```

Preferred storage posture:

```text
store source refs, hashes, extracted structured fields, redacted summaries, and receipts
avoid long-lived raw copies unless required for operator review or deliverable production
```

## Required Fields

### Identity Fields

```text
founder_name
email
company_name
company_url
linkedin_url
cohort_id
program_status
location
```

### Venture Fields

```text
sector
stage
one_line_description
customer_segment
problem_statement
solution_summary
traction_summary
revenue_status
fundraising_status
team_summary
```

### Member Need Fields

```text
current_goals
open_to
asks
offers
mentor_needs
investor_needs
partner_needs
intro_preferences
availability_status
```

### Evidence Fields

```text
pitch_deck_ref
logo_ref
headshot_ref
product_screenshots_ref
website_evidence_ref
traction_evidence_refs
questionnaire_response_refs
operator_notes
```

### Quality And Policy Fields

```text
profile_completeness
claim_confidence
missing_context_summary
visibility_policy
consent_status
review_status
freshness_state
last_verified_at
```

## Lifecycle

The lifecycle should stay shared with other managed objects, but the field requirements are BFN-specific:

```text
created
-> intake_partial
-> intake_complete
-> ready_for_enrichment
-> enrichment_running
-> awaiting_review
-> ready_to_emit
-> portal_live
-> active_cycle
-> stale_or_revision_requested
-> archived
```

## State Definitions

### `created`

Meaning:

```text
An intake, import, or operator action created a candidate founder/member object.
```

Required fields:

```text
tenant_id
source_ref
founder_name OR email OR external_member_id
created_at
```

Allowed actions:

```text
attach_questionnaire_response
attach_airtable_row
classify_member
open_operator_review
```

Emitted projections:

```text
superadmin_queue_item
```

### `intake_partial`

Meaning:

```text
The object has enough identity to exist, but required BFN profile fields are missing.
```

Required fields:

```text
founder_name
email
missing_fields
questionnaire_refs
```

Allowed actions:

```text
send_profile_refresh_questionnaire
launch_member_portal
attach_document_request
extract_from_existing_deck
attach_operator_note
```

Emitted projections:

```text
operator_blocked_item
member_questionnaire_portal
missing_context_request
```

### `intake_complete`

Meaning:

```text
Required identity, venture, and member-need fields are present.
```

Required fields:

```text
founder_name
email
company_name
sector
stage
one_line_description
current_goals
open_to
consent_status
```

Allowed actions:

```text
run_profile_enrichment
compute_profile_completeness
prepare_member_summary
prepare_matching_context
```

Emitted projections:

```text
operator_ready_item
profile_completeness_summary
```

### `ready_for_enrichment`

Meaning:

```text
The object can call AI/tool primitives safely.
```

Required fields:

```text
source_refs
questionnaire_response_refs
visibility_policy
```

Allowed actions:

```text
run_ai_profile_summary
run_sector_classification
run_intro_recommendation
run_investor_readiness_summary
```

Emitted projections:

```text
primitive_run_plan
```

### `enrichment_running`

Meaning:

```text
Temporal is running AI/tool primitives and collecting outputs.
```

Required fields:

```text
active_temporal_workflow_id
primitive_runs
```

Allowed actions:

```text
monitor_run
retry_failed_primitive
cancel_run
```

Emitted projections:

```text
run_status
```

### `awaiting_review`

Meaning:

```text
AI/tool outputs exist, but a CoArray operator must approve before BFN-facing or member-facing emission.
```

Required fields:

```text
ai_summary_draft
match_candidates
claim_confidence
source_refs
```

Allowed actions:

```text
approve_profile_projection
edit_summary
reject_claim
request_more_context
defer
```

Emitted projections:

```text
superadmin_review_panel
```

### `ready_to_emit`

Meaning:

```text
Operator-approved outputs are ready for portal, deliverable, or writeback emission.
```

Required fields:

```text
approved_summary
approved_visibility_policy
delivery_targets
```

Allowed actions:

```text
publish_member_portal
emit_sponsor_profile
emit_intro_packet
writeback_to_airtable_or_crm
notify_operator
```

Emitted projections:

```text
member_portal_projection
sponsor_profile_deliverable
intro_packet
writeback_proposal
```

### `portal_live`

Meaning:

```text
The member-facing or BFN-facing portal is live and can collect updates.
```

Required fields:

```text
portal_id
portal_release_id
portal_visibility_policy
```

Allowed actions:

```text
send_profile_refresh_questionnaire
collect_document_upload
record_portal_activity
mark_profile_stale
```

Emitted projections:

```text
live_member_portal
questionnaire_tasks
freshness_warning
```

### `active_cycle`

Meaning:

```text
The object is live and periodically refreshed through questionnaires, portal updates, operator notes, and external source changes.
```

Allowed actions:

```text
run_quarterly_pulse
refresh_recommendations
update_open_to_signals
emit_updated_profile
```

Emitted projections:

```text
freshness_queue
updated_member_profile
operator_attention_item
```

### `stale_or_revision_requested`

Meaning:

```text
Profile data, member goals, or emitted deliverables are stale or disputed.
```

Allowed actions:

```text
send_refresh_questionnaire
request_operator_review
recompute_outputs
supersede_deliverable
```

Emitted projections:

```text
stale_profile_notice
operator_rework_item
```

### `archived`

Meaning:

```text
The member is no longer active or the object is intentionally retired.
```

Allowed actions:

```text
restore
export_audit
```

Emitted projections:

```text
archive_receipt
```

## Primitive Families

Shared primitives:

```text
accelerator.source.capture
accelerator.object.resolve_identity
accelerator.object.apply_patch
accelerator.questionnaire.dispatch
accelerator.questionnaire.capture_response
accelerator.function.execute
accelerator.object.project
accelerator.writeback.propose
```

BFN-specific primitive bindings:

```text
function.bfn.compute_profile_completeness
function.bfn.summarize_founder_profile
function.bfn.classify_sector_and_stage
function.bfn.detect_missing_profile_context
function.bfn.prepare_intro_recommendations
function.bfn.prepare_sponsor_profile
function.bfn.refresh_open_to_signals
function.bfn.prepare_operator_attention
```

## Projections And Deliverables

Object can emit:

```text
member_portal
profile_refresh_questionnaire
operator_review_panel
sponsor_profile_summary
mentor_intro_packet
investor_readiness_snapshot
member_index_view
cohort_context_view
community_snapshot
cohort_report_row
airtable_or_crm_writeback
notification_task
mcp_resource
vector_context
```

## Super Admin Console Requirements

Super Admin has three relevant surfaces for BFN:

```text
Solutions Table = BFN solution templates, connector setup, portal/app release
Production Console = CoArray operator runtime for BFN founder/member objects
Tenant Operations Console = BFN live AI/tool integration and MCP session page
```

BFN Production Console lives in:

```text
/admin/accelerator/operations
```

Operator sees:

```text
member object state
missing questionnaire fields
latest questionnaire responses
source refs
document refs
AI/tool outputs
profile completeness
freshness state
allowed actions
review gates
portal projection status
deliverable receipts
```

Operator can:

```text
send questionnaire
launch member portal
approve profile summary
approve sponsor/investor output
reject weak claims
request more context
replay primitive run
mark stale
archive object
```

## Tenant Operations Console Requirements

BFN Tenant Operations Console lives in Super Admin and can also be exposed as a restricted tenant-scoped page for BFN internal users:

```text
/admin/accelerator/tenant-operations/[tenantId]
/[tenantSlug]/dashboard/overview
/[tenantSlug]/dashboard/members
/[tenantSlug]/dashboard/members/[memberId]
/[tenantSlug]/dashboard/cohorts
/[tenantSlug]/dashboard/community
/[tenantSlug]/dashboard/tool-sessions
/[tenantSlug]/dashboard/mcp
```

BFN internal team sees:

```text
Claude connection
ChatGPT connection
Manus connection
Google Drive or Airtable/CRM connection
inbound email address
live MCP server state
active ChatGPT/Claude/Manus sessions
latest tool callbacks
member index
cohort/group index
community snapshot
source queue
active runs
delivered member profiles and sponsor packets
recent activity
MCP/runtime resources and tool outputs
```

BFN internal team can:

```text
connect tools
connect ChatGPT, Claude, and Manus through live MCP/runtime integration
launch scoped ChatGPT, Claude, or Manus sessions
test MCP resources and tools live
attach returned AI outputs to a profile, packet, run, source, or proposal
forward or submit source material
copy inbound address
configure MCP/runtime connection details
search members
open one member context packet
compare members across asks, offers, needs, stage, sector, and readiness
open cohort or group context
open community-wide snapshot
request allowed profile/report/packet runs
view delivery history
update brand and voice inputs
```

BFN internal team cannot:

```text
edit the BFN founder/member object archetype
edit lifecycle states
launch raw primitives
replay production failures
bypass CoArray review
access the Production Console
access other tenants
```

BFN tool sessions should record:

```text
session_id
tenant_id
tool_id
actor_id
selected_members
selected_cohort_or_group
selected_context_packets
returned_outputs
receipt_ids
status
```

BFN MCP resources should preserve hierarchy:

```text
coarray://tenant/{tenantId}/community
coarray://tenant/{tenantId}/cohorts
coarray://tenant/{tenantId}/cohorts/{cohortId}
coarray://tenant/{tenantId}/members
coarray://tenant/{tenantId}/members/{memberId}
coarray://tenant/{tenantId}/members/{memberId}/timeline
coarray://tenant/{tenantId}/members/{memberId}/deliverables
```

BFN MCP tools:

```text
coarray.search_members
coarray.get_member_context
coarray.compare_members
coarray.get_cohort_context
coarray.get_community_snapshot
coarray.find_missing_context
coarray.request_member_profile
coarray.request_sponsor_packet
coarray.dispatch_profile_questionnaire
```

BFN MCP capability scopes:

```text
member.read
member.search
member.compare
cohort.read
community.read
source.submit
profile.request
sponsor_packet.request
questionnaire.dispatch
connection.manage
```

BFN should expose structured member, cohort, and community context packets. It should not expose a raw export by default.

BFN context packets are backend projections. They are not source-controlled JSON fixtures.

## Acceptance Test

The first archetype proof uses synthetic demo accelerator data against the BFN founder/member archetype. It is not real BFN tenant data.

```text
tenant_demo_accelerator seeded in backend
-> exactly 20 synthetic founder/member records created
-> synthetic cohort intake questionnaire submitted
-> source event recorded
-> bfn_founder_member_object created
-> synthetic demo accelerator context is loaded from backend storage only for tests and demos
-> real BFN context is never source-controlled
-> missing fields derived
-> member portal emits follow-up questionnaire
-> response patches object
-> Temporal runs enrichment primitives
-> operator approves profile output
-> member portal and sponsor profile are emitted
-> Tenant Operations Console exposes member, cohort, and community context
-> demo accelerator internal user launches scoped ChatGPT/Claude/Manus session
-> returned AI output is attached to a run, deliverable request, or proposal
-> optional Airtable/CRM writeback receipt recorded
-> static guard confirms no real BFN tenant/member/community data exists in code
```

## Anti-Bespoke Rule

BFN can customize:

```text
questionnaire templates
required fields
visibility policy
deliverable templates
projection targets
primitive parameters
```

BFN cannot customize:

```text
state machine semantics
operator console architecture
primitive execution bypass
portal actions outside allowed object actions
questionnaire fields that do not map to object fields or evidence refs
```

If BFN needs something new, first ask:

```text
Is this a new field, a new primitive parameter, a new projection, or a new archetype?
```

Do not answer by adding one-off portal UI.
