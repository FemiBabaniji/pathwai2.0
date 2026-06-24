# Fleet Blueprint Model

This document defines the design-time object Fleets is actually building: a governed blueprint that turns relationship signals into live client rooms.

It is intentionally not a UI critique. It is the underlying product grammar that UI must express.

## Core Split

Fleets has two halves:

- **Design-time**: define how a class of relationships is sensed, interpreted, governed, and rendered.
- **Run-time**: execute that blueprint across intake, triage, live rooms, and client portals.

The design-time object is the **Fleet Blueprint**.

## Vocabulary (Locked)

- **Fleet Blueprint**: the policy + structure that defines how one fleet works.
- **Admission**: how signals become eligible to create/update rooms.
- **Truth**: how evidence becomes governed truth items.
- **Projection**: how governed truth becomes a client room and explainability.
- **Evidence**: normalized source events/content (email, meeting, CRM, docs, forms, payments).
- **Truth item**: an approved (or reviewable) statement/fact derived from evidence.
- **Room**: one client-connected room instance governed by a blueprint.
- **Fleet**: the runtime collection/operating surface for live rooms of one room type.
- **Intake Queue**: runtime buffer of incoming events/records before room creation/update.
- **Triage**: runtime surface for resolving intake items that cannot safely become live rooms.

## The Object Model (Design-Time)

### Fleet Blueprint

A Fleet Blueprint is versioned. Only a specific version can be applied to a room at runtime.

```ts
type FleetBlueprintId = string;
type FleetBlueprintVersionId = string;

type RoomType = "sales" | "onboarding" | "engagement" | "renewal";

type FleetBlueprint = {
  id: FleetBlueprintId;
  roomType: RoomType;
  name: string; // "Engagement Fleet Blueprint"
  status: "draft" | "published" | "archived";
  currentVersionId: FleetBlueprintVersionId | null;
  createdAt: string;
  updatedAt: string;
};

type FleetBlueprintVersion = {
  id: FleetBlueprintVersionId;
  blueprintId: FleetBlueprintId;
  version: number; // 1..n
  label: string; // "v3 - tightened review gates"
  createdAt: string;
  createdBy: string;
  admission: AdmissionPolicy;
  truth: TruthPolicy;
  projection: ProjectionPolicy;
};
```

### Admission Policy

Admission defines eligibility, identity matching, routing, required data, and triage triggers.

```ts
type SourceKind = "crm" | "form" | "email" | "meeting" | "docs" | "payments";

type AdmissionPolicy = {
  sources: SourceKind[]; // what kinds of signals can admit or update rooms
  entryRules: EntryRule[]; // what events qualify for candidate room creation
  identity: IdentityMatchPolicy;
  requiredBeforeLive: RequiredDataRule[];
  duplicates: DuplicatePolicy;
  triage: TriagePolicy;
};

type EntryRule = {
  id: string;
  source: SourceKind;
  when: string; // expression (ex: "crm.stage == 'Closed Won'")
  propose: {
    roomType: RoomType;
    objectiveTemplate: string; // "Review milestone {{milestone_number}}"
  };
};

type IdentityMatchPolicy = {
  matchOn: Array<"crm_account_id" | "email_domain" | "billing_customer_id" | "manual_select">;
  confidence: {
    autoAcceptThreshold: number; // 0..1
    requiresReviewThreshold: number; // 0..1
  };
};

type RequiredDataRule = {
  key: string; // "owner", "primary_contact", "client", "objective", ...
  scope: "room" | "client" | "engagement";
  requirement: "required" | "optional";
};

type DuplicatePolicy = {
  detect: boolean;
  autoMergeThreshold: number; // 0..1
  defaultResolution: "hold_for_review" | "merge" | "reject";
};

type TriagePolicy = {
  sendToTriageWhen: string[]; // expressions that trigger triage
  defaultDisposition: "hold" | "reject";
};
```

### Truth Policy

