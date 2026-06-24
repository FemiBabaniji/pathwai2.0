# PR 4 — Control Room Live Design

Status: Buildable design (revised — Linear-influenced, all features in)
Last Updated: 2026-04-25

This is the implementation-ready companion to [PR4_CONTROL_ROOM_CUTOVER.md](PR4_CONTROL_ROOM_CUTOVER.md). The cutover doc covers the architecture; this doc covers the actual UI an engineer ships, including AI document generation as a first-class operator surface and AI-agent delegation as a designed hook point for later.

## Constraint

The shell is unchanged: `/dashboard/portal-preview/[engagementId]?controls=1` with the customer canvas on one side and `PortalControlsPanel` on the other. Everything below extends that surface. No new page. No visual rebuild. New sections slot into the existing left rail; new content lives inside the existing right pane.

The existing visual language stays: teal `#0f7f7f` accent, rounded-2xl cards, soft shadows, `SidebarItem` + `SectionTitle` + `SummaryPanel` + drive-style `DocumentCard`, footer attribution. New sections reuse those primitives.

---

## Design Decisions Locked

Everything below is in. The earlier "drop / defer" framing has been resolved — the operator product needs the full set, and Linear's design discipline is what lets them coexist without bloat.

| Feature | Status | Linear pattern applied |
|---|---|---|
| Compact stage strip (top) | In | Linear issue header — title + status pill + meta line, ~70px tall |
| Pending strip | In | Linear inbox — small filter pills with counts, collapses when empty |
| Qualification section | In | Per-domain card stack with inline expand |
| Timeline section | In | Activity feed with grouping headers |
| Notes section | In | Front-style internal comments with cream tint |
| Outputs section (evolved Generator) | In | Linear's structured templates, not freeform forms |
| Actions section | In | Confirmation-modal pattern with customer impact preview |
| Observations section (observe-first AI) | In | Linear preview-product pattern — six observer types, three on display, real notify-when-ready |
| Cmd-K command palette | In | Linear's exact pattern: modal, recent + jump + actions |
| Keyboard shortcut overlay (`?`) | In | Linear's chord-notation cheat sheet |
| Replay toggle | In | Stripe-style banner inside Timeline only, not a global toggle |
| Owner-view toggle | In | Stripe Test/Live discipline — persistent, color-coded, write-disabled |

## Linear Discipline (the rules that make density readable)

Three patterns let Linear pack capability into clean surfaces. All three apply here.

1. **Compact strips, not hero cards.** Linear's issue header is a thin horizontal bar. Same information as a hero card in a third of the vertical space. Apply: the new top stage strip is two lines (~70px), not a 180px hero. The pending strip is one line that collapses to zero.
2. **Hierarchy through weight, not size.** Primary content is bold/full color. Secondary content is muted (`text-zinc-500`). Tertiary is `text-xs text-zinc-400`. Same column, different weights. No headers competing for attention.
3. **Keyboard-first means the UI doesn't have to advertise itself.** With `Cmd-K` doing navigation work, the visual surface stays calm. The sidebar is a thin nav rail; the palette does the search/jump heavy lifting.

These rules apply to every section design below.

---

## Integrated Layout — Linear Density

This is what the operator sees on Maria Reyes's case file. Two thin top strips above the existing panel, sidebar with new sections inserted, main content per-section, footer untouched. Total chrome added above the existing panel: ~100px.

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ DASHBOARD ▸ PORTAL PREVIEW ▸ MARIA REYES                              [ Cmd-K ]  [ ? help ]  │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                │
│  ┌────────────────────────────────────────────┐  ┌──────────────────────────────────────────┐ │
│  │                                            │  │ INTAKE  PACKET  OUTPUTS                   │ │
│  │                                            │  ├──────────────────────────────────────────┤ │
│  │   CUSTOMER CANVAS                          │  │ ┌──────────────────────────────────────┐ │ │
│  │   (HospitalityCorporateBlockTree)          │  │ │ 230 W 23rd St, Unit 8A · Maria Reyes │ │ │
│  │                                            │  │ │ ACTION NEEDED · Updated 12 min ago    │ │ │
│  │   ┌──────────────────────────────────┐     │  │ │ Next: Maria needs to upload HOA       │ │ │
│  │   │ Welcome, Maria                   │     │  │ │       bylaws and STR registration     │ │ │
│  │   │                                  │     │  │ │ [⇄ Owner view]  [↗ Open shared]      │ │ │
│  │   │ Stage: Action needed            │     │  │ └──────────────────────────────────────┘ │ │
│  │   │                                  │     │  │                                          │ │
│  │   │ NEXT STEP                        │     │  │ ┌─ WHAT NEEDS YOU ────────────────────┐ │ │
│  │   │ Upload your HOA bylaws and STR   │     │  │ │ • 1 AI proposal pending (Legal)      │ │ │
│  │   │ registration                     │     │  │ │ • 0 stuck blockers                    │ │ │
│  │   │                          [Upload]│     │  │ │ • 0 documents awaiting your review    │ │ │
│  │   │                                  │     │  │ │ [Review now →]                        │ │ │
│  │   │ Then: Schedule design consult    │     │  │ └──────────────────────────────────────┘ │ │
│  │   │                          [Book]  │     │  │                                          │ │
│  │   │                                  │     │  │ ┌─ SECTIONS ──────┬─ QUALIFICATION ────┐ │ │
│  │   │ Then: Share booking history      │     │  │ │ Overview        │ Per-domain cards    │ │ │
│  │   │                          [Send]  │     │  │ │▸ Qualification  │                      │ │ │
│  │   │                                  │     │  │ │  Timeline       │ ┌─ Legal ──────┐    │ │ │
│  │   └──────────────────────────────────┘     │  │ │  Proposals    1 │ │ BLOCKING      │    │ │ │
│  │                                            │  │ │  Documents      │ │ Needs HOA docs│    │ │ │
│  │  Last fetched 23s ago        [↻ refresh]  │  │ │  Notes          │ │ [AI · 0.87] ▸ │    │ │ │
│  │                                            │  │ │  Outputs (AI)   │ └────────────────┘   │ │ │
│  │                                            │  │ │  Actions        │                      │ │ │
│  │                                            │  │ │  Observation ⌫  │ ┌─ Design ─────┐    │ │ │
│  │                                            │  │ │  Billing        │ │ Needs consult │    │ │ │
│  │                                            │  │ │  Connectors     │ │ [Schedule →]  │    │ │ │
│  │                                            │  │ │  Generator      │ └────────────────┘   │ │ │
│  │                                            │  │ │  Packet         │                      │ │ │
│  │                                            │  │ └─────────────────┴──────────────────────┘ │ │
│  └────────────────────────────────────────────┘  └──────────────────────────────────────────┘ │
│                                                                                                │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

Read it top-to-bottom on the right panel:

1. **Stage strip** — `[Action needed]` pill + property identity + meta line. Owner-view toggle as a small pill. `⌘K` hint on the right. ~70px tall, stays pinned during scroll. Linear's issue header pattern.
2. **Pending strip** — Linear-style filter pills with counts. Collapses entirely when all counts are zero. ~32px tall when present.
3. **Existing tabs** (`INTAKE | PACKET | OUTPUTS`) — unchanged.
4. **Existing sidebar + main split** — sidebar gets new sections inserted between existing ones (Qualification, Timeline, Notes, Outputs, Actions, Observations). Main pane renders the active section. Counts appear on `SidebarItem` exactly like today.
5. **Existing footer** — unchanged. Consultant attribution + version.

Globally available regardless of section:

- `⌘K` opens the command palette (modal overlay)
- `?` opens the keyboard shortcut overlay (modal overlay)
- `O` toggles owner view (with confirmation if pending edits)
- `Esc` closes any active overlay/popover
- Slide-over drawers for event detail and document preview (right-side, dim backdrop)

Both top strips and overlays use the existing visual language: teal accent, `border-zinc-200`, `bg-zinc-50` for strip backgrounds (mirrors the footer treatment), same pill button shapes from Documents section filters.

---

## Section Designs

### 1. Stage Strip (compact, Linear-style)

Component: `src/components/dashboard/portal-controls/strips/StageStrip.tsx`

Pinned to the top of the panel, above the existing tabs. Two lines, ~70px total. Linear's issue header pattern.

