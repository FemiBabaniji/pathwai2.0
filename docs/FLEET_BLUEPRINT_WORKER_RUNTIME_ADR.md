# Fleet Blueprint Worker Runtime ADR

Status: Accepted  
Owner: Product Engineering  
Last Updated: 2026-04-16

## 1. Context

The fleet blueprint system requires asynchronous execution for:

- rollout items
- outbox dispatch
- snapshot rebuilds
- later machine-triggered transitions

The current stack is:

- Next.js app
- Supabase/Postgres
- no existing Redis/BullMQ runtime in the repo
- no current PGMQ or external queue integration in the repo

## 2. Decision

Use a dedicated Node worker process backed by Postgres row queues.

Queue sources:

- `fleet_rollout_items`
- `outbox_events`

Locking model:

- `select ... for update skip locked`
- per-blueprint serialization with advisory locks where needed

Do not execute rollout or outbox work inline inside Next.js request handlers.

Do not introduce Redis or another external queue in v1.

## 3. Why

This fits the current stack:

- Supabase/Postgres already exists
- no new runtime dependency is required
- operational complexity stays low
- SQL visibility remains strong for pilot cutover work

It also avoids assuming PGMQ support in every environment before that extension choice is validated.

## 4. Runtime Shape

Expected future files:

- `src/workers/fleet-runtime.ts`
- `src/lib/fleet-rollouts/process-item.ts`
- `src/lib/outbox/dispatch.ts`

Process model:

- separate long-running worker
- independently scalable from the web app
- safe restart behavior through idempotent item handlers

## 5. Guarantees

The worker model must provide:

- at-least-once delivery
- item-level idempotency
- poison-pill isolation
- bounded retry with dead-lettering
- fair scheduling by tenant

## 6. Scheduling Rules

Rollout items:

- fetched in small batches
- grouped by tenant
- one active rollout per blueprint enforced by SQL and worker checks

Outbox events:

- polled independently
- dispatched after transactional commit only

## 7. Observability Minimum

Expose at minimum:

- `fleet_rollout_queue_depth`
- `fleet_rollout_item_processing_seconds`
- `fleet_rollout_item_failures_total`
- `fleet_rollout_dead_letter_total`
- `fleet_outbox_pending_total`
- `fleet_snapshot_rebuild_seconds`
- `fleet_authority_mode_transitions_total`

Target SLOs:

- rollout item success rate >= 99% excluding blocked/conflicted items
- outbox dispatch p95 <= 5 seconds
- snapshot publish visibility p95 <= 5 seconds

## 8. Consequences

Positive:

- lowest-op path for v1
- strong SQL introspection during migration and pilot cutover
- works with current repo conventions

Negative:

- worker scaling is tied to Postgres throughput
- requires careful query/index tuning
- may eventually need a dedicated queue system if fleet size grows materially

## 9. Revisit Trigger

Revisit this ADR when any of these are true:

- sustained rollout fan-out exceeds Postgres comfort limits
- outbox volume becomes dominant
- machine-driven event volume in v1.5 materially exceeds current assumptions
- tenant isolation needs stronger queue QoS than SQL polling can provide