Truth defines evidence normalization, categories, extraction rules, review gates, freshness, conflicts, and visibility.

```ts
type EvidenceCategory =
  | "next_step"
  | "decision"
  | "progress"
  | "milestone"
  | "deliverable"
  | "stakeholder"
  | "risk"
  | "pricing"
  | "timeline";

type TruthVisibility = "internal_only" | "client_explainable" | "client_rendered";

type TruthPolicy = {
  evidence: EvidencePolicy;
  extraction: TruthExtractionPolicy;
  review: ReviewPolicy;
  freshness: FreshnessPolicy;
  conflicts: ConflictPolicy;
};

type EvidencePolicy = {
  allowedSources: SourceKind[];
  allowedCategories: EvidenceCategory[];
  redaction: {
    default: "mask" | "drop";
    rules: Array<{ when: string; action: "mask" | "drop" }>;
  };
};

type TruthExtractionPolicy = {
  categories: Array<{
    category: EvidenceCategory;
    produceTruthItemType: string; // "room.next_step", "room.progress_summary", ...
    defaultVisibility: TruthVisibility;
    fromSources: SourceKind[];
    requiredFields: string[];
  }>;
};

type ReviewPolicy = {
  defaultGate: "always_review" | "auto_accept_low_risk" | "manual_only";
  gates: Array<{
    when: string;
    gate: "always_review" | "manual_only" | "auto_accept_low_risk";
  }>;
  approvalRequiredFor: TruthVisibility[]; // must approve before exposure
};

type FreshnessPolicy = {
  agingHours: number; // when to warn internally
  staleHours: number; // when to mark stale
  clientVisibleStaleWarning: boolean;
};

type ConflictPolicy = {
  whenConflicting: "hold_for_review" | "choose_latest" | "require_manual_merge";
};
```

### Projection Policy

Projection defines the room shell, what is rendered, what is flippable/explainable, and what documents can be generated.

```ts
type RoomSectionKey =
  | "welcome"
  | "overview"
  | "next_steps"
  | "progress"
  | "decisions"
  | "documents"
  | "pricing"
  | "contact"
  | "proof";

type ProjectionPolicy = {
  shell: RoomShellPolicy;
  explainability: ExplainabilityPolicy;
  documents: DocumentPolicy;
};

type RoomShellPolicy = {
  template: string; // "client_delivery", "board_reporting", ...
  brandName: string;
  tone: {
    headline: string;
    intro: string;
  };
  sections: Array<{
    key: RoomSectionKey;
    label: string;
    visibleWhen?: string;
  }>;
};

type ExplainabilityPolicy = {
  // Which rendered blocks expose a "Why am I seeing this?" back-side.
  flippableSections: RoomSectionKey[];
  backSideShape: {
    showBasedOn: boolean;
    showLastUpdated: boolean;
    showReviewedBy: boolean;
    showChangedFrom: boolean;
    showSourceTypes: boolean;
    showEvidenceLinks: boolean; // titles/links only, not raw content
  };
};

type DocumentPolicy = {
  outputs: Array<{
    key: string; // "proposal_pdf", "milestone_report", ...
    label: string;
    allowedRoomTypes: RoomType[];
    requireTruthApproval: boolean;
  }>;
};
```

## The Preview Model (Design-Time)

Preview is not "a fake room".

Preview is a **compilation preview**: example inputs -> derived truth -> projected output.

```ts
type CompilationPreviewScenario = {
  id: string;
  label: string;
  exampleSignals: Array<{
    source: SourceKind;
    summary: string;
    payload: Record<string, unknown>;
  }>;
};

type CompilationPreviewResult = {
  admitted: {
    candidateRoom: boolean;
    routing: { roomType: RoomType; objective: string } | null;
    missingRequired: string[];
    triageReasons: string[];
  };
  truth: Array<{
    category: EvidenceCategory;
    visibility: TruthVisibility;
    approval: "pending" | "approved" | "rejected";
    summary: string;
    basedOn: Array<{ source: SourceKind; label: string; at: string }>;
  }>;
  projection: {
    sections: Array<{ key: RoomSectionKey; visible: boolean }>;
    flippable: Array<{ section: RoomSectionKey; backSideEnabled: boolean }>;
  };
};
```

