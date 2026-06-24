# PR 2 — Reverse Projector + Qualification Foundation

Status: PR 2a shipped, PR 2b pending
Last Updated: 2026-04-25

## Delivery Split

PR 2 was originally written as one large "reverse projector + qualification" change. The backend cutover is now complete enough to ship independently, so the work is split:

- `PR 2a` shipped:
  - reverse projector backend cutover
  - `qualification_assessments` schema + hospitality qualification seed
  - operator `GET/PATCH` + approve/reject qualification routes
  - published snapshot renderer and read-path cutover
  - publish/hydration paths now mirror the canonical projected snapshot back into `engagements.portal_state`
- `PR 2b` remains pending:
  - AI proposer framework + routing + registry
  - reference proposer `hospitality.legal.document_review.v1`
  - six scaffolded hospitality proposers
  - control-room `QualificationPanel.tsx`

Live verification completed on April 25, 2026:

- linked Supabase migrations `073`-`076` were applied
- a disposable hospitality engagement was created under a real tenant
- `PATCH /api/records/:id/qualification` was exercised through `/auth/callback` with a real session cookie
- a blocking `legal_viability=needs_compliance_docs` assessment moved the customer portal from `qualified` to `action_needed`
- the public portal CTA changed from `Open proposal` to `Upload compliance documents`

## Scope Decision

PR 2 originally scoped as "reverse the projector." Per the spec at `~/Downloads/lifecycle_rendering_engine_architecture.docx` §8, the qualification model is the substrate the projector reads from to produce `next_action` and `blockers`. Flipping the projector without giving it that substrate produces a state-driven renderer with nothing meaningful to render.

PR 2 therefore includes:

1. Reverse the projector — record drives snapshot, not the other way around
2. Add `qualification_assessments` as a platform primitive
3. Operator decision path (control room qualification panel)
4. AI proposer scaffold (framework + one reference proposer)
5. Renderer consumes assessments to produce per-domain blocks/CTAs

What it does **not** include:

- Lifecycle events as canonical writeback (PR 3)
- Full control room cutover (PR 4)
- Renderer demotion / `RevenueRoomClientPortal` retirement (PR 5)
- Additional AI proposers beyond the reference one (follow-ups)
- Adapter registry (post-cutover)

For the rest of this doc, treat the original PR 2 plan as the full target and the sections below as the actual delivered split between `2a` and `2b`.

---

## Architecture

### Data flow after PR 2

```
intake / room edits / observations / uploads / operator decisions / AI proposals
  → evidence + qualification_assessments (per-domain decisions)
    → projectLifecycleRecord(evidence, assessments, definition)
      → lifecycle_record (stage, blockers, next_action)
        → renderSnapshotFromRecord(record, templateVersion, assessments, evidence)
          → portal_instance.snapshot
            → customer portal / control room
```

Two new substrates feed the projector: per-domain `qualification_assessments` and the lifecycle definition's `qualificationDomains` JSON. Without either, the projector falls back to today's heuristic — backwards-compatible default.

---

## Schema

### Migration `075_qualification_assessments.sql`

```sql
CREATE TABLE qualification_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  lifecycle_record_id uuid NOT NULL REFERENCES lifecycle_records(id) ON DELETE CASCADE,

  domain text NOT NULL,
  decision text NOT NULL,
  rationale text,
  evidence_refs jsonb NOT NULL DEFAULT '[]'::jsonb,

  source text NOT NULL DEFAULT 'operator',
  source_metadata jsonb DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'applied',

  decided_by uuid REFERENCES auth.users(id),
  decided_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,

  override_of uuid REFERENCES qualification_assessments(id),
  superseded_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),

  CHECK (source IN ('operator', 'ai', 'system')),
  CHECK (status IN ('proposed', 'applied', 'rejected'))
);

CREATE UNIQUE INDEX qualification_current_per_domain
  ON qualification_assessments (lifecycle_record_id, domain)
  WHERE superseded_at IS NULL AND status = 'applied';

CREATE INDEX qualification_proposed_queue
  ON qualification_assessments (tenant_id, status)
  WHERE status = 'proposed';

ALTER TABLE qualification_assessments ENABLE ROW LEVEL SECURITY;

-- RLS: tenant member can read; only operators can write applied assessments
-- (policy bodies omitted here — match lifecycle_records pattern)
```

Three deliberate choices:

- **`domain` is text, not enum.** Allowed domains live in `lifecycle_definitions.definition_json.qualificationDomains`. Validated at write time. Hospitality seeds its four domains; a second vertical defines its own.
- **`source` distinguishes operator/ai/system.** AI proposals are first-class records, not separate tables. Audit trail is unified.
- **`status` allows `proposed` rows that don't supersede the current applied assessment.** Operator approves a proposal → status flips to `applied`, supersedes the prior applied assessment. Operator rejects → status flips to `rejected`, current applied assessment unchanged.

### Lifecycle definition extension

`lifecycle_definitions.definition_json` gains a `qualificationDomains` field:

```json
{
  "qualificationDomains": [
    {
      "key": "legal_viability",
      "label": "Legal Viability",
      "summary": "Can this property legally operate under the intended rental model?",
      "decisions": [
        { "key": "ok", "label": "Proceed", "blocks": false, "actionLabel": "Proceed" },
        { "key": "needs_compliance_docs", "label": "Needs compliance docs", "blocks": true,
          "actionLabel": "Request compliance docs",
          "requestedEvidenceTypes": ["hoa_document", "permit"] },
        { "key": "escalate", "label": "Escalate", "blocks": true,
          "actionLabel": "Escalate to senior review" },
        { "key": "stop", "label": "Stop", "blocks": true, "terminal": true,
          "actionLabel": "Decline — legal blocker" }
      ]
    },
    {
      "key": "design_potential",
      "label": "Design Potential",
      "decisions": [
        { "key": "ok", "blocks": false },
        { "key": "needs_photos", "blocks": true, "requestedEvidenceTypes": ["property_photos"] },
        { "key": "needs_design_consult", "blocks": true },
        { "key": "low_fit", "blocks": true, "terminal": false }
      ]
    },
    {
      "key": "financial_upside",
      "label": "Financial Upside",
      "decisions": [
        { "key": "ok", "blocks": false },
        { "key": "needs_revenue_evidence", "blocks": true, "requestedEvidenceTypes": ["revenue_statement"] },
        { "key": "low_fit", "blocks": true }
      ]
    },
    {
      "key": "readiness_status",
      "label": "Readiness",
      "decisions": [
        { "key": "fast_track", "blocks": false },
        { "key": "setup_heavy", "blocks": false },
        { "key": "ready_with_inputs", "blocks": true },
        { "key": "hold", "blocks": true }
      ]
    }
  ],
  "qualificationGate": {
    "stageOnAllNonBlocking": "qualified",
    "stageOnAnyBlocking": "action_needed",
    "stageOnAnyTerminal": "not_qualified"
  }
}
```

The `qualificationGate` block tells the projector how to map domain decisions to stage transitions. Definition-driven, not hardcoded.

---

## TypeScript Contract

`src/lib/lifecycle/qualification/types.ts`:

```ts
export interface QualificationDomain {
  key: string;
  label: string;
  summary?: string;
  decisions: QualificationDecision[];
}

export interface QualificationDecision {
  key: string;
  label?: string;
  blocks: boolean;
  terminal?: boolean;
  actionLabel?: string;          // operator-facing
  customerLabel?: string;         // softened owner-facing message
  requestedEvidenceTypes?: string[];
  requestedActionType?: "upload" | "booking" | "review" | "sign" | "message";
}

export interface QualificationGate {
  stageOnAllNonBlocking: string;
  stageOnAnyBlocking: string;
  stageOnAnyTerminal: string;
}

export interface QualificationDomainPolicy {
  autoApplyConfidenceThreshold: number | null;
  operatorReviewRequired?: boolean;
}

export interface QualificationAssessment {
  id: string;
  tenantId: string;
  lifecycleRecordId: string;
  domain: string;
  decision: string;
  rationale: string | null;
  evidenceRefs: EvidenceRef[];
  source: "operator" | "ai" | "system";
  sourceMetadata: Record<string, unknown>;
  status: "proposed" | "applied" | "rejected";
  decidedBy: string | null;
  decidedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  overrideOf: string | null;
  supersededAt: string | null;
}

export interface EvidenceRef {
  type: "file" | "observation" | "event" | "document_run" | "intake_field";
  id: string;
  label?: string;
}
```

---

## API Surface

### `GET /api/records/:id/qualification`

Returns the full per-domain qualification view for a record:

```jsonc
{
  "domains": [
    {
      "domain": "legal_viability",
      "currentAssessment": { /* applied assessment or null */ },
      "pendingProposals": [ /* status:proposed AI proposals awaiting review */ ],
      "history": [ /* superseded assessments */ ]
    },
    // ... other domains
  ],
  "stage": "under_review",
  "gateState": "blocked_by_legal_viability"
}
```

### `PATCH /api/records/:id/qualification`

Operator updates one domain. Body:

```jsonc
{
  "domain": "legal_viability",
  "decision": "needs_compliance_docs",
  "rationale": "Property is in HOA — need bylaws confirming short-term rental allowance",
  "evidenceRefs": [
    { "type": "intake_field", "id": "address" }
  ],
  "overrideOf": "<previous_assessment_id_optional>"
}
```

Creates an `applied` assessment, supersedes prior applied for that domain. Triggers projector re-run.

### `POST /api/records/:id/qualification/proposals/:proposalId/approve`

Operator approves an AI proposal. Promotes it from `proposed` → `applied`, sets `reviewed_by` + `reviewed_at`. Supersedes prior applied.

### `POST /api/records/:id/qualification/proposals/:proposalId/reject`

Operator rejects. Status → `rejected`. Optional rationale. No supersession.

---

## Operator Path — Control Room Decision Panel

Lives at `src/components/control-room/QualificationPanel.tsx`. One row per domain from `qualificationDomains`:

