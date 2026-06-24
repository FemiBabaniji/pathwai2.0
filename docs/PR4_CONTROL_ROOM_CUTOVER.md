# PR 4 — Control Room Cutover (UI-Aligned)

Status: Draft
Last Updated: 2026-04-25

## Scope Decision

The current "control room" is not a separate page. It is `/dashboard/portal-preview/[engagementId]?controls=1`, with the customer's portal as the canvas and `PortalControlsPanel` as an operator overlay. The redirect at `src/app/dashboard/control-room/[id]/page.tsx:9` already proves this is the existing mental model.

PR 4 does **not** introduce a new shell or page. It evolves the existing surface in three coordinated changes:

1. The data source flips from `engagement.portal_state` to `lifecycle_record` + `lifecycle_events` + `qualification_assessments` + `portal_instance`.
2. New sidebar sections are added to `PortalControlsPanel` to expose lifecycle-native concepts (qualification, timeline, proposals, notes, operator actions).
3. New record-keyed API endpoints land for spec compliance, while the engagement-keyed URL stays for continuity.

The editor demotion (publish endpoint becomes read-only for lifecycle-rendered tenants) lands here as planned.

What PR 4 does not include:

- Renderer demotion / `RevenueRoomClientPortal` retirement (PR 5)
- Cross-tenant operator dashboard / multi-record bulk actions
- Notification routing (uses existing infra)
- Time-travel debugging beyond a "view as of date" toggle

---

## Today's Surface

`src/app/dashboard/portal-preview/[engagementId]/page.tsx`:

- Renders the customer canvas via `HospitalityCorporateBlockTree`
- Mounts `PortalControlsPanel` when `?controls=1`
- Derives stage from `engagement.phase` via `mapPhaseToRoomStage` (legacy taxonomy)

`src/components/dashboard/portal-controls/PortalControlsPanel.tsx`:

- Top-level tabs: `intake | packet | outputs`
- Sidebar sections: `overview | documents | billing | connectors | generator | packet`
- Data source: `engagement.portal_state` via `buildPortalSummary()` (lines 136-179)
- Renders: `SummaryPanel` cards for stage/blocker/action/billing/connector + a normalized document list + AI prompt builder

`src/app/api/engagements/[id]/control-room/route.ts`:

- Returns ledger + observations + templates + saved references
- Engagement-keyed
- Does not read lifecycle_record, lifecycle_events, or portal_instance

This is the surface PR 4 evolves.

---

## Aligned Architecture

```
URL stays: /dashboard/portal-preview/[engagementId]?controls=1
                     │
                     ▼
        portal-preview/[engagementId]/page.tsx
                     │
        ┌────────────┴────────────┐
        ▼                          ▼
HospitalityCorporateBlockTree    PortalControlsPanel
(customer canvas — unchanged)     (operator overlay — extended)
                                   │
                                   ▼
                       buildOperatorCaseFile()
                                   │
        ┌─────────┬──────────┬─────┴──────┬──────────┐
        ▼         ▼          ▼            ▼          ▼
  lifecycle_   lifecycle_   qualification_   portal_   engagement_
  records      events       assessments       instances  metadata
                                   │
                                   ▼
                    /api/control-room/[recordId]
                    /api/records/[id]
                    /api/records/[id]/timeline
                    /api/records/[id]/notes
                    /api/records/[id]/operator-actions
```

The customer canvas keeps reading `portal_instance` via the loader from PR 1. The operator overlay reads the case file via new APIs. Both surfaces look at the same lifecycle truth, filtered by viewerRole.

---

## API Surface (record-keyed)

### `GET /api/control-room/[recordId]`

The workhorse. Returns the full case file shape consumed by `PortalControlsPanel`:

```jsonc
{
  "record": { /* lifecycle_record */ },
  "engagement": { "id", "slug", "name", "ownerName", "ownerEmail", "tenantId" },
  "qualifications": {
    "domains": [
      {
        "domain": "legal_viability",
        "currentAssessment": { /* ... */ },
        "pendingProposals": [ /* status:proposed */ ],
        "history": [ /* superseded */ ]
      }
    ],
    "gateState": "blocked_by_legal_viability"
  },
  "timeline": [ /* paginated lifecycle_events with formatted entries */ ],
  "documents": [ /* deduped from events + portal_instance */ ],
  "notes": [ /* operator_note_added events */ ],
  "snapshot": { /* current portal_instance snapshot for reference */ },
  "viewerRole": "operator"
}
```

### `GET /api/records/[id]` — canonical record (spec §11)

### `GET /api/records/[id]/timeline?cursor=&limit=50`

Paginated. Returns formatted timeline entries from lifecycle_events. Cursor on `(occurred_at, id)`.

### `GET /api/records/[id]/notes` / `POST /api/records/[id]/notes`

Read: filtered timeline entries with type `operator_note_added`.
Write: emits an `operator_note_added` lifecycle_event via `processLifecycleEvent` (PR 3 orchestrator).

### `POST /api/records/[id]/operator-actions`

Body: `{ action: "stage_override" | "escalate" | "archive", payload: {...}, rationale }`. Emits a corresponding lifecycle_event. Triggers projector re-run via the orchestrator.

### `GET /api/control-room/queue?view=proposals|action_needed|stuck|recent`

Cross-record operator queue. Tenant-scoped. RLS enforced.

### `/api/engagements/[id]/control-room` — kept as compat shim

For lifecycle-rendered tenants, the route delegates to `/api/control-room/[recordId]` after resolving the recordId from the engagement. Existing callers don't break. Delete after dashboards migrate to the record-keyed URL (post-PR 5).

---

## UI — Extending the Existing PortalControlsPanel

### Tabs (top of panel) — unchanged outer shape

The `intake | packet | outputs` tabs stay. Their contents reshape:

- **`intake` tab** becomes the case file overview. Three sub-views via the existing sidebar.
- **`packet` tab** stays the AI prompt builder. Now includes proposer activity context.
- **`outputs` tab** stays document runs + deliverables. Now sourced from lifecycle_events instead of `portal_state.deliverables`.

### Sidebar — extended

Existing sections stay; new sections added. The existing `SidebarItem` component already supports counts — used for proposal queues and stuck blockers.

