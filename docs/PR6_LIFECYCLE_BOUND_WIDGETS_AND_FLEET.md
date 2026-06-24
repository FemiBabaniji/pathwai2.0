# PR 6 — Lifecycle-Bound Widgets, Fleet-Scoped Templates, Mass Intake

Status: Buildable design (spike first)
Last Updated: 2026-04-25

This is the spine of the product. After PRs 1-3 (cutover) and PR 4 (control room), the lifecycle substrate is real and operators have a real workstation. PR 6 makes that substrate *operationally scalable* on the customer side: drag-drop widgets that bind to lifecycle, templates owned at the fleet level, and three intake adapters (form webhook, ad postback, CRM CSV) that drive en-masse record creation.

This is not a sprint. It's the change that unlocks a 100-client roadmap. Without it, every customer portal is hand-coded canvases and the operator caps out at ~10 active engagements.

## The Collapse — four features are one feature

The narrator, the renderer, the voice config, and the widget vision are not four features. They are **one** feature: a widget that reads a path into the lifecycle snapshot, conditionally shown by a predicate over that snapshot, with operator-authored copy as fallback when the snapshot is empty.

Stop thinking of them as four. The whole PR is built around one new capability:

```jsonc
{
  "id": "next-step-card",
  "type": "next_steps",
  "preset": "next_steps",
  "mode": "bound",
  "boundTo": "lifecycle.nextAction",
  "visibleWhen": { "stage": ["action_needed"] },
  "fallbackPayload": { "headline": "We'll be in touch soon." },
  "placement": { "slide": 1, "order": 0, "width": "full" }
}
```

Same widget on the canvas. Different binding per fleet. HB binds the next-step card to `lifecycle.nextAction`. An M&A fleet binds it to `lifecycle.nextAction` too — because PR 2's snapshot shape is universal — but its `customerLabel` reads "Information request outstanding" not "One thing left," and that's already configured in the lifecycle definition.

That's the whole product story. Everything below is plumbing for that one capability.

---

## What's Already There

Worth being explicit, because PR 6 reuses a lot.

**Widget taxonomy:** `src/components/portal/widgets/types.ts` — kinds, presets, types, modes, placement, stage-visibility. The `mode: "bound" | "manual" | "hybrid"` field is already declared. Nothing consumes `bound` yet.

**Drag-drop editor:** `src/app/dashboard/portal-editor/page.tsx` — 3,905 lines. Real DnD, slide management, widget palette, preview. Operator-authored payloads (`draftPayload`, `publishedPayload`) flow through.

**Stage canvases:** hand-coded per stage (Proposal, Payment) with hard-coded widget slots like `findWidget("welcome")`, `findWidget("priorities")`. Each engagement renders through these.

**Templates:** template + template_version concepts exist. Records reference a `portal_template_version_id` (PR 2a + PR 2b). Templates are currently engagement-scoped in practice; the schema doesn't strictly require that.

**PR 2 snapshot:** `portal_instances.snapshot` is the lifecycle-projected state. Already includes `lifecycle.stage`, `lifecycle.nextAction`, `lifecycle.blockers`, `qualifications.domains[*]`. This is the data widgets bind to.

## What's Missing

- Widgets read `draftPayload` / `publishedPayload` (operator copy). They don't read PR 2's snapshot.
- `mode: "bound"` is a stub; nothing consumes it.
- No conditional visibility beyond `visibleInStages`. Can't say *"show this when `qualifications.domains[legal_viability].decision === 'needs_compliance_docs'`."*
- Canvas is hand-coded per stage. Adding a stage means writing canvas code.
- Template scope is loose; effectively engagement-scoped because there's no fleet primitive.
- No intake → create-record → instantiate-template pipeline for bulk channels (forms, ads, CRM).

## The Four-Part PR

In order. Each part has its own acceptance criterion.

### Part 1: `boundTo` + `visibleWhen` consumed by `mode: "bound"`

Extend `ClientPortalWidget` to actually do something with the existing `mode: "bound"` field.

```ts
// src/components/portal/widgets/types.ts (extension)

export type WidgetBindingPath = string;
// Examples: "lifecycle.nextAction", "lifecycle.blockers[0]",
// "qualifications.domains.legal_viability.decision",
// "qualifications.domains.legal_viability.requestedEvidenceTypes"

export type WidgetVisibilityPredicate = {
  stage?: LifecycleStage[];                      // existing visibleInStages, lifted
  domain?: { key: string; decision: string[] }[]; // any of these decisions match
  blockingOnly?: boolean;                         // only when at least one blocker exists
  hasEvidence?: { type: EvidenceType[] };         // when matching evidence is present
  not?: WidgetVisibilityPredicate;                // negation
  any?: WidgetVisibilityPredicate[];              // OR
  all?: WidgetVisibilityPredicate[];              // AND (default)
};

export interface ClientPortalWidget {
  // ... existing fields
  mode: "bound" | "manual" | "hybrid";
  boundTo?: WidgetBindingPath;                    // required when mode === "bound" or "hybrid"
  visibleWhen?: WidgetVisibilityPredicate;
  fallbackPayload?: Record<string, unknown>;      // shown when boundTo resolves to null/undefined
}
```

