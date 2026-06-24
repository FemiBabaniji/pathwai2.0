# BFN Portal Editor Discord Agent Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-05-03

Primary references:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](./FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](./FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](./TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md)

## 1. Goal

Add a first-class Discord agent capability to the BFN portal editor so operators can configure a member-facing networking assistant without leaving the editor.

The Discord agent should:

- converse with BFN members in Discord
- answer networking and profile questions from published portal truth
- use tenant-controller outputs for search, matching, and intro suggestions
- preserve the controller-first mutation model
- avoid exposing private founder data in chat

## 2. Current Baseline

The main architectural pieces already exist, but they are split across different surfaces:

- the current editor route at [src/app/dashboard/portal-editor/page.tsx](/Users/femiade/CoArray/src/app/dashboard/portal-editor/page.tsx:1) is still hospitality-first
- the live accelerator portal assistant already reads `acceleratorDataPack` in [src/app/api/portal/[slug]/assistant/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/assistant/route.ts:1)
- founder networking and portfolio matching already run through [src/lib/accelerator/founder-network.ts](/Users/femiade/CoArray/src/lib/accelerator/founder-network.ts:1)
- tenant-wide cross-portal intelligence already lives in [src/lib/accelerator/tenant-controller/](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/index.ts:1)
- Discord ingestion already exists in [src/app/api/webhooks/discord/route.ts](/Users/femiade/CoArray/src/app/api/webhooks/discord/route.ts:1)

That means the plan should not invent a second truth layer. The editor should configure a Discord surface that consumes:

- published accelerator portal truth for one founder
- tenant-controller outputs for cross-member intelligence

## 3. Product Framing

Inside the portal editor, Discord should be treated as:

- a configurable interaction channel
- a consumer of portal datapack and controller outputs
- an automation-capable assistant surface

It should not be treated as:

- a separate profile system
- a direct-write bypass into founder-visible truth
- a raw bot-token settings page with no product framing

## 4. Editor Outcome

The BFN operator should be able to open the portal editor and configure:

- whether the Discord agent is enabled
- which guild and channels it serves
- what it is allowed to answer
- how it resolves a member to a portal profile
- whether it can return profile summaries, search results, and intro suggestions
- whether it can create controller proposals for follow-up
- how the assistant behaves when identity is ambiguous or data is missing

The operator should also be able to inspect:

- last successful Discord reply
- unresolved member lookups
- recent agent errors
- intro recommendation volume
- proposal or controller events created from Discord

## 5. Recommended Editor Surface

Add a dedicated `Discord agent` configuration section to the portal editor.

Recommended placement:

- first pass: inside the existing automation/listener configuration panel
- later pass: promoted to its own right-rail editor section once accelerator-specific portal editing is separated cleanly from hospitality-only editing

Recommended editor groups:

### 5.1 Channel Setup

- `Enabled`
- `Discord guild ID`
- `Allowed channel IDs`
- `Reply mode`
- `Mention triggers`
- `Slash command names`

### 5.2 Identity Resolution

- `Resolution strategy`
- `Portal slug mapping policy`
- `Founder name fallback`
- `Startup name fallback`
- `Require explicit self-identification`

Default recommendation:

- use explicit mapping when available
- fall back to founder/startup matching only for low-risk discovery questions
- require explicit identification for self-specific intro questions

### 5.3 Allowed Capabilities

- `Profile summary`
- `Networking search`
- `Founder matching`
- `Mentor matching`
- `Intro recommendation`
- `Controller proposal creation`

### 5.4 Trust And Safety

- `Use published data only`
- `Hide contact data`
- `Hide private scheduling links`
- `Restrict to tenant-member discovery policy`
- `Escalate ambiguous identity`
- `Escalate sensitive requests`

### 5.5 Prompt And Tone

- `Assistant persona`
- `Short answer style`
- `Networking-first guidance`
- `Escalation copy`
- `Editor-defined system instructions`

### 5.6 Inspector Readout