| Section | Status | Source |
|---|---|---|
| `overview` | extended | record + qualifications gate state + nextAction |
| `qualification` | **NEW** | qualifications domains (full PR 2b panel inline) |
| `timeline` | **NEW** | lifecycle_events, formatted |
| `proposals` | **NEW** | qualification_assessments WHERE status=proposed |
| `documents` | extended | lifecycle_events upload_received + portal_instance evidence |
| `notes` | **NEW** | operator_note_added events with composer |
| `actions` | **NEW** | stage override + escalate + archive controls |
| `billing` | unchanged | portal_state (not lifecycle-driven yet) |
| `connectors` | unchanged | listenerConfig + automationConfig |
| `generator` | extended | AI prompt builder with proposer context |
| `packet` | unchanged | the JSON packet view |

### Data plumbing

`PortalControlsPanel` gains a new optional prop:

```ts
type PortalControlsPanelProps = {
  // existing
  engagementId: string;
  stageLabel: string;
  selectedTab: PortalControlsTab;
  portalState: JsonRecord | null;
  billingValue?: number | null;
  billingCurrency?: string | null;
  // NEW
  caseFile?: OperatorCaseFile | null;
};
```

When `caseFile` is present, the new sections render. When absent (legacy non-lifecycle tenants), the panel falls back to today's `buildPortalSummary` path. Backwards-compatible.

The `portal-preview/[engagementId]/page.tsx` server component fetches the case file in parallel with the existing portal data:

```ts
const [engagement, portalRuntime, caseFile] = await Promise.all([
  loadEngagement(...),
  loadPublishedPortalRuntimeByEngagementId(...),
  buildOperatorCaseFileByEngagementId(...),  // NEW
]);
```

If `caseFile` is null (e.g., engagement has no lifecycle_record yet), the existing flow runs unchanged.

### Stage taxonomy fix

