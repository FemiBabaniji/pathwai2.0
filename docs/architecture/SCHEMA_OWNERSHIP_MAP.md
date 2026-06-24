# Schema Ownership Map

This document is generated from the canonical registry in `src/lib/schema/ownership-map.ts`. It defines the owner, runtime contract, required discriminators, and access rules for every migration-defined table.

## Runtime Ownership Summary

- `hospitality`: physical storage used only by hospitality runtime code.
- `accelerator`: physical storage used only by accelerator runtime code.
- `immigration`: physical storage used only by immigration runtime code.
- `shared`: intentionally shared storage with explicit discriminator and access rules.

Current state: there are no migration-defined `immigration`-only tables yet. Immigration is a first-class runtime family, but its data currently lives in tenant-core, engagement-core, and founder-runtime shared tables behind runtime-family-aware services.

## Shared Contracts

### Legacy Community Shared

Contract key: `legacy_community_shared`

Required discriminators: `community_id, program_id, cohort_id, or member_id`, `community-role or community-surface caller identity`

- No hospitality, accelerator, or immigration public runtime may add new live dependencies on these tables.
- Writes stay behind community-specific surfaces, admin tooling, or migration adapters.
- Any bridge into tenant/portal data must be explicit and one-way.

### Tenant Core Shared

Contract key: `tenant_core_shared`

Required discriminators: `tenant_id or owner_user_id`, `tenant.metadata + tenant.settings resolved through resolvePortalRuntimeDescriptorFromTenant(...)`, `tenant membership or platform-admin role`

- Runtime family must be resolved from tenant provisioning/config before family-specific code reads or writes dependent data.
- Cross-tenant access fails closed unless the caller is a platform admin or an internal job with explicit tenant assertions.
- Tenant-scoped writes must preserve slug/domain/ownership invariants and append audit context where available.

### Engagement Core Shared

Contract key: `engagement_core_shared`

Required discriminators: `tenant_id + engagement_id`, `runtime descriptor derived from the owning tenant`, `portal_state.runtimeFamily when persisted state exists`, `participant, actor, or invite scope for public/session access`

- Public and admin routes must resolve runtime family from tenant ownership before touching engagement-owned state.
- Cross-family writes must fail when the resolved tenant runtime and persisted runtime family disagree.
- Mutations must assert tenantId, engagementId, actorId, purpose, and resource identifiers before write side effects.

### Template Catalog Shared

Contract key: `template_catalog_shared`

Required discriminators: `tenant_id + fleet_id`, `template slug/version status`, `runtime lineage derived from tenant descriptor and template JSON/product config`

- Hospitality and founder-family code may share the catalog tables, but must only load template JSON that matches the resolved runtime family.
- Publishing/version promotion stays tenant-scoped and is never selected by snapshot shape alone.
- Shared admin/template tooling may enumerate across families, but runtime-specific rendering must branch on descriptor first.

### Platform Ops Shared

Contract key: `platform_ops_shared`

Required discriminators: `explicit tenant/resource scope when a row relates to a tenant or engagement`, `provider, webhook, job, or operation identifiers`, `service actor identity for internal jobs and webhooks`

- Only internal jobs, verified webhooks, tenant-authorized operators, or platform-admin tooling may write these tables.
- Handlers must assert tenant and resource ownership before enqueueing or mutating related state.
- These tables are shared infrastructure and may not be used as a backdoor around runtime-family boundaries.

### Finance And Compliance Shared

Contract key: `finance_compliance_shared`

Required discriminators: `tenant_id, domain, email, subject_id, or provider-specific account identifiers`, `platform-admin, tenant-owner/admin, or explicit service-job authority`, `audit scope for compliance-sensitive writes`

- Only tenant billing admins, compliance tooling, or internal service jobs may write these tables.
- Every state change must remain attributable to a tenant, actor, provider event, or internal system purpose.
- Public runtime code may read only through narrowly scoped service layers; direct table writes are forbidden.

### Hospitality Runtime

Contract key: `hospitality_runtime`

Required discriminators: `tenant_id + engagement_id`, `hospitality lifecycle/portal instance identifiers`, `hospitality template slug or lifecycle record type when relevant`

- Only hospitality code paths may read or mutate these tables in live runtime flows.
- Accelerator and immigration routes must redirect or fail before touching hospitality runtime tables.
- Hospitality immigration templates remain hospitality and do not grant immigration-runtime access.

### Immigration Runtime

Contract key: `immigration_runtime`

Required discriminators: `tenant_id + runtime descriptor resolved to immigration`, `portal, matter, person, request, or form-scoped identifiers`

- Only immigration-specific dashboards, jobs, APIs, and public runtime surfaces may read or mutate these tables.
- Accelerator and hospitality code must fail closed before touching immigration runtime tables.
- Any bridge into founder-runtime shared tables must remain explicit, descriptor-first, and policy-aware.

### Founder Runtime Shared

Contract key: `founder_runtime_shared`

Required discriminators: `tenant_id + engagement_id`, `runtime descriptor resolved to accelerator or immigration from tenant provisioning/config`, `actorId, purpose, and resourceId for document/profile/network mutations`

