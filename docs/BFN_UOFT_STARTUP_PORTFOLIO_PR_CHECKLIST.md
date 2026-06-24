# BFN UofT Startup Portfolio Strict PR Checklist

Status: Draft for execution / AI-runner ready  
Audience: Tech lead, senior reviewer, junior implementer, AI coding agent  
Last Updated: 2026-04-29

Related docs:
- [BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md](./BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md) — production bento layout quality bar for founder-facing portal surfaces
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — format and review standard reference
- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md) — template/version/instance contract
- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md) — packet/controller/renderer discipline reference
- [architecture/PACKET_DRIVEN_PORTAL_ARCHITECTURE.md](./architecture/PACKET_DRIVEN_PORTAL_ARCHITECTURE.md) — canonical packet/controller/shell north-star for all future portal refactors
- [architecture/BFN_FOUNDER_INTAKE_ENRICHMENT_LEGEND.md](./architecture/BFN_FOUNDER_INTAKE_ENRICHMENT_LEGEND.md) — direct-map versus AI-enriched legend for founder intake, packet rebuild, and widget sourcing
- [CLIENT_PORTAL_WIDGET_SYSTEM.md](./CLIENT_PORTAL_WIDGET_SYSTEM.md) — widget contract framing
- [FLEET_BLUEPRINT_MODEL.md](./FLEET_BLUEPRINT_MODEL.md) — fleet and template layering reference
- [ARTEFACT_ARCHITECTURE.md](./ARTEFACT_ARCHITECTURE.md) — legacy community / artefact framing that still informs the startup surface

## Purpose

This document turns the BFN UofT incubator requirement into a strict merge sequence.

The target is not:

- "just create another tenant"
- "clone hospitality and rename strings"
- "route startup portfolios through the old `communities` model"
- "make BFN a special case inside hospitality files"

The target is:

- a real `accelerator` vertical under the existing multi-tenant platform
- a real startup-portfolio public surface with its own renderer, styling, and widget family
- the same platform boundary kept explicit:
  - `tenant -> template -> fleet -> portal`
- a startup portfolio runtime that still respects shared engine rules:
  - tenant-scoped auth
  - template lineage
  - fleet grouping
  - portal instance ownership
  - packet/projection discipline

Every PR below has:

- one architectural goal
- one layer unblocked
- one allowed file set
- one banned file set
- explicit acceptance gates
- explicit reject conditions
- explicit test requirements

If a PR needs to touch files outside its allowed set, update this checklist first and get senior sign-off before implementation continues.

## Product Target

The first BFN/UofT launch should behave like this:

1. A platform admin provisions a tenant with vertical `accelerator`.
2. The tenant has branded startup-portfolio templates, not hospitality templates.
3. Fleets group startup portfolios by cohort/program/audience, not hospitality deal-flow semantics.
4. Every startup portfolio portal is created from a published template version.
5. Public rendering uses a startup-specific canvas and widget set.
6. Founder/startup/pitch/traction/document data flows through a canonical accelerator packet and projection path.
7. Hospitality continues to work unchanged.

## Visual Reference

The first BFN/UofT founder portfolio should visually anchor to this white-label member-profile reference, not to the current hospitality canvas and not to a generic startup landing page.

![BFN member profile white-label reference](./assets/bfn-member-profile-reference.png)

Non-negotiable visual cues from the reference:

- white-label shell with institutional branding, clean white surfaces, and navy primary accents
- a member-profile masthead with:
  - branded top ribbon
  - large founder identity block
  - status badge
  - social/action controls
  - horizontal KPI strip
- two-column content cards directly under the masthead
- a dedicated founder snapshot card
- a dedicated venture card
- a dedicated program-goals card with visible progress treatment
- an `Open to` collaboration strip for networking intent
- a bottom contact band with compact, scannable networking channels

White-label rule:

- shared accelerator contracts stay reusable, but the `accelerator` renderer must be capable of matching tenant-specific white-label design references at near-component parity when a launch tenant provides one
- BFN launch work should treat the reference above as the default acceptance target for the first founder-profile surface

Widget/render-module rule:

- every BFN founder-profile widget must stay tied to the selected fleet stage through shared packet fields, controller guards, and configured listeners
- no networking card, KPI strip, venture card, goals card, or contact band should carry hidden renderer-local lifecycle logic
- renderer modules may be BFN-branded, but lifecycle truth must still come from:
  - fleet configure stage rules
  - packet-backed stage data
  - controller evaluation
  - listener-fed runtime updates

## System Target

For this initiative, the layered contract is:

```mermaid
flowchart LR
  T["Tenant<br/>domain • branding • members • vertical"] --> TMP["Template<br/>startup portfolio contract • widget family • theme baseline"]
  T --> F["Fleet<br/>cohort / program grouping • audience-level defaults"]
  TMP --> P["Portal<br/>single startup/company instance"]
  F --> P

  subgraph runtime["Runtime"]
    direction LR
    S["Sources<br/>intake • founder updates • uploads • operator edits"]
    PK["Accelerator packet<br/>founder • startup • pitch • traction • docs"]
    PR["Projection<br/>public startup portfolio state"]
    R["Renderer<br/>accelerator canvas"]
    S --> PK --> PR --> R
  end

  P --> S
  TMP -. template lineage .-> PR
  F -. fleet context .-> PR
```

Interpretation:

- `tenant` owns domain, branding, members, and vertical identity
- `template` defines the startup-portfolio contract
- `fleet` groups and filters portals for BFN program operations
- `portal` is one company/startup portfolio instance
- public rendering remains instance-driven, not template-driven
- the initial runtime may continue to use `engagements.portal_state` as the projected public state until generic instance projection is ready