```
┌──────────────────────────────────────────────────────────┐
│ [Action needed]  230 W 23rd St · Maria Reyes          ⋯  │
│ #HB-1247 · Sarah K. · updated 12m ago · [⇄ Owner]   ⌘K  │
└──────────────────────────────────────────────────────────┘
```

**Line 1 (primary):**
- Stage pill on the left using the existing `summaryToneClasses("stage")` palette (or `terminal` tone for `not_qualified`)
- Property + owner identity, `text-sm font-medium text-zinc-950`
- Overflow `⋯` menu on the right (export, share, archive)

**Line 2 (secondary, muted):**
- Record short ID (`#HB-1247`) — Linear's `[TEAM-N]` convention
- Owner operator name
- "Updated 12m ago" — relative timestamp
- Owner-view toggle as a small inline pill: `[⇄ Owner]`. When active, the entire panel border tints warm and the toggle pill becomes high-contrast (Stripe Test/Live discipline)
- `⌘K` hint on the far right — clickable, opens the command palette

Props:
```ts
type StageStripProps = {
  recordShortId: string;          // "HB-1247"
  property: { address: string; city: string };
  owner: { name: string };
  stage: LifecycleStage;
  stageLabel: string;
  ownerOperator: { name: string } | null;
  updatedAt: string;
  viewerRole: "operator" | "owner";
  onToggleViewerRole: () => void;
  onOpenCommandPalette: () => void;
};
```

Visual rules:
- Background: `bg-zinc-50 border-b border-zinc-200` — mirrors the existing footer attribution bar
- Stage pill uses the existing `summaryToneClasses` palette
- Owner-view pill is `[⇄ Owner]` muted by default; in owner view it becomes `[⇄ Owner view active]` with the new `pending` tone and the panel border below tints warm
- The next-action information that was in the prior hero card moves into the Overview section's existing `SummaryPanel` where it already lives — no duplication

Why this isn't redundant with Overview:
- The strip carries **identity + stage + operator** at a glance, useful while you're scrolled into Timeline or Notes
- The Overview section's three-column `SummaryPanel` carries **stage + blocker + next action** in detail
- The strip is pinned during scroll; Overview scrolls away

### 1b. Pending Strip (Linear inbox row)

Component: `src/components/dashboard/portal-controls/strips/PendingStrip.tsx`

A single thin row directly below the stage strip. ~32px tall. Renders only when at least one count > 0.

```
┌──────────────────────────────────────────────────────────┐
│ Pending: [1 proposal · Legal] [0 stuck] [0 docs review] │
└──────────────────────────────────────────────────────────┘
```

Each chip uses the existing pill button pattern from the Documents section's filter row. Active chips use teal `#0f7f7f` background; zero-count chips are muted zinc and non-clickable.

Click a pending chip → jumps to the relevant section (proposals → Qualification, stuck → Timeline filtered by blocker, docs review → Outputs).

When all counts are zero: strip collapses to zero height. Linear's empty-inbox reward — no nag, no banner.

Props:
```ts
type PendingStripProps = {
  pendingProposalCount: number;
  pendingProposalDomain: string | null;
  stuckBlockerCount: number;
  documentsAwaitingReviewCount: number;
  onJumpToSection: (section: ControlSection) => void;
};
```

### 2. (Pending strip moved to 1b above)

The "what needs you" surface is now the Pending Strip directly under the stage strip — Linear-style inline pills, not a callout block. See section 1b.

### 3. Qualification Section

Component: `src/components/dashboard/portal-controls/sections/QualificationSection.tsx`

Per-domain cards in `domainPriority` order. Each card has two states.

**Collapsed (default):**

```
┌─ Legal Viability ──────────────── BLOCKING · 2h ago ─────┐
│ Needs compliance docs                                     │
│ "HOA — need bylaws confirming STR allowance"              │
│ [AI · 0.87] 1 pending proposal               [Expand ▾]   │
└──────────────────────────────────────────────────────────┘

┌─ Financial Upside ────────────── BLOCKING · 2h ago ──────┐
│ Needs revenue evidence                                    │
│ "$90k target above 75th percentile market ($84k)"         │
│                                              [Expand ▾]   │
└──────────────────────────────────────────────────────────┘

┌─ Design Potential ─────────────── BLOCKING · 2h ago ─────┐
│ Needs design consult                                      │
│ Sarah edited from AI's "ok" suggestion · 2h ago           │
│                                              [Expand ▾]   │
└──────────────────────────────────────────────────────────┘

┌─ Readiness ────────────────────── BLOCKING · 2h ago ─────┐
│ Ready with inputs                                         │
│ Owner-occupied, 8wk runway                                │
│                                              [Expand ▾]   │
└──────────────────────────────────────────────────────────┘
```

**Expanded (click to expand inline, no modal):**

```
┌─ Legal Viability ──────────────── BLOCKING ──────────────┐
│ [Edit ▾]  [History (3)]                                   │
│                                                           │
│ CURRENT                                                   │
│ Needs compliance docs                                     │
│ "HOA — need bylaws confirming STR allowance"              │
│ Sarah K. · 2h ago · 1 evidence ref                        │
│                                                           │
│ ─── PENDING AI PROPOSAL ────────────────────────────────│
│ [AI · 0.87] hospitality.legal.document_review.v1          │
│ Suggests: ok                                              │
│ "HOA document attached confirms STR permitted              │
│  per section 3.2. 30+ day rentals required."              │
│ Evidence: HOA_bylaws.pdf p.4 §3.2                         │
│ [Approve] [Reject] [Edit & approve]                       │
│                                                           │
│ ─── HISTORY ────────────────────────────────────────────│
│ • Sarah overrode AI proposal · 2h ago                     │
│ • AI proposed "stop" (terminal · 0.93) · 3h ago           │
│ • AI proposed "needs_compliance_docs" (0.95) · 4h ago     │
└──────────────────────────────────────────────────────────┘
```

Edit popover (Notion-style — opens inline, no modal stack):

```
                  ┌────────────────────────────────┐
                  │ Edit Legal Viability decision   │
                  ├────────────────────────────────┤
                  │ Decision                        │
                  │ [needs_compliance_docs ▾]       │
                  │  ok                             │
                  │  needs_compliance_docs (cur)    │
                  │  escalate                       │
                  │  stop (terminal)                │
                  │                                 │
                  │ Rationale                       │
                  │ ┌────────────────────────────┐  │
                  │ │HOA — need bylaws...        │  │
                  │ │                            │  │
                  │ └────────────────────────────┘  │
                  │                                 │
                  │ Evidence                        │
                  │ ☑ Intake field: address         │
                  │ ☐ HOA_bylaws.pdf                │
                  │ [+ Add evidence]                │
                  │                                 │
                  │ ☑ Override prior AI proposal    │
                  │                                 │
                  │ [Cancel]    [⌘↵ Save decision]  │
                  └────────────────────────────────┘
```

When the operator opens edit while a pending AI proposal exists, the popover pre-fills with the AI's suggestion. Submitting unchanged becomes "approve AI suggestion" with provenance preserved (Intercom Resolution Bot pattern).

### 4. AI Document Generation Section (Outputs)

Component: `src/components/dashboard/portal-controls/sections/OutputsSection.tsx`

This is the existing "outputs" tab evolved into the AI document generation surface. Templates are read from `lifecycle_definitions.documentTemplates` (new field, additive).

