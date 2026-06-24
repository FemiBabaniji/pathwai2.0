# BFN Discord Agent Portal Edit Mode Strict PR Checklist

Status: Draft for execution / AI-runner ready  
Audience: Product lead, tech lead, senior reviewer, implementer, AI coding agent  
Last Updated: 2026-05-03

Related docs:

- [BFN_DISCORD_AGENT_EDIT_MODE_PRD.md](./BFN_DISCORD_AGENT_EDIT_MODE_PRD.md) — product brief for the feature
- [BFN_PORTAL_EDITOR_DISCORD_AGENT_PLAN.md](./BFN_PORTAL_EDITOR_DISCORD_AGENT_PLAN.md) — editor-first framing and contract direction
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](./FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md) — founder portal, proposal, and tenant-intelligence product source
- [OPERATOR_WORKSPACE.md](./OPERATOR_WORKSPACE.md) — operator queue, campaigns, and review workflow source
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](./TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md) — tenant-controller boundaries and invariants
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — format and review standard reference
- [BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md](./BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md) — accelerator-specific strict checklist reference

## Purpose

This document turns the BFN Discord-agent request into a strict merge sequence.

The target is not:

- "add a Discord bot webhook"
- "hide config in env vars and call it done"
- "put directory logic directly in the Discord route"
- "let campaign replies write directly into founder fields"

The target is:

- a real edit-mode portal capability
- a real Discord connection surface configured from the founder portal page
- a real founder/member chat assistant that uses tenant-controller outputs
- a real campaign reply path that converts Discord replies into safe, auditable datapack updates
- a system that preserves the existing architecture boundary:
  - portal datapack = local truth
  - tenant-controller = cross-portal intelligence
  - campaign runtime = outbound request truth
  - controller/proposal path = mutation authority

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

The first BFN Discord-agent launch should behave like this:

1. An operator opens a founder portal in edit mode.
2. The operator opens a dropdown from the live portal page and connects Discord.
3. The operator configures guild, channels, capabilities, and trust settings from the portal surface.
4. A BFN member can chat with the Discord agent about:
   - their startup
   - their profile
   - who they should meet
   - who in BFN works on a specific area
5. The Discord agent answers from:
   - published founder datapack truth for self-specific context
   - discovery-safe tenant directory projections for cross-founder context
   - tenant-controller outputs for matching, search, and recommendation logic
6. The operator can run Discord-based update-request campaigns.
7. A member can reply in Discord.
8. The system turns the reply into a structured proposal or confirmation flow.
9. Approved updates write into canonical founder truth and refresh the datapack.
10. Search and matching improve because the tenant-controller refreshes from the updated datapack.

## Scope Boundary

This checklist is explicitly scoped to the accelerator / BFN founder portal system.

Rules:

- no hospitality runtime ownership may be widened by this work
- no community / artefact subsystem may become the truth layer for this feature
- no second directory normalization path may be created in Discord-specific files
- no direct-write Discord mutation path may bypass the controller/proposal model

Feature-specific scope limit for the first release:

- read-only networking help
- startup/profile guidance
- campaign-driven update requests
- proposal-backed datapack updates

Explicitly out of scope for the first release:

- automated outbound intro creation with no review
- sharing private contact details in public Discord contexts
- full moderation features
- free-form team collaboration bot behavior unrelated to founder networking

## Current Baseline

As of 2026-05-03, the codebase already contains important groundwork:

- the live accelerator portal assistant route already reads `acceleratorDataPack` in [src/app/api/portal/[slug]/assistant/route.ts](../src/app/api/portal/%5Bslug%5D/assistant/route.ts)
- founder-network suggestions already run through [src/app/api/portal/[slug]/founder-network/route.ts](../src/app/api/portal/%5Bslug%5D/founder-network/route.ts)
- tenant-wide search and match context already live under:
  - [src/lib/accelerator/network-directory/load.ts](../src/lib/accelerator/network-directory/load.ts)
  - [src/lib/accelerator/network-directory/inference.ts](../src/lib/accelerator/network-directory/inference.ts)
  - [src/lib/accelerator/tenant-controller/](../src/lib/accelerator/tenant-controller/index.ts)