Preview UI rule:

- Always show **Signals -> Truth -> Projection** in that order.
- Never show raw internal evidence payloads by default.
- Never show unapproved content as client-visible.

## What Gets Compiled Into Runtime Behavior

The runtime system should consume a blueprint version and produce deterministic behavior:

### Admission -> Runtime

Admission compiles into:

- intake queue routing rules (`EntryRule[]`)
- identity matching rules (`IdentityMatchPolicy`)
- required-data validation (`RequiredDataRule[]`)
- triage triggers (`TriagePolicy`)
- duplicate handling (`DuplicatePolicy`)

Runtime surfaces affected:

- `/dashboard/intake`
- `/dashboard/fleet/[type]/triage`
- room creation and room eligibility for fleet membership

### Truth -> Runtime

Truth compiles into:

- evidence normalization categories (`EvidencePolicy`)
- truth-item extraction rules (`TruthExtractionPolicy`)
- review gates (`ReviewPolicy`)
- freshness timers and stale logic (`FreshnessPolicy`)
- conflict handling (`ConflictPolicy`)

Runtime surfaces affected:

- room truth surface (internal)
- explainability availability (client)
- "at risk / needs update" operational derivations (fleet)

### Projection -> Runtime

Projection compiles into:

- room shell template selection and default sections (`RoomShellPolicy`)
- section visibility rules
- explainability affordances for client blocks (`ExplainabilityPolicy`)
- generated document menu/options (`DocumentPolicy`)

Runtime surfaces affected:

- room client portal
- stage/section structure
- flip/back-side provenance cards
- documents generator surface

## Versioning and Safety (Non-Negotiable)

Blueprint changes must be versioned, because they can change client-visible output.

Rules:

- A room references a `FleetBlueprintVersionId`.
- Publishing a blueprint creates a new version.
- Runtime evaluation must use the pinned version (unless explicitly migrated).
- Migration should be an explicit operator action, not silent drift.

```ts
type RoomRuntimeBinding = {
  roomId: string;
  blueprintVersionId: FleetBlueprintVersionId;
  migratedAt?: string | null;
  migratedBy?: string | null;
};
```

## UI Contract (Design-Time vs Run-Time)

### Design-Time: Blueprint Studio

Route (example):

- `/dashboard/blueprints/[roomType]`

Tabs/modes:

- `Admission`
- `Truth`
- `Projection`
- `Preview` (compilation preview; always present but not dominant)
- `Versions` (audit + migration impact)

Dominant noun: **Fleet Blueprint**
Dominant verb: **govern**

### Run-Time: Execution Surfaces

- Dashboard: detect + choose fleet
- Fleet: scan + act on live rooms
- Intake Queue: route + resolve eligibility
- Triage: merge/hold/reject intake items
- Room: edit/review/publish

Dominant noun per screen must be singular (portfolio/fleet/intake/triage/room).

## Anti-Goals

- Blueprint Studio is not a portal builder.
- Blueprint Studio is not a room editor.
- Fleet operating pages do not contain blueprint configuration content.
- Config pages never show realistic fake room content.
- Client explainability never dumps raw internal evidence by default.

## Implementation Notes (Pragmatic)

To start, store blueprint versions as JSON and compile via a single resolver:

- `fleet_blueprints` (metadata)
- `fleet_blueprint_versions` (JSON policy objects)
- `rooms` reference `blueprint_version_id`

Then progressively type/validate:

- static schema validation (Zod)
- expression evaluator for `when` and `visibleWhen`
- compilation preview runner

## Next Step (Recommended)

Implement the data model and a single `compileBlueprintPreview(blueprintVersion, scenario)` function, then build the Blueprint Studio UI around it.

