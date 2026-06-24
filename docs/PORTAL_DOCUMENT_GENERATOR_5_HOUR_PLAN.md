# Portal Document Generator 5-Hour Plan

This plan covers a focused v1 for a document generator inside:

- `/dashboard/portal-preview/[engagementId]?editor=1`

The goal is to let a consultant manually trigger AI-assisted document generation using client-aware engagement context, with reusable defaults that can later be attached to a stage template.

This is not a full automation system. It is the smallest credible end-to-end slice.

## Goal

By the end of five hours:

- the live portal preview has a real document-generation panel
- the panel can send approved engagement context to a provider adapter
- the consultant can add custom instructions
- stage-level defaults can be saved in portal state
- generated output returns as a draft artefact, not auto-published client content

## V1 Scope

- manual trigger only
- generation from the live portal preview surface
- provider adapter abstraction
- approved-source context packaging
- instruction box for optional prompt shaping
- stage-level saved defaults
- run status and failure handling
- generated result stored as draft output

## Explicitly Out Of Scope

- automatic trigger execution
- direct vendor-specific coupling to Manus
- direct Google Docs or contract system write-back
- client-visible auto-publication
- multi-step agent orchestration
- full template marketplace or admin UI

## Product Shape To Preserve

Use the active portal preview surface, not the older local-only playground.

Primary route and surface:

- `src/app/dashboard/portal-preview/[engagementId]/page.tsx`
- `src/components/dashboard/RevenueRoomClientPortal.tsx`

Useful existing stub to borrow interaction patterns from:

- `src/components/dashboard/ClientPortalWidgets.tsx`
- `src/components/portal/widgets/components/GeneratedDocumentsPanel.tsx`

Existing system seams that should be reused:

- portal state persistence in `src/lib/portal-state.ts`
- engagement context via `src/app/api/mcp/resources/route.ts`
- MCP tool execution via `src/app/api/mcp/tools/route.ts`
- render and draft output patterns via `src/app/api/engagements/[id]/renders/route.ts`

## V1 Data Contract

Use a small recipe-plus-run model.

```ts
type DocumentGenerationRecipe = {
  id: string;
  label: string;
  stage: string;
  trigger: "manual";
  provider: {
    kind: "mock" | "webhook" | "mcp";
    target: string;
  };
  output: {
    kind: "google_doc" | "ppt" | "contract";
    templateId?: string;
  };
  sourcePolicy: {
    approvedOnly: boolean;
    roomKeys?: string[];
    allowCustomInstructions: boolean;
  };
  prompt: {
    system?: string;
    userTemplate?: string;
  };
};

type DocumentGenerationRun = {
  id: string;
  engagementId: string;
  recipeId?: string;
  status: "queued" | "running" | "completed" | "failed";
  inputSnapshot: Record<string, unknown>;
  output?: {
    title: string;
    summary?: string;
    body?: string;
    artifacts?: Array<{ label: string; url?: string }>;
  };
  error?: string;
};
```

For the first pass, this can live in portal state or a lightweight JSON-backed path before introducing a dedicated table.

## Hour 1: Lock The V1 Contract

### Goal

Freeze the smallest implementation shape before editing UI and backend code.

### Build

- decide the active panel location inside `RevenueRoomClientPortal`
- define the request payload for `POST /api/engagements/[id]/document-runs`
- define the response payload for provider adapters
- define how stage defaults will be stored in portal state
- lock the rule that approved sources are the default

### Output

- stable request and response contract
- stable saved-defaults shape
- no unresolved ambiguity about which portal surface owns the feature

### Step By Step

#### `0:00-0:15`

- confirm the feature will live in `RevenueRoomClientPortal`
- identify the exact button location in the portal preview shell
- confirm the old `ClientPortalWidgets` panel is reference-only, not the delivery surface

#### `0:15-0:30`