```
┌─────────────────────────────────────────────────────────────┐
│ Legal Viability                                  [Edit ▾]   │
│ Current: Needs compliance docs                              │
│ Decided by: Sarah K. · 2 hours ago                          │
│ Rationale: HOA — need bylaws confirming STR allowance       │
│ Evidence: 1 intake field                                    │
│ ─────                                                        │
│ Pending proposal: AI suggests "ok" (confidence 0.78)        │
│   Rationale: HOA document attached confirms STR permitted   │
│   [Approve] [Reject]                                         │
└─────────────────────────────────────────────────────────────┘
```

UI behaviors:
- Edit button opens a popover with the domain's allowed decisions (from definition), free-text rationale, and evidence picker (files, observations, intake fields)
- Pending AI proposal block appears inline when `pendingProposals.length > 0`
- Approve sends `POST .../approve`, Reject sends `POST .../reject`
- Override of prior decision is implicit — submitting a different decision creates a new assessment with `overrideOf` set

Backed by `src/lib/lifecycle/qualification/repository.ts` (CRUD, validation against domain definition).

---

## AI Path — Proposer Framework + Reference Proposer

### Proposer interface

`src/lib/lifecycle/qualification/proposers/types.ts`:

```ts
export interface QualificationProposer {
  /** Globally unique identifier — used in source_metadata.proposerId */
  id: string;

  /** Domains this proposer can produce assessments for */
  domains: string[];

  /** Returns true if the proposer should run given current evidence */
  shouldRun(args: ProposerInput): boolean;

  /** Produces zero or more proposed assessments */
  propose(args: ProposerInput): Promise<ProposedAssessment[]>;
}

export interface ProposerInput {
  record: LifecycleRecord;
  definition: TenantLifecycleDefinition;
  evidence: {
    files: FileSummary[];
    observations: ObservationSummary[];
    intake: Record<string, unknown>;
    rooms: RoomSummary[];
  };
  triggerEvent: { type: string; payload: unknown };
}

export interface ProposedAssessment {
  domain: string;
  decision: string;
  rationale: string;
  evidenceRefs: EvidenceRef[];
  confidence: number;
  proposerMetadata: Record<string, unknown>;
}
```

### Registry + dispatcher

`src/lib/lifecycle/qualification/proposers/registry.ts` — keyed by tenant + template + proposer id. Hospitality registers its proposers; another vertical registers different ones.

`src/lib/lifecycle/qualification/proposers/dispatch.ts`:

```ts
export async function dispatchQualificationProposers(args: {
  tenantId: string;
  recordId: string;
  triggerEvent: { type: string; payload: unknown };
}) {
  const record = await loadLifecycleRecord(...);
  const definition = await loadActiveDefinition(...);
  const evidence = await loadRecordEvidence(...);
  const proposers = registry.proposersFor({ tenantId, templateSlug });

  const proposals: ProposedAssessment[] = [];
  for (const proposer of proposers) {
    if (!proposer.shouldRun({ record, definition, evidence, triggerEvent: args.triggerEvent })) continue;
    try {
      const result = await proposer.propose({ record, definition, evidence, triggerEvent: args.triggerEvent });
      proposals.push(...result);
    } catch (error) {
      logProposerError(proposer.id, error);
    }
  }

  for (const proposal of proposals) {
    await applyProposalRoutingPolicy({ tenantId, recordId: args.recordId, proposal });
  }
}
```

### Routing policy

`src/lib/lifecycle/qualification/proposers/routing.ts`:

```ts
export async function applyProposalRoutingPolicy(args: {
  tenantId: string;
  recordId: string;
  proposal: ProposedAssessment;
}) {
  const policy = await loadDomainPolicy(args.tenantId, args.proposal.domain);

  // Default: queue for operator review.
  // Per-domain config can set autoApplyConfidenceThreshold.
  const autoApply = policy.autoApplyConfidenceThreshold !== null
    && args.proposal.confidence >= policy.autoApplyConfidenceThreshold
    && !policy.requireOperatorReview;

  const status = autoApply ? "applied" : "proposed";

  await insertQualificationAssessment({
    tenantId: args.tenantId,
    lifecycleRecordId: args.recordId,
    domain: args.proposal.domain,
    decision: args.proposal.decision,
    rationale: args.proposal.rationale,
    evidenceRefs: args.proposal.evidenceRefs,
    source: "ai",
    sourceMetadata: {
      proposerId: args.proposal.proposerMetadata.proposerId,
      confidence: args.proposal.confidence,
      ...args.proposal.proposerMetadata,
    },
    status,
  });

  if (autoApply) {
    await reprojectLifecycleRecord(args.recordId);
  } else {
    await notifyOperatorReviewQueue(args.tenantId, args.recordId, args.proposal.domain);
  }
}
```

Defaults:
- All domains start with `autoApplyConfidenceThreshold = null` (always queue)
- Each tenant/domain can set thresholds in `lifecycle_definitions.definition_json.qualificationDomains[].policy`
- `legal_viability` and decisions marked `terminal` should never auto-apply, regardless of confidence

### Reference proposer — `legal_viability` via document review