```
┌─ AI Document Generation ─────────────────────────────────┐
│ Generate documents for Maria's property                   │
├──────────────────────────────────────────────────────────┤
│                                                           │
│ ┌─ Available templates ──────────────────────────────────┐│
│ │                                                         ││
│ │ ┌────────────────┐  ┌────────────────┐  ┌────────────┐││
│ │ │ Viability      │  │ Proposal       │  │ Onboarding ││││
│ │ │ Summary        │  │ Document       │  │ Brief      ││││
│ │ │ (operator)     │  │ (customer)     │  │ (customer) ││││
│ │ │                │  │                │  │            │││
│ │ │ [Generate now] │  │ [Generate now] │  │ Locked: req││││
│ │ │ ~30s           │  │ ~2 min         │  │ qualified  ││││
│ │ └────────────────┘  └────────────────┘  └────────────┘││
│ │                                                         ││
│ └────────────────────────────────────────────────────────┘│
│                                                           │
│ ┌─ Recent runs ──────────────────────────────────────────┐│
│ │                                                         ││
│ │ ┌─────────────────────────────────────────────────────┐││
│ │ │ Viability Summary · v3                              │││
│ │ │ [DRAFT] Generated 8 min ago by AI                   │││
│ │ │ "Maria's property is in NYC, Chelsea zone..."       │││
│ │ │                                                     │││
│ │ │ [Preview] [Edit & regenerate] [Approve & send]     │││
│ │ │                       [Discard draft]               │││
│ │ └─────────────────────────────────────────────────────┘││
│ │                                                         ││
│ │ ┌─────────────────────────────────────────────────────┐││
│ │ │ Proposal · v1                                       │││
│ │ │ [APPROVED] Sent to Maria 14h ago                    │││
│ │ │ Sarah K. approved · Visible on customer portal     │││
│ │ │                                                     │││
│ │ │ [View as customer ↗] [Download PDF]                │││
│ │ └─────────────────────────────────────────────────────┘││
│ │                                                         ││
│ │ ┌─────────────────────────────────────────────────────┐││
│ │ │ Proposal · v0 (superseded)                         │││
│ │ │ [DISCARDED] Sarah edited and regenerated · 14h ago │││
│ │ │ Reason: "Revenue projections too aggressive"        │││
│ │ │ [View archive]                                      │││
│ │ └─────────────────────────────────────────────────────┘││
│ │                                                         ││
│ └────────────────────────────────────────────────────────┘│
│                                                           │
└──────────────────────────────────────────────────────────┘
```

#### Template definition (lifecycle_definition extension)

```json
{
  "documentTemplates": [
    {
      "key": "viability_summary",
      "label": "Viability Summary",
      "audience": "operator",
      "estimatedDuration": 30,
      "requires": [],
      "promptVersion": "hospitality.viability.v2",
      "renderTo": "control_room"
    },
    {
      "key": "proposal",
      "label": "Proposal Document",
      "audience": "customer",
      "estimatedDuration": 120,
      "requires": ["legal_viability:ok", "financial_upside:ok"],
      "promptVersion": "hospitality.proposal.v3",
      "renderTo": "portal_block:generated_document"
    },
    {
      "key": "onboarding_brief",
      "label": "Onboarding Brief",
      "audience": "customer",
      "estimatedDuration": 60,
      "requires": ["stage:qualified"],
      "promptVersion": "hospitality.onboarding.v1",
      "renderTo": "portal_block:generated_document"
    }
  ]
}
```

`requires` gates the "Generate now" button. If unmet, button shows "Locked: requires <X>" with a tooltip explaining what's missing. Onboarding brief is locked until the record is `qualified` and the proposal is approved.

#### Generation flow

```
┌─ Click [Generate now] on Proposal ───────────────────────┐
│                                                           │
│ 1. POST /api/records/:id/document-runs                    │
│    body: { templateKey: "proposal" }                      │
│                                                           │
│ 2. Server creates document_run row (status: queued)       │
│    Emits lifecycle event: document_run_queued             │
│    Returns 202 with runId                                 │
│                                                           │
│ 3. UI immediately renders new card:                       │
│    [QUEUED] Proposal · v2  · just now                     │
│    Position 1 of 1 in queue · ~2 min remaining            │
│                                                           │
│ 4. Background worker picks up the run:                    │
│    - Loads context (record + assessments + evidence)      │
│    - Calls LLM with prompt template                       │
│    - Streams output                                       │
│    - Saves draft document content                         │
│    - Emits lifecycle event: document_run_completed        │
│    - Updates document_run.status = draft                  │
│                                                           │
│ 5. UI receives push (via Supabase realtime channel):      │
│    [DRAFT] Proposal · v2 · 1 min ago                      │
│    [Preview] [Edit & regenerate] [Approve & send]         │
│                                                           │
│ 6. Operator clicks [Preview]:                             │
│    - Slide-over preview pane (right drawer)               │
│    - Renders the generated content                        │
│    - Inline edit affordances on each section              │
│                                                           │
│ 7. Operator clicks [Approve & send]:                      │
│    - Confirmation: "Maria will see this on her portal"    │
│    - Operator confirms                                    │
│    - POST /api/records/:id/document-runs/:runId/approve   │
│    - Document becomes a generated_document block on the   │
│      customer portal                                      │
│    - Emits lifecycle event: document_run_approved         │
│    - Card flips to [APPROVED] state                       │
└──────────────────────────────────────────────────────────┘
```

#### Preview pane (slide-over from right)

```
┌─ Proposal · v2 ─────────────────────────── [Close ✕] ────┐
│                                                           │
│ [Preview]  [Edit]  [Source]                               │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  PROPOSAL FOR 230 W 23RD ST, UNIT 8A                      │
│  Prepared by HB · April 25, 2026                          │
│                                                           │
│  ─────────────────────────────────────                    │
│                                                           │
│  EXECUTIVE SUMMARY                          [Regenerate]  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Maria's 2BR/2BA Chelsea property is well-positioned │  │
│  │ for HB's premium short-term rental program. Based   │  │
│  │ on market comparables and the owner's prior booking │  │
│  │ history, we project annual revenue of $87k...       │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                           │
│  REVENUE PROJECTION                         [Regenerate]  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ • Year 1 conservative: $72,000                       │  │
│  │ • Year 1 target: $87,000                             │  │
│  │ • Comparable market range: $68k - $92k               │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                           │
│  FEE STRUCTURE                              [Regenerate]  │
│  [...]                                                    │
│                                                           │
│  ONBOARDING TIMELINE                        [Regenerate]  │
│  [...]                                                    │
│                                                           │
├──────────────────────────────────────────────────────────┤
│ AI used: claude-opus-4-7  · 2,431 tokens  · $0.07         │
│ Confidence: 0.84  · Sources: 5 evidence refs              │
│                                                           │
│ [Discard]                            [Approve & send →]   │
└──────────────────────────────────────────────────────────┘
```

Per-section regeneration (Notion AI pattern). Operator clicks `[Regenerate]` on the Revenue Projection section, gets a popover:

```
┌─ Regenerate Revenue Projection ─────────┐
│ Optional guidance for AI:                │
│ ┌──────────────────────────────────────┐ │
│ │ Be more conservative on year 1.      │ │
│ │ Use median market data, not 75th.    │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ [Cancel]            [⌘↵ Regenerate]      │
└──────────────────────────────────────────┘
```

Generates only that section, stitches back into the document, increments to v3.

#### Document run statuses

| Status | UI label | Operator action available |
|---|---|---|
| `queued` | [QUEUED] | Cancel |
| `generating` | [GENERATING] (with spinner) | Cancel |
| `draft` | [DRAFT] | Preview, Regenerate, Approve, Discard |
| `approved` | [APPROVED] | View as customer, Download |
| `discarded` | [DISCARDED] | View archive |
| `failed` | [FAILED] (with error) | Retry, Discard |

Each status transition is a lifecycle event (`document_run_queued`, `_generating`, `_completed`, `_approved`, `_discarded`, `_failed`). PR 3's writeback path handles the projection.

#### API endpoints

```
POST   /api/records/:recordId/document-runs
       body: { templateKey, guidance? }
       → 202 { runId }

GET    /api/records/:recordId/document-runs
       → list of runs for this record

GET    /api/records/:recordId/document-runs/:runId
       → single run with content

POST   /api/records/:recordId/document-runs/:runId/regenerate-section
       body: { sectionKey, guidance? }
       → 202 with new version

POST   /api/records/:recordId/document-runs/:runId/approve
       → publishes to customer portal

POST   /api/records/:recordId/document-runs/:runId/discard
       body: { reason }
       → marks as discarded
```

### 5. Timeline Section (with Replay toggle)

Component: `src/components/dashboard/portal-controls/sections/TimelineSection.tsx`