## Current Baseline

As of 2026-04-29, the codebase already contains some of the right groundwork:

- tenant provisioning already exists through [src/components/admin/TenantProvisioningConsole.tsx](../src/components/admin/TenantProvisioningConsole.tsx) and [src/lib/tenant/provision.ts](../src/lib/tenant/provision.ts)
- tenant-scoped portal creation already exists in [src/app/api/tenant/portals/route.ts](../src/app/api/tenant/portals/route.ts) and [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts)
- reusable template tables already exist in:
  - [supabase/migrations/055_portal_templates.sql](../supabase/migrations/055_portal_templates.sql)
  - [supabase/migrations/069_portal_template_versions.sql](../supabase/migrations/069_portal_template_versions.sql)
- future-facing portal-instance tables already exist in [supabase/migrations/072_portal_instances.sql](../supabase/migrations/072_portal_instances.sql)
- the multi-tenant domain layer already exists in [supabase/migrations/043_multi_tenant_portal_foundation.sql](../supabase/migrations/043_multi_tenant_portal_foundation.sql)
- startup/incubator surface ideas already exist in:
  - [src/components/community/CommunityCreateWizard.tsx](../src/components/community/CommunityCreateWizard.tsx)
  - [src/components/community/sections/templates.ts](../src/components/community/sections/templates.ts)
  - [src/components/community/sections/PageComposer.tsx](../src/components/community/sections/PageComposer.tsx)

But the current baseline is still materially short of the target:

- tenant provisioning only validates `generic | hospitality | immigration` in [src/app/api/admin/tenants/route.ts](../src/app/api/admin/tenants/route.ts)
- portal creation is still template-blind in [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts)
- the public portal route still branches into a hospitality-specific data shape in [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- the dashboard preview route is still hospitality-template-aware in [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- the existing hospitality template model is still hard-coded around `corporate | owner | immigration` in [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- community startup surfaces are useful references, but they are not tenant-scoped runtime truth

This checklist closes that gap without turning BFN into another hospitality branch.

## Imported Groundwork

These items are already present and should be treated as hard floor assumptions:

### Data Floor

- `043` — tenant/domain/member/fleet foundation
- `055` — `portal_templates`
- `069` — `portal_template_versions`
- `072` — `portal_instances` and `portal_instance_versions`

### Runtime Floor

- tenant-resolution middleware in [src/middleware.ts](../src/middleware.ts)
- tenant page/request auth in [src/lib/tenant/auth.ts](../src/lib/tenant/auth.ts)
- hostname and slug resolution in [src/lib/tenant/resolve.ts](../src/lib/tenant/resolve.ts)

### Explicit Non-Floor

These exist, but must not be treated as the BFN runtime foundation:

- `communities` tables and stub data
- `CommunityCreateWizard` state model
- hospitality render contracts
- hospitality template slug enums

They can donate render ideas and block definitions, but they do not own BFN runtime truth.

## Global Rules

These apply to every PR:

1. BFN/UofT launches as a `tenant`, not as a `community`.
2. `tenant -> template -> fleet -> portal` stays explicit; no PR may collapse that to `tenant -> portal`.
3. Community-side startup code may be reused as presentation/building blocks, but not as runtime source of truth.
4. Hospitality files stay hospitality files until a PR in this checklist explicitly authorizes a shared boundary.
5. No PR may route accelerator portfolios through `CorporateBlockTree`, `HospitalityPortalCanvas`, or `hospitalityTemplate`-named contracts.
6. No PR may branch on `tenant.slug === "bfn..."` or any other tenant-specific identifier to decide runtime behavior.
7. Accelerator visual differences must live in an accelerator renderer/catalog, not as conditionals sprinkled through hospitality JSX.
8. Fleet semantics for accelerator mean cohort/program/audience grouping, not hospitality sales/delivery lifecycle buckets.
9. If a field is startup-specific, it belongs in accelerator packet/projection contracts, not in hospitality type extensions.
10. No founder-visible value may exist only in local component state.
11. If the runtime still uses `engagements.portal_state`, that state must carry generic vertical keys, not hospitality-only top-level keys.
12. No PR may migrate BFN truth into `communities`, `members`, or artefact stub stores as a shortcut.
13. BFN branding may be seeded for launch, but shared contracts must be reusable for any future accelerator tenant.

## Review Contract

Every PR description must include:

1. `Goal`
2. `Layer unblocked`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Live source of truth used`
6. `How tenant -> template -> fleet -> portal stayed explicit`
7. `What got more generic without widening hospitality responsibility`
8. `What was explicitly deferred to avoid tenant-specific spaghetti`
9. `Execution result: ready | blocked | rejected`
10. `Tests actually run`

If that section is missing, the PR is incomplete.

## AI Execution Harness

Every `BFN*` section below is intended to be executable by an implementation agent, not just readable by a human.

The agent must execute exactly one PR from this checklist at a time and drive that PR through explicit check loops before declaring it ready.

```mermaid
flowchart TD
  PICK["Pick next eligible PR"] --> PRE["Loop 0<br/>dependency + workspace preflight"]
  PRE -->|pass| BUILD["Loop 1<br/>scoped implementation"]
  PRE -->|fail| STOP["Stop as blocked"]
  BUILD --> BOUNDARY["Loop 2<br/>boundary verification"]
  BOUNDARY -->|fail| BUILD
  BOUNDARY -->|pass| TEST["Loop 3<br/>tests + review gate"]
  TEST -->|fail| BUILD
  TEST -->|pass| READY["Mark ready for review"]
  READY --> POST["Loop 4<br/>post-merge reset"]
  POST --> PICK
```

### Runner Rules

1. Pick the earliest unmerged PR whose prerequisites are satisfied by the dependency graph in this document.
2. Treat the selected PR section as the only writable scope for the current execution pass.
3. Re-read `Global Rules`, `Review Contract`, and the selected `BFN*` section before editing any file.
4. Do not skip forward to a later PR because it feels easier; move forward only when the current PR ends in `ready`, `blocked`, or `rejected`.
5. If the selected PR reveals missing prerequisite contract work, stop and mark it `blocked`; do not silently absorb extra scope from a later PR.

### Loop 0: Dependency And Workspace Preflight

Repeat until all checks pass or a blocker is declared.

1. Confirm all upstream PRs for the selected item are already merged or present in the working tree.
2. Read the selected PR's `Goal`, `Allowed Existing Files`, `Allowed New Files`, `Banned Files`, `Acceptance Criteria`, `Reject If`, and `Required Tests`.
3. Inspect the current workspace diff and identify unrelated dirty files that must be preserved.
4. Build the candidate edit set and confirm it stays inside the selected PR's allowed file set.
5. Build the candidate read set of source-of-truth files and read them before making changes.
6. Write down the exact test commands and verification steps that will be used for the PR.
7. If any required change falls outside the allowed file set, stop and update this checklist before continuing implementation.
8. If prerequisite code or migrations are missing, mark the PR `blocked by dependency`.

### Loop 1: Scoped Implementation

Repeat in small batches until the selected PR goal is complete.

1. Make the smallest coherent code change that advances the selected PR toward its acceptance criteria.
2. After each batch, inspect the local diff for only the touched files and confirm the PR is still within scope.
3. Re-run the fastest relevant checks after each batch instead of waiting until the end.
4. If a batch introduces hospitality coupling, tenant-specific runtime branching, or source-of-truth drift, fix that immediately before proceeding.
5. Keep lightweight notes for the final PR description using the `Review Contract` fields.
6. If the selected PR uncovers a necessary but out-of-scope contract change, either narrow the implementation back into scope or stop and mark the PR `blocked`.

### Loop 2: Boundary Verification

Run this loop before a PR is allowed to enter final test/review.

1. Verify `git diff --name-only` stays within the PR's allowed file set.
2. Search the touched runtime files for tenant-specific branching such as direct checks on tenant slug, hostname, or BFN-specific identifiers.
3. Search the touched runtime files for accidental reuse of hospitality-only contracts such as `hospitalityTemplate`, `CorporateBlockTree`, or `HospitalityPortalCanvas`.
4. Verify the selected diff still leaves `tenant -> template -> fleet -> portal` explicit in the contracts touched by the PR.
5. Verify no founder-visible value added in the PR exists only in local component state.
6. Verify any reuse from the legacy community subsystem is presentation reuse only and not runtime truth.
7. If any boundary check fails, return to `Loop 1`.

### Loop 3: Required Test And Review Gate

Repeat until all gates pass or the PR is declared blocked.

1. Run every command listed in the PR's `Required Tests`.
2. Re-read the PR's `Acceptance Criteria` and verify each line is satisfied by the final diff.
3. Re-read the PR's `Reject If` section and verify none of those conditions are present.
4. Inspect the final diff line by line and confirm there are no edits in banned files.
5. Prepare the PR description using every field from `Review Contract`, including `Execution result` and `Tests actually run`.
6. If tests fail, return to `Loop 1`.
7. If tests cannot be run because of environment limits, mark the PR `blocked` unless a senior reviewer explicitly waives the gate.

### Loop 4: Post-Merge Reset

Run after a PR is merged or accepted so the next PR starts cleanly.

1. Refresh the branch/worktree state and confirm the merged PR is now part of the baseline.
2. Re-open this checklist and identify the next eligible PR from the dependency graph.
3. Carry forward only durable facts, not temporary implementation assumptions from the prior PR.
4. If the prior PR widened or narrowed scope in a reviewer-approved way, update this checklist before starting the next PR.

### Required PR Result Block

Every AI-executed PR should end with a compact result block in this shape:

```text
PR: BFNx
Status: ready | blocked | rejected
Dependencies verified:
Files touched:
Tests run:
Acceptance criteria checked:
Reject conditions checked:
Deferrals / blockers:
Next PR unlocked:
```

The agent may not claim a PR is complete without filling this block.

## Critical Path Graph

```mermaid
flowchart TB
  subgraph floor["Imported groundwork already landed"]
    direction LR
    T043["043<br/>Tenant foundation"]
    T055["055<br/>Portal templates"]
    T069["069<br/>Template versions"]
    T072["072<br/>Portal instances groundwork"]
    T043 --> T055 --> T069 --> T072
  end

  subgraph contract["Contract and provisioning"]
    direction LR
    BFN1["BFN1<br/>Vertical contract"]
    BFN2["BFN2<br/>Accelerator provisioning"]
    BFN3["BFN3<br/>Template lineage on engagements"]
    BFN1 --> BFN2 --> BFN3
  end

  subgraph template["Template and surface foundation"]
    direction LR
    BFN4["BFN4<br/>Accelerator template schema"]
    BFN5["BFN5<br/>Startup surface extraction"]
    BFN4 --> BFN5
  end

  subgraph runtime["Accelerator runtime"]
    direction LR
    BFN6["BFN6<br/>Packet + projection"]
    BFN7["BFN7<br/>Public renderer cutover"]
    BFN8["BFN8<br/>Preview support"]
    BFN9["BFN9<br/>Template authoring API"]
    BFN10["BFN10<br/>Intake + founder updates"]
    BFN6 --> BFN7 --> BFN8
    BFN4 --> BFN9 --> BFN10
  end

  subgraph ops["Operations and launch"]
    direction LR
    BFN11["BFN11<br/>Fleet workspace"]
    BFN12["BFN12<br/>Launch readiness"]
    BFN11 --> BFN12
  end

  T069 --> BFN3
  T072 -. optional future projection authority .-> BFN6
  BFN3 --> BFN4
  BFN3 --> BFN6
  BFN5 --> BFN6
  BFN8 --> BFN11
  BFN10 --> BFN12
  BFN8 --> BFN12
```

Interpretation:

- `BFN1-BFN3` lock the platform contract so accelerator work does not become a tenant-specific hack
- `BFN4-BFN5` define the accelerator template and startup portfolio surface vocabulary
- `BFN6-BFN10` make the public runtime, preview, authoring, and input paths real
- `BFN11-BFN12` finish the operator and launch path for the actual BFN tenant

## PR Flow Diagram

This is the same checklist shown as a workstream-level merge flow.

Read it as:

- left to right = likely merge order
- stacked lanes = separate streams that can move in parallel once their blockers land
- converging arrows = true merge gates, not just "nice to have first"

```mermaid
flowchart LR
  subgraph foundation["Foundation"]
    direction LR
    B1["BFN1<br/>Vertical contract"] --> B2["BFN2<br/>Accelerator provisioning"]
    B2 --> B3["BFN3<br/>Template lineage on engagements"]
  end

  subgraph templates["Template stream"]
    direction LR
    B4["BFN4<br/>Accelerator template schema"] --> B9["BFN9<br/>Template authoring API"]
  end

  subgraph surfaces["Surface stream"]
    direction LR
    B5["BFN5<br/>Startup surface extraction"] --> B6["BFN6<br/>Packet + projection"]
    B6 --> B7["BFN7<br/>Public renderer cutover"]
    B7 --> B8["BFN8<br/>Preview support"]
  end

  subgraph inputs["Input stream"]
    direction LR
    B10["BFN10<br/>Intake + founder updates"]
  end

  subgraph ops["Operator and launch stream"]
    direction LR
    B11["BFN11<br/>Fleet workspace"] --> B12["BFN12<br/>Launch readiness"]
  end

  B3 --> B4
  B3 --> B6
  B4 --> B10
  B9 --> B10
  B8 --> B11
  B10 --> B11
  B8 --> B12
  B10 --> B12
```

### Practical Execution Order

If the team wants the shortest safe path, the recommended sequence is:

1. `BFN1 -> BFN2 -> BFN3`
2. `BFN4` and `BFN5` in parallel
3. `BFN6 -> BFN7 -> BFN8`
4. `BFN9 -> BFN10`
5. `BFN11 -> BFN12`

### Parallelism Rules

- `BFN4` and `BFN5` can run in parallel after `BFN3`.
- `BFN6` should wait for `BFN5`, because the packet/projection shape should target the extracted accelerator surface kit.
- `BFN9` can start after `BFN4`; it does not need to wait for the public renderer.
- `BFN11` should wait for both `BFN8` and `BFN10`, because operator views need both preview/runtime confidence and real input paths.

## Success Bar

This checklist is complete only when all of the following are true:

1. An admin can provision an `accelerator` tenant through the existing admin flow.
2. The accelerator tenant carries explicit vertical metadata and does not piggyback on `generic`.
3. Every BFN startup portfolio portal is created from a published template version.
4. `engagements` explicitly record template lineage for accelerator portals.
5. The public portal route can render accelerator portfolios without hospitality-specific branching.
6. Accelerator widget blocks and styling live in their own renderer/library.
7. Startup founder, company, pitch, traction, team, and document data flow through a real packet/projection path.
8. Fleet grouping is meaningful for BFN operations and does not reuse hospitality audience semantics.
9. The dashboard preview route can preview accelerator portals without hospitality stage assumptions.
10. Hospitality behavior is unchanged.
11. No founder-visible BFN surface depends on `communities` tables or stub artefact state.
12. The actual BFN/UofT tenant can be smoke-tested end to end:
    - provision tenant
    - publish template
    - create portal from template
    - preview in dashboard
    - open public startup portfolio

---

## BFN1: Introduce The Accelerator Vertical Contract

### Goal

Create one explicit accelerator vertical contract before any renderer or template work begins.

This PR locks:

- `PortalVertical = 'hospitality' | 'accelerator'`
- accelerator fleet semantics
- persisted vertical resolution rules
- the rule that BFN is a tenant-level vertical, not a tenant-specific exception

### Layer Unblocked

`tenant identity -> vertical contract`

### Allowed Existing Files

- [src/app/api/admin/tenants/route.ts](../src/app/api/admin/tenants/route.ts)
- [src/lib/tenant/provision.ts](../src/lib/tenant/provision.ts)

### Allowed New Files

- `src/lib/portal-vertical/types.ts`
- `src/lib/portal-vertical/resolver.ts`
- `src/lib/accelerator/contracts.ts`
- `docs/BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/components/community/sections/PageComposer.tsx](../src/components/community/sections/PageComposer.tsx)

### Deliverables

- one `PortalVertical` type
- one vertical resolver that can read:
  - tenant metadata
  - template metadata
  - portal snapshot metadata
- one accelerator vertical contract document in code
- explicit written rule: accelerator portals are not rendered via hospitality contracts

### Acceptance Criteria

- `accelerator` becomes a first-class validated vertical value
- no BFN behavior depends on tenant slug heuristics
- the resolver can answer vertical identity without reading hospitality template slugs
- fleet semantics are written down as cohort/program grouping, not inherited hospitality buckets

### Reject If

- the PR introduces `bfn` as a runtime vertical instead of `accelerator`
- the PR introduces `string`-typed verticals
- the PR updates renderer files before the contract exists
- the PR treats community routes as the accelerator runtime

### Required Tests

- unit test for vertical validation
- unit test for resolver precedence:
  - explicit portal snapshot vertical
  - explicit template vertical
  - tenant metadata fallback
- unit test proving unknown verticals are rejected

---

## BFN2: Add Accelerator Tenant Provisioning And Seeded Fleet Foundation

### Goal

Extend the admin tenant provisioning path so accelerator tenants can be created intentionally and consistently.

This PR adds the reusable accelerator preset. It does **not** provision the actual BFN tenant yet.

### Layer Unblocked

`platform admin -> accelerator tenant`

### Allowed Existing Files

- [src/components/admin/TenantProvisioningConsole.tsx](../src/components/admin/TenantProvisioningConsole.tsx)
- [src/app/api/admin/tenants/route.ts](../src/app/api/admin/tenants/route.ts)
- [src/lib/tenant/provision.ts](../src/lib/tenant/provision.ts)

### Allowed New Files

- `supabase/migrations/104_accelerator_tenant_vertical_seed.sql`
- `tests/api/admin-tenants.accelerator.test.ts`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/components/community/CommunityCreateWizard.tsx](../src/components/community/CommunityCreateWizard.tsx)

### Deliverables

- `accelerator` added to the admin validation path
- `accelerator` option added to the provisioning UI
- reusable seeded fleet baseline for accelerator tenants:
  - `portfolio`
  - `alumni`
- reusable accelerator settings/metadata baseline
- no BFN-specific brand names, slugs, colors, or domains in shared seed code

### Acceptance Criteria

- provisioning an accelerator tenant writes `metadata.vertical = 'accelerator'`
- accelerator tenants receive accelerator fleet seeds, not hospitality or generic pipeline seeds
- `.coarray.com` subdomain creation behavior remains unchanged
- custom domain behavior remains unchanged

### Reject If

- the PR hardcodes `bfn`, `uoft`, or a specific cohort year into shared provisioning
- the PR leaves accelerator tenants on the generic default fleets
- the PR seeds hospitality templates for accelerator tenants

### Required Tests

- admin route test for accelerator tenant creation
- unit test for seeded fleet slugs
- regression test proving hospitality and immigration seeds are unchanged

---

## BFN3: Add Explicit Template Lineage To Portal Creation

### Goal

Make accelerator portals template-backed at creation time instead of template-blind `engagements`.

This PR is the first hard guard for the required boundary:

- `tenant -> template -> fleet -> portal`

### Layer Unblocked

`template selection -> portal instance identity`

### Allowed Existing Files

- [src/app/api/tenant/portals/route.ts](../src/app/api/tenant/portals/route.ts)
- [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts)

### Allowed New Files

- `supabase/migrations/105_engagement_template_lineage.sql`
- `src/lib/tenant/template-lineage.ts`
- `tests/api/tenant-portals.template-lineage.test.ts`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/lib/hospitality/repositories/portal-instance-repository.ts](../src/lib/hospitality/repositories/portal-instance-repository.ts)
- [src/components/community/sections/PageComposer.tsx](../src/components/community/sections/PageComposer.tsx)

