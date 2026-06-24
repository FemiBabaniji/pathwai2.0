# CoArray Managed Object Runtime Mechanism Next Step

## Why This Follows The External Data Plane Plan

`COARRAY_EXTERNAL_DATA_PLANE_RUNTIME_STAGED_COMPLETION_PLAN.md` finishes the infrastructure boundary:

```text
runtime scope
external authority
data minimization
output plane
writeback receipts
MCP proposal tools
customer gateway harness
replay/chaos
live pilot
```

After that, the next mechanism is not more customer-facing software. The next mechanism is the **internal managed-object runtime**:

> CoArray operators run typed operational objects through state machines. Temporal executes the work. External AI tools and primitives produce outputs. Portals, deliverables, reports, writebacks, and tasks are emitted from object state.

The tenant does not configure the runtime. The tenant asks for an outcome. CoArray configures and operates the object.

## Correct Product Boundary

CoArray sells:

```text
delivered outcomes
managed portals for tenant end-users
reports and dossiers
member/founder profiles
sponsor/investor packets
intro and matching packets
data collection loops
external system updates
```

CoArray does not sell:

```text
object/runtime production UI
tenant object/runtime dashboard
object builder
no-code workflow editor
direct tenant primitive execution
public runtime API
```

CoArray should provide a Tenant Operations Console:

```text
connections to Claude, ChatGPT, Manus, Google Drive, inbound email, and source systems
source status, deliverable status, run status, spend, and margin summary
member, cohort, and community hierarchy views
brand and voice setup
inbound address management
live MCP server connections, OAuth/API credentials, tool sessions, and callbacks
allowed run requests, delivery monitoring, and returned tool outputs
```

Only CoArray operators enter the Production Console. Tenant internal users can enter the Tenant Operations Console, which gives them live integration controls at the runtime boundary without exposing the object state machine or production controls.

## Super Admin Control Surfaces

Super Admin should have three sibling surfaces:

```text
Solutions Table
Production Console
Tenant Operations Console
```

They are separate because they answer different questions:

```text
Solutions Table = what can CoArray package, configure, validate, and release?
Production Console = what live objects are CoArray operators running right now?
Tenant Operations Console = which tools are live, which context is exposed, which sessions are running, and which outputs came back?
```

Do not collapse the Tenant Operations Console into the Production Console. The screenshot belongs to Tenant Operations Console.

## Tenant Operations Console

The tenant operations page is not the runtime console. It is the page shown to a tenant's internal team so they can integrate live tools with CoArray: connect AI tools, mount MCP resources, launch tool sessions, submit source material, and receive outputs back into runs and deliverables. In Super Admin, CoArray can also open the same tenant operations surface to support or configure that tenant.

Its nav can stay minimal:

```text
Overview
Members
Cohorts / groups
Community
Sources
Deliverables
Runs
Connections
Tool sessions
MCP
Brand and voice
Inbound address
Settings
```

This page can show:

```text
Claude connection
ChatGPT connection
Manus connection
Google Drive connection
inbound email address
live MCP endpoint state
active tool sessions
tool callback/webhook health
member index
cohort/group index
community summary
source queue
active runs
delivered outputs
spend and gross margin summary
recent activity
```

This page can allow:

```text
connect or reconnect external AI tools
connect or reconnect source/output systems
mount MCP resources in ChatGPT, Claude, Manus, and other tools
launch a scoped tool session
test a live MCP resource or tool call
route returned tool outputs into a run or deliverable request
open member, cohort, and community context
configure brand and voice inputs
submit or forward new source material
request an allowed deliverable run
view source, run, and deliverable status
```

This page cannot allow:

```text
edit object archetypes
edit state machines
launch raw primitives
bypass CoArray operator review
inspect primitive internals
inspect cross-tenant data
use Production Console controls
```

The line is simple: the Tenant Operations Console is a live integration and tool-operations surface. The Production Console is the object production floor.

## Tenant Data Hierarchy

The Tenant Operations Console must make tenant data available to live tools with hierarchy, not as a flat file pile. The canonical hierarchy is:

```text
tenant / community
-> cohorts, programs, groups, segments
-> members / founders / organizations
-> member context
   -> identity and profile fields
   -> questionnaire responses
   -> source refs and documents
   -> needs, asks, offers, goals
   -> relationships, matches, intros
   -> runs and deliverables
   -> freshness and missing fields
```

The same hierarchy should be available at three levels:

```text
per member = complete context packet for one member/founder
across members = searchable/comparable index across profiles, needs, offers, sectors, stages, and gaps
community-wide = aggregate understanding of the tenant's whole network, program, or member base
```

This is what makes MCP useful. ChatGPT, Claude, Manus, or another external AI tool should not receive an unstructured export. They should receive scoped resources and tools that preserve meaning:

```text
coarray://tenant/{tenantId}/community
coarray://tenant/{tenantId}/cohorts
coarray://tenant/{tenantId}/cohorts/{cohortId}
coarray://tenant/{tenantId}/members
coarray://tenant/{tenantId}/members/{memberId}
coarray://tenant/{tenantId}/members/{memberId}/timeline
coarray://tenant/{tenantId}/members/{memberId}/deliverables
coarray://tenant/{tenantId}/runs
coarray://tenant/{tenantId}/deliverables
```

MCP tools should follow the same hierarchy:

```text
coarray.search_members
coarray.get_member_context
coarray.get_member_timeline
coarray.compare_members
coarray.get_cohort_context
coarray.get_community_snapshot
coarray.find_missing_context
coarray.request_deliverable
coarray.submit_source
coarray.dispatch_questionnaire
```

MCP tool integration should be capability-scoped:

```text
member.read
member.search
member.compare
cohort.read
community.read
source.submit
deliverable.request
questionnaire.dispatch
connection.manage
```

No AI tool should receive a raw tenant dump by default. The runtime should expose structured context packets, summaries, source refs, receipts, and allowed actions according to the user's role, the active tool session, and the connected tool's capability grant.

External AI tools can use this structure to do different jobs:

```text
ChatGPT = drafting, synthesis, conversational analysis, deliverable work
Claude = long-context reading, source comparison, strategy/narrative work
Manus = multi-step execution, research tasks, operational follow-through
```

The important constraint: external AI tools can run live against scoped context and return outputs or proposals. State transitions, writebacks, emitted deliverables, and questionnaire dispatches still flow through runtime policies, receipts, and CoArray review where required.

## Production Grade Tenant Operations Requirements

The Tenant Operations Console becomes production-grade when it is treated as a live AI tool integration workspace over a tenant context graph, not as a dashboard with connector cards.

The production architecture is:

```text
tenant data
-> normalized hierarchy
-> scoped context packets
-> MCP resources and tools
-> live external AI tool sessions
-> tool outputs, callbacks, and proposals return to CoArray
-> runtime validates, records, and approves
-> deliverables, questionnaires, and writebacks execute through CoArray
```

### Backend-Only Tenant Data Rule

BFN data is backend data. Actual tenant, member, cohort, community, source, deliverable, and connection data must not live in application code.

Code may contain:

```text
schemas
contracts
archetype definitions
field definitions
state definitions
permission/capability definitions
adapter definitions
UI components
API handlers
synthetic test fixtures
```

Code must not contain:

```text
actual tenant names beyond public archetype labels
actual member/founder names
actual emails
actual companies
actual cohort rosters
actual questionnaire responses
actual source excerpts
actual deliverable contents
actual connection tokens or credentials
actual portal URLs or inbound addresses
actual tenant-specific strategy, notes, or community intelligence
```

All real tenant data must be loaded from backend systems through tenant-scoped APIs, resource IDs, source refs, object refs, or MCP resources. The frontend and runtime code should render data returned by backend queries; it should not import tenant data from constants, mocks, JSON files, seed files, or source-controlled fixtures.

Development and test fixtures must be synthetic:

```text
tenant_demo_alpha
member_demo_001
founder@example.invalid
Example Robotics
Demo Cohort A
synthetic questionnaire response
synthetic deliverable text
```

If a fixture looks like a real person, real company, real email, real community record, or real tenant note, it is not allowed in code.

### Synthetic Demo Accelerator Tenant

The end-to-end proof uses a synthetic backend tenant, not real BFN data:

```text
tenant_demo_accelerator
```

This tenant must be created by a backend seed script, not by hardcoded UI data, source-controlled JSON records, or imported mock arrays.

The seed must create exactly 20 fake founder/member records:

```text
demo_founder_001
demo_founder_002
...
demo_founder_020
```

The 20 founders should be generated with visibly synthetic data:

```text
founder_demo_001@example.invalid
Demo Founder 001
Demo Venture 001
Demo Cohort A / Demo Cohort B
synthetic sector
synthetic stage
synthetic asks/offers/goals
synthetic questionnaire responses
synthetic source refs
```

The seed script may define deterministic generation rules in source code. It must not contain real tenant/member/community data. Generated records live in the backend test/demo data store and are loaded through the same tenant-scoped backend APIs, object refs, source refs, and MCP resources used by real tenants.

Required seed script behavior:

```text
create demo accelerator tenant
create two synthetic cohorts with 10 founders each
create 20 founder/member backend records
create questionnaire response source refs for each founder
create at least one document/source ref per founder
create enough missing/stale fields to test questionnaire and freshness behavior
create managed-object records for all 20 founders
create MCP-visible member, cohort, and community context packets
create demo connection records for ChatGPT, Claude, and Manus test adapters
```

The seed is valid only if Temporal and MCP can consume it through real backend paths:

```text
Temporal builds/runs managed-object lifecycle for the 20 founders
MCP search returns exactly 20 founders
MCP member context resolves by member id
MCP cohort context resolves both cohorts
MCP community snapshot aggregates the full synthetic community
tool session can read scoped context and return output
returned output can become a receipted proposal/run/deliverable request
```

### Tenant Context Graph

Build a real context graph before exposing powerful AI actions:

```text
tenant / community
-> cohorts / programs / groups
-> members / founders / organizations
-> sources / questionnaires / documents
-> runs / deliverables / intros / writebacks
```

Do not let ChatGPT, Claude, Manus, or another AI tool query random tables. They should access structured context packets:

```text
member_context_packet
cohort_context_packet
community_snapshot_packet
deliverable_history_packet
missing_context_packet
```

Each packet should include:

```text
packet_id
tenant_id
scope
version
source_refs
visibility_policy
freshness_state
generated_at
redaction_policy
allowed_actions
```

### Live Tool Integration

Tenant Operations Console must create real integrations, not decorative connection state. A tool is "live" only when CoArray can perform the following loop:

```text
connect tool
-> grant scoped capabilities
-> expose MCP resources/tools
-> launch or attach a tool session
-> receive callback, webhook, or returned output
-> attach result to a source, run, deliverable request, or proposal
-> record receipt
```

Connection records should include:

```text
connection_id
tenant_id
tool_id
provider
auth_mode
credential_ref
mcp_server_url
capability_grant_ids
health_status
last_successful_call_at
last_callback_at
revoked_at
```

Tool sessions should include:

```text
session_id
tenant_id
tool_id
actor_id
scope
selected_context_packets
started_at
ended_at
status
returned_outputs
receipt_ids
```