```
┌─ Timeline ──────────────────────────── [Now ▾] ──────────┐
│ [All] [Customer] [AI] [Observations] [Operator] [System]│
├──────────────────────────────────────────────────────────┤
│                                                           │
│ ──── TODAY ──────────────────────────────────────────────│
│                                                           │
│ 🤖 14:32  AI proposed "ok" for Legal Viability            │
│           Confidence 0.87 · HOA_bylaws.pdf                │
│           [View detail →]                                 │
│                                                           │
│ 📤 14:30  Maria uploaded HOA_bylaws.pdf                   │
│           Classified as hoa_document · 2.1 MB             │
│           [View detail →]                                 │
│                                                           │
│ ✏️  12:50  Sarah added a note                             │
│           "Following up with Maria about consult timing"  │
│                                                           │
│ ──── EARLIER TODAY ──────────────────────────────────────│
│                                                           │
│ 🛠️  12:15  Sarah edited Design Potential                  │
│           ok → needs_design_consult                       │
│           Reason: Want video walkthrough                  │
│                                                           │
│ 🤖 12:10  AI proposed "ok" for Design Potential           │
│           Confidence 0.81 · 12 photos                     │
│                                                           │
│ 🤖 12:10  AI proposed "needs_revenue_evidence"            │
│           for Financial Upside · Confidence 0.70          │
│                                                           │
│ 📥 12:05  Maria submitted intake                          │
│           230 W 23rd St, Unit 8A                          │
│                                                           │
│ 👁  12:06  [Observation] Pattern Detector                │
│           HOA section 8.2 language matches 5 prior cases. │
│           4 hit terminal stop, 1 escalated. ~2.3h decide. │
│           [View 5 prior cases →]                          │
│           [📌 Pin] [✕ Dismiss] [💾 Save as evidence]      │
│                                                           │
│ ──── EARLIER ────────────────────────────────────────────│
│ [+ Show 0 earlier events]                                 │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

**Observation entries** (the `👁` rows) are a distinct timeline category produced by observers (see Section 9). Visual treatment uses the existing AI provenance violet tone. Three operator actions per observation:

- **Pin** — stays at the top of the case file until dismissed
- **Dismiss** — hides; trains relevance model (this observer type isn't useful here)
- **Save as evidence** — promotes to `evidence_refs` on the next assessment, joins audit chain

Filter pill `[Observations]` toggles whether observer entries appear in the feed. Default: visible.

Click any entry → slide-over event detail drawer (Stripe pattern):

```
┌─ Event detail ─────────────────────────── [Close ✕] ─────┐
│ assessment_proposed · 14:32:14 UTC                        │
│                                                           │
│ Actor: AI · hospitality.legal.document_review.v1          │
│ Idempotency key: file_uploaded:f8a3b2c...                 │
│ Triggered by: file_uploaded event #4f8a (View →)          │
│                                                           │
│ PAYLOAD                                                   │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ domain: "legal_viability"                            │   │
│ │ decision: "ok"                                       │   │
│ │ confidence: 0.87                                     │   │
│ │ rationale: "HOA document attached confirms..."       │   │
│ │ evidenceRefs: [                                      │   │
│ │   { type: "file", id: "f8a3b2c1", label: "..." }    │   │
│ │ ]                                                    │   │
│ │ proposerMetadata: {                                  │   │
│ │   model: "claude-sonnet-4-6",                        │   │
│ │   prompt_version: "hospitality.legal.v3",            │   │
│ │   processing_time_ms: 1247                           │   │
│ │ }                                                    │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                           │
│ RELATED EVENTS                                            │
│ ← #4f8a file_uploaded (5s before) [View →]               │
│ → none yet                                                │
│                                                           │
│ [Copy event ID]    [Re-dispatch proposer]                 │
└──────────────────────────────────────────────────────────┘
```

Drawer URL is shareable: `?event=<eventId>` so operators can paste a link in Slack.

#### Replay toggle (inside Timeline)

The `[Now ▾]` control in the Timeline section header is the replay surface. Click it to open a dropdown:

```
┌─ Now ──────────────┐
│ ✓ Now              │
│   1 hour ago        │
│   1 day ago         │
│   1 week ago        │
│   ─────────         │
│   Pick date...      │
└─────────────────────┘
```

Picking a past timestamp triggers `?asOf=<iso>` on the case-file fetch. Banner appears across the top of the panel:

```
┌──────────────────────────────────────────────────────────┐
│ ⏱  Viewing as of Apr 24, 2:30 PM · 22 hours ago           │
│   Other sections also show historical state               │
│                              [Return to now →]            │
└──────────────────────────────────────────────────────────┘
```

Visual treatment:
- Panel border tints muted yellow (Stripe TEST DATA pattern, but for time)
- All write actions disabled with tooltip *"Return to now to make changes"*
- Stage strip's `[⇄ Owner]` toggle stays functional — operators can still preview the historical owner view
- Banner stays pinned during scroll
- `Esc` returns to now

This is a contextual replay (lives inside Timeline header) rather than a global toggle. Linear's pattern: history is contextual to the activity feed, not a global mode.

### 6. Documents Section

Same shape as today's `DocumentsSection`, but each document card now shows the audit chain (Carta pattern):

```
┌─ Documents ──────────────────────────────────────────────┐
│ [All] [Required] [Provided] [Generated]                   │
├──────────────────────────────────────────────────────────┤
│                                                           │
│ ┌─────────────────────────────────────────────────────┐  │
│ │ HOA_bylaws.pdf                          [PROVIDED]   │  │
│ │ 2.1 MB · uploaded by Maria · 14:30 today            │  │
│ │                                                     │  │
│ │ Classified as: hoa_document                         │  │
│ │ Evidence for: Legal Viability assessment            │  │
│ │   AI proposed "ok" → Sarah approving (pending)      │  │
│ │                                                     │  │
│ │ [Preview] [Download] [View related events →]        │  │
│ └─────────────────────────────────────────────────────┘  │
│                                                           │
│ ┌─────────────────────────────────────────────────────┐  │
│ │ Property photos · 12 files            [PROVIDED]    │  │
│ │ 18.3 MB total · uploaded by Maria · intake          │  │
│ │                                                     │  │
│ │ Evidence for: Design Potential assessment           │  │
│ │   AI proposed "ok" → Sarah edited to needs consult  │  │
│ │                                                     │  │
│ │ [Preview gallery] [Download all]                    │  │
│ └─────────────────────────────────────────────────────┘  │
│                                                           │
│ ┌─────────────────────────────────────────────────────┐  │
│ │ Revenue statement                       [REQUESTED]  │  │
│ │ Maria has been asked to provide                     │  │
│ │                                                     │  │
│ │ Requested by: Financial Upside assessment           │  │
│ │   needs_revenue_evidence (Sarah, 12:10 today)       │  │
│ │                                                     │  │
│ │ [Send reminder] [Cancel request]                    │  │
│ └─────────────────────────────────────────────────────┘  │
│                                                           │
│ ┌─────────────────────────────────────────────────────┐  │
│ │ Proposal · v1                          [GENERATED]   │  │
│ │ AI · 14h ago · approved by Sarah · sent to portal   │  │
│ │                                                     │  │
│ │ [Open in Outputs ↗]                                 │  │
│ └─────────────────────────────────────────────────────┘  │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

Filter pills: All / Required / Provided / Generated.

### 7. Notes Section (Front-style internal)

Component: `src/components/dashboard/portal-controls/sections/NotesSection.tsx`

```
┌─ Notes ──────────────────────────────────────────────────┐
│                                                           │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [INTERNAL]  Sarah K. · 12:50 today                    │ │
│ │                                                       │ │
│ │ Following up with Maria about consult timing — she   │ │
│ │ asked for evening slots only. Updated Calendly.      │ │
│ │                                                       │ │
│ │ 📎 calendly_screenshot.png                            │ │
│ │                                                       │ │
│ │ [📌 Pin] [Edit] [Delete]                              │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                           │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [INTERNAL]  James L. · yesterday                      │ │
│ │                                                       │ │
│ │ This is the third Chelsea property this month — we   │ │
│ │ should look at building-level patterns.              │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                           │
├──────────────────────────────────────────────────────────┤
│                                                           │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ✏️ Add an internal note (Maria won't see this)        │ │
│ │ ┌────────────────────────────────────────────────┐    │ │
│ │ │                                                │    │ │
│ │ │                                                │    │ │
│ │ └────────────────────────────────────────────────┘    │ │
│ │ [📎 Attach] [@ Mention]            [⌘↵ Post note]    │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

Cream background (`#fdf9f0`), explicit `[INTERNAL]` chip, "Maria won't see this" reminder above the composer. Defense-in-depth visibility cue.

### 8. Operator Actions Section

Component: `src/components/dashboard/portal-controls/sections/ActionsSection.tsx`