**Resolver:** `src/lib/portal/widgets/resolve-widget-binding.ts`

```ts
export function resolveWidgetBinding(args: {
  widget: ClientPortalWidget;
  snapshot: PublishedPortalSnapshot;
}): {
  visible: boolean;
  payload: Record<string, unknown>;
} {
  // 1. Evaluate visibleWhen predicate against snapshot
  // 2. If hidden, return { visible: false, payload: {} }
  // 3. Resolve boundTo path against snapshot
  // 4. If resolved is null/undefined, return fallbackPayload
  // 5. If mode === "hybrid", merge resolved with operator payload
  // 6. Return { visible: true, payload: resolved ?? fallback }
}
```

**Consumers:** customer portal widget renderer reads through this resolver. Today's `widget.payload` access becomes `resolveWidgetBinding({ widget, snapshot }).payload`.

### Part 2: Generic canvas, not per-stage hard-coded

Replace the per-stage canvases (Proposal, Payment, etc.) with one generic renderer that walks `widget.placement` and renders by binding.

**New:** `src/components/portal/canvas/GenericCanvas.tsx`

```tsx
export function GenericCanvas({
  widgets,
  snapshot,
  slideIndex,
}: {
  widgets: ClientPortalWidget[];
  snapshot: PublishedPortalSnapshot;
  slideIndex: number;
}) {
  const slideWidgets = widgets
    .filter((w) => w.placement.slide === slideIndex)
    .sort((a, b) => a.placement.order - b.placement.order);

  return (
    <div className="canvas-grid">
      {slideWidgets.map((widget) => {
        const { visible, payload } = resolveWidgetBinding({ widget, snapshot });
        if (!visible) return null;
        return <WidgetRenderer key={widget.id} widget={widget} payload={payload} />;
      })}
    </div>
  );
}
```

The hand-coded `findWidget("welcome")` / `findWidget("priorities")` patterns disappear. The canvas becomes data-driven.

**Removes:** per-stage canvas files in `src/components/portal/stages/`. Each gets replaced by a template configuration that uses the generic canvas.

**Migration:** existing stage canvases are converted to template seeds — a script reads the hand-coded slot map and produces equivalent widget configurations with placement.

### Part 3: Fleet-scoped templates

Templates currently float between engagement and tenant scope. PR 6 introduces a hard intermediate scope: **fleet**. A fleet is a configured business line within a tenant — HB Owner Onboarding, HB Corporate Housing, M&A Diligence, etc. Each fleet owns a template; records inside that fleet are pinned to a template version.

**New schema:**

```sql
-- supabase/migrations/080_fleets.sql
CREATE TABLE fleets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  key text NOT NULL,                          -- "hb_owner_onboarding"
  label text NOT NULL,                        -- "HB Owner Onboarding"
  active_template_version_id uuid REFERENCES portal_template_versions(id),
  active_lifecycle_definition_version_id uuid REFERENCES lifecycle_definition_versions(id),
  default_intake_adapter_id uuid REFERENCES intake_adapters(id),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, key)
);

ALTER TABLE lifecycle_records
  ADD COLUMN fleet_id uuid REFERENCES fleets(id),
  ADD COLUMN pinned_template_version_id uuid REFERENCES portal_template_versions(id);

CREATE INDEX lifecycle_records_fleet ON lifecycle_records (fleet_id);
```

**Pinning rule:** when a record is created, it captures the fleet's `active_template_version_id` into `pinned_template_version_id`. The record renders against that pinned version for its lifetime, even if the fleet promotes a new template version later. This prevents in-flight records from seeing the rug pulled.

**Operator promotion:** the editor's "Publish" action promotes the draft to a new `portal_template_version` and updates `fleets.active_template_version_id`. Existing records keep their pin; new records get the new version.

**Backfill:** existing engagements get a synthetic fleet (`tenant_default`) and their current `portal_template_version_id` becomes both the fleet active and the record pin. Zero behavior change for legacy engagements.

### Part 4: Three intake adapters

