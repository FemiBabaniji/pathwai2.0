# BFN Discord Agent In Portal Edit Mode PRD

Status: Draft  
Owner: Product  
Last Updated: 2026-05-03

Primary references:

- [BFN_DISCORD_AGENT_PORTAL_EDIT_MODE_STRICT_PR_CHECKLIST.md](./BFN_DISCORD_AGENT_PORTAL_EDIT_MODE_STRICT_PR_CHECKLIST.md)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](./FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md)
- [OPERATOR_WORKSPACE.md](./OPERATOR_WORKSPACE.md)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](./TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md)
- [BFN_PORTAL_EDITOR_DISCORD_AGENT_PLAN.md](./BFN_PORTAL_EDITOR_DISCORD_AGENT_PLAN.md)

## 1. Product Summary

BFN should let an operator open a founder portal in edit mode, expand a dropdown, connect Discord, and activate a Discord agent for that founder networking portal.

That agent should do three jobs:

1. help members chat with an AI agent about their startup, profile, and networking needs
2. search the BFN directory and suggest relevant people, mentors, and intros
3. participate in campaign-driven update requests so member replies can flow back into the founder datapack through an auditable controller path

This feature should feel like:

- a portal capability configured from the portal page
- a founder networking assistant that lives in Discord
- a safe extension of the datapack and tenant-controller model

It should not feel like:

- a generic standalone Discord bot
- a separate CRM
- an uncontrolled AI that rewrites founder-visible truth without review

## 2. Problem Statement

Today, BFN has strong portal truth and emerging networking intelligence, but it is still mostly pulled through portal and dashboard surfaces.

That creates four gaps:

1. Members already live in Discord, but the networking intelligence does not.
2. Operators can send campaigns, but replies are not yet a clean datapack update path inside the same product story.
3. Founder updates often require a portal visit, which lowers response rates.
4. Cross-portal search and startup support are available in product logic, but not yet in a conversational community surface.

## 3. Product Goals

- Let operators enable and configure Discord from the founder portal page in edit mode.
- Let members ask the Discord agent questions about:
  - who someone is
  - what they are building
  - who they should connect with
  - how to improve their startup/networking profile
- Let the Discord agent use the tenant directory and tenant-controller outputs for answers.
- Let campaign flows use Discord as an update request channel in addition to email and portal.
- Let a member reply to a Discord update request and have that response become a structured datapack update through a safe proposal/confirm pipeline.
- Keep portal truth, datapack truth, campaign truth, and tenant-wide search/matching in sync.

## 4. Non-Goals

- This is not a free-form community management bot.
- This is not a moderation bot.
- This is not an auto-DM system with no operator controls.
- This is not a direct-write shortcut into arbitrary founder profile fields.
- This is not a second search system separate from the tenant controller.

## 5. Target Personas

### Persona A: BFN Operator

Needs:

- a fast way to connect Discord from the portal page
- confidence that the bot is answering from real portal and directory truth
- a way to send update campaigns through Discord
- visibility into what the bot said and what changed

### Persona B: Founder / Member

Needs:

- an easy way to ask networking questions in Discord
- help figuring out who to meet and why
- startup help based on their profile and current asks
- an easy way to reply to update requests without logging into a separate tool

### Persona C: Tenant Controller / System

Needs:

- stable portal truth inputs
- safe discovery-only outputs for member-facing answers
- explicit proposal and mutation events for profile updates
- no duplicate matching or normalization path

## 6. Core Product Thesis

The founder portal should not be limited to a webpage.

The portal should become the control surface for founder truth and the source for a connected set of interaction surfaces:

- portal page
- Discord agent
- campaign/update workflows

The operator configures this once in the portal edit mode, and the system reuses the same truth across all surfaces.

## 7. Experience Overview

```text
operator opens founder portal in edit mode
-> opens utility dropdown
-> chooses Connect Discord
-> authorizes guild/channels and configures the agent
-> publishes config
-> members chat with the Discord agent
-> agent answers from directory + founder datapack + tenant-controller outputs
-> operator launches update campaign or agent triggers refresh request
-> member replies in Discord
-> AI structures the reply into widget-scoped update proposal
-> member confirms or operator reviews based on policy
-> controller updates canonical datapack
-> tenant-controller refreshes search and match outputs
```

## 8. UX Placement Requirement

The feature must live in the portal page in edit mode.

### Required placement

- inside the existing edit-mode utility surface on the founder portal page
- as a dropdown or expandable control, not as a separate dashboard-first workflow

### Recommended first-pass placement

- add a new `Channels` or `Connect` control beside existing edit-mode utility actions
- inside that dropdown, show:
  - `Discord`
  - connection state
  - enabled/disabled state
  - channel selection
  - agent capability toggles
  - campaign/update behavior controls

### Why this placement matters