```
┌─ Operator Actions ───────────────────────────────────────┐
│                                                           │
│ ┌─ Override stage ──────────────────────────────────────┐│
│ │ Manually transition this case to a different stage    ││
│ │ Current: action_needed                                ││
│ │ [Open override →]                                     ││
│ └───────────────────────────────────────────────────────┘│
│                                                           │
│ ┌─ Escalate ────────────────────────────────────────────┐│
│ │ Route this case to a senior reviewer                  ││
│ │ [Open escalate →]                                     ││
│ └───────────────────────────────────────────────────────┘│
│                                                           │
│ ┌─ Assign to teammate ──────────────────────────────────┐│
│ │ Currently: Sarah K.                                   ││
│ │ [Reassign →]                                          ││
│ └───────────────────────────────────────────────────────┘│
│                                                           │
│ ┌─ Archive ─────────────────────────────────────────────┐│
│ │ Close this case file (terminal — not reversible)      ││
│ │ [Archive →]                                           ││
│ └───────────────────────────────────────────────────────┘│
│                                                           │
└──────────────────────────────────────────────────────────┘
```

Each action opens a confirmation modal with required rationale + a customer-facing impact preview.

Override stage modal:

```
┌─ Override stage ─────────────────────────────────────────┐
│ Current: action_needed                                    │
│                                                           │
│ New stage:                                                │
│ [qualified ▾]                                             │
│                                                           │
│ Rationale (required):                                     │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ Sarah confirmed compliance docs verbally and we      │ │
│ │ agreed Maria can submit the bylaws after the call.   │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                           │
│ ─── CUSTOMER IMPACT ───────────────────────────────────│
│ Maria will see:                                           │
│ "Your property has been qualified! Review your proposal."│
│                                                           │
│ ☐ Notify Maria via email                                  │
│                                                           │
│ [Cancel]              [Override and notify customer →]    │
└──────────────────────────────────────────────────────────┘
```

### 9. Observations Section (observe-first AI)

Component: `src/components/dashboard/portal-controls/sections/ObservationsSection.tsx`

**Product framing:** observe-first, minimal agency. AI doesn't take actions; it watches lifecycle events, references historical context (prior records, evidence chain, decisions, outcomes), and surfaces analyses as timeline observations. Operators read, dismiss, pin, or save-as-evidence. Authority stays with the operator.

This is a sharper product story than "autonomous agents" and aligns with where mature AI-assisted operator tools are converging — Notion AI's inline explanations, Cursor's chat pane, Linear's roadmap of insights. AI as a colleague who whispers observations, not a worker who acts.

```
┌─ Observations ───────────────────────────────────────────┐
│ AI watchers that reference history and surface insights   │
│ Available soon · Subscribe per observer                   │
├──────────────────────────────────────────────────────────┤
│                                                           │
│ ┌────────────────────────────┐ ┌────────────────────────┐│
│ │ Pattern Detector           │ │ Risk Surveyor          ││
│ │                            │ │                        ││
│ │ Watches new events,        │ │ Daily sweep — surfaces ││
│ │ compares to historical     │ │ engagements showing    ││
│ │ patterns, surfaces prior   │ │ risk signals based on  ││
│ │ cases as references.       │ │ historical velocity.   ││
│ │                            │ │                        ││
│ │ Triggers: assessment       │ │ Triggers: stage stalls,││
│ │ proposed, file uploaded    │ │ daily cron             ││
│ │ Available soon             │ │ Available soon         ││
│ │ [✓ Notify when ready]      │ │ [✓ Notify when ready]  ││
│ └────────────────────────────┘ └────────────────────────┘│
│                                                           │
│ ┌────────────────────────────┐ ┌────────────────────────┐│
│ │ Comparable Analyst         │ │ Evidence Connector     ││
│ │                            │ │                        ││
│ │ Surfaces similar past      │ │ Watches uploads, links ││
│ │ decisions when you're      │ │ to similar past evi-   ││
│ │ making a new one — distri- │ │ dence by classification││
│ │ bution + outcomes.         │ │ + content embedding.   ││
│ │                            │ │                        ││
│ │ Triggers: opening edit     │ │ Triggers: file_uploaded││
│ │ Available soon             │ │ Available soon         ││
│ │ [Notify when ready]        │ │ [Notify when ready]    ││
│ └────────────────────────────┘ └────────────────────────┘│
│                                                           │
│ ┌────────────────────────────┐ ┌────────────────────────┐│
│ │ Outcome Predictor          │ │ Operator Coach         ││
│ │                            │ │                        ││
│ │ Forecasts likely outcome   │ │ Watches your decision  ││
│ │ from current state +       │ │ patterns, surfaces     ││
│ │ historical chains.         │ │ gentle suggestions on  ││
│ │                            │ │ AI proposal divergence.││
│ │ Triggers: stage transitions│ │ Triggers: ai_proposal  ││
│ │ Available soon             │ │ Available soon         ││
│ │ [Notify when ready]        │ │ [Notify when ready]    ││
│ └────────────────────────────┘ └────────────────────────┘│
│                                                           │
│ ─────────────────────────────────────────────────────── │
│ Observers ride the lifecycle event ledger.                │
│ Reserved event type: agent_observation_logged.            │
│ Output lands in Timeline as [Observation] entries with    │
│ pin / dismiss / save-as-evidence actions.                 │
│ [Read the observer contract →]                            │
└──────────────────────────────────────────────────────────┘
```

The cards reuse the existing `OutputRow`/card patterns. The "Notify when ready" CTA is a real subscription:

- POST `/api/observers/:observerId/subscribe` writes to `observer_launch_subscriptions`
- When the observer launches, the operator gets an email + in-app notification
- Toggle reflects current subscribed state (✓ when subscribed, plain when not)

Linear's pattern: don't ship empty placeholders; ship structure with real (small) functionality from day one. Subscription data also tells the team which observers operators want first.

#### Designed contract — observers extend the proposer framework

Observers are architecturally **proposers with a different output shape**. PR 2b's framework (registry, dispatcher, routing) gets reused; only the output type changes.

```ts
// src/lib/lifecycle/observers/types.ts (defined in PR 4, no implementations)

export interface Observer {
  id: string;                               // "hospitality.pattern_detector.v1"
  triggers: string[];                       // event types this observer subscribes to
  shouldRun(args: ObserverInput): boolean;
  observe(args: ObserverInput): Promise<ObservationOutput[]>;
}

export interface ObserverInput {
  record: LifecycleRecord;
  definition: TenantLifecycleDefinition;
  evidence: Evidence;
  triggerEvent: { type: string; payload: unknown };
}

export interface ObservationOutput {
  observationType:
    | "pattern"      // Pattern Detector
    | "risk"         // Risk Surveyor
    | "comparable"   // Comparable Analyst
    | "connection"   // Evidence Connector
    | "forecast"     // Outcome Predictor
    | "coaching";    // Operator Coach
  summary: string;                          // one-line headline
  detail: string;                           // longer body
  references: ReferenceLink[];              // links to prior records, evidence, decisions
  confidence: number;                       // 0-1, used for relevance ranking
  observerMetadata: Record<string, unknown>;
}

export interface ReferenceLink {
  type: "record" | "assessment" | "file" | "event" | "document_run";
  id: string;
  label: string;
}
```

#### Output: timeline entries, not a new surface

When an observer fires, it appends a `lifecycle_event` of type `agent_observation_logged` with the `ObservationOutput` as payload. That's it. No new tables, no parallel queue.

The **Timeline section** renders these as a distinct entry category with a violet `[Observation]` chip and pin/dismiss/save-as-evidence actions. Operators encounter observations in their natural workflow (scrolling the timeline) rather than having to visit a separate "agent tasks" page.

```
👁  14:33  [Observation] Pattern Detector
          Maria's HOA section 8.2 language matches 5 prior cases.
          4 hit terminal stop, 1 escalated. Avg time-to-decision: 2.3h.
          [View 5 prior cases →]
          [📌 Pin] [✕ Dismiss] [💾 Save as evidence]
```

**Operator actions on each observation:**
- **Pin** — surfaces it at the top of the case file until dismissed
- **Dismiss** — hides it; trains the relevance model that this observation type isn't useful here
- **Save as evidence** — promotes it to `evidence_refs` on the next assessment, so the observation becomes part of the audit chain

#### Why observers are 5-10× cheaper than autonomous agents