- the founder portal already has an edit-time utility rail in [src/components/accelerator/shell/GenericFounderUtilityRail.tsx](../src/components/accelerator/shell/GenericFounderUtilityRail.tsx)
- Discord webhook ingestion already exists in [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- founder campaign purposes and targeting already exist in:
  - [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)
  - [src/lib/accelerator/notifications/build-founder-campaign-console-data.ts](../src/lib/accelerator/notifications/build-founder-campaign-console-data.ts)
  - [src/app/api/accelerator/founder-campaigns/route.ts](../src/app/api/accelerator/founder-campaigns/route.ts)

But the baseline is still materially short of the target:

- the portal edit-mode UI does not expose Discord connection/configuration
- the Discord route is still an ingestion/summarization path, not a conversational founder agent
- member identity mapping to founder portal ownership is not yet a formal Discord contract
- campaign delivery is not yet Discord-channel-aware
- Discord replies do not yet become structured founder update proposals with controller-backed writeback
- portal edit mode does not yet expose Discord-origin inspector status

## Visual Product Graph

The feature should be understood as one connected system, not four unrelated add-ons.

```mermaid
flowchart LR
  OP["Operator in founder portal edit mode"] --> DD["Edit-mode dropdown<br/>Connect Discord"]
  DD --> CFG["Saved Discord agent config"]
  CFG --> BOT["Discord agent runtime"]

  MEMBER["Member in Discord"] --> BOT

  BOT --> SELF["Published founder datapack<br/>self-specific context"]
  BOT --> DIR["Discovery-safe directory projection"]
  BOT --> TC["Tenant-controller outputs<br/>search • matching • recommendations"]

  CAMP["Campaign studio"] --> BOT
  BOT --> REQ["Discord update request"]
  MEMBER --> REP["Discord reply"]
  REP --> PROP["Structured proposal / confirmation path"]
  PROP --> CTRL["Controller-backed founder mutation"]
  CTRL --> PACK["Canonical founder datapack refreshed"]
  PACK --> TC
```

Interpretation:

- the portal edit surface owns configuration
- the Discord runtime consumes saved config
- founder-specific answers read published founder truth
- cross-founder answers read safe directory and tenant-controller outputs
- campaign replies do not mutate truth directly
- controller-backed mutation remains the write authority

## System Graph

This is the system-level architecture target.

```mermaid
flowchart TB
  subgraph edit["Portal page in edit mode"]
    EU["Utility rail / dropdown"]
    EI["Inspector status"]
    EU --> CFG["discordAgentConfig"]
    CFG --> EI
  end

  subgraph runtime["Discord runtime"]
    WH["Discord webhook / interaction adapter"]
    SRV["Discord agent service"]
    MAP["Identity resolution"]
    TRUST["Trust and disclosure rules"]
    WH --> SRV --> MAP
    SRV --> TRUST
  end

  subgraph data["Truth layers"]
    PACK["Published founder datapack"]
    DIR["Directory discovery projection"]
    TEN["Tenant-controller capabilities"]
    CAMP["Campaign records"]
  end

  subgraph mutation["Update path"]
    REP["Discord reply"]
    EXT["AI extraction"]
    REV["Founder confirm / operator review"]
    MUT["Controller mutation"]
    REP --> EXT --> REV --> MUT
  end

  CFG --> WH
  MAP --> PACK
  TRUST --> DIR
  SRV --> TEN
  CAMP --> WH
  MUT --> PACK
  MUT --> TEN
```

## Global Rules

These apply to every PR:

1. The edit-mode portal page owns the operator-facing configuration entrypoint for the feature.
2. Founder-specific answers must read published portal truth, not draft-only client state.
3. Cross-founder answers must read discovery-safe directory or tenant-controller outputs, not raw per-page widget props.
4. The Discord route may not become the owner of matching logic, search logic, or founder mutation logic.
5. Campaigns remain the source of truth for outbound update-request intent.
6. Discord replies may not directly patch founder-visible truth.
7. Any founder-visible mutation must pass through proposal/confirmation and controller-backed write semantics.
8. No PR may expose founder email, founder phone, or private schedule links in member-facing Discord answers.
9. No PR may branch on hard-coded BFN-specific Discord channel ids inside generic runtime modules.
10. No PR may create a second founder-profile normalization path separate from existing datapack and tenant-controller contracts.
11. If a PR widens runtime responsibility inside a JSX component, it fails review.
12. If a PR stores the critical config only in transient client state, it fails review.

## Review Contract

Every PR description must include:

1. `Goal`
2. `Layer unblocked`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Live source of truth used`
6. `How the portal dropdown stayed the configuration owner`
7. `How directory / tenant-controller ownership stayed explicit`
8. `How mutation authority stayed controller-backed`
9. `What was explicitly deferred to avoid Discord spaghetti`
10. `Execution result: ready | blocked | rejected`
11. `Tests actually run`

If that section is missing, the PR is incomplete.

## AI Execution Harness

Every `DIS*` section below is intended to be executable by an implementation agent.

The agent must execute exactly one PR from this checklist at a time and drive that PR through explicit check loops before declaring it ready.

```mermaid
flowchart TD
  PICK["Pick next eligible DIS PR"] --> PRE["Loop 0<br/>dependency + workspace preflight"]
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
3. Re-read `Global Rules`, `Review Contract`, and the selected `DIS*` section before editing any file.
4. Do not skip forward to a later PR because it feels easier.
5. If the selected PR reveals missing prerequisite contract work, stop and mark it `blocked`; do not silently absorb extra scope.

### Loop 0: Dependency And Workspace Preflight

Repeat until all checks pass or a blocker is declared.

1. Confirm all upstream PRs for the selected item are already merged or present in the working tree.
2. Read the selected PR's `Goal`, `Allowed Existing Files`, `Allowed New Files`, `Banned Files`, `Acceptance Criteria`, `Reject If`, and `Required Tests`.
3. Inspect the current workspace diff and identify unrelated dirty files that must be preserved.
4. Build the candidate edit set and confirm it stays inside the selected PR's allowed file set.
5. Build the candidate read set of source-of-truth files and read them before making changes.
6. Write down the exact test commands and manual verification steps that will be used for the PR.
7. If any required change falls outside the allowed file set, stop and update this checklist first.
8. If prerequisite code or migrations are missing, mark the PR `blocked by dependency`.

### Loop 1: Scoped Implementation

Repeat in small batches until the selected PR goal is complete.

1. Make the smallest coherent code change that advances the selected PR toward its acceptance criteria.
2. After each batch, inspect the local diff for only the touched files and confirm the PR is still within scope.
3. Re-run the fastest relevant checks after each batch.
4. If a batch introduces duplicate search/matching logic or a direct mutation bypass, fix that immediately before proceeding.
5. Keep notes for the final PR description using the `Review Contract` fields.
6. If the selected PR uncovers a necessary but out-of-scope contract change, either narrow the implementation back into scope or stop and mark the PR `blocked`.

### Loop 2: Boundary Verification

Run this loop before a PR is allowed to enter final test/review.

1. Verify `git diff --name-only` stays within the PR's allowed file set.
2. Search the touched runtime files for accidental direct founder mutation inside route handlers or client components.
3. Search the touched runtime files for raw directory or tenant scans duplicated outside the existing loader/controller contracts.
4. Verify the selected diff still leaves:
   - portal config ownership in the portal surface
   - cross-founder intelligence ownership in tenant-controller and directory modules
   - write authority in the controller/proposal path
5. Verify no member-facing answer path exposes disallowed sensitive fields.
6. If any boundary check fails, return to `Loop 1`.

### Loop 3: Required Test And Review Gate

Repeat until all gates pass or the PR is declared blocked.

1. Run every command listed in the PR's `Required Tests`.
2. Re-read the PR's `Acceptance Criteria` and verify each line is satisfied.
3. Re-read the PR's `Reject If` section and verify none of those conditions are present.
4. Inspect the final diff line by line and confirm there are no edits in banned files.
5. Prepare the PR description using every field from `Review Contract`.
6. If tests fail, return to `Loop 1`.
7. If tests cannot be run because of environment limits, mark the PR `blocked` unless a reviewer explicitly waives the gate.

### Loop 4: Post-Merge Reset

Run after a PR is merged or accepted so the next PR starts cleanly.

1. Refresh the branch/worktree state and confirm the merged PR is now part of the baseline.
2. Re-open this checklist and identify the next eligible PR from the dependency graph.
3. Carry forward only durable facts, not temporary implementation assumptions from the prior PR.
4. If the prior PR widened or narrowed scope in a reviewer-approved way, update this checklist before starting the next PR.

### Required PR Result Block

Every AI-executed PR should end with a compact result block in this shape:

```text
PR: DISx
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
flowchart LR
  DIS1["DIS1<br/>Config contract"] --> DIS2["DIS2<br/>Edit-mode dropdown UI"]
  DIS1 --> DIS3["DIS3<br/>Discord connection runtime"]
  DIS3 --> DIS4["DIS4<br/>Read-only chat agent"]
  DIS4 --> DIS5["DIS5<br/>Identity + trust enforcement"]
  DIS5 --> DIS6["DIS6<br/>Directory + startup help"]
  DIS2 --> DIS7["DIS7<br/>Campaign channel integration"]
  DIS6 --> DIS7
  DIS7 --> DIS8["DIS8<br/>Reply -> proposal pipeline"]
  DIS8 --> DIS9["DIS9<br/>Controller writeback + datapack refresh"]
  DIS2 --> DIS10["DIS10<br/>Inspector + operator review surfaces"]
  DIS9 --> DIS10
```

Interpretation:

- `DIS1` locks the config contract before any UI or runtime coupling spreads
- `DIS2-DIS3` create the portal-configured connection model
- `DIS4-DIS6` make the bot actually useful
- `DIS7-DIS9` add the campaign and update loop
- `DIS10` closes the operator/inspection gap

## PR Flow Diagram

```mermaid
flowchart TB
  subgraph portal["Portal edit-mode stream"]
    direction LR
    D1["DIS1<br/>Config contract"] --> D2["DIS2<br/>Dropdown UI"]
    D2 --> D10["DIS10<br/>Inspector UI"]
  end

  subgraph runtime["Discord runtime stream"]
    direction LR
    D3["DIS3<br/>Connection runtime"] --> D4["DIS4<br/>Read-only agent"]
    D4 --> D5["DIS5<br/>Identity + trust"]
    D5 --> D6["DIS6<br/>Directory + startup help"]
  end

  subgraph campaign["Campaign/update stream"]
    direction LR
    D7["DIS7<br/>Campaign channel integration"] --> D8["DIS8<br/>Reply -> proposal"]
    D8 --> D9["DIS9<br/>Controller writeback"]
  end

  D1 --> D3
  D2 --> D7
  D6 --> D7
  D9 --> D10
```

## Practical Execution Order

If the team wants the shortest safe path, the recommended sequence is:

1. `DIS1 -> DIS2 -> DIS3`
2. `DIS4 -> DIS5 -> DIS6`
3. `DIS7 -> DIS8 -> DIS9`
4. `DIS10`

Interpretation:

- `DIS1-DIS3` make the portal-configured Discord runtime real
- `DIS4-DIS6` make the agent useful without yet allowing writeback
- `DIS7-DIS9` add campaign-driven replies and controlled datapack mutation
- `DIS10` closes operational visibility and review ergonomics

## Parallelism Rules

- `DIS2` and `DIS3` may run in parallel after `DIS1`, but only if the config contract is already stable.
- `DIS4` should wait for `DIS3`, because the first conversational runtime should read the real saved config path.
- `DIS5` should land before broad member rollout of `DIS6`; trust enforcement is not optional polish.
- `DIS7` may begin once `DIS2` and `DIS6` are stable enough to define what Discord is allowed to do and say.
- `DIS8` must wait for `DIS7`, because reply parsing without campaign/request context will create provenance drift.
- `DIS9` must wait for `DIS8`; proposal creation has to exist before any writeback path is authorized.
- `DIS10` should start only when at least one real runtime path and one real proposal path exist, otherwise the inspector will be fake.

## Dependency Map

| PR | Primary dependency | Secondary dependency | Unlocks | Can run in parallel with | Hard stop if |
|---|---|---|---|---|---|
| `DIS1` | none | none | `DIS2`, `DIS3` | none | config shape is still unsettled |
| `DIS2` | `DIS1` | none | `DIS7`, `DIS10` | `DIS3` | UI cannot save/publish real config |
| `DIS3` | `DIS1` | none | `DIS4` | `DIS2` | runtime cannot resolve portal-scoped config |
| `DIS4` | `DIS3` | none | `DIS5` | none | route still owns conversational logic inline |
| `DIS5` | `DIS4` | none | `DIS6` | none | identity or disclosure rules remain ambiguous |
| `DIS6` | `DIS5` | none | `DIS7` | none | Discord search duplicates directory/controller logic |
| `DIS7` | `DIS2` | `DIS6` | `DIS8` | none | campaign runtime does not remain source of truth |
| `DIS8` | `DIS7` | none | `DIS9` | none | reply path cannot retain campaign/message provenance |
| `DIS9` | `DIS8` | none | `DIS10` | none | updates still bypass proposal/controller semantics |
| `DIS10` | `DIS2` | `DIS9` | launch readiness | none | inspector/review path is not backed by real runtime data |

## Field-Level Datapack Mutation Matrix

This matrix defines what Discord-originated update flows may and may not touch.

Legend:

- `Read only` = member can ask about it, but Discord cannot propose a change
- `Founder confirm` = Discord may propose an update, but founder confirmation is required
- `Operator review` = proposal must be reviewed by operator before writeback
- `Forbidden` = no Discord-driven write path in this initiative

| Datapack group | Datapack path | Discord answer allowed | Discord proposal allowed | Approval path | Earliest PR | Notes |
|---|---|---|---|---|---|---|
| Founder identity | `founder.name` | `Read only` | `Forbidden` | none | `DIS4` | avoid identity drift from casual replies |
| Founder role | `founder.role` | `Read only` | `Operator review` | operator | `DIS8` | role changes affect public positioning |
| Founder location | `founder.location` | `Read only` | `Operator review` | operator | `DIS8` | location has discovery and privacy sensitivity |
| Founder bio | `founder.bio` | `Read only` | `Founder confirm` | founder | `DIS8` | allowed if framed as profile-summary refinement |
| Startup name | `startup.name` | `Read only` | `Forbidden` | none | `DIS4` | high-trust identity field |
| Startup one-liner | `startup.oneLiner` | `Read only` | `Founder confirm` | founder | `DIS8` | strong candidate for conversational update |
| Startup overview | `startup.overview` | `Read only` | `Founder confirm` | founder | `DIS8` | can be rewritten only through proposal preview |
| Problem statement | `startup.problem` | `Read only` | `Founder confirm` | founder | `DIS8` | useful for update-request replies |
| Solution statement | `startup.solution` | `Read only` | `Founder confirm` | founder | `DIS8` | same rule as problem statement |
| Current ask | `pitch.ask` | `Read only` | `Founder confirm` | founder | `DIS8` | common campaign-refresh target |
| Deck summary | `pitch.deckSummary` | `Read only` | `Operator review` | operator | `DIS8` | avoid silent interpretation drift |
| Traction summary | `traction.summary` | `Read only` | `Founder confirm` | founder | `DIS8` | prime target for update campaigns |
| Revenue status | `traction.revenueStatus` | `Read only` | `Operator review` | operator | `DIS8` | may affect operator decisions and discovery policy |
| Metrics claims | `traction.metrics[]` | `Read only` | `Operator review` | operator | `DIS8` | needs evidence or careful review |
| Program goals | `program.goals[]` | `Read only` | `Founder confirm` | founder | `DIS8` | good fit for structured update request |
| Program milestones | `program.milestones[]` | `Read only` | `Founder confirm` | founder | `DIS8` | may be appended or revised through proposal |
| Program challenges | `program.challenges` | `Read only` | `Operator review` | operator | `DIS8` | often sensitive or nuanced |
| Open to | `networking.openTo[]` | `Read only` | `Founder confirm` | founder | `DIS8` | safe networking-intent field |
| Support areas | `networking.supportAreas[]` | `Read only` | `Founder confirm` | founder | `DIS8` | safe update-request target |
| Support questions | `networking.supportQuestions[]` | `Read only` | `Operator review` | operator | `DIS8` | may contain sensitive detail |
| Mentor expertise sought | `networking.mentorExpertise[]` | `Read only` | `Founder confirm` | founder | `DIS8` | safe structured update candidate |
| Strengths | `networking.strengths[]` | `Read only` | `Founder confirm` | founder | `DIS8` | allowed with preview |
| Growth areas | `networking.growthAreas[]` | `Read only` | `Operator review` | operator | `DIS8` | can be sensitive or overly revealing |
| Qualities sought | `networking.qualitiesSought[]` | `Read only` | `Founder confirm` | founder | `DIS8` | safe if clearly framed |
| Current tools | `networking.currentTools[]` | `Read only` | `Operator review` | operator | `DIS8` | discovery sensitivity already exists |
| Team members | `team.members[]` | `Read only` | `Operator review` | operator | deferred | requires stronger entity-level review |
| Advisors | `team.advisors[]` | `Read only` | `Operator review` | operator | deferred | same risk as team members |
| Deck link | `documents.deck` | `Read only` | `Forbidden` | none | `DIS4` | do not let chat rewrite public asset links |
| Resource links | `documents.resources[]` | `Read only` | `Forbidden` | none | `DIS4` | link provenance should come from dedicated asset flows |
| Founder email | `contact.email` or equivalent | `Read only` | `Forbidden` | none | `DIS4` | never disclose or update through Discord in this initiative |
| Founder phone | `contact.phone` or equivalent | `Read only` | `Forbidden` | none | `DIS4` | never disclose or update through Discord in this initiative |
| Schedule URL | `contact.scheduleUrl` or equivalent | `Read only` | `Forbidden` | none | `DIS4` | never disclose in Discord |

### Hard No-Write List

The following must never be updated through the Discord reply flow in this initiative:

- founder email
- founder phone
- schedule links
- operator-only notes
- raw trust-policy or approval metadata
- internal campaign targeting fields
- tenant-controller score fields

### Mutation Discipline Rules

1. Discord may only propose changes to fields listed as proposal-eligible in the matrix above.
2. Any field not listed is treated as `Forbidden` until the checklist is updated.
3. Any multi-field reply must be split into field-scoped proposal items before confirmation or operator review.
4. The final writeback event must identify the datapack paths being changed, not just carry free-form prose.

## UI State Graph

```mermaid
flowchart LR
  E0["Edit mode closed"] --> E1["Dropdown opened"]
  E1 --> E2["Not connected"]
  E1 --> E3["Connected draft"]
  E1 --> E4["Connected live"]
  E4 --> M1["Member asks question in Discord"]
  M1 --> M2["Search / startup help answer"]
  M1 --> M3["Identity ambiguous"]
  E4 --> C1["Operator sends update request"]
  C1 --> C2["Member replies"]
  C2 --> C3["Extraction preview"]
  C3 --> C4["Founder confirm or operator review"]
  C4 --> C5["Controller writeback"]
  C5 --> I1["Inspector shows applied update"]
```

## Screen-By-Screen UI Acceptance Checklist

These screens are part of the acceptance contract, not optional polish.

### Screen A: Founder Portal In Edit Mode, Dropdown Closed

**Purpose**

- show that Discord is a live configurable channel from the portal page itself

**Entry conditions**

- operator is on a founder portal
- edit mode is active
- user has permission to edit founder portal settings

**Required UI**

- visible trigger or pill for `Discord agent`
- status badge:
  - `Not connected`
  - `Draft`
  - `Live`
  - `Needs attention`

**Required copy states**

- empty / not connected:
  - `Connect Discord to let members ask BFN for networking and startup help where they already chat.`
- draft:
  - `Discord settings are saved in draft but not live yet. Publish to activate the agent.`
- live:
  - `Discord agent is live. Members can ask for BFN search, startup help, and update-request support.`
- needs attention:
  - `Discord agent needs attention before members can use it safely. Review channels, identity rules, or publish state.`

**Reject if**

- Discord is configurable only from another dashboard page
- status can only be inferred from logs or hidden settings

### Screen B: Dropdown Open, Not Connected

**Purpose**

- connect Discord and explain what the feature does before configuration exists

**Required UI**

- `Connect Discord` primary action
- explanation block
- capability preview
- trust note

**Required copy states**

- explanation:
  - `The Discord agent answers founder and networking questions using live BFN portal data and directory intelligence.`
- trust note:
  - `Profile changes still require review or confirmation before anything public is updated.`

**Reject if**

- first-run state jumps straight to raw technical settings
- the operator cannot tell what the feature does before connecting

### Screen C: Dropdown Open, Connected Draft

**Purpose**

- let the operator configure settings before going live

**Required UI**

- guild selector
- channel selector
- capability toggles
- trust toggles
- save and publish actions
- validation errors inline

**Required copy states**

- incomplete settings:
  - `Choose at least one allowed channel and publish when you are ready to activate the agent.`
- unsafe toggle warning:
  - `This setting affects what members can ask and what the agent may reveal. Review before publishing.`

**Reject if**

- the operator can publish with no allowed channel
- validation errors appear only after a backend failure

### Screen D: Dropdown Open, Connected Live

**Purpose**

- confirm live status and expose quick operational details

**Required UI**

- live badge
- allowed channels list
- capabilities summary
- quick link to inspector details

**Required copy states**

- live summary:
  - `Discord agent is live in the selected channels. Members can ask questions now.`
- capability summary:
  - `Current live capabilities: directory search, founder matching, startup help, update requests.`

**Reject if**

- there is no distinction between draft and live configuration
- operator cannot tell where the bot is active

### Screen E: Discord Member First-Run Chat State

**Purpose**

- orient the member immediately to what the bot can do

**Required UI / chat behavior**

- a short greeting or help response
- examples of supported prompts
- clear statement that the bot is BFN-scoped

**Required copy states**

- greeting:
  - `I can help with BFN founder search, introductions, startup profile questions, and update requests.`
- example prompt set:
  - `Try: "Who should I meet for fundraising?" or "Help me update my startup summary."`

**Reject if**

- the bot opens with generic assistant language that hides BFN scope
- supported actions are unclear

### Screen F: Discord Search / Match Result State

**Purpose**

- return useful network results with reasons, not just names

**Required response content**

- 1-5 ranked results
- founder name
- startup name
- one-line summary
- 1-3 reasons

**Required copy states**

- positive result lead:
  - `Here are the strongest BFN matches for that ask right now:`
- weak-result lead:
  - `I found a few partial fits, but your profile or the current network may need stronger signal for sharper matches.`
- no-result fallback:
  - `I do not see a strong BFN match yet. Adding industries, support areas, or open-to signals will improve this.`

**Reject if**

- results are just names with no explanation
- no-result cases fail silently

### Screen G: Discord Startup Help State

**Purpose**

- give founder-specific, grounded startup/profile help

**Required response structure**

- concise summary
- profile gap or startup gap
- next recommended update

**Required copy states**

- startup help lead:
  - `Based on your current BFN profile, here is the clearest next improvement:`
- profile gap framing:
  - `Your profile would match better if you clarified...`

**Reject if**

- the agent gives broad startup advice unrelated to current profile context
- the answer sounds generic enough to fit any founder

### Screen H: Discord Update Request Message

**Purpose**

- ask for an update in a way that drives structured replies

**Required response content**

- why the update is being requested
- what kind of reply is useful
- assurance that changes are reviewed before public update

**Required copy states**

- campaign request:
  - `Share any new traction, asks, or profile changes since your last update. I will turn your reply into a draft update before anything public changes.`
- targeted widget request:
  - `A short update on your traction, support areas, or current ask would make your BFN profile more useful for matching.`

**Reject if**

- the request sounds like a vague marketing nudge
- the message implies automatic live profile rewriting

### Screen I: Discord Extraction Preview / Confirmation State

**Purpose**

- show the member exactly what the system thinks changed

**Required UI / chat behavior**

- list of proposed changes
- per-change field summary
- confirm / revise / cancel path

**Required copy states**

- extraction lead:
  - `I found a few updates from your reply. Review them before I update your BFN profile.`
- confirm prompt:
  - `I can draft changes for your traction summary, current ask, and support areas. Confirm or tell me what to change.`
- operator-review fallback:
  - `This update needs review before it can change your live profile.`

**Reject if**

- extraction output is hidden from the member
- confirmation is all-or-nothing with no field visibility

### Screen J: Operator Review / Inspector State

**Purpose**

- let the operator see what the agent did and what still needs attention

**Required UI**

- pending Discord-origin proposals
- failed parse count
- ambiguous identity count
- most recent campaign request/reply chain
- last applied Discord-origin update

**Required copy states**

- pending review:
  - `Discord replies are waiting for review before they can update live founder truth.`
- identity issue:
  - `Some Discord users could not be matched confidently to a founder profile.`
- success:
  - `Latest Discord-confirmed update has been applied and synced to founder search and matching.`

**Reject if**

- operator cannot tell whether the bot is helping or failing
- inspector uses fake placeholder activity

## Success Bar

This checklist is complete only when all of the following are true:

1. An operator can open a founder portal in edit mode and configure Discord from a dropdown on that page.
2. Discord config persists through the real portal/editor config path.
3. A member can ask the Discord agent who they should meet and receive tenant-controller-grounded answers.
4. A member can ask startup/profile questions and receive founder-context-aware answers.
5. A Discord-based campaign can request updates from founders.
6. A founder reply can become a structured proposal or confirmation flow.
7. Approved changes write through the canonical founder datapack path.
8. Tenant-controller search and matching refresh from the updated data.
9. The operator can inspect Discord status, failures, and pending review from product surfaces.
10. No sensitive-contact disclosure or direct-write shortcut exists in the final runtime.

---

## DIS1: Lock The Discord Agent Config Contract

### Goal

Create one typed, persisted config contract for the Discord agent before UI and runtime work begin.

### Layer Unblocked

`portal edit-mode config -> Discord runtime contract`

### Allowed Existing Files

- [src/lib/accelerator/portfolio/schema.ts](../src/lib/accelerator/portfolio/schema.ts)
- [src/components/accelerator/shell/FounderPortalEditingContext.tsx](../src/components/accelerator/shell/FounderPortalEditingContext.tsx)
- [src/app/api/portal/[slug]/assistant/route.ts](../src/app/api/portal/%5Bslug%5D/assistant/route.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/schema.ts`
- `src/lib/accelerator/discord-agent/types.ts`
- `src/lib/accelerator/discord-agent/defaults.ts`

### Banned Files

- [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- [src/lib/accelerator/founder-network.ts](../src/lib/accelerator/founder-network.ts)
- [src/lib/accelerator/tenant-controller/](../src/lib/accelerator/tenant-controller/index.ts)
- [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)

### Deliverables

- one `discordAgentConfig` type
- one saved config normalization layer
- one default config builder
- one policy surface for:
  - capabilities
  - trust controls
  - reply mode
  - channel scope
  - update request behavior

### Acceptance Criteria

- config shape is typed, normalized, and reusable
- UI and runtime can read the same config object
- the config contract does not depend on Discord-specific route state

### Reject If

- config exists only as ad hoc JSON in a component
- config fields are split across multiple unrelated objects with no root type
- runtime requires env-only config for per-portal behavior

### Required Tests

- unit tests for config normalization
- unit tests for defaults
- type-level coverage for optional vs required fields

---

## DIS2: Add The Portal Edit-Mode Dropdown UI

### Goal

Add the operator-facing Discord connection/configuration dropdown directly to the founder portal edit surface.

### Layer Unblocked

`live portal edit mode -> operator configuration entrypoint`

### Allowed Existing Files

- [src/components/accelerator/shell/GenericFounderUtilityRail.tsx](../src/components/accelerator/shell/GenericFounderUtilityRail.tsx)
- [src/components/accelerator/shell/TopUtilityBar.tsx](../src/components/accelerator/shell/TopUtilityBar.tsx)
- [src/components/accelerator/shell/FounderPortalEditingContext.tsx](../src/components/accelerator/shell/FounderPortalEditingContext.tsx)

### Allowed New Files

- `src/components/accelerator/shell/discord-agent/*`
- `src/components/accelerator/shell/DiscordAgentDropdown.tsx`

### Banned Files

- [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- [src/lib/accelerator/network-directory/load.ts](../src/lib/accelerator/network-directory/load.ts)
- [src/lib/accelerator/tenant-controller/](../src/lib/accelerator/tenant-controller/index.ts)

### Deliverables

- one edit-mode dropdown trigger
- one saved/unsaved state model
- one configuration panel with:
  - connect/disconnect state
  - guild status
  - channel status
  - capability toggles
  - trust toggles
  - save/publish affordances

### Acceptance Criteria

- dropdown is visible only in appropriate edit contexts
- operator can configure Discord without leaving the page
- UI makes it clear when config is draft vs published

### Reject If

- the feature requires going to a separate admin screen for basic setup
- UI stores critical config only in temporary client state
- the dropdown becomes a generic dumping ground for unrelated settings

### Required Tests

- component tests for dropdown states
- edit-mode rendering tests
- save-state regression tests

---

## DIS3: Build The Discord Connection Runtime

### Goal

Turn the existing Discord integration surface into a portal-configured connection runtime instead of a loose webhook path.

### Layer Unblocked

`saved config -> live Discord runtime`

### Allowed Existing Files

- [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- [src/lib/integrations/clients/discord.ts](../src/lib/integrations/clients/discord.ts)
- [src/app/api/integrations/channels/route.ts](../src/app/api/integrations/channels/route.ts)
- [src/lib/integrations/providers.ts](../src/lib/integrations/providers.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/load-config.ts`
- `src/lib/accelerator/discord-agent/resolve-installation.ts`

### Banned Files

- [src/lib/accelerator/founder-network.ts](../src/lib/accelerator/founder-network.ts)
- [src/lib/accelerator/network-directory/inference.ts](../src/lib/accelerator/network-directory/inference.ts)
- [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)

### Deliverables

- one runtime config loader
- one guild/channel validation path
- one enable/disable resolution path
- one clean distinction between:
  - message ingestion
  - conversational handling
  - configuration state

### Acceptance Criteria

- the runtime can determine which portal/tenant config governs an incoming Discord event
- guild/channel mismatches fail safely
- route handler no longer owns all behavior inline

### Reject If

- the Discord route remains a monolith
- guild or channel scope is hard-coded in runtime logic
- saved config is ignored in favor of static env-only assumptions

### Required Tests

- route tests for matching config resolution
- unit tests for channel/guild validation
- failure-path tests for disabled/incomplete config

---

## DIS4: Ship The Read-Only Discord Agent Shell

### Goal

Add a real conversational Discord agent service for member-facing answers before touching mutation flows.

### Layer Unblocked

`Discord runtime -> conversational member experience`

### Allowed Existing Files

- [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- [src/app/api/portal/[slug]/assistant/route.ts](../src/app/api/portal/%5Bslug%5D/assistant/route.ts)
- [src/lib/accelerator/assistant/portfolio-assistant.ts](../src/lib/accelerator/assistant/portfolio-assistant.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/respond.ts`
- `src/lib/accelerator/discord-agent/prompt.ts`
- `src/lib/accelerator/discord-agent/format.ts`

### Banned Files

- [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)
- [src/lib/accelerator/tenant-controller/dispatch-tenant-controller-event.ts](../src/lib/accelerator/tenant-controller/dispatch-tenant-controller-event.ts)

### Deliverables

- one Discord-specific response service
- one answer formatter tuned for short chat replies
- one scope model that distinguishes:
  - self-profile summary
  - general directory questions
  - startup advice grounded in current profile

### Acceptance Criteria

- agent can answer read-only founder and startup questions
- answer style feels concise and useful in Discord
- no mutation path is introduced in this PR

### Reject If

- PR introduces update writes or proposal creation
- the runtime answer logic is duplicated inline in the route
- responses read from draft-only edit state

### Required Tests

- unit tests for response classification
- route tests for read-only answer flows
- snapshot or formatting tests for Discord reply payloads

---

## DIS5: Add Identity Resolution And Trust Enforcement

### Goal

Prevent wrong-profile answers and unsafe disclosure before directory and campaign usage expand.

### Layer Unblocked

`Discord member identity -> safe answer policy`

### Allowed Existing Files

- [src/lib/accelerator/network-directory/load.ts](../src/lib/accelerator/network-directory/load.ts)
- [src/lib/accelerator/trust-policy/discovery.ts](../src/lib/accelerator/trust-policy/discovery.ts)
- [src/lib/accelerator/trust-policy/field-policy.ts](../src/lib/accelerator/trust-policy/field-policy.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/resolve-member-profile.ts`
- `src/lib/accelerator/discord-agent/trust.ts`
- `src/lib/accelerator/discord-agent/audit.ts`

### Banned Files

- [src/lib/accelerator/founder-network.ts](../src/lib/accelerator/founder-network.ts)
- [src/lib/accelerator/notifications/founder-campaign-deliveries.ts](../src/lib/accelerator/notifications/founder-campaign-deliveries.ts)

### Deliverables

- identity resolution contract
- explicit self-vs-general query resolution logic
- disclosure filter for member-facing answers
- ambiguity and failure audit output

### Acceptance Criteria

- self-specific answers require stronger identity confidence than generic search
- sensitive fields remain blocked
- ambiguous identity produces safe fallback behavior

### Reject If

- self-profile update or answer flows can proceed on weak identity confidence
- trust filtering is skipped for cross-founder answers
- disclosure decisions are buried in JSX or prompt-only logic

### Required Tests

- unit tests for identity confidence rules
- unit tests for disclosure filtering
- route/runtime tests for ambiguous identity scenarios

---

## DIS6: Wire Directory Search And Startup Help To Discord

### Goal

Make the Discord agent genuinely useful by wiring it to existing directory and match capabilities without duplicating ownership.

### Layer Unblocked

`identity-safe runtime -> real networking help`

### Allowed Existing Files

- [src/lib/accelerator/founder-network.ts](../src/lib/accelerator/founder-network.ts)
- [src/app/api/accelerator/network-directory/infer/route.ts](../src/app/api/accelerator/network-directory/infer/route.ts)
- [src/lib/accelerator/network-directory/inference.ts](../src/lib/accelerator/network-directory/inference.ts)
- [src/lib/accelerator/tenant-controller/build-controller-recommendations.ts](../src/lib/accelerator/tenant-controller/build-controller-recommendations.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/search.ts`
- `src/lib/accelerator/discord-agent/help.ts`

### Banned Files

- [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)
- [src/app/dashboard/accelerator/campaigns/page.tsx](../src/app/dashboard/accelerator/campaigns/page.tsx)

### Deliverables

- one directory-search adapter for Discord
- one founder-match adapter for Discord
- one startup-help adapter grounded in founder datapack context

### Acceptance Criteria

- directory results come from existing loaders/inference paths
- founder recommendations come from tenant-controller-backed logic
- startup-help guidance stays grounded in current profile context

### Reject If

- PR reimplements directory search directly in Discord modules
- PR invents a second matching score path
- startup advice ignores current founder profile context

### Required Tests

- unit tests for Discord search adapter behavior
- route tests for search and match question handling
- regression tests proving existing founder-network contract remains intact

---

## DIS7: Add Discord As A Campaign Channel

### Goal

Make Discord a real channel for update-request and context-refresh campaigns.

### Layer Unblocked

`campaign system -> Discord delivery channel`

### Allowed Existing Files

- [src/lib/accelerator/notifications/founder-campaigns.ts](../src/lib/accelerator/notifications/founder-campaigns.ts)
- [src/lib/accelerator/notifications/build-founder-campaign-console-data.ts](../src/lib/accelerator/notifications/build-founder-campaign-console-data.ts)
- [src/app/api/accelerator/founder-campaigns/route.ts](../src/app/api/accelerator/founder-campaigns/route.ts)
- [src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx](../src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx)

### Allowed New Files

- `src/lib/accelerator/notifications/founder-campaign-discord-deliveries.ts`
- `src/lib/accelerator/discord-agent/campaigns.ts`

### Banned Files

- [src/lib/accelerator/tenant-controller/build-founder-match-edges.ts](../src/lib/accelerator/tenant-controller/build-founder-match-edges.ts)
- [src/lib/accelerator/network-directory/load.ts](../src/lib/accelerator/network-directory/load.ts)

### Deliverables

- Discord delivery option for update campaigns
- campaign copy framing for Discord prompts
- target-preview compatibility with Discord channel delivery
- audit path that records Discord-based request sends

### Acceptance Criteria

- campaign console can target Discord where allowed
- update-request purpose can route through Discord
- campaign events still remain the source of truth for outbound sends

### Reject If

- campaign delivery logic is hidden only inside the Discord route
- Discord sends bypass campaign event creation
- UI exposes Discord as a channel without target validation

### Required Tests

- unit tests for campaign-to-Discord delivery selection
- route tests for Discord campaign creation path
- target-resolution regression tests

---

## DIS8: Turn Discord Replies Into Structured Founder Update Proposals

### Goal

Convert member replies from Discord update requests into structured founder update proposals instead of raw text blobs.

### Layer Unblocked

`Discord reply -> reviewable structured update`

### Allowed Existing Files

- [src/app/api/webhooks/discord/route.ts](../src/app/api/webhooks/discord/route.ts)
- [src/lib/accelerator/founder-profile-draft.ts](../src/lib/accelerator/founder-profile-draft.ts)
- [src/lib/controller/](../src/lib/controller)

### Allowed New Files

- `src/lib/accelerator/discord-agent/extract-update.ts`
- `src/lib/accelerator/discord-agent/proposals.ts`
- `src/lib/accelerator/discord-agent/reply-context.ts`

### Banned Files

- [src/lib/accelerator/network-directory/inference.ts](../src/lib/accelerator/network-directory/inference.ts)
- [src/lib/accelerator/tenant-controller/build-controller-recommendations.ts](../src/lib/accelerator/tenant-controller/build-controller-recommendations.ts)

### Deliverables

- one reply classification model
- one field-extraction model
- one proposal-creation path tied to:
  - portal id
  - campaign id if present
  - Discord message id
  - source user id

### Acceptance Criteria

- reply text becomes a structured proposal or confirmable preview
- unsupported replies fail safely and ask for clarification
- proposal payload stays widget/field scoped instead of becoming a blob

### Reject If

- reply text directly mutates founder truth
- proposals are stored without message/source provenance
- extraction logic is buried only in prompts with no typed output contract

### Required Tests

- unit tests for reply classification
- unit tests for extraction normalization
- route/runtime tests for proposal creation from Discord replies

---

## DIS9: Route Approved Discord Updates Through Controller Writeback

### Goal

Make approved Discord-origin updates refresh canonical founder truth and downstream intelligence without bypassing existing write semantics.

### Layer Unblocked

`proposal approval -> canonical datapack refresh`

### Allowed Existing Files

- [src/lib/controller/dispatch-event.ts](../src/lib/controller/dispatch-event.ts)
- [src/app/api/controller/dispatch/route.ts](../src/app/api/controller/dispatch/route.ts)
- [src/lib/accelerator/background-jobs/request-analytics-health-refresh.ts](../src/lib/accelerator/background-jobs/request-analytics-health-refresh.ts)
- [src/lib/accelerator/tenant-controller/dispatch-tenant-controller-event.ts](../src/lib/accelerator/tenant-controller/dispatch-tenant-controller-event.ts)

### Allowed New Files

- `src/lib/accelerator/discord-agent/apply-proposal.ts`
- `src/lib/accelerator/discord-agent/events.ts`

### Banned Files

- [src/components/accelerator/shell/GenericFounderUtilityRail.tsx](../src/components/accelerator/shell/GenericFounderUtilityRail.tsx)
- [src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx](../src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx)

### Deliverables

- one approved-update application path
- one canonical controller event path for Discord-origin updates
- one datapack refresh linkage
- one tenant-controller refresh trigger

### Acceptance Criteria

- approved updates change the real founder datapack
- tenant-controller can refresh from the updated truth
- the write path remains auditable and replayable

### Reject If

- PR writes founder fields directly inside the Discord route
- tenant-controller refresh is forgotten after successful mutation
- update application depends on client-only UI state

### Required Tests

- unit tests for controller event payload generation
- route/service tests for approved-update application
- regression tests for datapack refresh side effects

---

## DIS10: Add Inspector, Review, And Operational Surfaces

### Goal

Close the product loop so operators can see Discord status, pending updates, and recent bot behavior from product surfaces.

### Layer Unblocked

`runtime + mutation -> operator manageability`

### Allowed Existing Files

- [src/components/accelerator/shell/GenericFounderUtilityRail.tsx](../src/components/accelerator/shell/GenericFounderUtilityRail.tsx)
- [src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx](../src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx)
- [src/app/dashboard/accelerator/campaigns/page.tsx](../src/app/dashboard/accelerator/campaigns/page.tsx)
- [src/app/dashboard/accelerator/settings/page.tsx](../src/app/dashboard/accelerator/settings/page.tsx)

### Allowed New Files

- `src/components/accelerator/shell/discord-agent/InspectorPanel.tsx`
- `src/components/dashboard/accelerator/discord-agent/*`
- `src/lib/accelerator/discord-agent/inspector.ts`

### Banned Files

- [src/lib/accelerator/network-directory/inference.ts](../src/lib/accelerator/network-directory/inference.ts)
- [src/lib/accelerator/founder-network.ts](../src/lib/accelerator/founder-network.ts)

### Deliverables

- portal-side inspector summary
- operator-side recent activity / pending review panel
- unresolved identity and failed parse surfacing
- recent Discord-origin mutation visibility

### Acceptance Criteria

- operator can inspect what the agent last did
- operator can find pending Discord-origin founder updates
- product surfaces explain failures without needing raw logs

### Reject If

- the only observability path is console logging
- the inspector invents fake activity state from local client memory
- operator-facing review still requires ad hoc database inspection

### Required Tests

- component tests for inspector states
- route/service tests for inspector data selectors
- regression tests for pending-review visibility

## Acceptance Demo Script

This checklist is only complete when the team can demonstrate the following end-to-end script:

1. Open a founder portal in edit mode.
2. Expand the Discord dropdown.
3. Connect Discord and save config.
4. Ask the Discord agent: `Who in BFN should I talk to about fundraising?`
5. Receive tenant-controller-grounded results with safe explanations.
6. Launch a Discord `context_refresh` or `update_request` campaign.
7. Reply in Discord with a new startup update.
8. Watch the system create a structured proposal or confirmation prompt.
9. Approve or confirm the update.
10. Verify the canonical founder datapack changes.
11. Verify follow-up search/match behavior reflects the new data.
12. Inspect the action from the portal or operator surface.

## Manual Review Questions

Reviewer must confirm:

1. Is the configuration owner truly the portal edit-mode surface?
2. Is the Discord runtime a consumer of saved config rather than a hidden side system?
3. Are cross-founder answers grounded in safe discovery and tenant-controller outputs?
4. Are founder-specific updates still controller-backed?
5. Can the campaign system explain why a Discord update request was sent?
6. Can the operator explain why a Discord reply changed founder truth?
7. Did this avoid creating a second search/match or mutation stack?

## Reject The Initiative If

Reject the initiative or stop the current PR sequence if:

- the bot becomes useful only by bypassing trust policy
- the product requires direct-write founder mutation to feel responsive
- edit-mode ownership is abandoned in favor of a dashboard-only admin flow
- campaign delivery and reply handling create a second disconnected founder-update system
- directory search or match logic gets duplicated in Discord-specific files