- the operator mentally connects Discord to the live portal they are editing
- channel configuration stays close to the founder profile context
- the feature feels like a portal extension, not a separate admin product

## 9. PRD List

The feature should be delivered as the following PRD slices.

## PRD-1: Edit-Mode Dropdown For Discord Connection

### Goal

Let an operator connect and configure Discord directly from the portal page in edit mode.

### User story

As a BFN operator editing a founder portal, I want to open a dropdown, connect Discord, and turn on a founder networking agent without leaving the page.

### Requirements

1. In edit mode, the portal page must show a new dropdown entry for `Discord agent`.
2. The dropdown must show one of these states:
   - `Not connected`
   - `Connected but disabled`
   - `Connected and active`
   - `Configuration incomplete`
   - `Connection error`
3. The dropdown must allow:
   - connect Discord
   - disconnect Discord
   - choose guild
   - choose allowed channels
   - enable or disable the agent
   - preview capabilities
4. The dropdown must store configuration in the same portal/editor configuration system, not in ad hoc client-only state.
5. The dropdown must support both:
   - founder-specific override
   - template or tenant default when available later

### Acceptance criteria

- operator can connect a Discord workspace from the portal edit mode
- operator can save the config without leaving the portal page
- publish state reflects whether Discord agent config is live

## PRD-2: Discord Agent Capability Configuration

### Goal

Give operators clear controls over what the Discord agent can do.

### User story

As an operator, I want to decide whether the Discord agent can search the directory, suggest intros, help with startup questions, or request updates.

### Required settings

- `Enable Discord agent`
- `Allowed guild`
- `Allowed channel list`
- `Reply mode`
  - mention only
  - slash command only
  - mention and slash command
- `Agent persona`
- `Capabilities`
  - founder profile summary
  - startup help
  - directory search
  - founder matching
  - mentor matching
  - intro suggestion
  - update request handling
- `Trust controls`
  - discovery-safe answers only
  - no contact info sharing
  - no private links sharing
  - require confirmation for profile updates
  - escalate ambiguous identity

### Acceptance criteria

- every capability can be toggled independently
- unsafe capabilities default off
- settings are visible in edit mode and inspector mode

## PRD-3: Member Chat Experience In Discord

### Goal

Let a member talk to the Discord agent naturally and get useful networking/startup help.

### User story

As a member, I want to ask the Discord agent who I should talk to, what another founder is building, and how to improve my startup profile.

### Supported question types in phase 1

- `Who should I meet for fundraising?`
- `Who in BFN is working on climate / fintech / health?`
- `Summarize my startup profile`
- `What support areas should I make clearer?`
- `How can I improve my profile for better matches?`
- `Who are strong mentor matches for me?`

### Chat behavior requirements

1. The agent must answer in short, useful, networking-first language.
2. The agent must ground startup and founder answers in:
   - published founder datapack truth
   - discovery-safe tenant directory projections
   - tenant-controller outputs
3. The agent must not reveal:
   - founder email
   - founder phone
   - private schedule links
   - operator-only profile notes
4. When identity is unclear, the agent must ask a clarifying question instead of guessing.
5. When a question is outside scope, the agent must redirect cleanly.

### Acceptance criteria

- member can get useful answers in Discord without opening the portal
- answers feel clearly tied to BFN networking and startup support
- sensitive information is not exposed

## PRD-4: Directory Search And Networking Match Assistant

### Goal

Use existing BFN directory and tenant-controller intelligence inside Discord.

### User story

As a member, I want the Discord agent to search the BFN directory and explain who is relevant to me and why.

### Product requirements

1. Search must use the existing tenant directory truth model.
2. Match suggestions must use tenant-controller outputs rather than page-local heuristics.
3. Every result should include:
   - founder name
   - startup name
   - one-line relevance explanation
   - 1-3 reasons
4. The agent should support both:
   - direct search by topic or industry
   - contextual search based on the asking founder’s profile
5. The agent should be able to explain:
   - why a match is suggested
   - what signal is missing if results are weak

### Example interactions

- `Who should I connect with for customer discovery?`
- `Who in BFN is strong on GTM?`
- `I need intros to founders dealing with hospitals.`
- `Why did you recommend Bianca Reed?`

### Acceptance criteria

- the agent can return ranked relevant founders
- the explanation is concrete, not generic AI filler
- results reflect safe discovery projections only

## PRD-5: Startup Help Assistant

### Goal

Let the Discord agent provide lightweight startup support grounded in the founder’s current portal context.

### User story

As a founder, I want to ask the Discord agent for help refining my profile, sharpening my asks, or identifying what information is missing for better support.

### In-scope support behaviors

- summarize current startup positioning
- identify missing profile signal
- suggest stronger support-area framing
- suggest better networking ask language
- explain why the profile is not matching well
- recommend what to update next