The page currently maps `engagement.phase` to legacy stages (`discovery | recommendation | decision | delivery`) at [portal-preview/page.tsx:57-74](src/app/dashboard/portal-preview/[engagementId]/page.tsx#L57-L74).

After PR 4: derive `stageLabel` from `caseFile.record.stage` (the lifecycle stages: `submitted | under_review | action_needed | qualified | proposal_ready | agreement_pending | onboarding_starting | not_qualified`). The legacy mapping is kept as fallback only when `caseFile` is null.

---

## New UI Components (under existing folder)

All under `src/components/dashboard/portal-controls/sections/` — keeps the existing component organization. None are page-shells; all are sub-views of `PortalControlsPanel`.

| Component | Purpose |
|---|---|
| `QualificationSection.tsx` | Per-domain decision panel — operator and AI proposal review (the PR 2b component, integrated here) |
| `TimelineSection.tsx` | Chronological lifecycle_events with formatted entries, evidence links, proposer chain badges |
| `ProposalsSection.tsx` | Pending AI proposals across all domains with inline approve/reject |
| `NotesSection.tsx` | Operator notes feed with composer + visibility-restricted display |
| `ActionsSection.tsx` | Stage override, escalate, archive controls |
| `EvidencePanel.tsx` | Reusable subcomponent: clickable evidence ref → opens file/observation/event detail |

The existing `SummaryPanel`, `SidebarItem`, `EmptyState`, document normalizer, and theming utilities (`summaryToneClasses`, `summaryToneStyle`, `badgeToneClasses`) all stay and get reused. No visual rebuild — same color tokens, same card patterns.

---

## Operator Actions Are Lifecycle Events

Per PR 3, every state mutation goes through `processLifecycleEvent`. PR 4 adds the operator event types:

| Event type | Payload | UI trigger |
|---|---|---|
| `operator_note_added` | `{ noteId, body, attachments?, visibility: "operator" }` | NotesSection composer |
| `operator_stage_overridden` | `{ fromStage, toStage, rationale }` | ActionsSection stage override |
| `operator_escalated` | `{ to, rationale }` | ActionsSection escalate |
| `operator_archived` | `{ rationale }` | ActionsSection archive |

These extend PR 3's payload contract in `src/lib/lifecycle/writeback/event-payloads.ts`. No new tables — the events ride the lifecycle_events ledger.

The `visibility: "operator"` field on the event payload is what keeps operator notes out of the customer-rendered timeline. The renderer's viewerRole filter from PR 2a already drops events tagged operator-only when `viewerRole === "customer"`.

---

## Editor Demotion

For lifecycle-rendered tenants, `POST /api/engagements/[id]/portal-state` with `action: "publish"` now returns 410 with a redirect hint to the orchestrator path. Non-lifecycle tenants (if any remain) keep the legacy behavior.

The dashboard portal-editor (`src/app/dashboard/portal-editor/page.tsx`) gets refactored to read `portal_instance` for preview rather than `portal_state`. Already partly done in PR 1 — PR 4 finishes the editor side.

Detection: a tenant is "lifecycle-rendered" when it has at least one active `lifecycle_definitions` row with `qualificationDomains` populated. Cached per request.

---

## Replay Toggle (lightweight)

PR 3 made events the canonical write ledger. PR 4 exposes that to operators via a single "View as of [date]" toggle in the case file header.

Implementation: `GET /api/control-room/[recordId]?asOf=<iso8601>` reprojects the record from events filtered by `occurred_at <= asOf`. Returns the historical case file. Read-only; no UI to mutate historical state.

The TimelinePanel highlights the events between "as of" timestamp and now.

This is small UI on top of existing data. Real time-travel debugging tools come later.

---

## File Plan

### New (platform)

- `src/lib/control-room/build-operator-case-file.ts` — parallel-loads record + events + assessments + instance + metadata, returns `OperatorCaseFile`
- `src/lib/control-room/timeline-formatter.ts` — lifecycle_events → `TimelineEntry[]`
- `src/lib/control-room/types.ts` — `OperatorCaseFile`, `TimelineEntry`, etc.
- `src/lib/control-room/operator-actions.ts` — wrappers around `processLifecycleEvent` for operator event types
- `src/app/api/records/[id]/route.ts`
- `src/app/api/records/[id]/timeline/route.ts`
- `src/app/api/records/[id]/notes/route.ts`
- `src/app/api/records/[id]/operator-actions/route.ts`
- `src/app/api/control-room/[recordId]/route.ts`
- `src/app/api/control-room/queue/route.ts`

### New (UI sections under existing folder)

- `src/components/dashboard/portal-controls/sections/QualificationSection.tsx`
- `src/components/dashboard/portal-controls/sections/TimelineSection.tsx`
- `src/components/dashboard/portal-controls/sections/ProposalsSection.tsx`
- `src/components/dashboard/portal-controls/sections/NotesSection.tsx`
- `src/components/dashboard/portal-controls/sections/ActionsSection.tsx`
- `src/components/dashboard/portal-controls/sections/EvidencePanel.tsx`

### Modified

- `src/app/dashboard/portal-preview/[engagementId]/page.tsx` — fetch case file in parallel with portal runtime; pass `caseFile` prop to `PortalControlsPanel`; derive stage label from lifecycle_record when present
- `src/components/dashboard/portal-controls/PortalControlsPanel.tsx` — accept `caseFile` prop; render new sidebar sections when present; fall back to existing `buildPortalSummary` path when null
- `src/app/api/engagements/[id]/control-room/route.ts` — for lifecycle-rendered tenants, delegate to `/api/control-room/[recordId]`; legacy shape preserved for compat
- `src/app/api/engagements/[id]/portal-state/route.ts` — POST publish returns 410 for lifecycle-rendered tenants
- `src/app/dashboard/portal-editor/page.tsx` — read `portal_instance` for preview instead of `portal_state`
- `src/lib/lifecycle/writeback/event-payloads.ts` — add operator event types

### Demoted

- `src/lib/control-room/email-readiness.ts` and `packet.ts` — keep for legacy compat, delete in cleanup PR after the new path is dominant
- The legacy `mapPhaseToRoomStage` shim in `portal-preview/page.tsx` — kept as fallback only

---

## Sequence Within The PR

Working order. Each step is independently verifiable.

1. **Operator event payloads** — extend PR 3's event types contract
2. **Case file builder** — `buildOperatorCaseFile` from a recordId, returns the typed shape
3. **Timeline formatter** — pure function over lifecycle_events
4. **GET endpoints** — `/api/records/[id]`, `/timeline`, `/control-room/[recordId]`, `/control-room/queue`. Read-only first
5. **Operator action endpoints** — `/notes`, `/operator-actions`. Each calls `processLifecycleEvent`
6. **Compat delegation** — `/api/engagements/[id]/control-room` resolves recordId and delegates for lifecycle-rendered tenants
7. **Page wiring** — `portal-preview/[engagementId]/page.tsx` fetches the case file and passes it down
8. **Panel data plumbing** — `PortalControlsPanel` accepts the `caseFile` prop, conditionally renders new sections
9. **Stage taxonomy fix** — derive stageLabel from `caseFile.record.stage` with legacy fallback
10. **QualificationSection** — port from PR 2b (or build if PR 2b deferred), inline proposal review
11. **TimelineSection** — chronological events with evidence links
12. **ProposalsSection** — pending proposals across domains
13. **NotesSection** — read existing notes from timeline + composer for new ones
14. **ActionsSection** — stage override, escalate, archive controls
15. **EvidencePanel** — clickable evidence rendering, reused across sections
16. **Editor demotion** — publish endpoint returns 410 for lifecycle tenants
17. **Editor preview reads portal_instance** — refactor portal-editor page
18. **Replay toggle** — `?asOf=` parameter and TimelineSection highlighting
19. **Tests** — case file builder, timeline formatter, asymmetry test, operator action end-to-end

---

## Test Matrix

- **Unit:** `buildOperatorCaseFile` returns correct shape from a record with mixed event types + applied assessments + pending proposals
- **Unit:** timeline formatter handles every event type from PR 3's contract; unknown event types fall to default formatter without throwing
- **Unit:** queue query returns correct records per view (proposals, action_needed, stuck >7d, recent today)
- **Integration:** operator note POST → event in ledger with `visibility: "operator"` → appears in operator timeline → does NOT appear in customer-rendered snapshot
- **Integration:** stage override POST → event → projector re-runs → record stage transitions → portal_instance snapshot updates
- **Integration:** asymmetry test (extension of PR 2's) — same record, customer view shows softened CTAs only, operator view shows full timeline + proposals + notes + override controls
- **Integration:** editor demotion — POST `/api/engagements/[id]/portal-state` action: "publish" returns 410 for lifecycle-rendered tenants; legacy tenants unaffected
- **Integration:** dashboard editor preview reads portal_instance, renders identically to customer portal
- **Integration:** replay — given events for a record, `?asOf=T+2h` reproduces the historical record state
- **Smoke:** open `/dashboard/portal-preview/[engagementId]?controls=1` on a real engagement; verify all new sections render, existing sections unchanged
- **Smoke:** the 11 backfilled engagements continue to show the existing controls panel without errors (caseFile may be null for some)

---

## Acceptance Criteria

PR 4 is done when:

1. ✅ `/dashboard/portal-preview/[engagementId]?controls=1` renders the full case file via `PortalControlsPanel`
2. ✅ `PortalControlsPanel` accepts a `caseFile` prop; renders new sections when present
3. ✅ Backwards-compat: when `caseFile` is null, existing `buildPortalSummary` path renders unchanged
4. ✅ New sidebar sections shipped: qualification, timeline, proposals, notes, actions
5. ✅ Operator notes write through `processLifecycleEvent` with `visibility: "operator"`
6. ✅ Stage override creates a lifecycle_event and re-projects the record
7. ✅ Customer portal continues to render identically — no operator data leaks
8. ✅ Asymmetry test passes: same record, customer view never exposes notes/proposals/operator actions
9. ✅ Editor's portal-state POST publish returns 410 for lifecycle-rendered tenants
10. ✅ Dashboard editor preview reads from `portal_instance`, not `portal_state`
11. ✅ `/api/engagements/[id]/control-room` delegates to `/api/control-room/[recordId]` for lifecycle-rendered tenants; non-lifecycle tenants unaffected
12. ✅ Replay `?asOf=` view reproduces historical record state from events
13. ✅ Stage label on the page derives from `caseFile.record.stage` when available
14. ✅ The 11 backfilled engagements continue to render without errors

---

## Risk Register

1. **Visual regression on the existing surface.** The current `PortalControlsPanel` is a polished, opinionated UI. Adding sections without breaking existing layout requires reusing `SummaryPanel`, `SidebarItem`, theming utilities. Mitigation: every new section uses the existing `summaryToneClasses` and `badgeToneClasses` palette. Visual review halfway through.
2. **Visibility leak.** Operator note rendered in customer snapshot is the worst possible bug. Mitigation: hard test. Renderer's `viewerRole=customer` must drop any event with `visibility: "operator"`. Test asserts operator notes never appear in customer-rendered output.
3. **Backwards-compat fallback fragility.** Tenants without lifecycle_records get `caseFile: null`. Mitigation: explicit null-handling at every render path; existing flow is the fallback. Tests cover both branches.
4. **Editor demotion break risk.** Tenants still publishing via the legacy editor get a 410 they don't understand. Mitigation: feature flag the demotion per tenant; roll forward when the tenant is confirmed on orchestrator path.
5. **Stage taxonomy fallback.** Some pages and components still consume the legacy `RevenueRoomStage` (`discovery | recommendation | decision | delivery`). Don't try to delete those in PR 4 — that's PR 5 territory. Just bypass them when caseFile is present.
6. **Replay correctness.** "View as of date" reprojection must replay from events only. Files and observations are external; UI surfaces "this is the historical record state; current files shown as of now."
7. **Cross-tenant leakage in queue.** The queue endpoint must filter by tenant_id and operator's role. RLS enforces it at the DB level; tests assert it at the API level.
8. **Caching staleness.** The portal-preview page is a server component fetching three things in parallel. After an operator action, the page needs to revalidate. Use Next.js cache tags keyed on recordId; bust on any operator action.

---

## Estimate

**8-10 days.** Smaller than the prior PR 4 draft because the shell already exists and the visual language is already shipped. The work is:

- 2 days: case file builder + timeline formatter + endpoints
- 1 day: page wiring + panel prop plumbing
- 4 days: five new sections (QualificationSection, TimelineSection, ProposalsSection, NotesSection, ActionsSection) + EvidencePanel
- 1 day: editor demotion + portal-editor refactor
- 1-2 days: replay toggle + tests + smoke

If PR 2b (proposers + qualification panel UI) hasn't shipped, add 2 days for the QualificationSection logic.

---

## UX Design

The operator using the control room is the *primary* user of PR 4. The property owner (the customer) experiences the case file *indirectly* — through the CTAs the operator's decisions produce on the customer portal. Both surfaces must feel intentional. This section is the design brief.

### Design Principles

1. **Decisions before data.** When an operator opens a case file, the first thing they see is "what needs your attention" — pending proposals, blockers, the next action. The data substrate is secondary; the decisions are the product.
2. **Provenance always shown.** Every visible state answers: who decided this, when, on what evidence, and is it overridable. AI work is always labeled. Confidence is always visible. No anonymous facts.
3. **Operator authority is one click away.** Approve, reject, override, add note — all reachable without opening a modal stack. Modals are for genuine multi-step input only.
4. **Asymmetry is verifiable, not theoretical.** The operator can preview the owner's view from inside the case file with one toggle. They never have to log in as the customer to verify what they're seeing.
5. **Optimistic, reversible, loud on errors.** State changes apply instantly in the UI. Failures roll back with a clear message. Destructive actions (override, archive) require explicit confirmation.
6. **Reuse the existing visual language.** `summaryToneClasses`, `SummaryPanel`, `SidebarItem`, the muted palette, the card-shadow patterns. No new design tokens. The page should feel like a natural extension of `PortalControlsPanel`, not a different product.

### Information Hierarchy

The case file (intake tab) renders top-to-bottom in this order:

```
┌─ Hero header ────────────────────────────────────────────┐
│ 230 W 23rd St, Unit 8A · Maria Reyes                      │
│ Stage: Action needed · Updated 12 min ago                 │
│ Next: Maria needs to upload her HOA bylaws                │
│ [Owner view ⇄] [Open shared portal ↗]                    │
└──────────────────────────────────────────────────────────┘

┌─ What needs you ─────────────────────────────────────────┐
│ • 1 AI proposal pending review (Legal)                    │
│ • 0 stuck blockers                                         │
│ • 2 unread notes                                           │
│ [Review now] [Skip to timeline]                           │
└──────────────────────────────────────────────────────────┘

┌─ Qualification ──────────────────────────────────────────┐
│ Per-domain decision cards (collapsible)                   │
└──────────────────────────────────────────────────────────┘

┌─ Timeline ───────────────────────────────────────────────┐
│ Today · Yesterday · This week · Earlier                   │
│ Filtered feed of lifecycle events                         │
└──────────────────────────────────────────────────────────┘

┌─ Documents ──────────────────────────────────────────────┐
│ Evidence list with classifications and links              │
└──────────────────────────────────────────────────────────┘

┌─ Operator workspace ─────────────────────────────────────┐
│ Notes feed + composer · Stage override · Escalate         │
└──────────────────────────────────────────────────────────┘
```

The "What needs you" strip is the load-bearing UX element. It surfaces the operator's pending work without making them scan five panels to find it. If counts are zero, the strip collapses and the timeline takes its place.

### Visual Language

Reuse the existing `summaryToneClasses` palette. New tones added:

| Tone | Token | Use |
|---|---|---|
| `stage` | existing | current stage label |
| `blocker` | existing | blocking decisions |
| `action` | existing | actionable next step |
| `terminal` | NEW (subdued red-rose) | terminal decisions, archived state |
| `pending` | NEW (subdued blue-slate) | AI proposals awaiting review |
| `ai` | NEW (subdued violet) | AI provenance badge |
| `cleared` | NEW (subdued green-sage) | non-blocking, qualified domains |

All new tones are muted to match the existing palette — no saturation jumps. The point is visual hierarchy, not visual noise.

**AI provenance pattern.** Every AI-originated element carries a small `AI` chip with confidence:

```
[AI · 0.87]   AI suggests "ok" for Legal Viability
              Reviewed bylaws, found §3.2 permits 30+ day rentals
              Evidence: HOA_bylaws.pdf p.4
              [Approve] [Reject] [Edit]
```

The chip is the visual signal. Operators learn to scan for it; over time, high-confidence AI in low-stakes domains becomes a near-invisible flow ("approve, approve, approve").

### Section-by-Section UX

#### Hero header

- Property identity + owner identity, large
- Stage label using the new lifecycle taxonomy (`Action needed`, `Qualified`, `Proposal ready`, etc.) with the existing `stage` tone
- Single-line "next action" — the same string the customer sees, prefixed with the actor: *"Maria needs to upload her HOA bylaws"* / *"You need to review Maria's proposal"* / *"Waiting on signature from Maria"*
- Two pills: `Owner view` toggle (asymmetry) and `Open shared portal` (external link to the live customer URL)
- Last activity timestamp on the right, subtle
- When stage is `not_qualified` or terminal, the header tints with the `terminal` tone

#### What-needs-you strip

A single horizontal row of inline counts, only renders if any count > 0:

- **N proposals pending** — clicking jumps to ProposalsSection
- **N blockers stuck >7 days** — clicking jumps to TimelineSection filtered by blocker
- **N unread notes** — clicking jumps to NotesSection

If all zero: collapses entirely. Operator gets the implicit reward of an empty queue.

#### QualificationSection (decision cards)

Per-domain cards. Default state: collapsed, showing decision + tone color + AI proposal count badge if any:

```
┌──────────────────────────────────────────────────────────┐
│ Legal Viability        [BLOCKING]  · Decided 2h ago      │
│ Needs compliance docs                                     │
│ [AI · 0.87] 1 pending proposal                            │
└──────────────────────────────────────────────────────────┘
```

Expanded (click to expand inline, no modal):

```
┌──────────────────────────────────────────────────────────┐
│ Legal Viability        [BLOCKING]  [Edit] [History]      │
│                                                           │
│ Current: Needs compliance docs                            │
│ "HOA — need bylaws confirming STR allowance"              │
│ Sarah K. · 2h ago · Evidence: 1 intake field             │
│                                                           │
│ ─── Pending proposal ────────────────────────────────────│
│ [AI · 0.87] AI suggests "ok"                              │
│ "HOA document attached confirms STR permitted"            │
│ Evidence: HOA_bylaws.pdf p.4 §3.2                         │
│ [Approve] [Reject] [Edit & approve]                       │
│                                                           │
│ ─── History (3) ─────────────────────────────────────────│
│ • Operator overrode AI proposal · 2h ago                  │
│ • AI proposed "stop" (terminal) · 3h ago                  │
│ • AI proposed "needs_compliance_docs" · 4h ago            │
└──────────────────────────────────────────────────────────┘
```

Edit affordance opens a popover (not a modal) with: domain decisions dropdown, rationale text area, evidence picker, optional `overrideOf` toggle. Submit posts via `processLifecycleEvent`.

Domain priority order matches `lifecycle_definitions.domainPriority` — legal first.

#### TimelineSection

Scannable feed. Each entry:

- Icon by category (📤 upload, ✏️ note, 🤖 AI, 🛠️ override, ✅ qualified, 🚫 terminal)
- Actor + summary one-line
- Optional second line: detail or evidence preview (filename + small thumbnail when applicable)
- Timestamp aligned right
- Hover reveals event payload as a compact JSON tooltip (power user feature)

Grouping headers: `Today` · `Yesterday` · `This week` · `Earlier` (collapsed under "Show earlier"). New events since the operator's last visit get a subtle highlight.

Filter pills above the feed: `All · Customer · AI · Operator · System` — visibility-filter the lifecycle event sources. Defaults to All. Pill counts shown.

When timeline is empty (legacy engagement, fallback path): empty state with copy *"No lifecycle events yet — this engagement was created before lifecycle tracking."*

#### ProposalsSection

Cross-domain pending proposals on this record. Same card pattern as QualificationSection's pending proposal block, but listed together. One-click approve/reject. Keyboard shortcuts: `J/K` navigate, `A` approve, `R` reject, `E` edit-and-approve.

If pending proposals span multiple records (queue view at `/api/control-room/queue`): same card pattern but each card shows the property/owner identity. Operators can batch-process legal across the whole queue, then financial.

#### DocumentsSection (existing, evolved)

Today's `normalizeDocumentItems()` logic mostly survives. Add:

- Each document shows its lifecycle classification (`hoa_document`, `revenue_statement`, etc.)
- Each document shows which qualification domain assessment it's evidence for (link)
- Status pill matches the existing palette
- Filename links open inline preview (existing behavior)

#### NotesSection

Slack-style. Composer at the bottom:

```
[Add a note for the team about this property...]
[Attach evidence ▾] [Pin]
```

Notes feed above. Each note shows author + timestamp + body + attachments. Notes are operator-visibility, never customer-visible. Reactions and threading are post-MVP.

#### ActionsSection (operator actions)

Bottom of the page, tucked under a `[Operator actions ▾]` disclosure. Actions:

- **Override stage** — opens confirmation modal showing current → new stage transition + required rationale + "this will update the customer portal" warning
- **Escalate** — opens compose form: who to escalate to + rationale; emits `operator_escalated` event + notifies the assignee
- **Archive** — confirmation: requires rationale; sets stage to terminal, customer portal shows the closing copy

Each action shows a preview of the customer-facing impact before the operator commits. *"Maria will see: 'Sarah will follow up about your building's rental rules.'"*

### The Asymmetry Toggle

Top-right of the hero header: `Owner view ⇄`. Click to flip the entire panel into "what the owner sees."

When toggled to owner view:

- Operator-only sections (notes, proposals, actions, evidence detail) hide
- Qualification panel collapses to just the customer-facing CTA
- Timeline filters to customer-visible events only
- Decision rationales swap to `customerLabel` versions
- The customer canvas (HospitalityCorporateBlockTree) re-renders with the actual customer snapshot

Click again to return to operator view. State persists for the session.

This is the spec's *"operator and customer surfaces are asymmetric"* principle made interactive. Operators verify owner experience without leaving the page or logging in as the customer.

### Loading, Empty, and Error States

**Loading:**
- Hero header + What-needs-you strip render first (cheap)
- Qualification cards render with skeleton states matching final layout
- Timeline lazy-loads with skeleton entries
- Documents and notes lazy-load below the fold
- No spinners — only layout-preserving skeletons

**Empty:**
- No qualification assessments yet → show four domain placeholders with *"AI is reviewing your submission"* (or *"Awaiting operator review"* for non-AI tenants)
- No timeline events → *"This engagement is new. Activity will appear here as the owner takes action."*
- No documents → *"No files yet. Maria will see her upload requests on the portal."*
- No notes → composer-only

**Errors:**
- Projector failed → *"We couldn't update this record. [Retry]"* with exponential backoff
- AI proposer crashed → don't show a broken card; show *"AI couldn't review this document automatically — review manually below"*
- Stale data → header timestamp turns yellow with *"Refresh"* affordance
- Permission denied (cross-tenant) → 403 page, never silent

### Keyboard / Power User

A modest set, learnable in five minutes:

- `?` — show keyboard shortcut overlay
- `J` / `K` — next / previous timeline entry or proposal
- `A` — approve current proposal
- `R` — reject current proposal
- `E` — edit-and-approve (opens popover pre-filled)
- `N` — focus notes composer
- `Cmd-K` — quick navigation palette (search records, jump to evidence, find proposal)
- `O` — toggle owner view
- `G T` — go to timeline; `G Q` — go to qualification; `G N` — go to notes (vim-style chord nav)

### Mobile / Responsive

Operators sometimes review case files on iPad between calls. Three breakpoint behaviors:

- **Desktop (≥1280px):** full layout as designed; controls panel is a side rail
- **Tablet (768-1279px):** controls panel becomes full-width below the customer canvas; tabs become a horizontal pill row
- **Phone (≤767px):** read-only mode by default; operator actions hidden behind an explicit `Open in desktop` prompt

Touch targets sized 44px minimum. Card edit popovers become bottom sheets on tablet/phone.

### Performance Budget

The case file endpoint is the workhorse. Targets:

- p50 < 250ms
- p95 < 700ms
- Fully interactive < 1.2s on 3G

To hit these:
- Parallel-load all six sources in the case file builder
- Paginate the timeline (default 50 entries, "load more" button)
- Cache the case file at the page level with Next.js cache tags keyed on `record:<id>`
- Bust the cache on any operator action (invalidate the tag)
- Stream the response so the hero header renders before the timeline finishes loading

The customer canvas (HospitalityCorporateBlockTree) keeps its existing render path — already tuned.

### Accessibility

- All interactive elements keyboard-navigable in a sane tab order
- Color is never the only signal — every tone-coded card also has a text label and icon
- Live regions for AI proposal arrivals (so screen readers announce "new proposal pending")
- Focus management: when a popover opens, focus moves into it; when it closes, focus returns to the trigger
- Test with VoiceOver (macOS) and screen reader users on the qualification + timeline sections specifically

### What This Buys

- The operator's day becomes the queue → case file → review → next loop, not the spreadsheet → email → portal-to-tab-to-tab loop
- New operators onboard faster — the visual language teaches them what's a decision vs. data
- AI work is visible from day one. Operators trust the system because the provenance is always there.
- The customer experience becomes operator-verifiable without leaving the workflow
- The control room feels like a real product, not a developer console

---

## Reference Patterns From Mature Operator Products

The control room is a *case management* surface with AI assistance. That category has been built well by several companies. The patterns below are what each does best and what PR 4 should adopt verbatim. None of these are speculative — they're shipped, refined, and proven over years of operator usage.

### Pattern map

| Product | What it does well | PR 4 application |
|---|---|---|
| **Linear** | Cmd-K palette, triage queue, optimistic UI, keyboard-first | Operator queue + global navigation |
| **Stripe Dashboard** | Test/Live toggle, event detail drawer, audit logs on every object | Owner-view toggle, timeline event drawer |
| **GitHub PR review** | Suggested changes with one-click accept, batch reviewer approval | AI proposal approve/reject pattern |
| **Intercom Inbox** | Conversation thread + customer panel + AI Resolution Bot inline | Hero header + AI proposals inline in qualification |
| **Front** | Internal comments visually distinct from external messages | Operator notes styling |
| **Superhuman** | Speed-as-feature, keyboard shortcut overlay, undo for everything | Power user mode + reversible actions |
| **Notion** | Inline edit popovers, slash commands, ambient comments | Qualification card edit, note composer |
| **Vercel** | Deployment preview as first-class surface, streaming logs | Existing portal-preview canvas, lazy timeline |
| **Salesforce Lightning Console** | Three-pane layout (queue / record / context) for case workers | Existing controls panel pattern, validated |
| **Carta** | Document-review workflow with operator approval gating + audit trail | Document classification → assessment chain |

### Concrete patterns to incorporate

#### 1. Linear's command palette → universal navigation

Linear's `Cmd-K` is non-negotiable for operator productivity. PR 4 needs the same:

- `Cmd-K` opens a modal palette
- Searches: records (by property/owner), evidence (by filename/classification), proposals (by domain), notes (by content)
- Recent records list above the search input (last 5 viewed)
- Saved filters: "My pending reviews", "Stuck >7d", "Today's intake"
- Power users navigate the entire control room without touching the mouse

This makes the queue useful at scale. Without it, an operator with 200 active records degrades to scrolling.

**Implementation:** `src/components/control-room/CommandPalette.tsx`. Mounted at the page level. Driven by the same `/api/control-room/queue` endpoint with extended search params.

#### 2. Stripe's event detail drawer → timeline depth

Stripe's pattern: any event in the timeline is clickable; clicking opens a side drawer with the full payload, related events, and retry button. The list stays scannable; the depth is one click away.

**Replace the "hover for JSON tooltip" plan with this.** Click any timeline entry → right-side drawer slides in showing:
- Full event payload (formatted, syntax-highlighted)
- Linked entities (file, observation, document_run, prior assessment)
- "View related events" — adjacent events on the same record
- Provenance: actor, timestamp, idempotency key
- For AI events: proposer ID, confidence, prompt version

Stripe's lesson: the drawer is the primary investigative tool when something looks wrong. Operators will use this when an AI decision surprises them.

**Implementation:** `src/components/control-room/EventDetailDrawer.tsx`. Stateful via URL hash so events are shareable: `?event=<eventId>`.

#### 3. Stripe's Test/Live toggle → owner-view toggle, but more

Stripe puts the Test/Live toggle in the global nav, persistent across pages, color-coded. Engineers learn to instantly read which environment they're in.

**Apply the same pattern to the owner-view toggle:**
- Persistent in the hero header, not buried in a section header
- When in owner view, the entire panel border tints (subtle warm color) — operators can never accidentally take action thinking they're in operator view
- Keyboard shortcut `O` to toggle (Stripe uses `Shift-O` for env switch — same idea)
- A small "OWNER VIEW" pill in the corner when active, like Stripe's "TEST DATA" banner
- Cannot perform any operator actions while in owner view (buttons disabled with tooltip *"Switch to operator view to act"*)

This is the difference between a toggle that's a gimmick and a toggle that's a daily-use safety mechanism.

#### 4. GitHub PR review pattern → batch proposal review

GitHub's "Review changes" interface is the canonical UI for "I have a stack of suggestions, accept some, reject some, request changes on others." The pattern:

- Each suggestion is a card with one-click accept
- Accumulate a batch of decisions
- Submit all at once with optional bulk note ("Approving 4, rejecting 1 — design needs more photos")
- Single API call commits the batch

**Apply to ProposalsSection:**
- Each pending proposal is a card with `[Approve] [Reject] [Edit]`
- Operator can flip many decisions then commit at the bottom
- "Submit 5 reviews" CTA at bottom of section
- Each batch produces N lifecycle events (one per assessment) but feels like one action to the operator

GitHub's lesson: when the operator's main job is reviewing a queue of AI work, treat the queue as a batch, not one-at-a-time.

**Implementation:** local React state for staged decisions; commit via single endpoint that takes an array.

#### 5. Intercom's AI Resolution Bot pattern → AI-in-context

Intercom's Resolution Bot doesn't live in a separate panel. It surfaces *inside* the conversation reply composer with an "AI suggested response — [Use] [Edit] [Dismiss]" affordance. The agent's primary surface (the composer) is where AI proposes.

**Apply this:** the QualificationSection cards already show pending AI proposals inline (good). Take it further:

- When an operator opens the edit popover for a domain, if there's a pending AI proposal, pre-fill the popover with the AI's suggestion + a `[Edit & approve]` shortcut
- The popover's "submit" becomes "approve AI suggestion" when no edits were made — silent provenance preservation
- AI's rationale appears as collapsed text the operator can expand inline

The lesson: don't make operators choose between "use AI" and "do it myself" as separate actions. Blend them.

#### 6. Superhuman's keyboard overlay → discoverable power features

Superhuman ships with a keyboard shortcut overlay (press `?`) that's a beautifully designed cheat sheet. New users discover shortcuts gradually; power users live in them. The overlay is itself a polished surface.

**For PR 4:**
- `?` opens a full keyboard shortcut overlay (not a tooltip — a real modal)
- Shortcuts grouped by section (Navigation, Proposal review, Notes, Override)
- Each shortcut shows the key + action + scope ("Available in case file")
- "Practice" mode: highlight the next shortcut to learn

Superhuman's lesson: a great shortcut overlay is itself a feature, not a footnote.

#### 7. Notion's inline edit → qualification card popovers

Notion never opens a modal when an inline popover will do. Click any text → edit in place. Click a property → popover with the field editor.

**Apply to qualification cards:**
- Click the decision pill on a card → popover opens with the domain's allowed decisions, rationale field, evidence picker
- Submit closes the popover; the card updates inline
- No modal stacks. No page transitions.
- ESC closes without saving; Cmd-Enter submits

The current PR 4 plan says "popover, not modal" — Notion's lesson is *commit to it* and never break the pattern.

#### 8. Front's internal comment styling → operator notes visual distinction

Front's shared inbox has external messages (visible to customer) and internal comments (visible only to team). Internal comments have a yellow/cream background tint and an explicit "Internal note" header. Visually impossible to confuse.

**Apply to NotesSection:**
- Notes have a warm cream background (`#fdf9f0` or similar)
- Each note has an "Internal" badge in the header
- Notes never appear in any owner-view rendering, period
- The composer itself has a slightly different visual treatment than would suggest "this is for the customer"

This is a defense-in-depth UX pattern. Even if the visibility filter has a bug, the operator sees the warm tint and the "Internal" badge — they have a chance to catch it before posting something wrong.

#### 9. GitHub's diff view → before/after change visualization

GitHub doesn't just say "this commit changed `app.ts`" — it shows the diff inline. The change *is* the content.

**Apply to timeline events that mutate state:**
- An `assessment_applied` event entry shows: `legal_viability: needs_compliance_docs → ok` with the values colored
- An `operator_stage_overridden` event shows: `Stage: action_needed → qualified` with rationale
- The diff is the entry summary, not buried in a payload tooltip

This makes the timeline scannable for "what changed when" without opening every entry. Operators investigating *"why is this record qualified?"* see the answer in the timeline summary.

#### 10. Vercel's deployment preview → mental model preserved

Vercel's deployment preview URL is itself the verification surface. Engineers don't need to imagine what their PR will look like — they click the preview link and see it.

**The owner-view toggle achieves this for PR 4** — but the existing portal-preview canvas already does it visually. Reinforce the pattern by making the canvas treatment *explicitly* a "preview" mode:

- Subtle "Customer view of this case" badge in the corner of the canvas
- A "Last updated 23s ago" timestamp on the canvas (because the canvas is a live snapshot)
- A reload affordance that re-fetches the snapshot

The lesson: when the operator's job partly involves "make sure the customer sees the right thing," make the customer's view a first-class part of the operator surface, not an afterthought.

#### 11. Salesforce Lightning's three-pane → already validated by the existing panel

The current `PortalControlsPanel` is already the right shape — left rail (sections), center (case file content), right (existing portal canvas as context). Salesforce's Lightning Service Console uses this exact pattern for case workers. Validated by 20+ years of operator usage in enterprise.

The pattern is correct; the content needs to be lifecycle-native. PR 4 doesn't change the shape, it changes the substance.

#### 12. Carta's audit-trail-as-product → document classification chain

Carta's equity workflows (issuing options, valuations, transfers) all surface a complete audit chain: who initiated, who approved, what document, when, by whom. The audit trail isn't a "Compliance" section — it's part of the primary surface.

**Apply to DocumentsSection:**
- Each document shows: classification → which assessment it's evidence for → which decision that assessment supports → which operator approved
- The chain is one click away on every document
- Three months later, "why did we accept Maria's HOA bylaws as proof?" is a click, not an investigation

### What's missing from the original PR 4 plan

Based on the references above, three additions:

#### A. Case file completion ritual

Salesforce, Hubspot, Carta all have an explicit "close" moment with summary + celebration. The end-of-case experience matters for operator satisfaction.

**Add:** when an operator transitions a record to a terminal stage (`onboarding_starting`, `not_qualified`, archived), a confirmation modal shows:
- Summary of decisions made (per-domain final state)
- Total time from intake to close
- Documents/evidence count
- Operator's contribution (decisions made, notes added)
- A "Case closed — well done" affirmation
- Optional: post-close survey link ("How could this have been faster?")

This is small and feels indulgent but it's how operator products generate the feedback loops that drive retention.

#### B. AI confidence dashboard (cross-record)

Mature AI products surface meta-information about the AI's performance. PR 4 today shows confidence per proposal but never aggregates it.

**Add a simple "AI Performance" card** at the top of the operator queue page:

```
This week's AI work
─────────────────────────────────────
Legal Viability     · 23 proposed · 19 approved · 4 overridden  (83% accuracy)
Design Potential    · 41 proposed · 38 auto-applied · 3 reviewed (93%)
Financial Upside    · 17 proposed · 12 approved · 5 overridden  (71%)
Readiness          · 28 proposed · 25 auto-applied · 3 reviewed (89%)

[Tune thresholds →]
```

This is the data tenants need to make threshold-tuning decisions. Without it, the threshold settings are blind. With it, an operator can see "design AI is at 93% — let's raise the auto-apply threshold so we can stop reviewing those" and act on it.

#### C. Assign-to-teammate

Front and Intercom both have explicit "assign" as a primary action. PR 4 has escalate but not assign.

**Add an `assign_to` operator action:**
- Operator can route a record to a teammate without escalating (which implies a senior)
- Emits `operator_assigned` lifecycle event
- The assigned operator gets the record in their queue
- Visible in the hero header: "Assigned to Sarah K. by James L. · 2h ago"

This matters for multi-operator teams where load-balancing is real. Without it, work piles up on whoever opened the record first.

#### D. Quick search within case file

Stripe has Cmd+F that searches the entire dashboard page. PR 4 should let operators search within the case file:

- `Cmd+F` opens an inline search bar
- Searches across timeline + notes + qualification rationales + evidence titles
- Highlights matches
- "3 results" with up/down navigation

For a long-lived case with hundreds of events and notes, this is the difference between findable and unfindable history.

#### E. Notification routing (mention only, deferred to follow-up)

Intercom, Front, Salesforce all have notification routing rules: "ping me when an AI proposal needs review", "Slack the team channel when a record goes terminal", etc. PR 4 emits the events; the notification surface is a follow-up PR.

**For PR 4:** ensure operator events have a notification-routing-friendly shape (severity, recipient hint, scope). Document for the follow-up.

### Updated UX deliverables

Adding to the existing component list:

| Component | Pattern reference | Purpose |
|---|---|---|
| `CommandPalette.tsx` | Linear Cmd-K | Universal nav + search |
| `EventDetailDrawer.tsx` | Stripe event drawer | Timeline event depth |
| `OwnerViewToggle.tsx` | Stripe Test/Live toggle | Persistent asymmetry control |
| `BatchProposalReview.tsx` | GitHub PR review | Stack-based proposal approval |
| `KeyboardShortcutOverlay.tsx` | Superhuman | Power user discoverability |
| `CaseClosedSummary.tsx` | Salesforce/Hubspot close ritual | End-of-case ritual |
| `AIPerformanceCard.tsx` | (novel — earned by qualification framework) | Threshold-tuning decision substrate |
| `AssignToTeammate.tsx` | Front/Intercom assign | Multi-operator load balancing |

### Estimate revision

Adding these patterns extends PR 4 by ~3-4 days:

- Command palette: 1 day
- Event detail drawer: 1 day
- Batch proposal review: 0.5 day
- Keyboard shortcut overlay: 0.5 day
- Case closed summary modal: 0.5 day
- AI performance card: 0.5 day
- Assign to teammate: 0.5 day

**New estimate: 11-14 days** for PR 4 with full UX. If shipping pressure forces a cut, the order I'd cut in:

1. AI performance card (novel, can wait until tenants ask for tuning)
2. Case closed summary (nice-to-have, tenants won't notice on day one)
3. Assign to teammate (matters when there's >2 operators)
4. Batch proposal review (manual one-by-one is fine until proposal volume grows)

Keep Cmd-K palette, event detail drawer, owner-view toggle, keyboard shortcuts. Those are the load-bearing operator productivity features.

### What this buys, deeper

By copying patterns from mature products instead of inventing them:

- **Operators familiar with Linear/Stripe/Intercom** are productive in PR 4 within an hour. They already know `Cmd-K`, they already know what "Test/Live" does, they already know how to review a stack of suggestions.
- **The control room feels current.** Operator products that don't have these patterns now feel dated. PR 4 ships with the table stakes already covered.
- **Future hiring is easier.** A new operator joining HB has used at least three of these reference products in their previous job. The control room doesn't require relearning fundamental interaction patterns.
- **The asymmetry toggle becomes a defining feature.** No other case-management product has a "view as the customer" toggle baked into the operator surface. This is genuinely novel and a competitive differentiator. The fact that it's grounded in the spec's *"asymmetric surfaces"* principle makes it more than a gimmick.

---

## What This Unlocks

- **The existing operator surface becomes lifecycle-native** without disrupting visual habits. Operators get new sections in a familiar shell.
- **The spec's §14 acceptance test passes end-to-end.** Both surfaces show different views of the same record; neither needs email archaeology.
- **AI work becomes visible** through the proposals section. Operators see confidence trends, build trust gradually, eventually tune thresholds.
- **Audit trail is operator-queryable** via the timeline section without leaving the portal-preview page.
- **Editor stops being authority** — publish flows through orchestrator only; the dashboard editor becomes preview-only.
- **PR 5 (renderer demotion) becomes safe to start.** With the operator surface migrated, removing the legacy revenue-room mapper is a contained change.

After PR 4, the only remaining cutover work is PR 5 (renderer demotion) and post-cutover cleanup. The platform is operationally complete.