- define the frontend state shape for:
  - `documentType`
  - `outputKind`
  - `provider`
  - `sourceMode`
  - `selectedSources`
  - `instruction`
  - `saveAsStageDefault`
- define the portal-state JSON shape for saved defaults

#### `0:30-0:45`

- define the backend payload for `POST /api/engagements/[id]/document-runs`
- define the normalized provider response contract
- lock the default rule: approved context only unless the user explicitly switches modes

## Hour 2: Add The Real UI In Portal Preview

### Goal

Expose a working generation panel inside the live preview route.

### Build

- add a `Generated documents` or `Generate document` entry point in `RevenueRoomClientPortal`
- port the best parts of the existing generator stub
- support:
  - document type
  - provider
  - selected approved sources
  - custom instruction
  - save as stage default
- show a compact preview of:
  - current client
  - current stage
  - current approved context count

### Likely files

- `src/components/dashboard/RevenueRoomClientPortal.tsx`
- `src/components/portal/widgets/components/GeneratedDocumentsPanel.tsx`
- optionally `src/components/portal/widgets/shared.ts`

### Step By Step

#### `0:45-1:00`

- add the entry point button in `RevenueRoomClientPortal`
- add open/close state for the generator panel
- keep the UI behind edit mode only for v1

#### `1:00-1:20`

- port the side-panel layout from the existing generator stub
- render document-type options by stage
- render output-kind options
- render provider selector

#### `1:20-1:35`

- add source-selection UI
- show approved source count and selected source count
- add instruction textarea

#### `1:35-1:45`

- add `save as stage default`
- add local loading, success, and error UI states
- make sure the panel closes and resets cleanly

## Hour 3: Build The Backend Run Route

### Goal

Create a backend endpoint that compiles engagement context and starts a generation run.

### Build

- add `POST /api/engagements/[id]/document-runs`
- gather:
  - engagement
  - client
  - contacts
  - portal state
  - selected room content
  - recent events
- normalize the context into a provider-safe payload
- default to approved-only source mode
- return a normalized draft output payload

### Likely files

- `src/app/api/engagements/[id]/document-runs/route.ts`
- `src/app/api/mcp/resources/route.ts`
- shared helper in `src/lib/portal` or `src/lib/engagement`

### Step By Step

#### `1:45-2:00`

- create route scaffolding for `POST /api/engagements/[id]/document-runs`
- add auth and engagement access checks
- validate request body

#### `2:00-2:20`

- fetch engagement, client, contacts, portal state, rooms, and recent events
- create one helper that compiles the selected context into a single payload

#### `2:20-2:40`

- filter the payload by selected approved sources
- include stage label, client info, engagement summary, and selected room evidence
- return a stable normalized context object for adapters

#### `2:40-3:00`

- return a temporary mock response first
- wire the frontend submit action to this route
- confirm the end-to-end request works before adding real adapters

## Hour 4: Add The Provider Adapter Layer

### Goal

Avoid hardcoding the product to Manus while still making external AI systems usable.

### Build

- create a small adapter registry:
  - `mock`
  - `webhook`
  - `mcp`
- normalize outputs into one shape regardless of provider
- include timeout, error, and validation handling
- keep the adapter boundary thin so Manus or another agent platform can be swapped later

### Design Rule

The app owns:

- source selection
- permissions
- audit trail
- saved defaults
- draft storage

The external provider only owns:

- transforming provided context into a document draft

### Likely files

- `src/lib/document-generation/adapters.ts`
- `src/lib/document-generation/types.ts`
- `src/lib/document-generation/run.ts`

### Step By Step

#### `3:00-3:20`

- create shared adapter types
- define a registry keyed by `mock`, `webhook`, and `mcp`
- move the mock path out of the route and into the registry

#### `3:20-3:40`

- implement a `webhook` adapter for Manus-like systems
- send normalized context, prompt instructions, and output target
- normalize the response into `title`, `summary`, `body`, and optional `artifacts`

#### `3:40-4:00`