- These tables are intentionally shared between accelerator and immigration, never with hospitality.
- Callers must resolve runtime family first and then enforce accelerator-vs-immigration policy in service code and public routing.
- Sensitive founder and immigration document flows must apply classification, scan, retention, and signed-access policy before read or write.

### Accelerator Runtime

Contract key: `accelerator_runtime`

Required discriminators: `tenant_id + runtime descriptor resolved to accelerator`, `engagement_id or thread/message scope`

- Only accelerator-specific dashboards, jobs, or APIs may read or write these tables.
- Immigration wrappers may not reuse accelerator-only storage without reclassifying the table as founder-runtime shared.
- Hospitality code must never import or mutate these tables.

## Table Ownership

| Table | Owner | Domain | Contract | Usage contract |
| --- | --- | --- | --- | --- |
| _HOSPITALITY_ |  |  |  |  |
| `fleet_override_audit_events` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `fleet_override_history` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `fleet_overrides` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `generated_documents` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `hospitality_document_runs` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `lifecycle_definition_versions` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `lifecycle_definitions` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `lifecycle_events` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `lifecycle_records` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality lifecycle state and operator workflow record. |
| `pms_bookings` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `pms_connections` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `pms_listings` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `pms_webhook_events` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `portal_attention_type_registry` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `portal_instance_versions` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `portal_instances` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Canonical hospitality published portal runtime authority. |
| `portal_views` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality public portal token/view audit trail. |
| `qualification_assessments` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `signature_envelopes` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `signature_signers` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| `signature_webhook_events` | `hospitality` | hospitality-runtime | `hospitality_runtime` | Hospitality-only runtime storage and operator workflow state. |
| _ACCELERATOR_ |  |  |  |  |
| `accelerator_ask_messages` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator-only ask message history bound to accelerator ask threads. |
| `accelerator_ask_threads` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator-only operator/founder ask thread state. |
| `accelerator_context_evidence` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank immutable evidence log for portal edits, questionnaires, submissions, documents, and crawls. |
| `accelerator_crawl_snapshots` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank crawl snapshot history with deduped content hashes and provenance. |
| `accelerator_crawl_sources` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank bounded crawl source registry for founder-provided URLs and domains. |
| `accelerator_field_mutations` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank append-only canonical field mutation audit trail. |
| `accelerator_field_proposals` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank reviewable AI or operator proposals before canonical promotion. |
| `accelerator_founder_profiles_current` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank durable canonical founder aggregate current state. |
| `accelerator_founder_venture_roles` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank founder-to-venture role linkage. |
| `accelerator_founders` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank master founder identities scoped to a tenant. |
| `accelerator_portal_identity_links` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank portal-to-master founder and venture linkage. |
| `accelerator_program_context_current` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank current program and networking context for a portal. |
| `accelerator_relationship_context_current` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank current relationship, evidence, and questionnaire context for a portal. |
| `accelerator_venture_profiles_current` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank durable canonical venture aggregate current state. |
| `accelerator_ventures` | `accelerator` | accelerator-runtime | `accelerator_runtime` | Accelerator founder-bank master venture identities scoped to a tenant. |
| _IMMIGRATION_ |  |  |  |  |
| `immigration_activity_events` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_ai_artifacts` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_appointments` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_bank_form_field_mappings` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_bank_form_requirements` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_bank_question_versions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_bank_questions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_browser_extension_sessions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_canonical_answers` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_blueprint_ai_profiles` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_blueprint_request_packs` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_blueprint_stage_overlays` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_blueprint_widget_profiles` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_blueprints` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_case_instantiations` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_documents` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_family_memberships` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_form_render_outputs` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_form_render_runs` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_form_template_versions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_form_templates` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_form_xfa_paths` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_matters` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_people` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_portal_assist_audit_events` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_portal_assist_label_mappings` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_portal_assist_sessions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_profile_update_proposals` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_profile_versions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_question_review_comments` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_question_review_threads` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_questionnaire_submissions` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_request_groups` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_requests` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_review_tasks` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_smart_intake_audit_events` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_smart_intake_templates` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_stage_states` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| `immigration_widget_ledger_entries` | `immigration` | immigration-runtime | `immigration_runtime` | Immigration-only runtime storage and workflow state. |
| _SHARED_ |  |  |  |  |
| `accelerator_document_context_chunks` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_document_contexts` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-family document context root shared intentionally by accelerator and immigration. |
| `accelerator_founder_campaign_deliveries` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_founder_campaign_templates` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_founder_history_projections` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_founder_notification_campaigns` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_mentor_assignment_recommendations` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_operator_automation_rules` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_portal_intake_reviews` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_portfolio_proposal_projections` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_questionnaire_templates` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_rollout_automation_requests` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_stale_profile_signals` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_analytics_health_snapshots` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_capability_projections` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_index_projections` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_mentor_assignments` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_mentors` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `accelerator_tenant_rollout_controls` | `shared` | founder-runtime | `founder_runtime_shared` | Founder-runtime storage intentionally shared between accelerator and immigration. |
| `admin_audit_events` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `admin_impersonation_sessions` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `ai_interactions` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `application_decisions` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `artefacts` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `audit_archive_batches` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `audit_archive_cursors` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `audit_break_glass_events` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `audit_chain_heads` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `audit_chain_scopes` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `audit_verification_alerts` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `automation_accounts` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_api_keys` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_batch_items` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_batches` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_idempotency_keys` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_rate_limits` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_webhook_deliveries` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `automation_webhook_subscriptions` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `background_jobs` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `billing_dunning_events` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `billing_subscriptions` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `billing_usage_daily` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `billing_webhook_events` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `candidate_events` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `client_contacts` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `clients` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant client record referenced by every runtime family. |
| `cohorts` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `communities` | `shared` | legacy-community | `legacy_community_shared` | Legacy community root entity; not part of the tenant public portal runtime split. |
| `community_branding` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `community_roles` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `community_setup` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `consent_grants` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `currency_field_audit` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `data_subject_requests` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `demo_sessions` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `document_generation_runs` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `documents` | `shared` | legacy-community | `legacy_community_shared` | Legacy ingestion/document table used by older community tooling and not by runtime-pure public portal families. |
| `email_delivery_events` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `email_reputation_daily` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `email_sending_domains` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `email_suppression_audit_events` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `email_suppressions` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `engagement_block_assets` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_drafts` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_nodes` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_revision_assets` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_revision_nodes` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_revisions` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_block_versions` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_blocks` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_checkpoints` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_deliverables` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_document_templates` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_email_scopes` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_events` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_guardrails` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_integrations` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_observation_sources` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_participants` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_phase_transitions` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_reference_items` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_renders` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_rooms` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_slot_definitions` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_slot_values` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagement_stage_exit_criteria` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `engagements` | `shared` | engagement-core | `engagement_core_shared` | Canonical shared portal/workspace record; runtime family is resolved from tenant ownership and persisted runtime metadata. |
| `extraction_candidates` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `fleets` | `shared` | tenant-core | `tenant_core_shared` | Tenant-scoped fleet catalog shared across hospitality, accelerator, and immigration tenants. |
| `fx_rate_snapshots` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `graph_edges` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `ingestion_jobs` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `ingestion_queue` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `integration_triggers` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `intelligence_signals` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `invites` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `member_profiles` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `members` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `mentor_assignments` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `milestones` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `notification_deliveries` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `notification_suppressions` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `operation_runs` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `participant_invitations` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `platform_admins` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `portal_document_audit_events` | `shared` | founder-runtime | `founder_runtime_shared` | Append-only founder-family portal document audit trail shared by accelerator and immigration with explicit tenant, portal, actor, purpose, and resource assertions. |
| `portal_template_versions` | `shared` | template-catalog | `template_catalog_shared` | Version history for the shared tenant template catalog; runtime family is inferred from tenant identity and template lineage. |
| `portal_templates` | `shared` | template-catalog | `template_catalog_shared` | Shared tenant template catalog used by hospitality and founder-family template repositories. |
| `process_jobs_db_cron_config` | `shared` | platform-ops | `platform_ops_shared` | Internal scheduler config table for background job orchestration. |
| `programs` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `raw_observations` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `render_builds` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `render_dependencies` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `render_templates` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `render_views` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `room_blocks` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `room_field_values` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `room_fields` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `rooms` | `shared` | legacy-community | `legacy_community_shared` | Legacy community room model; separate from tenant/engagement portal runtime storage. |
| `sections` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `security_rate_limits` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `share_token_revocations` | `shared` | engagement-core | `engagement_core_shared` | Shared tenant engagement workflow state; runtime access must be descriptor-first. |
| `stage_transitions` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `standalone_artefacts` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `standalone_blocks` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `standalone_rooms` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `subject_consents` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `tax_evaluations` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `tenant_admin_feature_overrides` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `tenant_audit_retention_policies` | `shared` | finance-compliance | `finance_compliance_shared` | Shared finance, communications, or compliance control surface. |
| `tenant_domains` | `shared` | tenant-core | `tenant_core_shared` | Canonical host routing surface for tenant resolution and family-aware rewrites. |
| `tenant_integrations` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `tenant_invitations` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `tenant_members` | `shared` | tenant-core | `tenant_core_shared` | Tenant membership and role boundary for authenticated tenant access. |
| `tenant_membership_audit_events` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `tenant_onboarding_progress` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `tenants` | `shared` | tenant-core | `tenant_core_shared` | Canonical tenant identity and runtime provisioning source of truth. |
| `webhook_events` | `shared` | platform-ops | `platform_ops_shared` | Shared platform automation, job, or webhook infrastructure. |
| `widget_library_demo_interactions` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `widget_library_demo_sessions` | `shared` | legacy-community | `legacy_community_shared` | Legacy community surface; public runtime families may not depend on it directly. |
| `workspace_members` | `shared` | tenant-core | `tenant_core_shared` | Tenant identity, membership, or routing state shared across runtime families. |
| `workspace_settings` | `shared` | tenant-core | `tenant_core_shared` | Tenant/workspace owner configuration and branding root used by tenant-scoped surfaces. |