| | Observers (this section) | Autonomous agents (alternative) |
|---|---|---|
| Foundation | Extends PR 2b proposer framework: 3-5 days | New agent runtime, tool integration, state persistence: 5-7 weeks |
| Reference layer | pgvector + embeddings: 2-3 days | External APIs (web search, vendor data): 1-2 weeks per agent |
| Per observer | 3-7 days each | 1-3 weeks per agent |
| First three live | 3-4 weeks total | 2-3 months minimum |
| Trust burden | Low — observations only | High — agent took actions |
| Failure mode | Observation is wrong → operator ignores | Agent did wrong thing → operator must undo |

Observers ship incrementally over 8-10 weeks for the full set of six. Each is independent — Pattern Detector first (highest leverage), then Risk Surveyor and Comparable Analyst. Evidence Connector requires pgvector to be live first.

#### The reference layer is the actual moat

Observers are valuable in proportion to the historical data they query. Two reference patterns:

1. **Structured queries** — *"find records where qualification_status = 'qualified' AND city = 'NYC' AND time_in_under_review < 7d"*. Standard SQL, available today.
2. **Semantic search** — *"find HOA documents similar to this one by content"*. Requires `pgvector` + embedding columns on `files`, `observations`, `qualification_assessments`.

Adding pgvector + embeddings is **2-3 days of infrastructure work** and unlocks the entire reference layer. Observers without it can do pattern matching on structured data; observers with it can find similar evidence by content.

#### Sequencing (post-PR 4)

- **Week 1:** extend proposer framework to support observers (Observer interface, dispatcher, registry)
- **Week 1-2:** pgvector + embeddings backfill on files and assessments
- **Week 2:** timeline integration (event category, visual treatment, pin/dismiss/save-as-evidence)
- **Week 3-4:** Pattern Detector (first observer, 1 week build + 2-3 weeks operator iteration)
- **Week 5-6:** Risk Surveyor + Comparable Analyst
- **Week 7-10:** Evidence Connector + Outcome Predictor + Operator Coach

**Total: 8-10 weeks for foundation + six observers in production.** Compare to 6-9 months for one autonomous agent.

`src/lib/lifecycle/observers/types.ts` (defined now, no implementations):

```ts
export interface AIAgent {
  id: string;                        // e.g., "hospitality.legal_researcher.v1"
  label: string;
  description: string;
  estimatedDurationSeconds: number;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  delegate(args: AgentDelegateInput): Promise<AgentTaskHandle>;
}

export interface AgentTaskHandle {
  taskId: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  startedAt: string;
  estimatedCompleteAt: string | null;
}

export interface AgentDelegateInput {
  recordId: string;
  tenantId: string;
  evidence: Evidence;
  guidance?: string;
  callbackUrl?: string;
}
```

Lifecycle event type reserved for observers:
- `agent_observation_logged` — observer produced an analysis (payload distinguishes observer + observation_type)

A single event type is sufficient because all observer outputs share the same shape. The payload's `observationType` field (`"pattern" | "risk" | "comparable" | "connection" | "forecast" | "coaching"`) drives timeline rendering and filter pills.

The operator interaction surface for observations is the **Timeline section**, not a separate agent management page. Operators encounter observations in their natural workflow (scrolling the timeline) with pin / dismiss / save-as-evidence actions inline.

### 10. Existing Sections (Unchanged)

- `Overview` — extended with the case file hero + qualifications gate state
- `Billing` — unchanged
- `Connectors` — unchanged
- `Generator` — kept as the AI prompt builder (the existing tool, not new)
- `Packet` — kept as the JSON packet view

### 11. Command Palette (Cmd-K) — Linear's exact pattern

Component: `src/components/dashboard/portal-controls/overlays/CommandPalette.tsx`

Mounts at the page level. Triggered by `⌘K` (Mac) / `Ctrl+K` (Windows). Modal overlay with backdrop blur. Distinct visual treatment from the panel (this is a global overlay, not embedded UI).

```
                                                          
                     ┌────────────────────────────────────┐
                     │ 🔍 Type a command or search         │
                     ├────────────────────────────────────┤
                     │ RECENT                              │
                     │   📁 230 W 23rd St · Maria Reyes    │
                     │   📁 142 Pearl · James Chen         │
                     │   📁 88 Greenwich · Anna Lee        │
                     │                                     │
                     │ JUMP TO                             │
                     │   ▸ My pending reviews          ⇧M  │
                     │   ▸ Stuck >7 days               ⇧S  │
                     │   ▸ Today's intake              ⇧T  │
                     │   ▸ Unread notes                ⇧N  │
                     │                                     │
                     │ ACTIONS                             │
                     │   + New observation             ⌘O  │
                     │   ⇄ Toggle owner view            O  │
                     │   ⏱  View as of date              D  │
                     │   ? Keyboard shortcuts           ?  │
                     └────────────────────────────────────┘
                     
                          (page dimmed behind)
```

**Search categories** (results merge from each as the operator types):

| Category | Source | Example |
|---|---|---|
| Records | `/api/control-room/queue?q=...` | "Maria" → Maria Reyes |
| Evidence | `/api/records/:id/evidence?q=...` (cross-record search) | "HOA" → HOA_bylaws.pdf |
| Proposals | `/api/control-room/queue?view=proposals&q=...` | "legal" → pending legal proposals |
| Notes | `/api/records/:id/notes?q=...` (cross-record) | "Calendly" → Sarah's note about Calendly |
| Saved filters | local storage | "stuck" → Stuck >7 days |
| Actions | hardcoded list | "owner" → Toggle owner view |

**Visual rules:**
- Modal centered, max-width 600px
- Backdrop: `bg-zinc-900/30 backdrop-blur-sm`
- Body: `bg-white border border-zinc-200 rounded-2xl shadow-[0_30px_60px_rgba(15,23,42,0.18)]`
- Input: large, `text-base`, no border, focused state on mount
- Result rows: `text-sm`, hover/active uses teal `#0f7f7f` background like `SidebarItem`
- Keyboard shortcut hints right-aligned in mono font

**Behavior:**
- Open: `⌘K` from anywhere in the dashboard
- Close: `Esc` or click backdrop
- Navigate: `↑/↓` between results
- Activate: `↵`
- Recent items above search input persist in `localStorage`
- Empty search shows recent + jump-to + actions; typing filters and merges results