`src/lib/hospitality/qualification/proposers/legal-viability-document-review.ts`:

When a file with classified type `hoa_document` or `permit` is uploaded:

1. Extract text (existing document pipeline)
2. LLM call with structured prompt: *"Does this document permit short-term rentals? Output: { permitted: bool, restrictions: string[], confidence: 0..1 }"*
3. Map to a domain decision:
   - `permitted=true` and no restrictions → `decision: "ok"`
   - `permitted=true` with conditions → `decision: "ok"` with rationale listing conditions
   - `permitted=false` → `decision: "stop"` (terminal — never auto-apply)
   - Ambiguous → `decision: "escalate"`
4. Returns proposed assessment with confidence and evidence_refs pointing to the file_id

Triggered from the upload pipeline:

```ts
// In the upload handler after the file is persisted:
await dispatchQualificationProposers({
  tenantId,
  recordId,
  triggerEvent: { type: "file_uploaded", payload: { fileId, classifiedType } },
});
```

---

## Projector Integration

`src/lib/lifecycle/projector/project-lifecycle-record.ts` (lifted from hospitality):

```ts
export function projectLifecycleRecord(args: {
  evidence: Evidence;
  assessments: QualificationAssessment[];
  definition: TenantLifecycleDefinition;
}): LifecycleRecord {
  const currentByDomain = new Map<string, QualificationAssessment>();
  for (const a of args.assessments) {
    if (a.status === "applied" && a.supersededAt === null) {
      currentByDomain.set(a.domain, a);
    }
  }

  const blockers = computeBlockers(currentByDomain, args.definition);
  const nextAction = computeNextAction(currentByDomain, args.definition, args.evidence);
  const stage = computeStage(currentByDomain, args.definition, args.evidence);

  return { stage, blockers, nextAction, /* ... */ };
}
```

Concretely:

- `computeBlockers` returns one blocker per current applied assessment with `decisions[i].blocks === true`
- `computeNextAction` picks the highest-priority blocking assessment and produces a single CTA from its `actionLabel` + `requestedEvidenceTypes`
- `computeStage` consults `qualificationGate`: if any current assessment has a terminal decision → `not_qualified`; if any blocks → `action_needed`; if all non-blocking → `qualified`

When `args.assessments` is empty, the projector falls back to today's heuristic. Backwards-compatible.

---

## Renderer Integration

`renderSnapshotFromRecord` adds `qualifications` and `proposals` to the snapshot:

```ts
{
  "lifecycle": {
    "stage": "action_needed",
    "blockers": [...],
    "nextAction": { "type": "upload", "label": "Upload your HOA bylaws", "evidenceType": "hoa_document" }
  },
  "qualifications": {
    "domains": [
      { "domain": "legal_viability", "decision": "needs_compliance_docs", "blocking": true, "actionLabel": "..." },
      // ... other domains
    ]
  },
  "blocks": [
    { "type": "next_action_card", "boundTo": "lifecycle.nextAction" },
    { "type": "file_request_group", "boundTo": "qualifications.domains[legal_viability].requestedEvidenceTypes" },
    // ...
  ]
}
```

The customer portal block bindings now reference qualifications. A `file_request_group` block bound to a blocking domain renders the requested evidence types from that domain's decision config. Specific CTAs replace generic ones.

The control room snapshot (PR 4 territory but lay groundwork now) gets the full qualification view including pending proposals.

---

## Delivery Inventory

## Actual Delivery

### Shipped in PR 2a

- `supabase/migrations/075_qualification_assessments.sql`
- `supabase/migrations/076_hospitality_lifecycle_seed_qualification.sql`
- `src/lib/lifecycle/qualification/types.ts`
- `src/lib/lifecycle/qualification/repository.ts`
- `src/lib/lifecycle/qualification/runtime.ts`
- `src/lib/lifecycle/projector/project-lifecycle-record.ts`
- `src/lib/lifecycle/render/render-portal-instance-snapshot.ts`
- `src/lib/portal/published-portal-snapshot.ts`
- `src/app/api/records/[id]/qualification/route.ts`
- `src/app/api/records/[id]/qualification/proposals/[proposalId]/approve/route.ts`
- `src/app/api/records/[id]/qualification/proposals/[proposalId]/reject/route.ts`
- `src/lib/hospitality/projector/instance-sync.ts`
- `src/lib/hospitality/projector/lifecycle-projector.ts`
- `src/lib/hospitality/projector/portal-writeback.ts`
- `src/lib/hospitality/automation-room.ts`
- `src/app/api/portal/[slug]/route.ts`
- `src/app/api/engagements/[id]/portal-state/route.ts`

### Deferred to PR 2b