### Deliverables

- `engagements.portal_template_id`
- `engagements.portal_template_version_id`
- portal-create request contract that can accept a template version
- tenant/fleet/template ownership validation
- clear failure when a portal is created without valid accelerator template lineage

### Acceptance Criteria

- accelerator portals cannot be created without a published template version
- template version tenant must match portal tenant
- fleet tenant must match portal tenant
- template lineage is stored on `engagements` even if public runtime still projects into `engagements.portal_state`

### Reject If

- the PR guesses template lineage from fleet slug
- the PR uses "first template for tenant" as an implicit fallback
- the PR writes lineage only to local UI state or emitted events
- the PR couples accelerator portal creation to hospitality lifecycle-record logic

### Required Tests

- API test for successful template-backed portal creation
- API test for mismatched tenant/template rejection
- API test for unpublished template version rejection
- unit test proving lineage fields are persisted on the created engagement

---

## BFN4: Define The Accelerator Template Schema And Repository Path

### Goal

Create a startup-portfolio template contract that uses the existing template/version tables without widening hospitality types.

The first launch template is:

- `startup_portfolio`

Future accelerator templates are explicitly deferred until this one is stable.

### Layer Unblocked

`template tables -> accelerator template contract`

### Allowed Existing Files

- [supabase/migrations/055_portal_templates.sql](../supabase/migrations/055_portal_templates.sql)
- [supabase/migrations/069_portal_template_versions.sql](../supabase/migrations/069_portal_template_versions.sql)