The console should show live state:

```text
connected
needs_reauth
degraded
callback_failed
running_session
output_received
proposal_pending
```

### MCP Resources First

Production v1 MCP should expose live scoped resources first:

```text
coarray.search_members
coarray.get_member_context
coarray.compare_members
coarray.get_cohort_context
coarray.get_community_snapshot
```

Action tools should be live, but they should create proposals or runtime requests rather than mutating production state directly:

```text
coarray.request_deliverable
coarray.submit_source
coarray.dispatch_questionnaire
```

Those requests then flow through runtime validation, policy gates, receipts, and operator review where required.

### Capability Grants

Every connected tool gets a narrow capability grant:

```text
grant_id
tenant_id
actor_id
tool_id
capability_scopes
resource_filters
expires_at
revoked_at
created_by
```

Example capability grants:

```text
ChatGPT: member.search, member.read, deliverable.request
Claude: member.read, cohort.read, community.read
Manus: member.search, source.submit, deliverable.request, questionnaire.dispatch
```

No tool receives all scopes by default.

### MCP Audit Receipts

Every MCP call should produce a receipt:

```text
receipt_id
tenant_id
actor_id
tool_id
capability_scope
resource_accessed
input_hash
output_hash
source_refs_used
action_requested
runtime_decision
created_at
```

The receipt is mandatory even when the call is read-only. This is what keeps live AI/tool integration from becoming an ungoverned data hole.

### Production UI Requirements

Tenant Operations Console should include:

```text
Overview
Members
Cohorts / groups
Community
Sources
Deliverables
Runs
Connections
Tool sessions
MCP
Brand and voice
Inbound address
Settings
```

The highest-value screens are:

```text
Members = per-member context packets, freshness, missing fields, sources, deliverables
Cohorts / groups = comparable member sets, shared gaps, segment-level activity
Community = whole-network understanding, trends, risks, needs, offers, opportunities
MCP = connected tools, grants, resources, receipts, and proposal history
Tool sessions = live ChatGPT, Claude, Manus, and other tool runs attached to scoped tenant context
```

### Hard Production Rules

```text
no raw tenant dump by default
no direct AI mutation of object state
no unreceipted MCP tool call
no action without capability scope
no fake connection state without a live credential, health check, or callback path
no actual tenant/member/community data in source code
no source-controlled real tenant fixtures, mocks, or seeds
no writeback without runtime receipt
no deliverable emission without lineage
no questionnaire dispatch outside allowed actions
no cross-tenant resource access
```

The sharp rule: external AI tools can run live against scoped context and return outputs; the CoArray runtime decides and records production effects.

### Production Release Order

Build in this order:

1. Tenant/member/cohort/community read model.
2. Static guard that blocks real tenant data in source-controlled code, fixtures, mocks, and seed files.
3. Backend seed script for `tenant_demo_accelerator` with exactly 20 synthetic founders.
4. Tenant Operations Console hierarchy views.
5. Live ChatGPT, Claude, and Manus connection setup.
6. MCP server resources and tool-session launch.
7. Capability grants, health checks, callbacks, and MCP audit receipts.
8. Proposal-only action tools with returned outputs attached to runs.
9. Production Console approval path.
10. Deliverable, questionnaire, and writeback execution with receipts.
11. End-to-end Temporal plus MCP proof against the 20-founder demo tenant.

### End-To-End Goal For This Step

This step is not complete when the pages exist, when connection cards turn green, or when MCP resources respond in isolation. It is complete only when the full tenant-operations loop works end to end for `tenant_demo_accelerator` using the BFN founder/member archetype:

```text
demo accelerator internal user opens Tenant Operations Console
-> connects ChatGPT, Claude, or Manus as a live tool
-> tool receives scoped member/cohort/community MCP context
-> user launches a scoped tool session against that context
-> tool returns an output, callback, or proposal
-> CoArray attaches the returned output to a source, run, deliverable request, or runtime proposal
-> runtime validates capability scope, policy gates, lineage, and object state
-> Production Console shows the proposal or run for operator review when required
-> operator approves, rejects, edits, or escalates
-> Temporal executes the accepted workflow/action
-> deliverable, questionnaire, portal update, or writeback is emitted
-> Tenant Operations Console shows the resulting run/deliverable/status
-> every tool call, state decision, output, and emission has receipts
```

The demo must prove a real live loop against `tenant_demo_accelerator`:

```text
seed exactly 20 synthetic founders in backend
Temporal builds/runs managed-object lifecycle from the seeded objects
MCP connects to the seeded member/cohort/community context
connect tool
select synthetic demo accelerator member/cohort/community context
launch tool session
receive tool output
route output into CoArray runtime
operator review if required
emit deliverable or questionnaire
show receipts and status in Tenant Operations Console
```

If any part is mocked beyond local development stubs, the mechanism is not production-grade yet.

## Mechanism Definition

The mechanism is:

```text
tenant request
-> questionnaire/source-intake contract
-> managed object archetype
-> object state machine
-> Temporal workflow
-> primitive / AI tool execution
-> operator review
-> emitted projection
-> deliverable / portal / writeback
-> receipt and replay history
```

The object is the unit of work. A portal is one emitted surface. A deliverable is one emitted artifact. AI tools are subordinate primitives.

The Tenant Operations Console can run live MCP/runtime integrations with ChatGPT, Claude, Manus, and other tools, but those tools still act through typed runtime boundaries. They do not become the source of truth, and they do not own the object lifecycle.

The questionnaire system is the primary structured intake mechanism. It is not a side feature or a form builder. A questionnaire defines the object-creation contract:

```text
questionnaire request block
-> field binding
-> source event
-> object creation or patch
-> missing-field recalculation
-> next allowed action
```

Questionnaires should map directly to object archetype fields and state requirements. If a questionnaire asks for data the object does not understand, the object archetype is wrong or the questionnaire is wrong.

## Completion Definition

The mechanism is complete enough when CoArray can run one object archetype end to end against a synthetic demo accelerator tenant:

1. `tenant_demo_accelerator` exists in the backend data store.
2. Backend seed script creates exactly 20 synthetic founder/member records.
3. The 20 synthetic founders are split across at least two synthetic cohorts.
4. No actual tenant/member/community data exists in source-controlled code, mocks, fixtures, or seed files.
5. Temporal builds or signals managed-object runtime records for all 20 seeded founders.
6. Questionnaire/source-intake contract maps seeded questionnaire answers into object fields.
7. Each object enters a typed state machine.
8. Missing data is derived from state and required fields.
9. Temporal starts or signals the correct workflow.
10. MCP connects to the seeded tenant hierarchy through backend-loaded resources.
11. MCP search returns exactly 20 founders.
12. MCP member context resolves at least one founder by id.
13. MCP cohort context resolves both synthetic cohorts.
14. MCP community snapshot aggregates all 20 synthetic founders.
15. Tenant internal user connects at least one live external AI tool from Tenant Operations Console.
16. Connected tool receives scoped MCP context for a member, cohort, or community.
17. Tenant internal user launches a scoped tool session.
18. Tool returns output, callback, or proposal into CoArray.
19. Returned output is attached to a source, run, deliverable request, or runtime proposal.
20. Runtime validates capability scope, policy, lineage, object state, and allowed actions.
21. Operator can approve, reject, replay, or escalate from the Production Console when review is required.
22. Object emits at least two outputs:
   - a reviewed deliverable,
   - a branded portal or data-collection request.
23. The portal collects downstream data through questionnaires and feeds it back as source events.
24. Tenant Operations Console shows the live connection state, tool session, returned output, run, deliverable, and receipt trail without exposing Production Console controls.
25. Every tool call, output, state decision, deliverable, and writeback has lineage, run history, receipts, and replay controls.
26. A new operator can run the archetype without knowing the tenant-specific implementation.

## First Archetype

Use the existing spec as the concrete implementation target:

```text
docs/COARRAY_BFN_FOUNDER_MEMBER_OBJECT_ARCHETYPE_SPEC.md
```

This archetype is the yardstick, but the end-to-end test tenant is synthetic:

```text
tenant_demo_accelerator
-> 20 synthetic founder/member records
-> BFN founder/member object archetype
-> missing profile/context questionnaire portal if needed
-> AI/tool production
-> operator review
-> member portal / sponsor profile / intro packet
-> optional Airtable/CRM writeback
```

Do not generalize until this object is real.

## Stage A: Managed Object Kernel

### Goal

Make object archetypes first-class runtime definitions, not loose docs or one-off code paths.

### Code Areas

Create:

```text
src/lib/accelerator/managed-objects/contracts.ts
src/lib/accelerator/managed-objects/archetype-registry.ts
src/lib/accelerator/managed-objects/state-machine.ts
src/lib/accelerator/managed-objects/field-requirements.ts
src/lib/accelerator/managed-objects/allowed-actions.ts
src/lib/accelerator/managed-objects/questionnaire-intake.ts
src/lib/accelerator/managed-objects/projections.ts
src/lib/accelerator/managed-objects/index.ts
```

Integrate with:

```text
src/lib/accelerator/object-system/
src/lib/accelerator/state-engine/
src/lib/accelerator/primitives/
src/lib/accelerator/solutions/source-intake/
src/lib/accelerator/questionnaires/
```

### Contracts

```ts
type ManagedObjectArchetype = {
  archetypeId: string;
  objectClass: string;
  lifecycle: readonly ManagedObjectStateDefinition[];
  fields: readonly ManagedObjectFieldDefinition[];
  questionnaireIntake: readonly ManagedObjectQuestionnaireIntakeBinding[];
  primitives: readonly ManagedObjectPrimitiveBinding[];
  projections: readonly ManagedObjectProjectionBinding[];
  reviewPolicy: ManagedObjectReviewPolicy;
};

type ManagedObjectStateDefinition = {
  state: string;
  requiredFields: readonly string[];
  allowedActions: readonly string[];
  emittedProjections: readonly string[];
  timeoutPolicy?: string;
  policyGates: readonly string[];
};
```

Questionnaire intake binding:

```ts
type ManagedObjectQuestionnaireIntakeBinding = {
  questionnaireId: string;
  sourceMappingId: string;
  createsObjectWhenNoBindingExists: boolean;
  fieldBindings: readonly {
    questionnaireFieldId: string;
    objectField: string;
    requiredForStates: readonly string[];
  }[];
};
```

### Tests

Add:

```text
tests/unit/accelerator-managed-object-archetype-registry.test.ts
tests/unit/accelerator-managed-object-state-machine.test.ts
tests/unit/accelerator-managed-object-allowed-actions.test.ts
tests/unit/accelerator-managed-object-questionnaire-intake.test.ts
```

### Exit Gate

A test loads `bfn_founder_member_object`, maps questionnaire request-block answers into object fields, derives missing fields from state, and rejects an action not allowed in the current state.

## Stage B: Temporal Object Lifecycle Workflows

### Goal

Make Temporal the execution kernel for managed objects.

### Code Areas

Create:

```text
src/lib/accelerator/orchestration/temporal/managed-object-workflows.ts
src/lib/accelerator/orchestration/temporal/managed-object-activities.ts
src/lib/accelerator/orchestration/temporal/managed-object-client.ts
```

Workflow names:

```text
accelerator.workflow.managed_object_lifecycle
accelerator.workflow.managed_object_action
accelerator.workflow.managed_object_projection
accelerator.workflow.managed_object_replay
```

### Workflow Shape

```text
load archetype
load object state
derive allowed actions
claim next action
run primitive/tool
record run
advance state
emit projections
await operator approval when required
record receipts
```

### Tests

Add:

```text
tests/unit/accelerator-managed-object-temporal-workflow.test.ts
tests/integration/accelerator-managed-object-temporal-replay.test.ts
tests/unit/accelerator-managed-object-worker-restart.test.ts
```

### Exit Gate

The BFN founder/member object can move:

```text
created -> intake_partial -> intake_complete -> ready_for_processing
```

through Temporal activity calls, not UI-local state.

## Stage C: Super Admin Production Console

### Goal

Add the Super Admin Production Console as the only object-runtime production UI. It should show object state, missing fields, allowed actions, primitive runs, projections, and review gates.

This is a Super Admin feature, not a Tenant Operations Console feature. CoArray operators enter through the platform-admin surface and select tenants/objects as internal work. Tenants never see this console.

Route shape:

```text
/admin/accelerator/operations
/admin/accelerator/operations/[objectId]
```

Keep the existing Super Admin Solutions Table:

```text
/admin/accelerator/solutions
/admin/accelerator/solutions/[solutionSlug]
```

The Solutions Table remains the place for solution drafts, tenant selection, connector setup, portal/app creation, validation, publish intents, and release management. The Production Console is added beside it as the production floor for live managed objects.

Do not merge the Super Admin surfaces:

```text
Solutions Table = build/configure/release solution templates and portal apps
Production Console = run live objects, review state, approve emissions, replay failures
Tenant Operations Console = live AI/tool integrations, MCP sessions, member/cohort/community hierarchy, sources, runs, deliverables, brand, inbound
```

API shape:

```text
/api/admin/accelerator/managed-objects
/api/admin/accelerator/managed-objects/[objectId]
/api/admin/accelerator/managed-objects/[objectId]/actions
/api/admin/accelerator/managed-objects/[objectId]/replay
```

### Code Areas

Integrate:

```text
src/app/admin/accelerator/
src/app/api/admin/accelerator/
src/components/dashboard/accelerator/operator-workspace/
src/lib/accelerator/operator-workspace/
src/lib/accelerator/workspace-pages/
src/lib/accelerator/platform/super-admin-navigation.ts
```

Do not place this under `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/` as the canonical runtime console. Tenant-scoped workspace routes may expose the Tenant Operations Console view, but the managed-object Production Console belongs to Super Admin.

Do not remove or collapse `src/app/admin/accelerator/solutions/`. Add the Production Console and Tenant Operations Console as sibling Super Admin modules and link all three from `src/lib/accelerator/platform/super-admin-navigation.ts`.

### Workspace Requirements

Operator sees:

```text
object state
next allowed actions
blocked/missing fields
active Temporal run
primitive/tool outputs
projection receipts
review queue
replay controls
operator notes
```

Operator can:

```text
approve state transition
request missing context
launch portal projection
approve deliverable emission
replay failed primitive
escalate ambiguous object
archive/supersede deliverable
```

### Tests

Add:

```text
tests/unit/accelerator-managed-object-operator-workspace.test.ts
tests/unit/accelerator-operator-action-state-gates.test.ts
tests/unit/accelerator-superadmin-managed-object-console.test.ts
tests/api/admin-managed-objects.route.test.ts
tests/e2e/accelerator-superadmin-managed-object-flow.spec.ts
```

### Exit Gate

A platform-admin CoArray operator can advance the object from `intake_partial` to `awaiting_review` from `/admin/accelerator/operations` without touching raw database rows, tenant-facing config, or tenant workspace routes.

## Stage C2: Super Admin Tenant Operations Console

### Goal

Add the third Super Admin surface: Tenant Operations Console. This is the page from the screenshot, organized around one tenant at a time. It gives the tenant's internal team a live workspace for integrating AI tools, source/output systems, inbound email, and MCP/runtime sessions, plus hierarchy-aware views of members, cohorts/groups, community context, sources, deliverables, and runs.

This is not the object production console. It is the customer-side live integration workspace for tools, sessions, context, outputs, and delivery.

Super Admin route family:

```text
/admin/accelerator/tenant-operations
/admin/accelerator/tenant-operations/[tenantId]
```

Tenant-scoped route family, if exposed directly to tenant internal users:

```text
/[tenantSlug]/dashboard/overview
/[tenantSlug]/dashboard/members
/[tenantSlug]/dashboard/members/[memberId]
/[tenantSlug]/dashboard/cohorts
/[tenantSlug]/dashboard/community
/[tenantSlug]/dashboard/sources
/[tenantSlug]/dashboard/deliverables
/[tenantSlug]/dashboard/runs
/[tenantSlug]/dashboard/connections
/[tenantSlug]/dashboard/tool-sessions
/[tenantSlug]/dashboard/mcp
/[tenantSlug]/dashboard/brand
/[tenantSlug]/dashboard/inbound
/[tenantSlug]/dashboard/settings
```

### Code Areas

Integrate:

```text
src/app/admin/accelerator/tenant-operations/
src/app/api/admin/accelerator/tenant-operations/
src/app/[tenantSlug]/dashboard/
src/app/api/[tenantSlug]/
src/components/dashboard/accelerator/
src/components/dashboard/accelerator/tenant-operations-console/
src/lib/accelerator/workspace-pages/
src/lib/accelerator/workspace-routes/
src/lib/accelerator/mcp/
src/lib/accelerator/tool-sessions/
src/lib/accelerator/system-connection/
src/lib/accelerator/customer-gateway/
src/lib/accelerator/platform/super-admin-navigation.ts
```

### Hub Requirements

Tenant internal team sees:

```text
source count and queue state
member count and freshness state
cohort/group index
community-level summary
delivered outputs
recent spend
gross margin or service economics summary
Claude connection state
ChatGPT connection state
Manus connection state
Google Drive connection state
inbound email address
live MCP server state
active tool sessions
latest tool callbacks
recent run activity
deliverable destinations
available MCP resources
```

Tenant internal team can:

```text
connect Claude
connect ChatGPT
connect Manus
connect Google Drive or another output system
copy inbound address
configure MCP server connection details
launch scoped ChatGPT, Claude, or Manus sessions
test MCP resources and tools live
attach returned AI outputs to a run, deliverable, source, or proposal
search members
open one member's full context packet
compare members across needs, offers, stage, sector, and gaps
open cohort/group context
open community-wide snapshot
submit source material
request allowed deliverables
review delivery history
update brand and voice inputs
```

Tenant internal team cannot:

```text
view or edit object state machines
view or edit object archetypes
view primitive internals
launch arbitrary primitives
override CoArray operator review
replay production failures
access other tenants
access the Production Console
```

### Tests

Add:

```text
tests/unit/accelerator-tenant-operations-console.test.ts
tests/unit/accelerator-tenant-connection-permissions.test.ts
tests/unit/accelerator-tenant-data-hierarchy.test.ts
tests/unit/accelerator-mcp-resource-hierarchy.test.ts
tests/unit/accelerator-tool-session-lifecycle.test.ts
tests/unit/accelerator-live-tool-connection-health.test.ts
tests/static/accelerator-no-tenant-data-in-code.test.ts
tests/api/tenant-runtime-connections.route.test.ts
tests/api/tenant-mcp-resources.route.test.ts
tests/api/tenant-tool-sessions.route.test.ts
tests/api/tenant-run-status.route.test.ts
tests/e2e/tenant-operations-console-overview.spec.ts
```

### Exit Gate

A platform-admin user can open Super Admin Tenant Operations Console for `tenant_demo_accelerator`, and a demo accelerator internal user can open the tenant-scoped version if enabled. Both can connect ChatGPT/Claude/Manus/Drive/inbound email, browse member/cohort/community hierarchy, launch scoped tool sessions, test live MCP resources, see returned outputs, and route outputs into runs/deliverables without seeing managed-object state, raw primitives, replay controls, or the Production Console.

This stage is not accepted unless one live end-to-end path works:

```text
connect external AI tool
-> launch scoped session against synthetic demo accelerator member/cohort/community context
-> receive returned output
-> attach output to run/deliverable/proposal
-> show status and receipts in Tenant Operations Console
```

The static guard must also pass:

```text
no real tenant names
no real member names
no real emails
no real company names
no real questionnaire responses
no real deliverable text
no real tokens, portal URLs, inbound addresses, or source excerpts
```

## Stage D: Deliverable Pipeline

### Goal

Make deliverables first-class outputs of object state.

### Code Areas

Create:

```text
src/lib/accelerator/deliverables/contracts.ts
src/lib/accelerator/deliverables/templates.ts
src/lib/accelerator/deliverables/assembly.ts
src/lib/accelerator/deliverables/review.ts
src/lib/accelerator/deliverables/emission.ts
src/lib/accelerator/deliverables/receipts.ts
```

Deliverable lifecycle:

```text
draft
-> reviewed
-> approved
-> delivered
-> revision_requested
-> superseded
-> archived
```

### Migrations

Add:

```text
208_accelerator_managed_deliverables.sql
```

Tables:

```text
accelerator_deliverables
accelerator_deliverable_versions
accelerator_deliverable_reviews
accelerator_deliverable_emission_receipts
```

### Tests

Add:

```text
tests/unit/accelerator-deliverable-lifecycle.test.ts
tests/unit/accelerator-bfn-founder-member-deliverable-assembly.test.ts
tests/unit/accelerator-deliverable-review-gates.test.ts
```

### Exit Gate

The BFN founder/member object emits a reviewed deliverable version with:

- source refs,
- primitive runs,
- operator approval,
- generated artifact ref,
- delivery receipt.

## Stage E: Portal Emitter For Downstream Data Collection

### Goal

Use portals as emitted surfaces for missing data collection, not as the product center.

### Code Areas

Integrate:

```text
src/lib/accelerator/app-runtime/
src/lib/accelerator/portal-builder/
src/lib/accelerator/client-portal/
src/lib/public-runtime/accelerator/
```

Add:

```text
src/lib/accelerator/managed-objects/portal-emitter.ts
src/lib/accelerator/managed-objects/portal-intake-projection.ts
src/lib/accelerator/managed-objects/questionnaire-portal-projection.ts
```

### Portal Rules

The portal must be a function of object state:

```text
state + missing fields + questionnaire intake contract + projection policy -> portal
```

The portal cannot invent actions. If the portal needs a new action, add it to the object archetype and state machine first.

The portal also cannot invent fields. If it needs to ask for data, the question must come from the managed object's questionnaire intake contract.

### Tests

Add:

```text
tests/unit/accelerator-managed-object-portal-emitter.test.ts
tests/unit/accelerator-managed-object-questionnaire-portal-projection.test.ts
tests/unit/accelerator-portal-action-state-contract.test.ts
tests/e2e/accelerator-bfn-founder-member-portal-intake.spec.ts
```