- implement an `mcp` adapter or stub that can call the existing MCP surface
- add timeout and error handling
- make provider failures return clean UI-safe error messages

## Hour 5: Save Defaults, Surface Drafts, And Verify

### Goal

Make the feature survive reloads and produce a reviewable output.

### Build

- persist stage-level recipe defaults into portal state
- surface completed output in the portal documents area as draft content
- add UI states:
  - idle
  - running
  - failed
  - completed
- test the main stage paths:
  - discovery
  - proposal
  - payment pending
- confirm no generated content becomes client-visible without review

### Likely files

- `src/lib/portal-state.ts`
- `src/app/api/engagements/[id]/portal-state/route.ts`
- `src/components/dashboard/RevenueRoomClientPortal.tsx`

### Step By Step

#### `4:00-4:20`

- add saved generator defaults to portal state
- persist stage-level settings on successful save
- reload them when the portal preview mounts

#### `4:20-4:35`

- surface the generated result in the portal documents area as draft output
- label it clearly as generated and not yet published
- keep it internal to the consultant path

#### `4:35-4:50`

- verify the main flows:
  - discovery summary
  - proposal summary
  - payment/agreement document
- verify provider switching
- verify route validation and failure cases

#### `4:50-5:00`

- clean up rough UI edges
- remove dead debug code
- confirm no generated output is automatically client-visible
- write a short follow-up note listing the next iteration:
  - auto triggers
  - direct Google Docs write-back
  - review queue integration
  - publish controls

## Detailed Build Order

Use this sequence while implementing so the feature stays testable throughout the five-hour window.

1. Add UI shell and local state in `RevenueRoomClientPortal`.
2. Add the backend route with a mocked success response.
3. Wire the UI submit action to the route.
4. Add context compilation helpers.
5. Add the provider adapter registry.
6. Add saved defaults in portal state.
7. Add draft-result surfacing in the documents area.
8. Run manual verification across three stages.

## Definition Of Done For The 5-Hour Slice

- the button exists in the real portal preview
- the panel opens and submits
- the backend packages engagement context correctly
- at least one external-provider path is pluggable through an adapter
- defaults persist per stage
- a completed run returns a draft result inside the portal workflow
- nothing is exposed to the client without explicit later review or publish work

## Suggested First API Shape

```ts
POST /api/engagements/:id/document-runs

{
  "stage": "proposal",
  "documentType": "proposal_summary",
  "outputKind": "google_doc",
  "provider": {
    "kind": "webhook",
    "target": "manus"
  },
  "sourceMode": "selected_approved",
  "selectedSources": [
    "discovery_summary",
    "priorities",
    "latest_events"
  ],
  "instruction": "Write this as a client-facing recommendation memo with minimal jargon.",
  "saveAsStageDefault": true
}
```

Response:

```ts
{
  "run": {
    "id": "run_123",
    "status": "completed"
  },
  "draft": {
    "title": "Proposal Summary",
    "summary": "Client-facing overview of the recommended engagement path.",
    "body": "..."
  }
}
```

## Acceptance Criteria

- consultant can open the portal preview and manually trigger generation
- generation uses current client and engagement context
- generation can be shaped with a custom instruction
- saved defaults reload correctly for the current stage
- provider errors do not break the portal preview
- generated output is stored as draft material only

## Main Risks

- building on the wrong surface
  - mitigation: keep the feature in `RevenueRoomClientPortal`, not just `ClientPortalWidgets`
- over-coupling to one vendor
  - mitigation: adapter layer with normalized request and response contracts
- weak source boundaries
  - mitigation: approved-only by default, explicit custom-instructions mode only when chosen
- draft and published state confusion
  - mitigation: never auto-publish generated output

## End State After 5 Hours

The portal preview supports a real manual document-generation flow that packages client-aware approved context, sends it to a pluggable AI provider, returns a draft document, and saves reusable stage defaults for future runs.
