# Synthetic Demo Accelerator Managed Object Runtime Test Plan

## Purpose

This test plan proves the managed-object runtime end to end using a synthetic accelerator tenant:

```text
tenant_demo_accelerator
```

The proof is not a UI demo. It is a backend/runtime/MCP/UI integration test with exactly 20 fake founders.

The end state is:

```text
seed synthetic tenant
-> create exactly 20 fake founders in backend storage
-> create managed objects from seeded source/questionnaire data
-> Temporal builds and runs the managed-object runtime
-> MCP reads the seeded member/cohort/community hierarchy
-> live tool session returns output
-> output becomes a receipted proposal, run, or deliverable request
-> Production Console owns approval/replay
-> Tenant Operations Console shows live status and receipts
```

## Negation Actor Standard

Read this plan as if a Stripe-caliber Head of UI/Product is trying to reject it.

The rejection standard:

```text
green connection pills are not proof
screenshots are not proof
frontend constants are not proof
mock founders in a component are not proof
MCP responses from caller-supplied JSON are not proof
Temporal workflow IDs without a running worker are not proof
fallback direct execution is not proof
```

The implementation only passes when the UI reads backend/runtime records that were produced by the seed, Temporal, MCP, tool-session, and receipt systems.

## Assumptions Under Test

### Assumption 1: 20 Founders Is Enough

The 20 founders are enough only if they exercise hierarchy and state variation.

The seed must include:

```text
2 cohorts/groups with 10 founders each
multiple sectors
multiple stages
some complete profiles
some missing context
some stale profiles
some ready-for-enrichment profiles
some deliverable-ready profiles after runtime execution
```

If all 20 founders are homogeneous rows, the test does not prove the system.

### Assumption 2: Synthetic Data Can Prove Production Behavior

Synthetic data is acceptable only when loaded through backend seed paths and then consumed through the same APIs, Temporal workflows, MCP resources, and UI queries used by real tenants.

Synthetic data is not acceptable when imported directly by:

```text
frontend components
route handlers
MCP handlers
Temporal activities
test-only runtime branches
source-controlled JSON snapshots
```

### Assumption 3: MCP Can Be Tested Without A Real Human In ChatGPT/Claude/Manus

CI may use a provider test adapter, but the MCP server, connection record, capability grant, tool-session lifecycle, returned output, and receipt path must be real.

The test adapter cannot bypass:

```text
MCP resource lookup
capability checks
tenant scoping
tool-session records
runtime proposal creation
receipt writes
```

### Assumption 4: Temporal Is Proven By Running The Runtime

Temporal is not proven by validating workflow name strings or constructing a fake workflow ID.

Temporal is proven when:

```text
worker compiles
worker starts
workflow is registered
workflow starts against seeded backend object state
activities reload authoritative backend state
workflow advances state through allowed transitions
workflow writes run/activity/state/receipt records
Temporal unavailable means the test fails instead of falling back to direct execution
```

### Assumption 5: Tenant Operations Console Is Live

Tenant Operations Console passes only if it renders backend/runtime state:

```text
seeded founder count
member/cohort/community hierarchy
live connection health
active tool sessions
returned tool outputs
runtime proposals/runs
deliverable status
receipt trail
```

It fails if the UI contains hardcoded demo founders, inferred success state, or placeholder sessions.

## Non-Negotiables

```text
exactly one synthetic demo accelerator tenant
exactly 20 fake founders
no real tenant data in code, fixtures, mocks, route handlers, UI constants, or seed snapshots
no fake UI states standing in for backend records
no fallback path when Temporal is unavailable
no caller-supplied MCP context packets
no direct state mutation outside runtime policy and Temporal activities
no MCP calls without capability grants
no MCP calls without receipts
no Tenant Operations Console access to Production Console controls
```

## Seed Contract

The seed script should be an explicit backend task, for example:

```text
npm run accelerator:seed:demo-founders -- --tenant tenant_demo_accelerator --count 20
```

The command name can follow repo conventions, but there must be one obvious seed entrypoint.

The seed must create:

```text
one tenant: tenant_demo_accelerator
tenant name: Demo Accelerator Synthetic Tenant
at least two cohorts/groups
exactly 20 founder/member records
questionnaire/source refs for each founder
at least one document/source ref per founder
managed-object records for all 20 founders
member context packets
cohort context packets
community snapshot packet
demo connection records for ChatGPT, Claude, and Manus test adapters
```

The seed must vary:

```text
sector
stage
asks
offers
goals
missing fields
freshness state
profile completeness
allowed actions
```

The seed must use visibly synthetic values:

```text
demo_founder_001
Demo Founder 001
Demo Venture 001
founder_demo_001@example.invalid
Demo Cohort A
Demo Cohort B
synthetic source ref
synthetic questionnaire response
synthetic deliverable text
```

The seed must not use:

```text
real names
real emails
real companies
real domains
LinkedIn URLs
investor names
sponsor names
tenant notes
real source excerpts
real deliverable text
```

Acceptance query:

```sql
select count(*)
from managed_objects
where tenant_id = 'tenant_demo_accelerator'
  and archetype_id = 'bfn_founder_member_object';
```

Expected result:

```text
20
```

No `>= 20`. No approximate UI count. No paginated count.

## Temporal Proof

Required test group:

```text
tests/integration/accelerator-demo-temporal-runtime.test.ts
```

Required assertions:

```text
worker bundle compiles
worker starts against local Temporal dev server or Temporal test environment
managed-object workflow is registered
all 20 seeded founder objects can be claimed by runtime orchestration
at least one workflow advances from intake_partial to awaiting_review or ready_to_emit
at least one workflow remains blocked on missing context
activities reload backend state instead of using in-memory seed objects
state transitions respect allowed actions
run records are durable
activity records are durable
state-transition records are durable
lineage records are durable
receipt records are durable
Temporal unavailable fails the test
direct execution fallback is not allowed
```

Minimum end-to-end Temporal path:

```text
load seeded founder object
-> derive missing fields
-> dispatch or consume questionnaire/source state
-> run enrichment primitive through Temporal activity
-> write primitive output record
-> advance object state
-> create review/proposal record
-> write receipt
```

## MCP Proof

Required test group:

```text
tests/integration/accelerator-demo-mcp-resources.test.ts
```

Required MCP calls:

```text
coarray.search_members
coarray.get_member_context
coarray.compare_members
coarray.get_cohort_context
coarray.get_community_snapshot
```

Required assertions:

```text
coarray.search_members returns exactly 20 seeded synthetic founders within tenant scope
coarray.get_member_context returns one founder context packet with source refs, freshness, missing fields, and allowed actions
coarray.get_cohort_context returns only members in that synthetic tenant/cohort
coarray.get_community_snapshot aggregates exactly 20 fake founders
coarray.compare_members operates only within tenant scope
cross-tenant reads fail closed
every MCP call requires a capability grant
every MCP call writes an audit receipt
MCP response data comes from backend-loaded records
MCP handler does not accept caller-supplied context as authoritative data
```

Receipt assertions:

```text
receipt_id exists
tenant_id = tenant_demo_accelerator
tool_id exists
capability_scope exists
resource_accessed exists
input_hash exists
output_hash exists
source_refs_used exists
runtime_decision exists
created_at exists
```

## Tool Session Proof

Required test group:

```text
tests/integration/accelerator-demo-tool-session.test.ts
```

The test may use a provider test adapter for ChatGPT, Claude, or Manus, but it must use the real CoArray integration path:

```text
connection record
capability grant
MCP resource call
tool-session record
returned output
runtime proposal/run attachment
receipt
```

Required assertions:

```text
tool session starts with selected member/cohort/community context
tool session reads MCP resource through capability-scoped call
tool returns synthetic output
returned output is attached to a source, run, deliverable request, or proposal
runtime validates policy before production effect
operator approval is required where policy says so
tool session status is visible to Tenant Operations Console query
returned output status is visible to Tenant Operations Console query
```

## Tenant Operations Console Proof

Required test group:

```text
tests/e2e/tenant-operations-demo-accelerator.spec.ts
```

Required assertions:

```text
Tenant Operations Console reads seeded founder count from backend
Members view shows exactly 20 synthetic founders
Cohorts/groups view shows the synthetic cohorts
Community view shows aggregate snapshot from backend/MCP context
Connections view shows live health from connection records
Tool sessions view shows real tool-session records
MCP view shows resources, capability grants, and receipts
returned tool output appears after backend/tool-session write
run/proposal/deliverable status appears from runtime records
Production Console controls are not rendered
```

The UI proof must fail if backend seed, Temporal, MCP, or tool-session records are missing.

## End-To-End Proof

Required test group:

```text
tests/e2e/accelerator-demo-temporal-mcp-runtime.spec.ts
```

One test must prove:

```text
seed synthetic tenant
-> create/load exactly 20 founder objects
-> start Temporal managed-object workflow
-> workflow advances one founder to review/proposal-ready state
-> MCP reads seeded tenant/member/cohort/community context
-> scoped tool output returns into runtime
-> runtime creates proposal, run, or deliverable request
-> operator approval gate is required where policy says so
-> Tenant Operations Console reads status and receipts
-> Production Console owns approval/replay controls
```

## Static Guard Proof

Required test group:

```text
tests/static/accelerator-no-tenant-data-in-code.test.ts
```

The static guard fails CI if source-controlled application code contains:

```text
real tenant names
real member/founder names
real emails
real companies
real domains
LinkedIn URLs
real questionnaire answers
real deliverable text
real source excerpts
real portal URLs
real inbound addresses
connection tokens
tenant notes
community intelligence
```

Allowed:

```text
schemas
contracts
archetype definitions
synthetic generator logic
synthetic .invalid emails
synthetic demo names
backend-loaded data references
```

## Strict Failure Criteria

The PR fails if any of these are true:

```text
UI shows founders from local constants
MCP passes with an in-memory context object instead of backend-loaded resources
Temporal tests only validate workflow ID shape but never run a worker
demo has 19 founders
demo has 21 founders
demo accepts count >= 20
demo uses paginated UI count as proof
seed data includes plausible real people, companies, domains, LinkedIn URLs, investor names, or tenant notes
route silently falls back to direct execution when Temporal is down
MCP reads succeed without capability grants
MCP calls lack receipts
Tenant Operations Console exposes object state machine controls, primitive internals, replay, or operator approval
Production Console state is inferred from UI-only state instead of runtime records
```

## Pitfalls To Avoid

Do not call this "BFN demo data" if it is synthetic. Use:

```text
synthetic demo accelerator data
tenant_demo_accelerator
```

Do not make fake founders cute or realistic. Use obviously fake IDs, `.invalid` emails, and deterministic labels.

Do not create demo-mode branches in production routes. The seed may be synthetic; the runtime path must be real.

Do not let MCP tests provide the answer as input. MCP must query the server-side tenant graph.

Do not accept screenshots as proof. The proof is database assertions, Temporal run history, MCP receipts, capability checks, tool-session records, and UI reading those records.