### Allowed New Files

- `supabase/migrations/106_seed_accelerator_portal_templates.sql`
- `src/lib/accelerator/templates.ts`
- `src/lib/accelerator/repositories/template-repository.ts`
- `src/lib/accelerator/repositories/template-repository.types.ts`
- `tests/unit/accelerator-template-repository.test.ts`

### Banned Files

- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/hospitality/repositories/template-repository.ts](../src/lib/hospitality/repositories/template-repository.ts)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Deliverables

- `startup_portfolio` template slug and contract
- accelerator template draft shape covering:
  - founder identity
  - startup overview
  - pitch narrative
  - traction metrics
  - team/advisors
  - documents/resources
  - styling/theme tokens
  - widget family metadata
- repository loaders that speak the existing `portal_templates` / `portal_template_versions` tables

### Acceptance Criteria

- accelerator templates are loaded from the same DB tables as hospitality templates
- startup-specific fields do not extend hospitality field enums
- a seeded accelerator tenant can load its default `startup_portfolio` template version cleanly

### Reject If

- the PR adds accelerator fields to `HospitalityTemplateDraft`
- the PR stores startup portfolio config in tenant settings instead of template rows
- the PR seeds multiple speculative accelerator templates for unconfirmed use cases

### Required Tests

- repository normalization tests
- version selection tests for active draft vs active published
- seed test for `startup_portfolio`