### Exit Gate

When the BFN founder/member object is `intake_partial`, CoArray can emit a branded questionnaire portal that asks only for missing object fields and writes responses back as source events.

## Stage F: AI Tool Adapter Layer

### Goal

External AI tools become typed workers inside object transitions.

### Code Areas

Create:

```text
src/lib/accelerator/ai-tools/contracts.ts
src/lib/accelerator/ai-tools/adapter-registry.ts
src/lib/accelerator/ai-tools/run-records.ts
src/lib/accelerator/ai-tools/policy.ts
src/lib/accelerator/ai-tools/costing.ts
src/lib/accelerator/ai-tools/redaction.ts
```

### Adapter Contract

```ts
type AiToolAdapter = {
  toolId: string;
  inputSchema: string;
  outputSchema: string;
  allowedObjectStates: readonly string[];
  redactionPolicy: string;
  citationPolicy: string;
  costPolicy: string;
};
```

### Tests

Add:

```text
tests/unit/accelerator-ai-tool-adapter-contracts.test.ts
tests/unit/accelerator-ai-tool-redaction-policy.test.ts
tests/unit/accelerator-ai-tool-citation-required.test.ts
```

### Exit Gate

AI output cannot advance object state unless it is attached to:

- tool adapter id,
- primitive run id,
- object state,
- input/output hashes,
- citation packet,
- operator review policy.

## Stage G: Managed Service Metrics And Operator Capacity

### Goal

Measure whether the internal runtime actually improves service margins and operator throughput.

### Metrics

Track:

```text
objects completed per operator per week
average time in each state
primitive automation rate
operator intervention rate
review rejection rate
replay rate
deliverable revision rate
portal completion rate
gross margin per archetype
tenant-specific exception count
```

### Code Areas

Create:

```text
src/lib/accelerator/managed-objects/metrics.ts
src/lib/accelerator/operator-workspace/capacity.ts
```

### Exit Gate

The operator workspace can answer:

```text
Which objects are blocked?
Which primitive causes rework?
Which tenant is becoming bespoke?
Which archetype is profitable?
Which operator is overloaded?
```

## Stage H: Second Archetype Only After First Is Stable

### Goal

Prove this is a runtime, not a custom consulting pipeline.

Candidate second archetype:

```text
network_member_profile_object
```

It should reuse:

- the same lifecycle engine,
- same Temporal workflows,
- same operator console,
- same deliverable lifecycle,
- same portal emitter,
- same AI tool adapter layer.

Only field requirements, primitives, projections, and templates should differ.

### Exit Gate

Second archetype ships with less than 25% new runtime code. If it requires a new runtime, the model has failed.

## Required PR Sequence

### PR 1: Managed Object Contracts

Add archetype registry, lifecycle state definitions, field requirements, questionnaire intake bindings, allowed actions, and BFN founder/member archetype fixture.

### PR 2: Managed Object State Engine

Derive missing fields, allowed actions, state transition validity, questionnaire requirements, and projection requirements.

### PR 3: Questionnaire Intake To Object Creation

Map questionnaire request blocks and submissions into managed object creation/patch source events.

### PR 4: Temporal Managed Object Workflow

Run state transitions through Temporal activities with replayable history.

### PR 5: Super Admin Production Console

Expose object state, missing fields, allowed actions, primitive runs, and review gates to CoArray operators inside `/admin/accelerator/operations`, while keeping `/admin/accelerator/solutions` as the existing Solutions Table/release surface.

### PR 6: Super Admin Tenant Operations Console

Expose the tenant operations overview, live tool integrations, tool sessions, member/cohort/community hierarchy, sources, deliverables, runs, connections, brand/voice, inbound address, and settings surface as the third Super Admin module beside Solutions Table and Production Console. It should allow real ChatGPT/Claude/Manus/Drive/inbound email/MCP runtime integration without exposing object state machines, primitive internals, replay controls, or the Production Console. The PR is not done until a tool session can return output and display the resulting run/proposal/receipt in the console.

### PR 7: Tenant Context Graph And MCP Gateway

Implement tenant/member/cohort/community read models, structured context packets, live MCP resources, tool connection records, tool-session records, capability grants, health checks, callbacks, and MCP audit receipts. External AI tools can run live against scoped context and return outputs or proposals, but cannot mutate object state directly. The PR is not done until a connected tool can call a real MCP resource for synthetic demo accelerator context and produce a receipted response. Real BFN data, when used outside the synthetic demo, must load from backend stores only; source-controlled code may include schemas and synthetic fixtures, but no actual tenant/member/community data.

### PR 8: Proposal-Only MCP Actions

Add live proposal tools for source submission, deliverable requests, and questionnaire dispatch. Each request must create a runtime proposal with returned output, lineage, capability scope, receipt, and policy decision before execution. The PR is not done until a returned tool output can become a proposal reviewed from the Production Console.

### PR 9: Tenant Data Source-Control Guard

Add a static guard that fails CI when real tenant/member/community data appears in source-controlled code, fixtures, mocks, or seed files. Allow only schemas, archetype definitions, synthetic demo records, and backend-loaded data references.

### PR 10: Deliverable Lifecycle

Persist deliverables, versions, reviews, and emission receipts.

### PR 11: BFN Founder/Member Output Pipeline

Implement member profile, sponsor/investor packet, intro packet, review, and delivery for the first archetype.

### PR 12: Questionnaire Portal Emitter For Missing Data

Emit a branded questionnaire portal from object state and feed submissions back as source events.

### PR 13: AI Tool Adapter Layer