### Out-of-scope support behaviors

- full strategic consulting with no grounding
- legal advice
- financial advice pretending to be expert review
- hidden rewriting of founder truth

### Acceptance criteria

- the assistant improves clarity and actionability for members
- answers remain grounded in current founder and startup context
- the agent does not invent facts not present in the profile or safe sources

## PRD-6: Campaign Studio Integration For Discord Update Requests

### Goal

Make Discord a first-class campaign channel for profile-refresh and startup update requests.

### User story

As an operator, I want to send a BFN update request through Discord so members can reply in the channel or DM and keep their profiles current.

### Required campaign integration

The current founder campaign system already supports purposes such as:

- `portal_ready`
- `stale_profile_nudge`
- `context_refresh`
- `update_request`

This feature must add Discord as a delivery and response surface for:

- `context_refresh`
- `update_request`
- optionally `stale_profile_nudge`

### Campaign authoring requirements

From the operator side, a campaign should support:

- choose Discord as a channel
- choose public channel, private thread, or DM mode
- choose target segment
- preview who will receive it
- choose request style
  - broad update request
  - structured progress update
  - targeted widget refresh
- preview the prompt the Discord agent will send

### Member-facing message requirements

The Discord request should:

- state why the update is being requested
- state what kind of response is useful
- optionally ask targeted structured questions
- make it obvious that replying will update the founder profile after review/confirmation

### Acceptance criteria

- operator can send a Discord update request from campaign tooling
- campaign audit still records the request
- member replies are tied back to the campaign and founder record

## PRD-7: Discord Reply To Datapack Update Flow

### Goal

Turn a member’s Discord reply into a safe structured profile update.

### User story

As a founder, I want to reply to the Discord agent with my latest progress or updated asks and have that reflected in my founder profile without re-entering everything manually.

### Product principle

The reply should update the datapack, but only through a controlled mutation path.

### Required flow

1. Member replies in Discord.
2. System links the reply to:
   - tenant
   - campaign or thread context when present
   - founder profile / portal record
3. AI classifies the reply:
   - general update
   - traction update
   - support ask update
   - goal update
   - networking preference update
   - unrelated / unsupported
4. AI extracts candidate structured fields.
5. System creates a widget-scoped proposal.
6. System chooses the next step based on trust policy:
   - founder confirmation required
   - operator review required
   - safe auto-apply for low-risk fields if allowed in future
7. Controller applies approved change to canonical founder truth.
8. Datapack and published snapshot refresh.
9. Tenant-controller refresh runs as needed.

### Required UX for member confirmation

When appropriate, the agent should respond with a short preview like:

- `I found 3 profile updates from your message. Apply them?`
- `I can update your traction summary and open-to signals. Confirm?`

### Update targets in phase 1

Prefer fields such as:

- traction summary
- current ask
- support areas
- open-to
- goals
- program milestones
- founder summary phrasing

Do not auto-write fields such as:

- email
- phone
- sensitive notes
- operator-only assessments

### Acceptance criteria

- member reply creates a structured update path
- changes are auditable
- canonical datapack is updated through the controller path
- downstream search and matching reflect the new data

## PRD-8: Identity Resolution And Founder Mapping

### Goal

Ensure the system knows which founder profile a Discord user is allowed to influence or ask self-specific questions about.

### User story

As the system, I need to know whether Discord user `X` is Alicia from Atlas Health or just another member asking about Atlas Health.

### Identity requirements

The system must support:

- explicit Discord user to portal mapping
- founder portal slug mapping
- founder name fallback for low-risk discovery queries
- startup name fallback for low-risk discovery queries

### Identity policy

- self-profile update actions require explicit identity confidence
- general directory search can use lower-confidence non-self identity
- ambiguous self-update attempts must be blocked and escalated

### Acceptance criteria

- wrong-profile updates are prevented
- self-specific profile summaries are not returned for the wrong person
- operator can inspect mapping failures

## PRD-9: Portal Edit Mode Inspector And Activity Log

### Goal

Make the feature manageable from the portal edit mode.

### User story

As an operator, I want to see whether the Discord agent is working, what it last did, and whether any updates are waiting for review.

### Required inspector items

- connection status
- last guild sync status
- last handled Discord message
- last update proposal created
- unresolved identity mappings
- campaign requests awaiting response
- failed reply parses
- pending founder confirmations
- recent datapack updates triggered from Discord

### Acceptance criteria

- operator can diagnose issues from the portal page
- operator does not need raw logs for normal support tasks

## PRD-10: Permissions, Trust, And Safety

### Goal

Preserve member trust while making Discord useful.

### Required rules

