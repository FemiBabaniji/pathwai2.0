# Accelerator Temporal Worker Implementation Plan

## Purpose

This plan turns the current Temporal scaffold into a real worker process for
Accelerator primitive workflows.

Current state: Temporal is contract-tested, but not live. The repo has SDK
dependencies, deterministic workflow planning, and a client adapter. It does
not yet have a worker process, workflow implementation, activity
implementation, Temporal server config, deployment entrypoint, or live worker
tests.

## Research Anchors

- Temporal TypeScript guide separates Workflows, Activities, Workers, and
  Clients: https://docs.temporal.io/develop/typescript
- Temporal worker docs define Workers as the processes that execute Workflow and
  Activity tasks from task queues:
  https://docs.temporal.io/develop/typescript/workers
- Temporal testing guidance recommends integration tests with Workers and mock
  Activities, plus end-to-end tests with Temporal Server and Worker:
  https://docs.temporal.io/develop/typescript/best-practices/testing-suite
- Temporal TypeScript SDK packages are split by runtime role: client starts
  workflows, worker runs workflows and activities, workflow contains workflow
  code, and activity exposes activity context:
  https://nodejs.temporal.io/

## Existing Local Scaffold

Already present:

- `@temporalio/client`, `@temporalio/worker`, `@temporalio/workflow`, and
  `@temporalio/activity` dependencies.
- `src/lib/accelerator/orchestration/temporal.ts`
  - task queue: `accelerator-primitives`
  - workflow type: `accelerator.workflow.document_ingestion`
  - deterministic workflow id builder
  - signals, queries, timers, activity names, failure targets
- `src/lib/accelerator/orchestration/temporal-adapter.ts`
  - starts a workflow through a Temporal-compatible client seam
- `tests/unit/accelerator-temporal-orchestration.test.ts`
  - verifies dependency presence, deterministic identity, retry keys, and client
    start shape

Missing:

- actual workflow file using `@temporalio/workflow`
- actual activities using `@temporalio/activity`
- actual worker entrypoint using `@temporalio/worker`
- Temporal connection configuration
- local worker script
- Docker/process deployment
- worker integration tests
- production health checks and metrics

## Target Architecture

```text
Next route / worker trigger / MCP tool
  -> validate source event or primitive command
  -> start Temporal workflow through Temporal client
  -> Temporal worker polls accelerator-primitives
  -> workflow orchestrates deterministic steps
  -> activities perform DB, primitive runtime, vector, MCP, and cache effects
  -> workflow/block/projection records persist
  -> UI/MCP show workflow status and freshness
```

Temporal should not replace primitive contracts. Temporal should orchestrate
long-running, retryable execution around those contracts.

## Module Layout

Add a separate worker-oriented module set:

```text
src/lib/accelerator/orchestration/temporal/
  contracts.ts
  client.ts
  config.ts
  activities.ts
  workflows.ts
  worker.ts
  worker-health.ts
scripts/start-accelerator-temporal-worker.ts
tests/unit/accelerator-temporal-worker-contracts.test.ts
tests/integration/accelerator-temporal-worker.test.ts
```

Keep every file under 350 lines. If implementation grows, split by workflow
family:

```text
temporal/document-ingestion/*
temporal/object-lifecycle/*
temporal/projection-refresh/*
```

## First Workflow

Implement only one workflow first:

```text
workflowType: accelerator.workflow.document_ingestion
taskQueue: accelerator-primitives
```

Inputs remain:

- `tenantId`
- `portalId`
- `sourceEventId`
- `entityId`
- `fileRef`
- `primitiveReleaseId`
- `inputHash`
- `actorId`

Workflow responsibilities:

- define signal handlers for document upload, answer edit, portal publish, and
  reindex request
- define query handlers for orchestration state and projection freshness
- call activities in deterministic order
- wait or sleep only through Temporal timers
- never import DB clients, React, random values, clocks, or network clients

## Activities

Move all side effects into activities:

| Activity | Responsibility |
| --- | --- |
| `load_resource_through_primitive_db_context` | Load tenant, portal, document, source event, and release context. |
| `run_accelerator_primitive` | Execute the right primitive through `runAcceleratorPrimitive`. |
| `write_workflow_block_run` | Persist workflow and block run state. |
| `write_projection_status` | Persist widget/MCP/vector projection freshness. |
| `schedule_next_step` | Enqueue follow-up work or mark terminal state. |

Activity requirements:

- receive `TenantSecurityContext` or worker-scoped system actor metadata
- use service-role DB only behind explicit server boundaries
- emit primitive run ids and workflow block run ids
- retry safely using idempotency keys
- heartbeat long document/vector operations when needed
- classify failures as retryable, non-retryable, or operator-action-required

## Worker Process

Add `createAcceleratorTemporalWorker`:

```text
NativeConnection.connect
  -> Worker.create
  -> workflowsPath points to temporal/workflows
  -> activities registers temporal/activities
  -> taskQueue accelerator-primitives
  -> worker.run
```

Required config:

- `TEMPORAL_ADDRESS`
- `TEMPORAL_NAMESPACE`
- `TEMPORAL_TASK_QUEUE`
- `TEMPORAL_TLS_ENABLED`
- `TEMPORAL_CLIENT_CERT_PATH`
- `TEMPORAL_CLIENT_KEY_PATH`
- `TEMPORAL_WORKER_IDENTITY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`

Local defaults may use `localhost:7233`, namespace `default`, and task queue
`accelerator-primitives`.

## Client Integration

Replace the pure seam in app paths with a real client factory:

```text
getAcceleratorTemporalClient
  -> Connection.connect
  -> new Client({ namespace })
  -> startAcceleratorDocumentIngestionTemporalWorkflow
```

Rules:

- Next routes never instantiate workers.
- API/server actions start workflows only after tenant auth and primitive policy
  checks.
- Workflow ids must stay deterministic for idempotent retry.
- If Temporal is unavailable, the route returns a retryable operational error,
  not a silent fallback to direct execution.

## Security Boundaries

Temporal worker runs as system infrastructure, but every activity must preserve
tenant context.

Required metadata:

- tenant id
- portal id
- actor id
- actor class
- source event id
- primitive release id
- access policy version
- relationship model version
- requested surface

Rules:

- Activities must call primitive policy and OpenFGA/relationship checks where
  raw data or object access is involved.
- Activities must not trust workflow input blindly; reload authoritative tenant
  and source-event state.
- Worker logs must not include raw document text or secrets.
- MCP/vector projections must apply the same redaction policy as UI.

## Observability

Add:

- worker startup log with namespace, task queue, worker identity
- worker health endpoint or script command
- activity-level structured logs
- workflow id and run id on primitive observability context
- projection freshness status visible in operator UI
- Sentry/OpenTelemetry hook after the basic worker runs

## Deployment

First deployment can be a separate Node process:

```text
npm run worker:temporal:accelerator
```

Add package scripts:

- `worker:temporal:accelerator`
- `worker:temporal:accelerator:dev`
- `test:temporal:worker`

Production deployment options:

- separate Render/Fly/Railway worker service
- Docker worker container
- Kubernetes deployment later

Do not run Temporal workers inside Next.js request processes.

## Testing Plan

- Unit: stable workflow ids, retry identity, activity idempotency keys, config
  validation, and worker factory registration.
- Integration: Temporal test environment or mocked Worker/Client seam, workflow
  start, mocked activity order, signal/query behavior, and failed activity state.
- Database: activity writes workflow runs, block runs, projection statuses, and
  primitive metadata with workflow id/run id.
- Production smoke: local Temporal server plus worker can complete one document
  ingestion workflow and update DB/projection state.

## MIPAD Usage

Do not move all MIPAD logic into Temporal immediately.

First apply Temporal to:

```text
MIPAD document upload
  -> source event
  -> document ingestion workflow
  -> classify document
  -> refresh readiness projection
  -> refresh MCP/vector context
```

Then add:

- event RSVP/travel workflow
- speaker enquiry workflow
- stale profile nudge workflow

## Implementation Phases

### Phase 1: Worker Skeleton

Add Temporal config, worker factory, script entrypoint, empty document ingestion
workflow, no-op activities, and worker factory tests.

Exit gate: worker can start locally against a Temporal dev server.

### Phase 2: Real Document Workflow

Implement workflow calls, signals, queries, timers, activities using primitive
runtime/workflow stores, and integration tests with mocked activities.

Exit gate: document ingestion updates workflow/block/projection records.

### Phase 3: Runtime Integration

Start workflows from document upload/source-event paths, add operator-visible
status, and model retry/failure/operator-action states.

Exit gate: source event can start workflow idempotently.

### Phase 4: MIPAD Pilot

- Wire MIPAD document upload into the Temporal document ingestion workflow.
- Verify MCP/readiness/vector projection freshness updates after workflow
  completion.

Exit gate: MIPAD document flow is durable, retryable, and observable.

### Phase 5: Production Hardening

Add Docker worker image, health checks, metrics, Temporal Cloud/self-host
secrets, and a runbook for stuck workflows, failures, retries, and resets.

Exit gate: worker can be deployed independently from Next.js.

## Non-Negotiable Gates

- No worker file over 350 lines.
- No React imports in workflow/activity/worker modules.
- No DB/network imports in workflow code.
- Activities, not workflows, perform side effects.
- Every activity is idempotent or guarded by idempotency keys.
- Missing tenant/security context fails closed.
- Workflow run ids appear in primitive, block, projection, and audit records.
- MIPAD uses Temporal only after the generic document workflow is working.