This is the page-level navigation tool. With it, the sidebar stays small (operators don't need a fat nav rail) and operators can jump from any record to any other in two keystrokes.

### 12. Keyboard Shortcut Overlay (`?`)

Component: `src/components/dashboard/portal-controls/overlays/KeyboardShortcutOverlay.tsx`

Triggered by `?` (with no input focused) or via the command palette's "Keyboard shortcuts" action. Same visual treatment as the command palette — modal, backdrop, polished.

```
                  ┌──────────────────────────────────────┐
                  │ Keyboard shortcuts            [Esc]  │
                  ├──────────────────────────────────────┤
                  │ NAVIGATION                            │
                  │   ⌘K          Command palette         │
                  │   G then T    Go to Timeline          │
                  │   G then Q    Go to Qualification     │
                  │   G then N    Go to Notes             │
                  │   G then O    Go to Outputs           │
                  │   O           Toggle owner view       │
                  │   D           View as of date         │
                  │                                       │
                  │ PROPOSAL REVIEW                       │
                  │   J / K       Next / previous         │
                  │   A           Approve current         │
                  │   R           Reject current          │
                  │   E           Edit and approve        │
                  │                                       │
                  │ NOTES                                 │
                  │   N           Focus composer          │
                  │   ⌘↵          Post note                │
                  │                                       │
                  │ OPERATOR ACTIONS                      │
                  │   ⌘⇧O         Override stage          │
                  │   ⌘⇧A         Assign to teammate      │
                  │   ⌘⇧E         Escalate                │
                  │                                       │
                  │ DOCUMENT GENERATION                   │
                  │   G           Generate from template  │
                  │   ⌘⇧↵         Approve & send draft    │
                  └──────────────────────────────────────┘
```

**Visual rules:**
- Same modal treatment as command palette
- Sections labeled with `text-[11px] uppercase tracking-[0.18em] text-zinc-500` (the existing `SectionTitle` pattern)
- Shortcuts: `font-mono text-xs` in zinc-700; description in zinc-900
- Right-aligned descriptions, left-aligned chord display

**Discoverability:**
- The `?` hint appears in the command palette's actions list
- A small `?` icon-button in the stage strip's right side opens the overlay
- After a new operator's first session, a one-time tooltip says *"Press ? to see keyboard shortcuts"*

Linear's pattern: the overlay is itself a polished feature, not a footnote. Operators learn shortcuts gradually; power users live in them.

---

## Wiring AI Document Generation Into PR 4

### Schema additions

`supabase/migrations/079_document_runs.sql`:

```sql
CREATE TABLE document_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  lifecycle_record_id uuid NOT NULL REFERENCES lifecycle_records(id) ON DELETE CASCADE,
  template_key text NOT NULL,
  template_version text NOT NULL,
  prompt_version text NOT NULL,

  status text NOT NULL DEFAULT 'queued',
  -- queued | generating | draft | approved | discarded | failed

  parent_run_id uuid REFERENCES document_runs(id),
  -- for regeneration / supersession

  content_json jsonb,
  content_html text,

  llm_metadata jsonb DEFAULT '{}'::jsonb,
  -- model, tokens, cost, processing_time

  triggered_by_event_id uuid REFERENCES lifecycle_events(id),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CHECK (status IN ('queued', 'generating', 'draft', 'approved', 'discarded', 'failed'))
);

CREATE INDEX document_runs_record_id ON document_runs (lifecycle_record_id, created_at DESC);
CREATE INDEX document_runs_status ON document_runs (tenant_id, status) WHERE status IN ('queued', 'generating');
```

### Lifecycle definition extension

Documents become first-class lifecycle definition data:

```json
{
  "documentTemplates": [
    {
      "key": "viability_summary",
      "label": "Viability Summary",
      "audience": "operator",
      "estimatedDuration": 30,
      "requires": [],
      "promptVersion": "hospitality.viability.v2",
      "renderTo": "control_room"
    },
    {
      "key": "proposal",
      "label": "Proposal Document",
      "audience": "customer",
      "estimatedDuration": 120,
      "requires": ["legal_viability:ok", "financial_upside:ok"],
      "promptVersion": "hospitality.proposal.v3",
      "renderTo": "portal_block:generated_document"
    },
    {
      "key": "onboarding_brief",
      "label": "Onboarding Brief",
      "audience": "customer",
      "estimatedDuration": 60,
      "requires": ["stage:qualified"],
      "promptVersion": "hospitality.onboarding.v1",
      "renderTo": "portal_block:generated_document"
    }
  ]
}
```

### Generation runtime

`src/lib/lifecycle/document-generation/runtime.ts`:

```ts
export async function startDocumentRun(args: {
  tenantId: string;
  recordId: string;
  templateKey: string;
  guidance?: string;
  triggeredByEventId?: string;
}): Promise<{ runId: string }>;

export async function regenerateDocumentRunSection(args: {
  runId: string;
  sectionKey: string;
  guidance?: string;
}): Promise<{ runId: string }>;

export async function approveDocumentRun(args: {
  runId: string;
  approvedBy: string;
}): Promise<void>;

export async function discardDocumentRun(args: {
  runId: string;
  reason: string;
  discardedBy: string;
}): Promise<void>;
```

Each call goes through PR 3's `processLifecycleWriteback` so the document run state transitions are first-class lifecycle events.

### Worker

A simple background worker (Supabase Edge Function or Next.js API route polling, depending on infra):

```ts
// src/lib/lifecycle/document-generation/worker.ts
export async function processQueuedDocumentRuns() {
  const queued = await listQueuedDocumentRuns(); // status: queued
  for (const run of queued) {
    await markGenerating(run.id);
    try {
      const result = await runLLMGeneration(run);
      await saveDraft(run.id, result);
    } catch (error) {
      await markFailed(run.id, error);
    }
  }
}
```

### Realtime updates to the UI

The control room subscribes to the Supabase realtime channel for `document_runs` filtered by `lifecycle_record_id`. When a row's status changes, the OutputsSection card flips state without a page reload.

### Approve flow → portal block

When a `customer`-audience document is approved:

1. `approveDocumentRun` updates status to `approved`
2. Emits `document_run_approved` lifecycle event
3. The projector picks this up, includes the document in the snapshot's blocks
4. `renderPortalInstanceSnapshot` adds a `generated_document` block referencing the `document_run_id`
5. Customer portal renders the block — owner sees the proposal

Pattern: same writeback orchestrator as everything else. Document approval is just another lifecycle event.

---

## Component Build Specs

### Strips (top of panel)

| Component | Path | Notes |
|---|---|---|
| `StageStrip` | `strips/StageStrip.tsx` | Pinned, two-line, stage pill + identity + meta + owner toggle + ⌘K hint |
| `PendingStrip` | `strips/PendingStrip.tsx` | Linear-style filter pills with counts; collapses when empty |
| `ReplayBanner` | `strips/ReplayBanner.tsx` | Yellow-tinted banner shown when in replay mode |

### Sidebar sections

| Component | Path | New props beyond `caseFile` |
|---|---|---|
| `QualificationSection` | `sections/QualificationSection.tsx` | onAssessmentChange callback |
| `TimelineSection` | `sections/TimelineSection.tsx` | filter state, onEventClick, replay state |
| `DocumentsSection` | `sections/DocumentsSection.tsx` | filter state, evidence-chain renderer |
| `NotesSection` | `sections/NotesSection.tsx` | onNoteSubmit |
| `OutputsSection` | `sections/OutputsSection.tsx` | onDocumentRunStart, realtime subscription handle |
| `ActionsSection` | `sections/ActionsSection.tsx` | onAction (override/escalate/assign/archive) |
| `ObservationsSection` | `sections/ObservationsSection.tsx` | onSubscribeToObserver (real subscription, six observer cards) |

### Drawers (right-side slide-overs)

| Component | Path | Notes |
|---|---|---|
| `EventDetailDrawer` | `drawers/EventDetailDrawer.tsx` | URL hash sync (`?event=<id>`) |
| `DocumentRunPreviewDrawer` | `drawers/DocumentRunPreviewDrawer.tsx` | runId, sectionRegenerate callback |

### Global overlays (page-level)

| Component | Path | Notes |
|---|---|---|
| `CommandPalette` | `overlays/CommandPalette.tsx` | ⌘K, modal with backdrop, fuzzy search across records/evidence/proposals/notes |
| `KeyboardShortcutOverlay` | `overlays/KeyboardShortcutOverlay.tsx` | `?` key, modal cheat sheet with chord notation |

All sections receive `caseFile: OperatorCaseFile` and `viewerRole: "operator" | "owner"` from `PortalControlsPanel`. When `viewerRole === "owner"`, sections either hide (notes, actions, observations, outputs operator-only templates) or render their customer-safe variant (qualification shows summarized CTAs only, timeline filters to customer events and drops observation entries).

The two strips and the global overlays mount at the page level (`portal-preview/[engagementId]/page.tsx`), not inside `PortalControlsPanel`, so they survive section switches and are always available.

---

## Build Order (within PR 4)

Working order across the full scope. Each step is independently verifiable.

**Strips and global chrome (build first — these unblock the new section work):**

1. **Operator event payloads** — extend PR 3's payload contract with operator event types (`operator_note_added`, `operator_stage_overridden`, `operator_escalated`, `operator_archived`, `operator_assigned`)
2. **Case file builder** — `buildOperatorCaseFile` from a recordId, returns `OperatorCaseFile`
3. **Timeline formatter** — pure function over lifecycle_events
4. **GET endpoints** — `/api/records/[id]`, `/timeline`, `/control-room/[recordId]`, `/control-room/queue`
5. **Operator action endpoints** — `/notes`, `/operator-actions`. Each calls `processLifecycleEvent`
6. **Compat delegation** — `/api/engagements/[id]/control-room` resolves recordId for lifecycle-rendered tenants
7. **Page wiring** — `portal-preview/[engagementId]/page.tsx` fetches case file in parallel with portal runtime
8. **`StageStrip`** — top compact strip with stage pill, identity, owner-view toggle, ⌘K hint
9. **`PendingStrip`** — Linear inbox-style filter pills with counts

**Sidebar sections (build in any order, but test each end-to-end):**

10. **`QualificationSection`** — per-domain decision cards with inline expand
11. **`TimelineSection`** — chronological events with evidence links + replay toggle in header
12. **`DocumentsSection`** — existing pattern, evolved with evidence chain
13. **`NotesSection`** — Front-style internal notes with cream tint and composer
14. **`ActionsSection`** — stage override / escalate / assign / archive
15. **`ObservationsSection`** — six real observer preview cards with working subscription per observer

**Drawers and overlays (depend on sections being functional):**

16. **`EventDetailDrawer`** — Stripe-style slide-over with full event payload + related events
17. **`CommandPalette`** — ⌘K modal with fuzzy search across records, evidence, proposals, notes
18. **`KeyboardShortcutOverlay`** — `?` modal cheat sheet
19. **`ReplayBanner` + `?asOf=` plumbing** — historical case file rendering with disabled writes

**Document generation (independent track, can run in parallel from step 8 onward):**

20. **Migration 079_document_runs** — schema for document run tracking
21. **Lifecycle definition extension** — add `documentTemplates` to hospitality seed (migration extension or runtime)
22. **Document generation runtime** — `startDocumentRun`, `regenerateSection`, `approve`, `discard` functions
23. **Worker** — background processor for queued runs (Supabase Edge Function preferred)
24. **`OutputsSection`** — replaces existing Generator section: template cards + recent runs + status flow
25. **`DocumentRunPreviewDrawer`** — slide-over preview with per-section regenerate
26. **Approve → portal block wiring** — `generated_document` block on customer snapshot

**Editor demotion + cleanup:**

27. **Editor demotion** — publish endpoint returns 410 for lifecycle-rendered tenants
28. **Editor preview reads `portal_instance`** — refactor portal-editor page
29. **Stage taxonomy fix** — derive `stageLabel` from `caseFile.record.stage` with legacy fallback
30. **Tests** — case file builder, timeline formatter, asymmetry test, operator action end-to-end, document run end-to-end, replay reprojection

### Estimate breakdown

| Group | Days |
|---|---|
| Case file builder + APIs + page wiring (steps 1-7) | 3 |
| Strips (StageStrip + PendingStrip) (steps 8-9) | 1 |
| Sidebar sections (steps 10-15) | 5 |
| Drawers + overlays (steps 16-19) | 3 |
| Document generation (steps 20-26) | 4-5 |
| Editor demotion + cleanup (steps 27-29) | 1 |
| Tests + smoke (step 30) | 2 |

**Total PR 4 estimate: 19-21 days for full scope, Linear-influenced.**

If shipping pressure forces a split:
- **PR 4a (12-13 days):** strips + all sidebar sections + EventDetailDrawer + editor demotion. Operator can use the panel without keyboard niceties or document generation.
- **PR 4b (4-5 days):** CommandPalette + KeyboardShortcutOverlay + ReplayBanner. Power-user features.
- **PR 4c (4-5 days):** Document generation track. Independent of UI work.

PR 4a unblocks operator value; 4b and 4c can land in either order.

---

## Acceptance Criteria for the Live Design

This adds to the existing PR 4 acceptance criteria.

### Strips and chrome

- [ ] `StageStrip` renders pinned at top, ~70px tall, two lines (stage pill + identity, then meta + owner toggle + ⌘K hint)
- [ ] `PendingStrip` renders below stage strip when any count > 0; collapses to zero height when all counts zero
- [ ] Counts update reactively after operator actions (approve a proposal → count drops by one)
- [ ] Owner-view toggle in stage strip flips entire panel to owner perspective; panel border tints when active
- [ ] Owner-view toggle disables operator actions with tooltip *"Switch to operator view to act"*

### Sections

- [ ] `QualificationSection` shows per-domain cards in `domainPriority` order with inline expand
- [ ] `TimelineSection` renders grouped feed (Today / Yesterday / This week / Earlier) with filter pills
- [ ] `DocumentsSection` shows evidence chain on each document (which assessment it supports)
- [ ] `NotesSection` uses cream tint and explicit `[INTERNAL]` chip; never appears in owner view
- [ ] `OutputsSection` shows available templates with `requires` gating (locked CTAs explained)
- [ ] `ActionsSection` shows operator actions with confirmation modals + customer impact preview
- [ ] `ObservationsSection` shows six real observer cards with working "Notify when ready" subscription per observer
- [ ] Reserved event type `agent_observation_logged` exists in `event-payloads.ts` with `observationType` discriminator
- [ ] Timeline section renders `[Observation]` entries with violet AI tone, distinct icon (`👁`), and pin / dismiss / save-as-evidence actions
- [ ] Timeline filter pill `[Observations]` toggles observer entries on/off
- [ ] Owner view drops all observation entries from rendered timeline

### Document generation

- [ ] Operator can trigger a document run with one click
- [ ] Document run status is reactive — UI updates without reload as worker progresses
- [ ] `DocumentRunPreviewDrawer` renders generated content with per-section regenerate (Notion AI pattern)
- [ ] Approve & send produces a `generated_document` block on the customer portal
- [ ] Customer portal CTA changes to reflect the new document
- [ ] Every status transition is a lifecycle event (`document_run_*`)

### Drawers and overlays

- [ ] `EventDetailDrawer` opens on timeline event click, shows full payload + related events + URL hash share
- [ ] `CommandPalette` opens on `⌘K` from any case file or queue page
- [ ] Command palette searches across records, evidence, proposals, notes; shows recent items + jump-to + actions
- [ ] `KeyboardShortcutOverlay` opens on `?` (no input focused) and from command palette
- [ ] All shortcut chords listed in overlay actually work (`G then T` → Timeline, `O` → owner toggle, etc.)

### Replay

- [ ] `[Now ▾]` dropdown in Timeline header opens past-time picker
- [ ] Selecting a past timestamp re-fetches case file with `?asOf=`
- [ ] `ReplayBanner` appears at top of panel when in replay mode
- [ ] Panel border tints muted yellow during replay
- [ ] All write actions disabled during replay with tooltip *"Return to now to make changes"*
- [ ] `Esc` or `Return to now` button restores live state

### Asymmetry and editor demotion

- [ ] Customer portal continues to render identically — no operator data leaks
- [ ] Asymmetry test passes: same record, customer view never exposes notes / proposals / operator actions / observations / outputs operator-only templates
- [ ] Editor's portal-state POST publish returns 410 for lifecycle-rendered tenants
- [ ] Dashboard editor preview reads from `portal_instance`, not `portal_state`
- [ ] `/api/engagements/[id]/control-room` delegates to `/api/control-room/[recordId]` for lifecycle-rendered tenants

### Backwards compat

- [ ] Tenants without lifecycle_records get `caseFile: null` and panel falls back to existing `buildPortalSummary` path
- [ ] The 11 backfilled engagements continue to render without errors
- [ ] Reserved agent event types are in `event-payloads.ts` for future use

---

## What This Achieves

- **The control room becomes the operator's complete workstation.** Stage strip + pending strip + qualification + timeline + notes + outputs + actions + observations + document generation, all in the existing PortalControlsPanel shell.
- **Linear's discipline keeps it readable.** Compact strips replace hero cards; counts replace callouts; ⌘K and ? do the navigation work the visual surface doesn't have to advertise. Density without bloat.
- **AI document generation is operator-supervised, never autonomous.** Operator triggers, reviews, approves. Same trust gradient as proposers (PR 2b).
- **Document approval flows through lifecycle events.** Audit trail unified. PR 3's writeback orchestrator handles it.
- **Observers (observe-first AI) ship as a real product preview.** Six real observer cards with working "notify when ready" subscriptions per observer. Not empty placeholders. Operators stay authoritative; AI watches, references history, surfaces analyses as timeline entries. Aligns with where mature AI-assisted operator products are converging — colleague that whispers, not worker that acts.
- **Replay is contextual, not global.** Lives inside Timeline's header. Yellow border + write-disabled prevents confusion. Operators can investigate past states without leaving the case file.
- **Power users are first-class.** Cmd-K palette + keyboard overlay scale with operator volume. New operators discover shortcuts gradually; veterans live in them.
- **The shell stays familiar.** Existing PortalControlsPanel patterns (`SidebarItem`, `SectionTitle`, `SummaryPanel`, drive-style `DocumentCard`, footer attribution) are preserved. New sections slot in without visual rebuild. Teal `#0f7f7f` accent retained.
- **Customer experience stays asymmetric.** Owner view never exposes operator workspace, document drafts, agent tasks, notes, or pending proposals — only approved content.

This is the buildable design with all features in. Engineer can take it strip-by-strip and section-by-section without further design input. The split into PR 4a / 4b / 4c lets shipping pressure dictate sequencing without re-architecting.