- `src/lib/lifecycle/qualification/policy.ts`
- `src/lib/lifecycle/qualification/proposers/types.ts`
- `src/lib/lifecycle/qualification/proposers/registry.ts`
- `src/lib/lifecycle/qualification/proposers/dispatch.ts`
- `src/lib/lifecycle/qualification/proposers/routing.ts`
- `src/lib/hospitality/qualification/proposers/legal-document-review.ts`
- `src/lib/hospitality/qualification/proposers/legal-address-screen.ts`
- `src/lib/hospitality/qualification/proposers/design-photo-review.ts`
- `src/lib/hospitality/qualification/proposers/design-consult-observation.ts`
- `src/lib/hospitality/qualification/proposers/financial-market-compare.ts`
- `src/lib/hospitality/qualification/proposers/financial-revenue-evidence.ts`
- `src/lib/hospitality/qualification/proposers/readiness-intake-heuristic.ts`
- `src/lib/hospitality/qualification/proposers/index.ts`
- `src/lib/hospitality/lifecycle-definition-seed.ts`
- `src/components/control-room/QualificationPanel.tsx`

### Platform (new)

- `supabase/migrations/075_qualification_assessments.sql`
- `src/lib/lifecycle/qualification/types.ts`
- `src/lib/lifecycle/qualification/repository.ts`
- `src/lib/lifecycle/qualification/policy.ts`
- `src/lib/lifecycle/qualification/proposers/types.ts`
- `src/lib/lifecycle/qualification/proposers/registry.ts`
- `src/lib/lifecycle/qualification/proposers/dispatch.ts`
- `src/lib/lifecycle/qualification/proposers/routing.ts`
- `src/lib/lifecycle/projector/project-lifecycle-record.ts` (lifted from hospitality)
- `src/lib/portal/published-portal-snapshot.ts` (Zod schema, frozen contract)
- `src/lib/lifecycle/render/render-portal-instance-snapshot.ts`
- `src/app/api/records/[id]/qualification/route.ts`
- `src/app/api/records/[id]/qualification/proposals/[proposalId]/approve/route.ts`
- `src/app/api/records/[id]/qualification/proposals/[proposalId]/reject/route.ts`

### Hospitality (new — adapter implementations)

Reference proposer (full implementation):
- `src/lib/hospitality/qualification/proposers/legal-document-review.ts` — `hospitality.legal.document_review.v1`

Scaffolded proposers (interface implemented, `propose()` returns `[]`, fill in follow-up PRs):
- `src/lib/hospitality/qualification/proposers/legal-address-screen.ts`
- `src/lib/hospitality/qualification/proposers/design-photo-review.ts`
- `src/lib/hospitality/qualification/proposers/design-consult-observation.ts`
- `src/lib/hospitality/qualification/proposers/financial-market-compare.ts`
- `src/lib/hospitality/qualification/proposers/financial-revenue-evidence.ts`
- `src/lib/hospitality/qualification/proposers/readiness-intake-heuristic.ts`

Registry + seed:
- `src/lib/hospitality/qualification/proposers/index.ts` — registers all seven proposers with the platform registry
- `src/lib/hospitality/lifecycle-definition-seed.ts` — emits the `qualificationDomains` + `qualificationGate` + `domainPriority` block from the worked example
- `supabase/migrations/076_hospitality_lifecycle_seed_qualification.sql` — applies the seed to active hospitality lifecycle definitions for existing tenants

### Modified

- `src/lib/hospitality/projector/instance-sync.ts` — flip data flow, consume assessments
- `src/lib/hospitality/projector/lifecycle-projector.ts` — split: keep record projection, drop snapshot decoration
- `src/app/api/portal/[slug]/route.ts` — delete on-read re-projection
- `src/app/api/portal/[slug]/upload/route.ts` — call `dispatchQualificationProposers` after upload persists
- `src/app/api/engagements/[id]/portal-state/route.ts` — publish path passes evidence + assessments to projector
- `src/components/control-room/QualificationPanel.tsx` (new component)
- `src/lib/hospitality/projector/portal-writeback.ts` — demoted to cache mirror

### Demoted (moved to `src/lib/hospitality/legacy/`)

- `automation-room.ts` synthetic builders (`buildHospitalityPortalState`, `rebuildHospitalityPortalState`, `hydrateHospitalityRoom`)

---

## Sequence Within The PR

Working order. Each step is independently verifiable.

1. **Schema** — migration 075 + lifecycle definition extension + types + Zod
2. **Snapshot contract** — freeze `PublishedPortalSnapshot` shape with Zod, add a golden fixture from one current engagement
3. **Repository** — qualification assessment CRUD, definition validation
4. **Operator endpoints** — `GET/PATCH /api/records/:id/qualification` + approve/reject
5. **Projector lift** — pull `projectLifecycleRecord` to `src/lib/lifecycle/projector/`, accept assessments param, default-empty fallback
6. **Renderer** — `renderSnapshotFromRecord` consumes record + assessments + template
7. **Instance-sync flip** — reverse the data flow, route through new renderer
8. **Read-path cleanup** — delete `applyProjectedHospitalityLifecycleToPortalState` from `portal/[slug]/route.ts`
9. **Publish-path update** — pass evidence + assessments through new orchestrator
10. **Proposer scaffold** — dispatcher + routing + registry (no proposers yet)
11. **Hospitality seed** — migration 076 + `lifecycle-definition-seed.ts` writing `qualificationDomains` for active hospitality definitions
12. **Hospitality proposer registry** — register all seven proposers (one full, six scaffolded)
13. **Reference proposer implementation** — `hospitality.legal.document_review.v1` via document review, hooked to upload pipeline
14. **Control room panel** — `QualificationPanel.tsx` with operator + AI proposal review UX
15. **Renderer asymmetry** — viewerRole filtering ensures customer surface uses `customerLabel`, control room sees `actionLabel` + proposals
16. **Demote `automation-room.ts`** — move synthetic builders to `legacy/`
17. **Test matrix** — golden fixture, projector unit tests, end-to-end publish + read, asymmetry test