Wrap external AI tools as typed, policy-bound primitive workers.

### PR 14: Replay And Operator Recovery

Add replay, re-run, escalation, and supersede controls for managed objects and deliverables.

### PR 15: Operator Metrics

Add capacity, throughput, margin, blocked-state, and bespoke-risk metrics.

### PR 16: Synthetic Demo Accelerator Temporal/MCP E2E Proof

Add the backend seed script for `tenant_demo_accelerator`, generate exactly 20 synthetic founders, run Temporal managed-object workflows against the seeded objects, prove MCP reads the seeded member/cohort/community hierarchy, run a scoped tool session, route returned output into a proposal/run/deliverable request, and show status/receipts in Tenant Operations Console. This is the final required PR for this mechanism step.

### Post-Acceptance Probe: Second Archetype

Implement the second archetype with strict reuse targets only after the synthetic demo accelerator acceptance gate passes.

## Final Acceptance Gate: Synthetic Demo Accelerator Tenant

This mechanism is not accepted until a seeded synthetic accelerator tenant proves the runtime end to end.

The final demo tenant must be:

```text
tenant_id = tenant_demo_accelerator
tenant_name = Demo Accelerator Synthetic Tenant
founder_count = exactly 20
archetype_id = bfn_founder_member_object
data_source = backend seed path only
```

The demo tenant must contain:

```text
one synthetic accelerator tenant
at least two synthetic cohorts/groups
exactly 20 fake founder/member objects
questionnaire/source refs for each founder
varied missing-field and freshness states
at least one founder ready for enrichment
at least one founder blocked on missing context
no real BFN names, emails, companies, notes, URLs, source excerpts, or deliverable text
```

Exactly 20 means tests assert:

```text
count === 20
```

Not:

```text
count >= 20
sample founders exist
UI shows a page with 20 rows
pagination total looks like 20
```

The final acceptance proof must show:

1. Backend seed creates `tenant_demo_accelerator`, cohorts/groups, and exactly 20 fake founders.
2. Managed-object registry loads `bfn_founder_member_object` without tenant-specific runtime code.
3. Temporal worker builds, starts, polls the managed-object task queue, and completes at least one founder/member lifecycle workflow.
4. Temporal writes durable run, activity, state-transition, lineage, and receipt records.
5. MCP resources connect to backend-loaded seeded data and return member, cohort, and community context for the synthetic tenant.
6. MCP calls are capability-scoped and receipted.
7. Returned tool output becomes a proposal, run, or deliverable request through runtime policy, not direct mutation.
8. Tenant Operations Console reads live status from backend/runtime records only.
9. Production Console remains the only place where operator approval, replay, and production object controls appear.
10. Static guards prove no real tenant data and no frontend hardcoded demo data exist in source-controlled application code.

The detailed test plan lives in:

```text
docs/COARRAY_MANAGED_OBJECT_RUNTIME_SYNTHETIC_DEMO_TEST_PLAN.md
```

The proof fails if:

```text
founder count is 19, 21, at least 20, or UI-only 20
founders are imported from frontend constants
MCP passes with caller-supplied JSON instead of backend-loaded resources
Temporal is bypassed by a direct-execution fallback
connection state is displayed without live credential, health check, or callback path
MCP reads succeed without capability grants
MCP calls lack receipts
Tenant Operations Console exposes Production Console controls
```

## What This Changes From The Previous Plan

The external-data-plane plan made the backend low-custody and integration-safe.

This plan makes it operationally valuable.

The previous plan asks:

```text
Can CoArray touch customer data safely without becoming the system of record?
```

This plan asks:

```text
Can CoArray run a managed object through a repeatable production line and emit valuable outputs?
```

Both are needed, but the second is the actual company mechanism.

## Do Not Build

Do not build:

- tenant object/runtime dashboard,
- tenant object editor,
- tenant primitive launcher,
- no-code archetype builder,
- public runtime API,
- multi-tenant admin UI for customers,
- billing UI,
- generic connector marketplace,
- generic agent builder.

Every item in this deny-list turns the runtime into product surface. The runtime should remain the operating system of the firm.

Do build the Tenant Operations Console. It is not a violation of this list because it does not expose object production controls; it exposes live AI/tool integrations, member/cohort/community hierarchy, source status, deliverable status, run status, inbound address, brand inputs, tool sessions, and MCP/runtime execution.

## Definition Of A Successful Mechanism

The mechanism works when:

```text
one operator can run many objects
objects teach operators what to do next
questionnaires create and advance objects through typed source events
AI tools are controlled by state and policy
actual tenant/member/community data lives in backend stores, not code
static guard blocks real tenant data in source-controlled fixtures, mocks, seeds, and constants
tenant operations exposes member, cohort, and community context through live scoped MCP resources
tenant operations runs real tool sessions and records returned outputs
returned tool outputs become runtime proposals, runs, deliverables, questionnaires, or writebacks
Production Console can approve or reject any production effect
Tenant Operations Console shows live session state, output, run status, deliverable status, and receipts
portals collect only questionnaire-defined missing data
deliverables are emitted with review and receipts
new tenants do not create new runtime code
new archetypes mostly reuse the same engine
```

The end-to-end proof is:

```text
synthetic demo accelerator member context exists
-> context is loaded from backend, not hardcoded code or fixtures
-> demo accelerator internal user connects ChatGPT, Claude, or Manus
-> tool session reads scoped MCP context
-> tool returns output
-> output becomes a receipted proposal or run
-> CoArray operator approves from Production Console if required
-> deliverable/questionnaire/writeback is emitted
-> Tenant Operations Console shows final status and receipts
```

That is the next step after the external data-plane plan.