---

## BFN5: Extract Startup Portfolio Surfaces From Community Code Into A Reusable Accelerator Library

### Goal

Reuse the best startup/incubator surface ideas already in the repo without making the community subsystem the BFN runtime owner.

This PR extracts the presentation grammar, not the community data model.

### Layer Unblocked

`community presentation reference -> reusable accelerator surface kit`

### Allowed Existing Files

- [src/components/community/sections/templates.ts](../src/components/community/sections/templates.ts)
- [src/components/community/sections/types.ts](../src/components/community/sections/types.ts)
- [src/components/community/sections/PageComposer.tsx](../src/components/community/sections/PageComposer.tsx)
- [src/components/community/CommunityCreateWizard.tsx](../src/components/community/CommunityCreateWizard.tsx)

### Allowed New Files

- `src/components/accelerator/sections/*`
- `src/components/accelerator/renderers/*`
- `src/lib/accelerator/section-templates.ts`
- `tests/components/accelerator-sections.test.tsx`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts)

### Deliverables

- reusable accelerator section types
- reusable startup/pitch/traction/team/documents layout presets
- reusable page-composition primitives that do not depend on community state containers
- explicit extraction notes documenting what remained community-only

### Acceptance Criteria

- accelerator section rendering can be imported without importing community stub data, community dashboard code, or artefact guest context
- the extracted library can compose:
  - startup hero
  - overview/content bands
  - traction metric cards
  - team/gallery sections
  - document/resource shelves

### Reject If

- the PR imports `CommunityCreateWizard` into runtime paths
- the PR keeps accelerator surfaces dependent on community-only room IDs or dashboards
- the PR treats `communities` tables as the BFN storage model

### Required Tests

- render tests for extracted section presets
- unit tests for block-to-section mapping
- regression test proving extracted accelerator components can render with plain props only

---

## BFN6: Introduce The Accelerator Packet And Projection Contract

### Goal

Create the canonical accelerator packet and projection path for startup portfolio data.

For the first accelerator cut, the public runtime may still project into `engagements.portal_state`, but the shape must be generic and accelerator-owned.

### Layer Unblocked

`startup inputs -> packet -> projected public state`

### Allowed Existing Files

- [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts)
- [src/lib/workspace-portal.ts](../src/lib/workspace-portal.ts)

### Allowed New Files

- `src/lib/accelerator/packet/*`
- `src/lib/accelerator/projector/*`
- `src/lib/accelerator/projection/*`
- `tests/unit/accelerator-packet.test.ts`
- `tests/unit/accelerator-projection.test.ts`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)

### Deliverables

- accelerator packet group contract for:
  - founder
  - startup
  - pitch
  - traction
  - team
  - documents
  - fleet/cohort context
  - branding/theme
- projector that materializes a generic accelerator snapshot into portal state
- explicit top-level accelerator snapshot keys, for example:
  - `vertical`
  - `template`
  - `acceleratorDataPack`
  - `acceleratorPresentation`

### Acceptance Criteria

- accelerator snapshots do not use hospitality-only top-level keys like `hospitalityTemplate`
- accelerator projection is pure and deterministic
- startup portfolio rendering inputs can be read without parsing community wizard state or hospitality packets

### Reject If

- the PR stores raw community room arrays as the public runtime contract
- the PR introduces startup fields by adding optional properties to hospitality packet types
- the PR makes `portal_state` carry both hospitality and accelerator truth in the same top-level namespace

### Required Tests

- packet normalization tests
- projection snapshot tests
- unit test proving missing optional founder/team/document fields do not break projection

---

## BFN7: Cut The Public Portal Route Over To A Generic Vertical Switch And Add The Accelerator Canvas

### Goal

Teach the public portal route to render accelerator startup portfolios as a first-class vertical.

The route switch must become generic:

- hospitality -> hospitality canvas
- accelerator -> accelerator canvas

### Layer Unblocked

`projected state -> public renderer`

### Allowed Existing Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Allowed New Files

- `src/components/accelerator/StartupPortfolioCanvas.tsx`
- `src/components/accelerator/widgets/*`
- `src/components/accelerator/theme/*`
- `src/lib/portal-vertical/render-resolver.ts`
- `tests/app/portal-accelerator-render.test.tsx`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/CustomerPortalView.tsx](../src/components/dashboard/hospitality/CustomerPortalView.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/components/community/sections/PageComposer.tsx](../src/components/community/sections/PageComposer.tsx)

### Deliverables