---

## Test Matrix

- **Unit:** projector with empty assessments (fallback path) reproduces today's record output
- **Unit:** projector with one blocking assessment per domain produces correct stage/blockers/next_action
- **Unit:** definition-driven gate transitions (all non-blocking → qualified, terminal → not_qualified)
- **Unit:** renderer reproduces golden snapshot fixture
- **Unit:** routing policy auto-applies above threshold, queues below, never auto-applies terminal decisions
- **Unit:** legal_viability proposer maps LLM output to domain decisions correctly
- **Integration:** operator PATCH creates applied assessment, supersedes prior, re-projects record
- **Integration:** AI proposer end-to-end — upload triggers dispatch, proposal lands in queue, operator approves, record re-projects
- **Integration:** publish path produces same snapshot via new projector as legacy path on a known engagement
- **Integration:** read path returns identical HTTP response before/after PR 2 for the 2 already-correct engagements + 11 backfilled engagements
- **Integration:** asymmetry test — given one record with one applied terminal `legal_viability=stop` assessment, the customer-rendered snapshot uses `customerLabel` and exposes no AI proposal trail; the control-room-rendered snapshot exposes the full proposer chain (proposed/rejected/applied) and `actionLabel`
- **Integration:** terminal-decision guard — AI proposer returns `legal_viability=stop` at confidence 0.99; routing must still queue, never auto-apply
- **Integration:** HB seed migration applies cleanly to existing hospitality definitions without orphaning prior assessments

---

## Risk Register

1. **Snapshot drift.** Golden fixture catches it. If diff is intentional, document in fixture commit.
2. **Backwards-compat fallback in projector.** Empty assessments must produce the same record as today's heuristic. Verified by golden fixture on existing engagements.
3. **Proposer error blast radius.** A failing proposer must not block uploads. Try/catch per proposer in dispatcher; log to `proposer_errors` table or structured log.
4. **Auto-apply on terminal decisions.** Routing policy hard-codes terminal-decision rejection from auto-apply, regardless of confidence. Defensive guard.
5. **Operator override semantics.** New PATCH must explicitly `overrideOf` prior assessment when overriding an applied one. UI enforces this.
6. **LLM cost / latency.** Reference proposer runs on upload — async. Don't block upload response. Return immediately, dispatch proposers in background. Operator notification via existing notification path.
7. **Definition drift.** A tenant edits `qualificationDomains` and removes a domain that has applied assessments. Migration runtime should reject domain edits that orphan assessments — validated in `PATCH /api/lifecycle-definitions/:id`.

---

## Acceptance Criteria

### PR 2a Shipped

- [x] `qualification_assessments` table exists, tenant-scoped, RLS-enforced
- [x] Lifecycle definitions can declare per-domain decisions with policy
- [x] Operator can record per-domain assessments via API
- [x] Operator can approve/reject proposals via API
- [x] Projector consumes assessments to compute stage, blockers, `next_action`
- [x] Renderer saves snapshots from `(record, templateVersion, assessments)` rather than re-decorating on read
- [x] Publish path uses the new projector
- [x] Read path no longer re-projects on read
- [x] Customer surface uses `customerLabel`-safe rendered qualification output
- [x] Hospitality hydration path mirrors the canonical projected snapshot back into `engagements.portal_state` as cache
- [x] Live smoke test: blocking `legal_viability` assessment changed the public portal from `qualified` to `action_needed`
- [x] Live smoke test: customer CTA changed from `Open proposal` to `Upload compliance documents`

### PR 2b Pending

- [ ] Operator can record per-domain assessments via control room panel
- [ ] Reference AI proposer (`hospitality.legal.document_review.v1`) lands proposals in operator queue
- [ ] All seven HB proposers are registered with the platform registry (one full, six scaffolded)
- [ ] Terminal decisions never auto-apply regardless of confidence
- [ ] Operator surface exposes per-domain proposal history including rejected proposals
- [ ] Golden snapshot fixture reproduces byte-for-byte on existing engagements
- [ ] Legacy/backfilled engagement parity is verified against a frozen fixture set

---

## Worked Example: Hospitality Brand Owner Onboarding

This section grounds the abstract scope in a concrete vertical. "HB" stands for the hospitality brand using CoArray to onboard property owners into a premium short-term rental program. It is the canonical first vertical and drives the seed data this PR ships.

### HB Lifecycle Definition Seed