- `Last message handled`
- `Last response status`
- `Last identity resolution result`
- `Last match count`
- `Recent errors`
- `Recent proposals/events emitted`

## 6. Data Contract Plan

Add a typed `discordAgentConfig` block to the accelerator portal editor/template contract.

Suggested shape:

```ts
type AcceleratorDiscordAgentConfig = {
  enabled: boolean;
  tenantSlug: string | null;
  guildId: string | null;
  channelIds: string[];
  replyMode: "mention" | "slash_command" | "mention_and_slash";
  commandNames: string[];
  requireExplicitProfileForSelfQueries: boolean;
  identityResolution: {
    allowPortalSlugLookup: boolean;
    allowFounderNameMatch: boolean;
    allowStartupNameMatch: boolean;
    discordUserPortalMap?: Record<string, string>;
  };
  capabilities: {
    profileSummary: boolean;
    networkingSearch: boolean;
    founderMatching: boolean;
    mentorMatching: boolean;
    introRecommendations: boolean;
    controllerProposals: boolean;
  };
  trustPolicy: {
    audience: "tenant_member";
    usePublishedDataOnly: true;
    allowContactShare: false;
    allowScheduleShare: false;
    requireOperatorEscalationForSensitiveRequests: boolean;
  };
  promptOverrides: {
    persona: string | null;
    answerStyle: string | null;
    escalationCopy: string | null;
  };
};
```

Storage recommendation:

- template-level default config in the accelerator portal template/editor draft
- optional engagement-level override for one founder or cohort
- published compatibility copy in the portal runtime metadata used by the live webhook/service layer

## 7. Runtime Architecture

### 7.1 Source Of Truth

The Discord agent should read:

- published per-portal truth from accelerator snapshots
- tenant-wide discovery-safe projections from the tenant controller

It should not read:

- page-local widget state
- unpublished draft-only editor state
- ad hoc shell-local props

### 7.2 Runtime Flow

Recommended runtime path:

```text
portal editor config
-> published portal/template metadata
-> Discord webhook or interaction adapter
-> Discord agent service
-> published portal datapack or tenant-controller projection
-> response or controller proposal
```

### 7.3 Service Boundaries

Keep route handlers thin.

Recommended modules:

- `src/lib/accelerator/discord-agent/schema.ts`
- `src/lib/accelerator/discord-agent/resolve-member-profile.ts`
- `src/lib/accelerator/discord-agent/respond.ts`
- `src/lib/accelerator/discord-agent/trust.ts`
- `src/lib/accelerator/discord-agent/proposals.ts`

The webhook route at [src/app/api/webhooks/discord/route.ts](/Users/femiade/CoArray/src/app/api/webhooks/discord/route.ts:1) should become an adapter that:

- verifies Discord authenticity
- loads the relevant config
- forwards the message to the Discord agent service
- sends the reply
- records analytics and proposal events

## 8. Capability Plan

### Phase 1: Read-Only Networking Assistant

Ship first:

- profile summaries from discovery-safe published truth
- networking search across BFN members
- founder-match suggestions from tenant-controller outputs
- simple escalation when identity is unknown

Do not ship in phase 1:

- direct data mutation from Discord
- contact info disclosure
- automated outbound intros

### Phase 2: Proposal-Creating Assistant

Add:

- controller-backed intro proposals
- operator-visible follow-up recommendations
- Discord-origin audit trail

All write behavior should remain:

- `propose_only`
- `apply_via_portal_event`

Never:

- mutate founder-visible truth directly from the Discord conversation

### Phase 3: Editor-Native Observability

Add editor inspector panels for:

- conversation health
- failed lookups
- proposal throughput
- configuration drift

## 9. Portal Editor Implementation Order

### Stage 1: Bridge The Editor Model

Goal:

- make accelerator/BFN editor data able to store Discord agent config cleanly

Work:

- introduce typed accelerator editor config for Discord
- decide where accelerator editor state lives relative to the current hospitality-first editor
- avoid hard-coding BFN Discord settings only in env vars