1. Member-facing answers must use discovery-safe projections for cross-founder data.
2. The agent must never expose private founder contact data in public or semi-public Discord responses.
3. Self-profile updates require high-confidence identity mapping.
4. Profile mutations must remain proposal-backed or controller-confirmed.
5. The system must retain audit metadata:
   - message source
   - campaign source if any
   - extracted fields
   - confirmation or approval path
   - final mutation event

### Acceptance criteria

- no hidden direct-write path exists
- sensitive information remains protected
- operator can explain why any update happened

## 10. Screen And State Spec

## Screen A: Portal Page In Edit Mode

Purpose:

- configure Discord from the founder portal page

Required elements:

- utility dropdown trigger
- `Discord agent` row
- connection badge
- configure state
- save/publish actions
- inspector shortcut

## Screen B: Discord Agent Dropdown

Purpose:

- let the operator connect and configure the agent quickly

Sections:

- connection
- channels
- capabilities
- update request settings
- trust settings
- recent activity preview

## Screen C: Discord Member Chat

Purpose:

- help members with networking and startup support

States:

- welcome
- ask question
- show results
- ask clarifying question
- show no-result explanation
- show escalation

## Screen D: Discord Update Request Thread

Purpose:

- collect structured updates through conversational replies

States:

- initial request
- member reply received
- extraction preview
- confirmation prompt
- applied successfully
- needs operator review
- parse failed / ask follow-up

## Screen E: Operator Review Surface

Purpose:

- review Discord-originated update proposals

States:

- pending
- approved
- rejected
- edited then approved

## 11. Functional Requirements

### FR-1 Connection And Setup

- system supports Discord auth/connection
- system can save guild and channel configuration
- system can enable/disable the agent per portal

### FR-2 Conversational Search

- agent can search safe BFN directory data
- agent can answer contextual founder match questions

### FR-3 Startup Help

- agent can give concise startup and profile guidance

### FR-4 Campaign Delivery

- campaigns can target Discord as a delivery surface

### FR-5 Reply Ingestion

- replies can be parsed into structured update proposals

### FR-6 Controller Mutation

- approved updates write through the canonical datapack path

### FR-7 Auditability

- all Discord-originated actions are inspectable

## 12. Data Model Requirements

### New or extended configuration objects

- `discordAgentConfig`
- `discordCampaignDeliveryConfig`
- `discordIdentityMap`
- `discordUpdateRequestContext`

### New or extended runtime records

- `discord_conversation_event`
- `discord_identity_resolution_audit`
- `discord_update_proposal`
- `discord_campaign_response`

### Datapack update linkage requirements

Each Discord-originated datapack mutation must retain:

- source channel
- source message id
- source user id
- campaign id when present
- proposal id
- controller event id

## 13. Event Requirements

Suggested event family:

- `discord_agent_connected`
- `discord_agent_enabled`
- `discord_agent_message_received`
- `discord_agent_reply_sent`
- `discord_agent_identity_ambiguous`
- `discord_agent_search_executed`
- `discord_agent_match_suggested`
- `discord_update_request_sent`
- `discord_update_reply_received`
- `discord_update_proposal_created`
- `discord_update_confirmed`
- `discord_update_applied_to_datapack`

## 14. Success Metrics

### Adoption

- number of portals with Discord enabled
- number of active Discord conversations per week
- number of members who ask at least one question

### Networking value

- number of directory searches
- number of match suggestions viewed
- number of intro recommendations acted on

### Update quality

- response rate to Discord update campaigns
- percentage of replies converted into structured proposals
- percentage of proposals confirmed/applied
- time from request to datapack refresh

### Trust and reliability

- ambiguous identity rate
- failed parse rate
- rejected proposal rate
- privacy incident count

## 15. Rollout Recommendation

### Phase 1

- edit-mode dropdown
- Discord connection
- read-only networking and startup help
- directory search and founder matching

### Phase 2

- campaign delivery through Discord
- reply ingestion and structured update proposal path

### Phase 3

- founder confirmation in Discord
- richer operator inspector and review queue
- optional low-risk auto-apply experiments only if trust metrics are strong

## 16. Risks And Tradeoffs

### Risk 1: Identity confusion

Mitigation:

- explicit mapping
- no self-updates without high confidence

### Risk 2: Privacy leakage

Mitigation:

- discovery-safe projection only
- no contact detail sharing

### Risk 3: Bad AI updates

Mitigation:

- proposal-first mutation model
- confirmation and operator review paths

### Risk 4: Product complexity

Mitigation:

- keep first release narrow
- use the portal edit dropdown as the control center

## 17. Product Decision Summary

This feature should ship because it extends BFN’s strongest assets:

- live founder portal truth
- tenant-wide networking intelligence
- campaign-driven founder engagement

The right product shape is not:

- “add a Discord bot”

The right product shape is:

- “let the founder portal spawn a Discord networking agent that can answer questions, run safe search, and turn update replies into controlled datapack improvements.”