`src/lib/hospitality/lifecycle-definition-seed.ts` writes this `qualificationDomains` block into the active hospitality lifecycle definition (migration `076_hospitality_lifecycle_seed_qualification.sql` or equivalent runtime seed):

```json
{
  "qualificationDomains": [
    {
      "key": "legal_viability",
      "label": "Legal Viability",
      "summary": "Can this property legally operate under HB's STR model?",
      "decisions": [
        { "key": "ok", "blocks": false },
        { "key": "needs_compliance_docs", "blocks": true,
          "actionLabel": "Upload your HOA bylaws and STR registration",
          "customerLabel": "We need to confirm your building permits short-term rentals.",
          "requestedEvidenceTypes": ["hoa_document", "permit"] },
        { "key": "escalate", "blocks": true, "actionLabel": "Escalate to senior review" },
        { "key": "stop", "blocks": true, "terminal": true,
          "actionLabel": "Decline — legal blocker",
          "customerLabel": "Your consultant will follow up about your building's rental rules." }
      ],
      "policy": { "autoApplyConfidenceThreshold": null, "operatorReviewRequired": true }
    },
    {
      "key": "design_potential",
      "label": "Design Potential",
      "decisions": [
        { "key": "ok", "blocks": false },
        { "key": "needs_design_consult", "blocks": true,
          "actionLabel": "Schedule a 15-minute design consultation",
          "requestedActionType": "booking" },
        { "key": "needs_photos", "blocks": true,
          "requestedEvidenceTypes": ["property_photos"] },
        { "key": "low_fit", "blocks": true }
      ],
      "policy": { "autoApplyConfidenceThreshold": 0.85 }
    },
    {
      "key": "financial_upside",
      "label": "Financial Upside",
      "decisions": [
        { "key": "ok", "blocks": false },
        { "key": "needs_revenue_evidence", "blocks": true,
          "actionLabel": "Share your booking history or revenue comparables",
          "requestedEvidenceTypes": ["revenue_statement"] },
        { "key": "low_fit", "blocks": true }
      ],
      "policy": { "autoApplyConfidenceThreshold": 0.90 }
    },
    {
      "key": "readiness_status",
      "label": "Readiness",
      "decisions": [
        { "key": "fast_track", "blocks": false },
        { "key": "setup_heavy", "blocks": false },
        { "key": "ready_with_inputs", "blocks": true },
        { "key": "hold", "blocks": true }
      ],
      "policy": { "autoApplyConfidenceThreshold": 0.80 }
    }
  ],
  "qualificationGate": {
    "stageOnAllNonBlocking": "qualified",
    "stageOnAnyBlocking": "action_needed",
    "stageOnAnyTerminal": "not_qualified"
  },
  "domainPriority": ["legal_viability", "financial_upside", "design_potential", "readiness_status"]
}
```

Two contract additions worth noting:

- `customerLabel` on each decision lets the renderer present a softened owner-facing message while the control room shows the operator-facing `actionLabel`. This is how the spec's *"operator and customer surfaces are asymmetric"* principle becomes data, not code.
- `domainPriority` orders blocking domains so `computeNextAction` picks deterministically. Legal first, financial next, design, then readiness. Tenant-configurable.

### HB Proposer Catalogue

Five proposers ship in PR 2 for the hospitality adapter. The reference proposer (legal document review) is the only one with full implementation; the rest are stubbed in this PR for follow-up. The catalogue exists as a registered set so the framework is exercised end-to-end on day one.

| Proposer ID | Domain | Trigger | Implementation | Confidence target | Status in PR 2 |
|---|---|---|---|---|---|
| `hospitality.legal.address_screen.v1` | legal_viability | `intake_normalized` | rule-based jurisdiction check | 0.90+ | shipped |
| `hospitality.legal.document_review.v1` | legal_viability | `file_uploaded` (hoa_document, permit) | LLM document review | 0.85–0.95 | shipped |
| `hospitality.design.photo_review.v1` | design_potential | `intake_normalized`, `file_uploaded` (property_photos) | vision model | 0.70–0.85 | scaffolded |
| `hospitality.design.consult_observation.v1` | design_potential | `observation_logged` (type=design_consult) | rule-based | 0.95 | scaffolded |
| `hospitality.financial.market_compare.v1` | financial_upside | `intake_normalized` | external market data + rule | 0.65–0.80 | scaffolded |
| `hospitality.financial.revenue_evidence.v1` | financial_upside | `file_uploaded` (revenue_statement) | document parser + rule | 0.75–0.90 | scaffolded |
| `hospitality.readiness.intake_heuristic.v1` | readiness_status | `intake_normalized` | rule-based | 0.70–0.80 | scaffolded |

"Scaffolded" means the file exists at `src/lib/hospitality/qualification/proposers/<id>.ts` with the `QualificationProposer` interface implemented but `propose()` returns no proposals (`return []`). The registry, dispatcher, and routing exercise the full pipeline; future PRs fill in real logic per proposer.

This matters because the operator UI, projector, renderer, and routing policy all need to be exercised end-to-end. A scaffolded proposer that returns no proposals still proves the framework works — a missing proposer would mean integration tests can't run.