Bulk record creation. Each adapter normalizes its inputs into a canonical `IntakePacket`, then calls `createLifecycleRecord(tenant, fleet, intakeFields)` which auto-instantiates the fleet's pinned template.

**New schema:**

```sql
-- supabase/migrations/081_intake_adapters.sql
CREATE TABLE intake_adapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  fleet_id uuid NOT NULL REFERENCES fleets(id),
  kind text NOT NULL,                         -- "form" | "ad_postback" | "crm_csv" | "api"
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  webhook_secret text,                        -- for form / ad_postback
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE intake_packets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  fleet_id uuid NOT NULL REFERENCES fleets(id),
  intake_adapter_id uuid NOT NULL REFERENCES intake_adapters(id),
  raw_payload jsonb NOT NULL,                 -- exactly what the adapter received
  normalized_payload jsonb,                   -- after the adapter's normalize()
  status text NOT NULL DEFAULT 'received',    -- received | normalized | record_created | failed
  created_record_id uuid REFERENCES lifecycle_records(id),
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

The `intake_packets` table closes the spec §4.1 gap that's been open since the original audit. Every record has a packet provenance trail.

**Adapter interface:**

```ts
// src/lib/intake/adapters/types.ts
export interface IntakeAdapter {
  kind: "form" | "ad_postback" | "crm_csv" | "api";
  receive(rawPayload: unknown): Promise<IntakeRawPacket>;
  normalize(packet: IntakeRawPacket): Promise<NormalizedIntakeFields>;
}
```

**Three implementations:**

- **`src/lib/intake/adapters/form-webhook.ts`** — receives generic form posts (Tally, Typeform, custom HTML). Maps form field IDs to canonical fields via the adapter's `config.fieldMapping`.
- **`src/lib/intake/adapters/ad-postback.ts`** — receives Meta/Google Lead Ads postbacks. Normalizes the lead form fields. Webhook signature validation per ad platform.
- **`src/lib/intake/adapters/crm-csv.ts`** — admin endpoint accepts a CSV upload. Validates rows. Creates a packet per row. Idempotency key on (csv_upload_id, row_index) prevents double-creating on retry.

**Endpoints:**

```
POST /api/intake/form/[adapterId]      — form webhook (public, signature-validated)
POST /api/intake/ads/[adapterId]       — ad postback (public, signature-validated)
POST /api/intake/csv                   — CSV upload (admin, multipart)
```

Each endpoint:
1. Loads the adapter
2. Calls `adapter.receive(req.body)` → raw packet stored
3. Calls `adapter.normalize(packet)` → normalized payload stored
4. Calls `createLifecycleRecord({ tenant, fleet, normalizedPayload, intakePacketId })`
5. Record creation pins the fleet's active template version
6. Returns 202 with the new record ID

**Created lifecycle event:** `intake_received` with payload referencing the packet ID. This kicks off the proposer dispatcher (PR 2b), which kicks off any address-screen / market-compare proposers configured for the fleet.

---

## Concrete Schema Additions

Three migrations:

| Migration | Purpose |
|---|---|
| `080_fleets.sql` | Fleet primitive + record FK + pinned template version |
| `081_intake_adapters.sql` | Adapter config + intake packet provenance |
| `082_widget_binding_extensions.sql` | (Optional) if widget configs live in DB and need new columns; otherwise this is just a TypeScript change |

## Editor Surgery (the honest cost)

The 3,905-line editor needs real surgery. The new pieces:

### Binding inspector (the big new UI feature)

When an operator selects a widget on the canvas, the inspector panel grows a **Binding** tab next to the existing Payload / Style / Placement tabs.

```
┌─ Widget: Next Step Card ─────────────────────────────────┐
│ [Payload] [Style] [Placement] [Binding ●]                │
├──────────────────────────────────────────────────────────┤
│                                                           │
│ Mode                                                      │
│ ( ) Manual — operator types content                       │
│ (●) Bound — content from lifecycle                        │
│ ( ) Hybrid — operator + lifecycle merged                  │
│                                                           │
│ Bound to                                                  │
│ [lifecycle.nextAction ▾]                                  │
│   Suggestions:                                            │
│     lifecycle.nextAction                                  │
│     lifecycle.blockers[0]                                 │
│     qualifications.domains.legal_viability                │
│                                                           │
│ Visible when                                              │
│ Stage: [action_needed ✕] [+ add stage]                    │
│ Domain decision: [+ add condition]                        │
│ [+ add predicate]                                         │
│                                                           │
│ Fallback                                                  │
│ Headline: [We'll be in touch soon.]                       │
│ Body:     [Your consultant will follow up shortly.]       │
│                                                           │
│ ─── PREVIEW ──────────────────────────────────────────────│
│ Resolves against: [Maria Reyes (HB-1247) ▾]               │
│ → "Upload your HOA bylaws and STR registration"           │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

**This is the new UI feature.** Everything else in the editor stays. The binding inspector is ~3-4 days of UI work alone, plus the path autocomplete + predicate builder.

### Generic canvas in preview

The editor's preview pane stops calling per-stage canvas components. It calls `<GenericCanvas>` with the current draft widget set and a synthetic snapshot (or a real snapshot from a chosen example record). Operator can toggle the example record to see what the canvas looks like for different states.

### Fleet-aware editor

The editor scope changes from "this engagement's portal" to "this fleet's template." A fleet selector at the top. Publishing promotes the active template version for the fleet. Existing engagements pinned to the prior version don't change.

---

## Spike First — `next_steps` widget bound to `lifecycle.nextAction`

Don't touch the editor yet. Don't lift to fleet yet. Just prove the binding round-trip works on one widget against PR 2 data.

**The spike (3-4 days):**

1. Pick the existing `next_steps` widget definition
2. Hand-edit its config in DB to set `mode: "bound"`, `boundTo: "lifecycle.nextAction"`, `visibleWhen: { stage: ["action_needed"] }`, `fallbackPayload: { headline: "We'll be in touch soon." }`
3. Implement `resolveWidgetBinding()` — the resolver function
4. Wire one consumer (the customer portal widget renderer) to use the resolver instead of direct payload access
5. Verify on a real engagement: when the engagement is `action_needed`, the widget shows `"Upload your HOA bylaws"` from `lifecycle.nextAction`. When the engagement is `qualified`, the widget hides. When `lifecycle.nextAction` is null, fallback shows.

**If the spike is clean:** the rest of the PR has a stable foundation. The binding contract is proven. Editor surgery becomes a real but bounded UI project.

**If the spike is ugly:** you've found the architectural friction before sinking weeks into the editor refactor. Likely culprits to discover during the spike:

- Snapshot shape doesn't actually expose `lifecycle.nextAction` cleanly through the existing renderer
- The widget renderer reaches into `payload.X` in ways that don't compose with a resolver
- `visibleWhen` predicate evaluation needs more snapshot context than expected
- Hybrid mode is harder than it looks (operator copy + bound data merge has ambiguity)

Better to find these in 4 days than 4 weeks.

---

## Sequencing After the Spike

If the spike confirms the contract:

**Phase 1 — Binding contract (1 week)**
- Schema/types finalized: `WidgetBindingPath`, `WidgetVisibilityPredicate`
- Resolver shipped, tested
- Customer portal renderer wired to resolver
- Five most-used widgets migrated to `mode: "bound"` with hand-edited configs

**Phase 2 — Generic canvas (1-2 weeks)**
- `GenericCanvas` component
- Migration script: convert each hand-coded stage canvas into a template seed
- Customer portal page renders through `GenericCanvas`
- Per-stage canvas files deleted

**Phase 3 — Fleet primitive (1 week)**
- Migration `080_fleets.sql`
- Backfill: synthetic `tenant_default` fleet per tenant; existing records pinned
- Lifecycle definition + template loading reads through fleet
- Editor adds fleet selector

**Phase 4 — Editor binding inspector (2-3 weeks)**
- Binding tab on widget inspector
- Path autocomplete (read snapshot shape from a fixture)
- Predicate builder UI (start with stage-only, add domain conditions iteratively)
- Preview against example record
- Save/publish flow respects bindings

**Phase 5 — Intake adapters (2-3 weeks)**
- Migration `081_intake_adapters.sql`
- `IntakeAdapter` interface
- Three adapter implementations (form, ad postback, CRM CSV)
- Three endpoints
- Admin UI for configuring adapters per fleet
- Idempotency keys + signature validation

**Phase 6 — Hardening (1 week)**
- Backfill verification
- Performance: snapshot reads happen on every customer portal render — cache appropriately
- RLS on fleets + intake_packets + intake_adapters
- Tests: round-trip from intake adapter → record → snapshot → bound widget render

**Total: 9-13 weeks.** Three months of focused work for a senior engineer. Six months for a junior.

This is the spine. It's not a one-week PR. But it's the change that unlocks 100-client scale.

---

## Acceptance Criteria

### Spike (gate before everything else)

- [ ] One widget (`next_steps`) configured with `mode: "bound"`, `boundTo: "lifecycle.nextAction"`, `visibleWhen`, `fallbackPayload`
- [ ] `resolveWidgetBinding()` resolves the path against PR 2 snapshot
- [ ] Customer portal renders the bound widget with live lifecycle data
- [ ] Visibility predicate works: widget hides when stage is not `action_needed`
- [ ] Fallback works: when `lifecycle.nextAction` is null, fallback content shows

### Phase 1 — Binding contract

- [ ] `WidgetBindingPath` and `WidgetVisibilityPredicate` types in `src/components/portal/widgets/types.ts`
- [ ] Resolver in `src/lib/portal/widgets/resolve-widget-binding.ts` with unit tests covering: visible/hidden, bound/fallback, hybrid merge, deep paths
- [ ] At least five widget definitions migrated to bound mode
- [ ] Customer portal renders all bound widgets identically to manual mode (where snapshot data matches operator copy)

### Phase 2 — Generic canvas

- [ ] `GenericCanvas` component renders widgets by `placement.slide` + `placement.order`
- [ ] All hand-coded per-stage canvas files removed
- [ ] Existing engagements render byte-identical output (golden snapshot test)

### Phase 3 — Fleets

- [ ] `fleets` table created with RLS
- [ ] Records pin to a `portal_template_version_id` at creation
- [ ] Backfill populates `tenant_default` fleet for every tenant
- [ ] Promoting a new template version doesn't change in-flight records
- [ ] Editor's fleet selector works; publishing promotes the right fleet

### Phase 4 — Editor binding inspector

- [ ] Binding tab appears on widget inspector
- [ ] Path autocomplete suggests valid snapshot paths
- [ ] Predicate builder supports stage + domain decision conditions
- [ ] Preview pane resolves against a chosen example record
- [ ] Saved widget configs round-trip through draft → publish

### Phase 5 — Intake adapters

- [ ] Three adapters implemented: form, ad postback, CRM CSV
- [ ] `intake_packets` table captures every inbound payload (raw + normalized)
- [ ] Webhook signature validation on form + ad endpoints
- [ ] Idempotency keys prevent duplicate record creation on retry
- [ ] CSV upload creates one record per row, with per-row error reporting
- [ ] Each new record emits `intake_received` lifecycle event
- [ ] Proposer dispatcher fires on `intake_received` (existing PR 2b behavior)

---

## What This Unlocks

- **One widget, many fleets.** A customer portal widget configured once binds against the universal lifecycle snapshot. HB owner onboarding and an M&A diligence fleet share the same widget code; their copy and predicates differ via lifecycle definition + binding config.
- **100-client scale.** No more hand-coded engagement portals. Operators design fleet templates; records flow through automatically.
- **Mass intake.** Forms, ads, CRM pushes all become record-creation channels. No engineer required to onboard a new lead source — operator configures an adapter.
- **The asymmetry holds.** Bound widgets render `customerLabel` content (per PR 2's renderer). Operator workspace stays operator-only. The binding model preserves the privacy boundary.
- **The intake_packets table closes the spec §4.1 gap.** Every record has a packet provenance trail back to the original submission, normalized and audited.
- **The lifecycle definition becomes the brand voice.** `customerLabel` per decision is where copy lives. Bound widgets render that copy. Voice is data, not code.
- **The narrator, the renderer, the voice config, the widgets — they're one feature now.** The collapse the design called for.

---

## Honest Cost Summary

- Spike: 3-4 days (unblocks the rest)
- Full PR 6: 9-13 weeks senior, 4-6 months junior
- Editor binding inspector alone: 2-3 weeks
- Intake adapters: 2-3 weeks

Don't try to ship this in a sprint. It's the spine of the product. Ship the spike this week, then plan the phases as a Q2/Q3 program of work.

The editor surgery is the long pole. Plan for it.

---

## Beyond PR 6 — What 100-Client Scale Actually Demands

PR 6 is the spine. It's not the whole 100-client story. The thought experiment: HB has 100 active records cycling through stages, median time-in-flight 21 days, ~5 new intakes/day, two operators handling them, AI proposers + observers running across all of them. What breaks first?

Most of these aren't on any current PR plan. Several should be sequenced after PR 6 — and a few should land *before* it.

### Operator Economics — The Staffing Question

Every PR has assumed "operator" as a singular abstraction. At 100 records this falls apart.

**Records per operator at sustainable workload.** A 30-min average operator touch per record × 3 stage transitions = ~4 min/day per record. That's 400 min/day per operator at 100 records. Sustainable until you account for the 30+ AI proposals + observations to review per day, ad-hoc customer questions, and escalated cases that take an hour. **Realistic operator cap: 40-60 active records.** HB needs 2-3 operators at the 100-client mark.

**Workload balancing.** Records need an *assigned* operator (not just an "owner"). PR 4 has assign-to-teammate as a deferred feature — at 100 clients it's not a nice-to-have. Without it, work piles on whoever opens the record first. Auto-assign rules (round-robin within fleet, specialization by region) become product features, not config.

**Operator-level analytics.** Which operator approves AI faster? Whose records hit `qualified` in fewer days? Not for ranking — for finding what good operators do differently and propagating it via the Operator Coach observer.

**Onboarding a new operator.** Can't shadow 100 records. Need a sandbox tenant with realistic test data, a playbook, the keyboard shortcuts cheat sheet, recorded walkthroughs. The new operator is productive in days, not weeks.

**Turnover.** When an operator leaves, their 50 active records need handoff. Reassignment workflow + handoff notes + the Operator Coach observer warning the new owner *"Sarah typically did X here — you've been overriding it."*

### Data Volume — What Gets Slow When Records Age

Schema works for 10 records. At 100 records over 18 months it gets interesting.

**`lifecycle_events`** — ~10-30 events per record × 100 records × 18 months = 50k-160k rows. Not huge, but timeline queries (filter by record + sort by occurred_at) need real indexing. Replay queries (`asOf` filter + group_by record) are the expensive ones.

**`portal_instances.snapshot`** — JSONB blob per render. 100 records × 5-10 renders/day × 18 months = ~1M snapshots. Versioning strategy: keep last N + monthly milestones, archive the rest. Not built yet.

**`qualification_assessments`** — small, fine. The current `WHERE superseded_at IS NULL AND status = 'applied'` index keeps lookups fast.

**Files / observations.** Storage cost compounds. 100 records × 10 files × 5 MB = 5 GB. Tenant-level storage quotas + archival policy needed before it's a billing surprise.

**Case file builder query (PR 4).** Six parallel queries. At 100 records and a busy operator session, this is the hot path. Realistic budget: p95 < 700ms. Cache aggressively, invalidate on operator action, accept that the customer canvas refetches independently.

**Backfill complexity.** Any future schema change has to migrate 100 records. Backfill needs to be idempotent, resumable, observable. Each migration ships with a backfill script. **Becomes a formal engineering practice, not an ad-hoc thing.**

### Cross-Fleet Operations — The Invisible Surface

PR 6 introduces fleets. The operational implications cascade.

**Cross-fleet operator dashboard.** The current dashboard is engagement-flat. At 100 records across 3 fleets, operators need fleet-grouped views: "HB Owner Onboarding has 60 records, 12 action_needed, 4 stuck >7d." Real product work, not just a query.

**Fleet-level KPIs.** Conversion rate (intake → qualified). Time-in-stage averages. Decline reasons (legal vs design vs financial). Operators will want monthly views.

**Cross-fleet template comparison.** Two fleets, same vertical, different conversion rates. Why? Probably different qualification thresholds or different customer copy. Need a template diff view to investigate.

**Fleet-level cost tracking.** LLM tokens, storage, external integration calls — all per fleet. The 100-client business model needs unit economics per fleet.

**Fleet promotion gates.** When the operator promotes a new template version, in-flight records pin to the old version (PR 6 design). At 100 records, you might want to ask: *"do you want to migrate the 23 in-flight records to the new template?"* with per-record confirmation. Not built yet.

### Notification Fatigue — The Inbox Problem

Every PR has been emitting events. At 100 records, the notification stream is unmanageable without rules.

**Per-operator routing rules.** *"Notify me on terminal legal decisions in any fleet I own."* *"Notify the team channel when a record sits in `action_needed` >7 days."* *"Page me when a new high-confidence AI proposal exceeds $50k in projected revenue."*

**Multi-channel delivery.** Email (Resend), in-app, Slack channel post (per fleet), SMS for urgent. Routing per event type per operator.

**Digest mode.** Instead of 100 individual notifications, a 9am digest: *"Overnight: 5 new intakes, 3 stuck records require review, 1 terminal decision pending."*

**Observation aggregation.** Observers (the PR 4 reframe) could surface 20+ observations per day per operator. Need a "morning summary" pattern: *"Pattern Detector flagged 4 properties matching past terminal cases. Risk Surveyor identified 3 stalls."* Don't render each as a separate notification.

This is at minimum a 2-week feature, probably 4 weeks. Not on any plan yet.

### Compliance and Retention — The Growing-Up Tax

At 10 clients you can hand-wave compliance. At 100 you can't.

**GDPR / data deletion.** Customer requests deletion. Cascade through `engagements`, `lifecycle_records`, `lifecycle_events`, `qualification_assessments`, `portal_instances`, `portal_instance_versions`, `files`, `intake_packets`, `notes`, `observations`. Some FK-cascade-friendly; some isn't (event ledger usually wants to be append-only). Decision: real delete vs anonymize? Probably anonymize the customer fields, keep the record for audit.

**Audit log retention.** Some jurisdictions require 7-year retention of decision artifacts (legal viability decisions on real estate). Lifecycle events are the audit log — needs a documented retention policy.

**RLS coverage.** Schema RLS exists per the audits. New tables (fleets, intake_packets, intake_adapters from PR 6) need explicit policies. **RLS testing should be a CI step, not a hope.**

**Webhook signature validation.** Form, ad postback, CRM intake adapters all accept external POSTs. Each needs signature validation, replay protection, rate limiting. Composio webhook does this correctly today; new adapters copy the pattern, not invent it.

**Tenant data isolation.** At 100 clients across 5-10 tenants, a single bug that leaks tenant A's record to tenant B is catastrophic. RLS + explicit tenant_id filters + integration tests asserting cross-tenant isolation. **CI gate, not optional.**

### Cost Management — The LLM Bill That Surprises You

At 100 records with proposers + observers + document generation running, costs compound fast.

**Per-record cost ceiling.** A budget per fleet per month. When a record hits its ceiling, AI work pauses with operator notification. Without this, one runaway proposer loop bills you $500 in an afternoon.

**Per-proposer / per-observer telemetry.** Which is most expensive? Which has best ROI (highest approve rate per $)? Operator Coach saves operator time but costs LLM tokens — calibrate.

**Model selection per task.** Document review proposer doesn't need Opus. Routing nuanced legal escalations might. Per-task model config in the lifecycle definition.

**Cache LLM responses where deterministic.** Legal document review proposer reads the same HOA bylaw — cache by file hash. Market analyst pulls the same comp data hourly — cache by query. Real savings.

**LLM provider redundancy.** Anthropic outage = AI work stops. Optionally fall back to a different provider for time-sensitive proposers (legal address screen) but accept "AI is down" UX for non-time-sensitive ones.

**Cost dashboard per tenant.** HB will ask. Build it before they do.

### Reliability and Observability — Past console.error

At 100 records, a 1% error rate = 1 customer affected per day. The audits caught error swallowing in critical paths. That gets worse at scale.

**Real APM.** Sentry or Datadog. Capture every unhandled error with context (tenant, record, user). Today's `catch { console.error(...) }` pattern becomes a production blind spot.

**Synthetic monitoring.** A bot that creates a test intake every hour, runs through happy path, asserts the snapshot, deletes the test record. Catches regressions before customers do.

**SLO definition.** What's "the system is working"?
- Customer portal render < 1.5s p95
- AI proposal turnaround < 30s p95
- Operator PATCH → snapshot update < 2s p95

Without explicit SLOs, you're firefighting blind.

**Error budgets.** Each SLO has an error budget. When you burn it, ship safety improvements not features. Without this, the team prioritizes features over reliability indefinitely.

**Database performance monitoring.** Supabase has slow query logs. Set up alerts when the case file builder p95 > 700ms. Index the slow queries before operators complain.

### The Platform/Adapter Test — Vertical 2 Reveals Assumptions

The cutover plan promises *"vertical 2 plugs in by editing JSON."* True on paper for the lifecycle definition + qualification domains. **Untested for everything else.**

**M&A diligence as the realistic second vertical.** What breaks?

- Different intake fields entirely (deal terms, parties, target company instead of property)
- Different qualification domains (legal compliance, financial diligence, strategic fit, integration risk)
- Different document templates (LOI, NDA, term sheet, closing memo)
- Different proposers (deal pattern matcher, financial diligence reviewer)
- Different observers (cross-deal pattern detection)
- Different timelines (90-180 days vs 21 days)
- Different operator workflows (deal team vs solo operator)
- Different external integrations (DataRoom providers vs Calendly/DocuSign)

**Hidden hospitality assumptions to find:** the `revenueRoom` field name in snapshot, the `hospitality.*` proposer ID prefix conventions, the `domainPriority` ordering assumptions, the "next action" CTA vocabulary (`upload | book | review | sign | message | wait`).

**The honest test:** spin up M&A diligence as a *real* fleet with the existing platform, no platform code changes. What you have to change is what's still hospitality-leaky. **1-month spike to find this out — probably after PR 6.**

### Product Analytics — Knowing What to Build Next

At 100 records you finally have signal. Use it.

**Operator behavior.** Which sections of the case file get clicked most? Which observers get pinned vs dismissed (training data for relevance)? Which proposers get approved vs overridden (calibration data)? Which qualification domains take longest to decide?

**Customer behavior.** What % of customer portal sessions result in the requested action (upload, booking, signature)? Which CTAs convert better (operator-authored vs lifecycle-generated)? Where do customers drop off? Mobile vs desktop conversion?

**Fleet conversion funnel.** Intake → qualified → proposal_ready → agreement_pending → onboarding_starting. Where's the biggest drop? Do certain intake sources convert better?

**Model performance.** Per-proposer approval rate over time. Per-observation pin rate. The Operator Coach uses these as inputs (*"this proposer has 89% approval, you can probably trust it"*).

PostHog + Sentry covers this for ~$200/month. **Without it, the next year of product decisions is vibes.**

### The Highest-Leverage Insight You're Probably Missing

**The customer portal is mobile-first, and it's not.**

The whole roadmap has been about operators (control room, case files, queues, keyboard shortcuts). Customers experience CoArray on their phone, between meetings, at 11pm after the kids are in bed. They get an email saying *"Sarah needs your HOA bylaws"* and they click through expecting to do it in 30 seconds.

The current customer portal renders through `RevenueRoomClientPortal` and `HospitalityCorporateBlockTree` — both desktop-first React trees with desktop-first interactions. PR 5 (renderer demotion) is the natural place to fix this, but the fix isn't *"make it responsive"* — it's *"design the customer experience for the dominant context, which is a thumb on a phone screen at the end of a long day."*

This is probably the highest-leverage product change you could make. Conversion rates on mobile-optimized vs desktop-optimized customer flows differ by 30-50% in similar B2C products. **At 100 customers, that's 30-50 deals you don't close because the upload form was awkward on mobile.**

Worth its own design pass before PR 6 ships. Or at minimum, a customer-side mobile audit during the spike week.

### The Strategic Question Disguised as Architecture

**You're building a platform but selling a product.**

Hospitality is the wedge. M&A diligence and other verticals are eventual. But the platform vs adapter discipline only matters if you actually sell the second vertical. If HB is your only customer for 24 months, every "platform-correct" decision is overhead.

**The honest question:** do you have line-of-sight to a second vertical inside 12 months?

- If **yes** — keep the platform discipline. PR 6's fleet primitive + intake adapters pay off when vertical 2 lands. The 9-13 week investment is justified.
- If **no** — consider letting hospitality leak into platform code. You can refactor later. The 6-month head start on hospitality features might be the difference between getting to vertical 2 at all.

This is a business strategy question disguised as an architecture question. The answer changes what you build next, and how fast.

---

## Sequenced Roadmap Beyond PR 6

| Work | Urgency | Cost | Notes |
|---|---|---|---|
| Customer portal mobile-first refactor | **Immediate** | 2 weeks | Highest-leverage product change |
| Real APM (Sentry) + synthetic monitoring | **Immediate** | 1 week | Observability blind spot |
| RLS testing as CI gate | **Immediate** | 1 week | Multi-tenant safety |
| Per-tenant LLM cost ceilings + dashboard | High (3 mo) | 1 week | Cost surprise prevention |
| Product analytics (PostHog) | High (3 mo) | 1 week | Decisions on signal, not vibes |
| Per-operator workload assignment + balancing | High (6 mo) | 2 weeks | Multi-operator coordination |
| Notification routing + digest mode | High (6 mo) | 4 weeks | Manageable inbox at scale |
| Backfill framework (formalized) | Medium (6 mo) | 1 week | Schema change discipline |
| Feature flag system | Medium (6 mo) | 1 week | Per-tenant rollout safety |
| Cross-fleet dashboard + KPIs | Medium (12 mo) | 3 weeks | Fleet operations |
| GDPR delete cascade + audit retention | High (12 mo) | 3 weeks | Compliance |
| Snapshot version archival policy | Medium (12 mo) | 1 week | Data volume management |
| Sandbox tenant for operator onboarding | Medium (12 mo) | 2 weeks | Operator scaling |
| Vertical 2 spike (M&A diligence) | Strategic decision | 4 weeks | Tests the platform/adapter promise |
| Tenant API + webhook events | Low (18 mo) | 4 weeks | External integrations |

**Total: ~6 months of additional work after PR 6.** Roughly the difference between *"we can demo this"* and *"this runs a business."*

The two items I'd treat as **immediate and pre-PR 6**:

1. **Sentry + RLS testing.** A week of work that prevents the next category of production incident.
2. **Customer mobile audit.** Before PR 6 changes the customer rendering path, know what mobile customers experience today. Fix the worst three issues.

Everything else can sequence after PR 6 ships, but these two are the cost of growing past 10 clients without an unforced error.