### Stage 2: Add Editor UI Controls

Goal:

- give operators a real configuration surface

Work:

- add `Discord agent` section in the editor
- show capability toggles and trust-policy controls
- add configuration validation and empty/error states

### Stage 3: Add Runtime Service Layer

Goal:

- turn the existing Discord webhook into a real conversational assistant

Work:

- resolve member profile safely
- answer from published portal data
- answer networking queries from tenant-controller outputs
- support mention and slash-command reply modes

### Stage 4: Add Controller Proposal Integration

Goal:

- let Discord create safe next steps without bypassing controller semantics

Work:

- emit tenant-controller or portal-controller proposals for:
  - intro requests
  - follow-up nudges
  - missing profile signal reminders

### Stage 5: Add Inspector And Analytics

Goal:

- make the feature operable from the portal editor

Work:

- recent replies
- failure reasons
- unresolved identity count
- match usage metrics

## 10. Trust Policy Requirements

The Discord agent must use the same discovery-safe posture as the BFN directory.

Use the trust-policy projection layer already reflected in:

- [src/lib/accelerator/network-directory/load.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/load.ts:1)
- [src/lib/accelerator/trust-policy/discovery.ts](/Users/femiade/CoArray/src/lib/accelerator/trust-policy/discovery.ts:1)
- [src/lib/accelerator/trust-policy/field-policy.ts](/Users/femiade/CoArray/src/lib/accelerator/trust-policy/field-policy.ts:1)

Non-negotiable rules:

- no founder email in Discord replies
- no private scheduling links in Discord replies
- no unpublished portal draft state in Discord replies
- no direct founder-visible truth mutation from Discord
- no second matching logic outside tenant-controller outputs

## 11. File Touchpoints

Expected implementation touchpoints:

- editor UI:
  - [src/app/dashboard/portal-editor/page.tsx](/Users/femiade/CoArray/src/app/dashboard/portal-editor/page.tsx:1)
  - [src/components/portal-editor/](/Users/femiade/CoArray/src/components/portal-editor/BrandingSlideOver.tsx:1)
- accelerator assistant and networking:
  - [src/lib/accelerator/assistant/portfolio-assistant.ts](/Users/femiade/CoArray/src/lib/accelerator/assistant/portfolio-assistant.ts:1)
  - [src/lib/accelerator/founder-network.ts](/Users/femiade/CoArray/src/lib/accelerator/founder-network.ts:1)
  - [src/lib/accelerator/tenant-controller/index.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/index.ts:1)
- trust and discovery:
  - [src/lib/accelerator/network-directory/load.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/load.ts:1)
  - [src/lib/accelerator/trust-policy/discovery.ts](/Users/femiade/CoArray/src/lib/accelerator/trust-policy/discovery.ts:1)
- Discord runtime:
  - [src/app/api/webhooks/discord/route.ts](/Users/femiade/CoArray/src/app/api/webhooks/discord/route.ts:1)
  - [src/lib/integrations/clients/discord.ts](/Users/femiade/CoArray/src/lib/integrations/clients/discord.ts:1)

## 12. Acceptance Criteria

This plan is ready to implement when the following are true:

- the editor has a clear `Discord agent` configuration section
- configuration persists in a typed accelerator-compatible template/runtime contract
- Discord answers are grounded in published portal truth and tenant-controller outputs
- self-specific networking questions do not answer from ambiguous identity
- private contact data is never exposed
- any write-like action becomes a reviewable proposal or controller event
- the editor inspector can explain what the agent did recently

## 13. Recommended First Build Slice

If this is implemented incrementally, the best first slice is:

1. add typed `discordAgentConfig`
2. add editor UI for enablement, channels, trust policy, and capabilities
3. add Discord read-only reply service for:
   - `Who is this founder/startup?`
   - `Who in BFN should I connect with?`
   - `Who is working on X?`
4. keep intro creation as `propose_only`

That gives the BFN workspace a real editor-configured Discord networking agent without crossing the controller safety boundary.