### The Trust Gradient Explained

Per-domain `autoApplyConfidenceThreshold` settings map to HB's actual decision-making:

- **Legal: never auto-apply.** Closing legal doors is a human decision. Even at 0.99 confidence, an AI saying "stop" needs operator approval. This is the policy choice, not a technical limit.
- **Design: 0.85.** Photo review is judgment-call territory. Auto-apply when the AI is very sure ("clearly fits" or "clearly doesn't"); queue the middle.
- **Financial: 0.90.** Revenue evidence has dollar-amount precision. AI confident on numbers can move forward; ambiguity needs an operator who knows the market.
- **Readiness: 0.80.** Lowest stakes — readiness affects timeline, not whether HB takes the property. Auto-apply liberally.

These thresholds are operator-tunable via a control room settings surface (not in PR 2 — this PR ships the seed; tuning UI is a follow-up). Six months in, when HB has data on each proposer's reliability, they raise design to 0.90 and readiness to 0.65 based on real false-positive rates.

### End-to-End Flow

A condensed walkthrough showing operator + AI interplay. Owner Maria submits a Chelsea NYC 2BR.

```
T+0    intake_normalized event
       → 4 proposers fire (legal address screen, design photo, financial market, readiness intake)
       → 4 assessments land as status=proposed
       → projector falls back (no applied assessments yet) → stage=under_review

T+45m  operator opens control room
       → 4 pending AI proposals visible inline
       → operator approves legal + financial + readiness, edits design to needs_design_consult
       → 4 assessments now status=applied
       → projector runs: 4 blockers, stage=action_needed, next_action picks highest-priority blocker (legal)

T+50m  customer portal updates
       → renderer produces:
          - next_action_card: "Upload your HOA bylaws and STR registration"
          - file_request_group: lists hoa_document, revenue_statement
          - booking_embed: design consult slot picker
       → owner sees one prominent CTA + 2 lower-priority requests, all specific

T+2h   owner uploads HOA bylaws
       → file_uploaded event with classifiedType=hoa_document
       → hospitality.legal.document_review.v1 proposer fires
       → LLM finds clause prohibiting STR
       → proposes legal_viability=stop (terminal) confidence 0.93
       → routing: terminal never auto-applies → status=proposed
       → operator notified

T+2.5h operator reviews
       → reads the AI's evidence quote, confirms by clicking through to PDF page
       → has three choices:
          (a) approve as-is → stage transitions to not_qualified (terminal gate)
          (b) edit to escalate → keep in pipeline for HOA amendment / longer-stay product pivot
          (c) reject → operator believes AI is wrong (rare but possible)
       → operator picks (b), submits with override_of=<ai_proposal_id>
       → AI proposal status=rejected, operator assessment status=applied

T+2.5h projector re-runs
       → legal=escalate (blocking, not terminal)
       → stage=action_needed (not not_qualified, because not terminal)
       → next_action: "Sarah is following up about your building's rental rules"
       → renderer uses customerLabel for terminal+escalate decisions
       → owner sees gentle hand-off message, not a system rejection
```

Each transition is one DB write + one projector run. Each decision is auditable: who proposed it (AI or operator), what evidence backed it, who approved it, what it overrode.

### The Asymmetry Test

A correct implementation passes this test on the same record:

- Customer portal: shows a softened, action-oriented message based on `decision.customerLabel` and the resolved `next_action`. Never sees AI proposals, never sees operator notes, never sees rejected assessments.
- Control room: shows the full per-domain timeline. AI proposals (proposed/rejected/applied), operator decisions, evidence chain, override history. Sees everything.

The same `lifecycle_record` and `portal_instance.snapshot` produce both surfaces — but the renderer applies different visibility filters keyed on viewer role. This is what `rendererContext.viewerRole = "customer" | "operator"` is for in the snapshot contract.

### Cross-Vertical Implication

When HB launches a corporate-housing product (different revenue model, different legal rules, different design bar), the implementation cost is:

1. New `lifecycle_definitions` row with corporate-housing `qualificationDomains` (e.g., `lease_structure`, `corporate_amenities`, `term_length_compatibility`).
2. New proposer files registered for corporate-housing template slug.
3. Customer-facing copy updates per domain.

Zero changes to `src/lib/lifecycle/`. Zero changes to the projector. Zero changes to the renderer. The platform stays generic; only the adapter grows.

This is the platform/adapter test the spec demands and the cutover plan promises. PR 2 is the slice that proves it works.

---

## What This Unlocks

- The MVP acceptance test (spec §14) becomes passable: the team can decide proceed/info/defer per domain; the owner sees one specific next step.
- The control room (PR 4) has a meaningful surface to render — operators see the actual decision substrate, not a single "in_review" label.
- A second vertical can plug into qualification by defining its own domains in `lifecycle_definitions`. No platform code change.
- AI assistance is a first-class citizen, not a one-off integration. Adding more proposers (design from photos, financial from revenue statements) is registry work, not architecture work.
- The `qualification_status` enum on `lifecycle_records` becomes a derived field, eligible for removal in a later cleanup.
