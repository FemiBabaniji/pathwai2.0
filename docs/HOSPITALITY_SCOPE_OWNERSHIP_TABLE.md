# Hospitality Scope Ownership Table

Status: Active
Generated from `src/lib/hospitality/scope/ownership-table.ts`.

| Key | Kind | Label | Category | Owner Scope | Placeable At | Override Policy | Locked | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| surface.consultation_summary | surface | Consultation Summary | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.client_summary_header | surface | Client Summary Header | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.executive_summary | surface | Executive Summary | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.recommendation_summary | surface | Recommendation Summary | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.delivery_summary | surface | Delivery Summary | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.commercial_summary | surface | Commercial Summary | audience | template | template, fleet, portal | cascade | no | Blueprint summary surface; downstream scopes may override placement. |
| surface.pathway_under_review | surface | Pathway Under Review | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.financial_snapshot | surface | Financial Snapshot | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.priorities | surface | Priorities | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.gap_analysis | surface | Gap Analysis | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.issue_map | surface | Issue Map | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.workstream_assessment | surface | Workstream Assessment | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.proposed_workstreams | surface | Proposed Workstreams | audience | template | template, fleet, portal | cascade | no | Assessment scaffolding begins at template scope and may be specialized lower. |
| surface.next_steps | surface | Next Steps | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.mutual_action_plan | surface | Mutual Action Plan | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.required_documents | surface | Required Documents | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.onboarding_checklist | surface | Onboarding Checklist | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.approval_checklist | surface | Approval Checklist | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.submission_checklist | surface | Submission Checklist | audience | template | template, fleet, portal | cascade | no | Action surfaces are defined in the blueprint and can be adapted by fleet or portal. |
| surface.documents | surface | Documents | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.matter_documents | surface | Matter Documents | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.proof_library | surface | Proof Library | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.free_resource_shelf | surface | Free Resource Shelf | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.resource_library | surface | Resource Library | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.deliverables | surface | Deliverables | audience | template | template, fleet, portal | cascade | no | Document surface placement starts in the template; actual files remain portal-owned. |
| surface.stakeholder_map | surface | Stakeholder Map | audience | template | template, fleet, portal | cascade | no | Stakeholder surfaces are templated but may be adapted per fleet or portal. |
| surface.decision_team | surface | Decision Team | audience | template | template, fleet, portal | cascade | no | Stakeholder surfaces are templated but may be adapted per fleet or portal. |
| surface.family_participants | surface | Family Participants | audience | template | template, fleet, portal | cascade | no | Stakeholder surfaces are templated but may be adapted per fleet or portal. |
| surface.project_roles | surface | Project Roles | audience | template | template, fleet, portal | cascade | no | Stakeholder surfaces are templated but may be adapted per fleet or portal. |
| surface.approvers | surface | Approvers | audience | template | template, fleet, portal | cascade | no | Stakeholder surfaces are templated but may be adapted per fleet or portal. |
| surface.faq | surface | FAQ | audience | template | template, fleet, portal | cascade | no | Confidence/proof surfaces default from the template contract. |
| surface.objection_handler | surface | Objection Handler | audience | template | template, fleet, portal | cascade | no | Confidence/proof surfaces default from the template contract. |
| surface.case_examples | surface | Case Examples | audience | template | template, fleet, portal | cascade | no | Confidence/proof surfaces default from the template contract. |
| surface.why_this_path | surface | Why This Path | audience | template | template, fleet, portal | cascade | no | Confidence/proof surfaces default from the template contract. |
| surface.payment | surface | Payment | audience | template | template, fleet, portal | cascade | no | Commercial surfaces remain part of the template blueprint with lower-scope overrides allowed. |
| surface.retainer_start | surface | Retainer Start | audience | template | template, fleet, portal | cascade | no | Commercial surfaces remain part of the template blueprint with lower-scope overrides allowed. |
| surface.proposal_summary | surface | Proposal Summary | audience | template | template, fleet, portal | cascade | no | Commercial surfaces remain part of the template blueprint with lower-scope overrides allowed. |
| surface.fee_summary | surface | Fee Summary | audience | template | template, fleet, portal | cascade | no | Commercial surfaces remain part of the template blueprint with lower-scope overrides allowed. |
| surface.agreement_status | surface | Agreement Status | audience | template | template, fleet, portal | cascade | no | Commercial surfaces remain part of the template blueprint with lower-scope overrides allowed. |
| surface.timeline | surface | Timeline | audience | template | template, fleet, portal | cascade | no | Timeline surfaces are templated and may be tuned at fleet or portal scope. |
| surface.delivery_dashboard | surface | Delivery Dashboard | audience | template | template, fleet, portal | cascade | no | Timeline surfaces are templated and may be tuned at fleet or portal scope. |
| surface.review_cycle | surface | Review Cycle | audience | template | template, fleet, portal | cascade | no | Timeline surfaces are templated and may be tuned at fleet or portal scope. |
| surface.milestones | surface | Milestones | audience | template | template, fleet, portal | cascade | no | Timeline surfaces are templated and may be tuned at fleet or portal scope. |
| surface.implementation_sequence | surface | Implementation Sequence | audience | template | template, fleet, portal | cascade | no | Timeline surfaces are templated and may be tuned at fleet or portal scope. |
| field.portal.document_groups | field | Portal document groups | engagement | portal | portal | portal_only | no | Live customer package membership is portal-owned until fleet/template storage lands. |
| field.portal.qualification_decision | field | Qualification decisions | lifecycle | portal | portal | portal_only | no | Qualification writes apply to a single live record. |
| field.portal.qualification_proposals | field | Qualification proposals | lifecycle | portal | portal | portal_only | no | Proposal approval/rejection is record-specific. |
| field.portal.operator_notes | field | Operator notes | engagement | portal | portal | portal_only | no | Internal notes belong to one record. |
| field.portal.stage_override | field | Stage override actions | lifecycle | portal | portal | portal_only | no | Operator stage actions are record-local in the current architecture. |
| field.portal.operator_actions | field | Generic operator actions | engagement | portal | portal | portal_only | no | Operator action posts are still scoped to a single live record. |
| field.portal.generated_documents | field | Generated document runs | engagement | portal | portal | portal_only | no | Document generation is still executed against one engagement. |
| field.portal.room_files | field | Uploaded room files | engagement | portal | portal | portal_only | no | Uploaded files are live engagement artifacts. |
| field.portal.whatsapp_listener | field | Portal WhatsApp listener | engagement | portal | portal | portal_only | no | The current listener route is engagement-scoped; fleet routing is deferred. |
| field.portal.workspace_whatsapp_binding | field | Workspace WhatsApp binding | engagement | portal | portal | portal_only | no | Current binding writes remain engagement-local until fleet storage exists. |
| field.fleet.stage_order | field | Fleet stage order | audience | fleet | fleet | fleet_only | no | Fleet-owned lifecycle order persists separately so stage sequencing stays explicit in storage. |
| field.fleet.stage_labels | field | Fleet stage labels | audience | fleet | fleet | fleet_only | no | Fleet-owned stage-label overrides now persist as a dedicated ownership key. |
| field.fleet.stage_guidance | field | Fleet stage guidance | audience | fleet | fleet | fleet_only | no | Fleet-owned stage guidance persists independently from other lifecycle policy fields. |
| field.fleet.stage_gate_proofs | field | Fleet stage completion proof | audience | fleet | fleet | fleet_only | no | Fleet-owned stage completion proof is stored separately from labels and guidance. |
| field.fleet.document_library | field | Fleet document library | audience | fleet | fleet | fleet_only | no | Fleet-owned document library rules are stored separately for cascade-aware reads. |
| field.fleet.gate_requirements | field | Fleet gate requirements | audience | fleet | fleet | fleet_only | no | Fleet-owned gate requirements are stored separately for field-level resolution. |
| field.fleet.next_steps | field | Fleet next steps | audience | fleet | fleet | fleet_only | no | Fleet-owned next-step guidance is stored separately from the rest of lifecycle policy. |
| field.fleet.response_sla_hours | field | Fleet response SLA | audience | fleet | fleet | fleet_only | no | Fleet-owned response SLA stays in its own override row instead of the legacy surface-policy blob. |
| field.fleet.default_owner_label | field | Fleet default owner label | audience | fleet | fleet | fleet_only | no | Fleet-owned default owner label is stored independently for clearer persistence and audit. |
| field.fleet.auto_advance_on_gate_met | field | Fleet auto-advance | audience | fleet | fleet | fleet_only | no | Fleet-owned auto-advance behavior persists as a dedicated boolean override. |
| field.fleet.idle_threshold_days | field | Fleet idle threshold | audience | fleet | fleet | fleet_only | no | Fleet-owned idle-threshold policy persists independently from the rest of lifecycle state. |
| field.fleet.qualification_ai | field | Fleet qualification AI policy | audience | fleet | fleet | fleet_only | no | Fleet-owned AI qualification policy is stored separately to avoid mixed legacy policy blobs. |
| field.fleet.commercial_documents | field | Fleet commercial documents policy | audience | fleet | fleet | fleet_only | no | Fleet-owned commercial document policy is stored as an explicit override row. |
| field.fleet.portal_engine | field | Fleet portal engine policy | audience | fleet | fleet | fleet_only | no | Fleet-owned portal engine mappings persist independently for clearer fleet configure storage. |