- one route-level vertical switch
- accelerator startup portfolio canvas
- accelerator-owned widget directory and styling system
- hospitality regression safety around the existing portal path

### Acceptance Criteria

- accelerator portals render without passing through hospitality JSX
- hospitality portals render exactly as before
- accelerator styling is visibly distinct from hospitality and comes from accelerator theme tokens
- accelerator widget rendering uses accelerator contracts, not hospitality widget enums

### Reject If

- the PR adds accelerator branches inside `CorporateBlockTree`
- the PR renders accelerator portfolios by shimming fake hospitality stages
- the PR uses the community page composer directly as the public runtime shell

### Required Tests

- public route render test for accelerator vertical
- regression test for hospitality route selection
- 404/invalid-state test for portal snapshots missing required accelerator keys

---

## BFN8: Add Dashboard Preview Support For Accelerator Portals

### Goal

Make `/dashboard/portal-preview/[engagementId]` capable of previewing accelerator portals without hospitality-stage assumptions.

### Layer Unblocked

`projected state -> internal preview`

### Allowed Existing Files

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

### Allowed New Files

- `src/lib/accelerator/preview/*`
- `tests/app/dashboard-portal-preview.accelerator.test.tsx`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/lib/hospitality/preview/build-live-preview.ts](../src/lib/hospitality/preview/build-live-preview.ts)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)

### Deliverables

- accelerator preview loader
- accelerator preview mode selection that does not map startup portfolios onto hospitality intake/scoping/decision/delivery stages
- preview page rendering for accelerator portals

### Acceptance Criteria

- preview route can load accelerator portal snapshots
- accelerator preview labels and section switching come from accelerator template contracts, not hospitality role mapping
- no fake operator/delivery language leaks into startup portfolio preview

### Reject If

- the PR uses `mapRevenueStageToHospitalityRole` for accelerator content
- the PR forces accelerator templates into hospitality `portfolioPreview` arrays
- the PR adds preview-specific fake data to paper over missing packet fields

### Required Tests

- preview render test for accelerator portal
- regression test proving hospitality preview still works
- unit test for accelerator preview stage/section selection

---

## BFN9: Add Accelerator Template List / Read / Update / Publish APIs

### Goal

Create the minimal accelerator template authoring API surface needed to operate the BFN tenant without making hospitality editor code own accelerator truth.

This PR is API-first. A richer visual editor can come later.

### Layer Unblocked

`accelerator templates -> authoring and publish flow`

### Allowed Existing Files

- `src/lib/accelerator/repositories/template-repository.ts` (from BFN4)
- `src/lib/accelerator/repositories/template-repository.types.ts` (from BFN4)

### Allowed New Files

- `src/app/api/accelerator/templates/route.ts`
- `src/app/api/accelerator/templates/[slug]/route.ts`
- `src/app/api/accelerator/templates/[slug]/preview/route.ts`
- `src/lib/accelerator/template-assistant/*`
- `tests/api/accelerator-templates.test.ts`

### Banned Files

- [src/app/api/hospitality/templates/route.ts](../src/app/api/hospitality/templates/route.ts)
- [src/app/api/hospitality/templates/[slug]/route.ts](../src/app/api/hospitality/templates/%5Bslug%5D/route.ts)
- [src/lib/hospitality/repositories/template-repository.ts](../src/lib/hospitality/repositories/template-repository.ts)

### Deliverables

- list route for accelerator templates
- get/update route for a template draft
- publish route behavior through template versions
- preview route for accelerator templates

### Acceptance Criteria

- accelerator templates can be listed, loaded, edited, previewed, and published without changing hospitality API contracts
- publishing creates a new template version or updates active published state according to the existing versioning rules
- existing portals do not silently rebind to newly published versions

### Reject If

- the PR makes hospitality API routes generic by stuffing accelerator conditionals into them without abstraction
- the PR edits published snapshots in place
- the PR introduces a visual builder that bypasses versioning

### Required Tests

- API tests for list/get/update
- API tests for publish behavior
- regression test proving existing template-backed engagements keep their pinned version lineage

---

## BFN10: Wire Accelerator Intake, Founder Updates, And Document Inputs Through The Packet Path

### Goal

Create real input paths for startup portfolio data:

- startup application / intake
- operator edits
- founder updates
- document uploads

All of them must land in accelerator packet/projection contracts, not community-only state.

### Layer Unblocked

`real inputs -> accelerator packet mutation`

### Allowed Existing Files

- [src/app/api/tenant/portals/route.ts](../src/app/api/tenant/portals/route.ts)
- [src/app/api/engagements/[id]/files/route.ts](../src/app/api/engagements/%5Bid%5D/files/route.ts)
- [src/app/api/tenant/clients/route.ts](../src/app/api/tenant/clients/route.ts)

### Allowed New Files

- `src/app/api/intake/accelerator/route.ts`
- `src/app/api/accelerator/portals/[id]/update/route.ts`
- `src/lib/accelerator/intake/*`
- `src/lib/accelerator/update-packet/*`
- `tests/api/accelerator-intake.test.ts`

### Banned Files

- [src/components/community/CommunityCreateWizard.tsx](../src/components/community/CommunityCreateWizard.tsx)
- [src/lib/data/community.ts](../src/lib/data/community.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)

### Deliverables

- intake mapper for founder/startup fields
- founder/update packet mutation layer
- document input mapping into accelerator packet documents/resources groups
- re-projection after accepted updates

### Acceptance Criteria

- intake fields like `startup_name`, `one_liner`, `problem`, `solution`, `traction`, `deck` can land in the packet path
- founder or operator updates trigger a consistent re-projection
- uploaded documents are represented as accelerator packet truth, not just ad hoc file attachments

### Reject If

- the PR writes founder updates directly into JSX state or preview-only JSON blobs
- the PR mirrors startup truth into community tables as a second system of record
- the PR couples accelerator input mapping to hospitality intake normalizers

### Required Tests

- intake route tests
- founder update route tests
- document packet-group mapping tests
- projection refresh regression test

---

## BFN11: Create An Accelerator Fleet Workspace For Cohort / Program Operations

### Goal

Provide a real operator view for BFN fleet-level work without reusing hospitality fleet workspace semantics.

The accelerator fleet workspace should answer:

- which startups are in this cohort/program
- which template they are pinned to
- what stage of portfolio readiness they are in
- which profiles are investor-ready vs incomplete

### Layer Unblocked

`fleet grouping -> operator operations`

### Allowed Existing Files

- [src/app/api/tenant/fleets/route.ts](../src/app/api/tenant/fleets/route.ts)
- [src/app/api/tenant/fleets/[fleetId]/route.ts](../src/app/api/tenant/fleets/%5BfleetId%5D/route.ts)
- [src/lib/tenant/data.ts](../src/lib/tenant/data.ts)

### Allowed New Files

- `src/components/dashboard/accelerator/fleet-workspace/*`
- `src/lib/accelerator/fleet-workspace/*`
- `src/app/dashboard/accelerator/page.tsx`
- `tests/components/accelerator-fleet-workspace.test.tsx`

### Banned Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/components/dashboard/hospitality/operator-workspace/*](../src/components/dashboard/hospitality/operator-workspace)
- [src/lib/hospitality/fleet-workspace/*](../src/lib/hospitality/fleet-workspace)

### Deliverables

- accelerator fleet workspace selectors
- accelerator cohort/program list surface
- startup portfolio readiness summaries
- template/fleet/portal lineage visibility for operators

### Acceptance Criteria

- BFN operators can inspect accelerator portfolios by fleet without hospitality lifecycle terminology
- workspace data comes from tenant/fleet/engagement/template records
- no community dashboard stub data is used in live views

### Reject If

- the PR rebrands hospitality fleet workspace screens without changing their assumptions
- the PR uses `communities` dashboard metrics as the live operator surface
- the PR hides template lineage from operators

### Required Tests

- selector tests for fleet summaries
- render tests for accelerator fleet workspace
- regression test proving hospitality fleet workspace files are untouched

---

## BFN12: Launch Readiness, BFN Tenant Provision, And End-To-End Smoke Gates

### Goal

Turn the reusable accelerator path into a real BFN/UofT launch candidate.

This is the first PR that is allowed to encode BFN-specific tenant details, and only in launch/runbook/config surfaces.

### Layer Unblocked

`reusable accelerator platform -> real BFN launch`

### Allowed Existing Files

- [src/components/admin/TenantProvisioningConsole.tsx](../src/components/admin/TenantProvisioningConsole.tsx)
- [src/app/admin/tenants/page.tsx](../src/app/admin/tenants/page.tsx)

### Allowed New Files

- `docs/runbooks/bfn-uoft-launch-runbook.md`
- `scripts/seed-bfn-uoft-tenant.ts`
- `tests/e2e/bfn-uoft-smoke.test.ts`

### Banned Files

- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/community/CommunityCreateWizard.tsx](../src/components/community/CommunityCreateWizard.tsx)

### Deliverables

- launch runbook for:
  - tenant creation
  - owner/member assignment
  - domain plan
  - template publish
  - first fleet creation / naming
  - first startup portal creation
  - preview verification
  - public URL verification
- optional seed script for non-production bootstrapping
- end-to-end smoke tests

### Acceptance Criteria

- BFN/UofT can be provisioned without manual DB edits outside a documented runbook
- at least one startup portfolio can be created from the published `startup_portfolio` template
- dashboard preview and public route both render correctly
- hospitality regressions remain green

### Reject If

- the launch depends on hand-editing startup data in unrelated tables with no runbook
- BFN-specific values leak back into shared accelerator contracts
- smoke tests cover only template CRUD and skip public rendering

### Required Tests

- end-to-end create-template-create-portal-preview-public smoke
- admin provisioning smoke
- regression suite proving hospitality routes still pass

---

## Explicit Deferrals

The first BFN/UofT checklist intentionally does **not** require:

- unifying hospitality and accelerator authoring into one generic template editor UI
- moving accelerator projection authority to `portal_instances` immediately
- CRM syncs, investor CRM exports, or downstream partner integrations
- AI scoring, AI enrichment, or automated investor-readiness classification
- replacing the legacy `communities` subsystem
- a generic marketplace of arbitrary portfolio themes

Those can become a follow-on checklist once the accelerator vertical is live and stable.

## Completion Rule

This checklist is ready for execution when all of the following are true:

1. The team agrees that BFN/UofT is a tenant-scoped accelerator vertical, not a reuse of the community subsystem.
2. The team agrees that the first launch template is `startup_portfolio`.
3. The team agrees that hospitality code must stay intact and accelerator work must arrive through parallel contracts.
4. The team agrees that `engagements` must explicitly pin template lineage before accelerator launch.
5. If a PR needs to widen hospitality responsibility or genericize shared routes more aggressively than written here, this checklist is updated first.
6. Any AI or human implementer executing this sequence uses the `AI Execution Harness` loops and the `Required PR Result Block` for every PR.
