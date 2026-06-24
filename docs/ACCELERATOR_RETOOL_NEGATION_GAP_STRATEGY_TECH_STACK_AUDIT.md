# Accelerator Retool Negation Tech Stack Audit

## Scope

This audits `ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY.md` against the current
CoArray stack. The strategy is directionally right, but it still misses several
engineering constraints already present in the repo.

## Current Stack Signals

- Next.js `16.1.6`, React `19.2.3`, App Router, `unstable_cache`, route handlers.
- Supabase SSR/client/service-role clients, SQL migrations, RLS, JSONB state,
  RPC mutations, pgvector document context.
- In-repo queue with retries, stale lock release, cron seeding, dead-letter state,
  and typed job payloads.
- MCP SDK stdio server for block-pocket context.
- OpenAI SDK central client, embedding helpers, document chunking/search.
- Sentry and Pino observability are available.
- Zod is used for MCP and route schemas.
- `xstate` is available but not currently used as the primitive workflow model.
- `next.config.ts` currently sets `typescript.ignoreBuildErrors = true`.

## Gaps Not Fully Covered

### 1. Build Safety Is Weaker Than The Architecture Assumes

The strategy calls for releases, but the current Next config allows production
builds while TypeScript has errors. That undermines primitive contracts.

Gap fill:

- Remove `ignoreBuildErrors` before treating primitive releases as safe.
- Add CI gates for `typecheck`, `lint`, focused unit tests, migration dry run,
  and primitive manifest audit.
- Change module-boundary line tests from 500-line exceptions to the 350-line
  standard or explicitly grandfather each exception.

### 2. Supabase Service-Role Boundaries Need First-Class Design

The strategy says policy gate, but the stack has public routes that authenticate
with user Supabase clients and then mutate through service-role bridges.

Gap fill:

- Add `PrimitiveDbContext`: user client, service-role client, tenant, actor,
  host, and RLS posture.
- Require every service-role operation to carry a policy decision id.
- Add RLS integration tests for primitive resources, not only route behavior.
- Prevent MCP/workers from using service role without primitive policy context.

### 3. The Atomic RPC Lacks Expected Revision Semantics

`accelerator_apply_portal_mutation` locks one portal row and writes state, events,
and background jobs. It does not appear to require an expected portal revision.

Risk:

- Concurrent portal edits can still become last-write-wins at the JSONB state
  level even if the row lock serializes writes.

Gap fill:

- Add portal state revision/head hash to mutation input.
- Reject stale writes unless primitive declares merge semantics.
- Record `previousRevision`, `nextRevision`, and `primitiveRunId` in events.

### 4. Queue Semantics Must Be Part Of Primitive Runtime

The strategy mentions workflows, but current queue behavior is concrete:
retries, max attempts, stale job release, cron idempotency, dead-letter state.

Gap fill:

- Map primitive outbox records onto `background_jobs`.
- Version every queue payload.
- Store primitive run id, workflow run id, release id, and input hash on jobs.
- Add replay tooling for dead-lettered primitive jobs.

### 5. Idempotency Is Partially Implemented But Not Canonical

Queue idempotency exists, but many keys include timestamps. Replays can fork the
same logical action when the timestamp changes.

Gap fill:

- Standard key: primitive id + tenant + portal + actor + source event id or
  normalized input hash.
- Store request hash and response summary for primitive idempotency.
- Reject same key with different input hash.

### 6. Next Cache Strategy Must Include Client And Worker Caches

The first strategy focuses on Next Data Cache tags. The stack also has route
handlers, server-only data modules, process-local MCP cache, worker reads, and
likely client cache state.

Gap fill:

- One cache invalidation contract for Next tags, worker cache, MCP cache, and UI
  refresh hints.
- Runtime resolves tags from tenant/portal/release/security scope.
- Redacted and raw reads must never share cache keys.
- Add tests for `revalidateTag` coverage after each mutation primitive.

### 7. MCP Needs A Real Server-Side Resource Adapter

The current MCP server accepts caller-supplied `dataPack` and `sourceContext`.
That is useful for tests, not production.

Gap fill:

- Add scoped MCP resource loading from Supabase through primitive policy.
- Filter tool/resource discovery by actor and release.
- Add transport strategy: stdio for local, HTTP/OAuth for remote.
- Add MCP list-changed notifications when primitive releases or policy change.

### 8. Vector Strategy Needs pgvector Operational Detail

The strategy names vector schema, but the stack has pgvector tables, embedding
models, dimensions, chunk versions, ivfflat indexes, and re-embed jobs.

Gap fill:

- Treat embedding model, dimension, chunk target, overlap, and parser version as
  vector release fields.
- Add vector recall/regression eval fixtures.
- Track stale vector rows when document context processing fails.
- Define migration path when switching from `text-embedding-3-small` dimensions.

### 9. Document Storage Lifecycle Is Under-Specified

Document routes handle upload, thumbnails, signed URLs, processing URLs, content
hash reuse, deletion cleanup, policy state, and inline/background processing.

Gap fill:

- Make storage object, thumbnail, context row, chunk rows, record evidence, and
  portal resource each a named derived artifact.
- Add retention/cleanup workflow blocks.
- Add compensating cleanup when storage succeeds but portal mutation fails.
- Add artifact lineage to document block streams.

### 10. Observability Exists But Is Not In The Primitive Contract

Sentry, Pino, operation runs, and queue results exist. The strategy does not
require primitive logs to use that substrate.

Gap fill:

- Every primitive run logs request id, actor id, tenant id, portal id, resource
  id, primitive id, workflow run id, release id, and cache tags.
- Ban new `console.error` in primitive paths except process bootstrap.
- Add Sentry fingerprints by primitive id and error class.

### 11. Zod Schemas Need To Become The Contract Format

The strategy asks for typed inputs/outputs, but the stack already uses Zod for
MCP and routes.

Gap fill:

- Primitive contract includes Zod input/output schemas.
- MCP schemas are generated from primitive schemas.
- API routes validate by the same schemas.
- Tests snapshot schema names and version fields.

### 12. Runtime Families Need Namespacing

Accelerator and immigration share document context infrastructure. The first
strategy does not name cross-runtime leakage risk.

Gap fill:

- Include `runtimeFamily` in resource keys, vector rows, cache tags, primitive
  policies, and release records.
- Prevent one runtime family from reading another's raw document context unless
  policy explicitly permits it.

### 13. Tenant Host And Cookie Boundaries Matter

Supabase SSR session handling depends on host/cookie options. Primitive policy
must account for tenant host, portal slug, invite token, and authenticated user.

Gap fill:

- Add host and route family to primitive actor scope.
- Persist policy decisions with host-derived tenant context.
- Test cross-tenant host/cookie isolation.

### 14. AI Provider Governance Is Missing

OpenAI usage is centralized, and lint rules prevent direct SDK imports. The
strategy does not include model governance.

Gap fill:

- Add primitive-level model policy, token budget, rate limit class, and fallback.
- Version prompts and retrieval plans with primitive release.
- Add eval fixtures for assistant retrieval and document-grounded answers.

### 15. XState Is Available But Not Positioned

The strategy calls for workflow blocks but does not choose a state model.

Decision:

- Either use XState for workflow definitions and transitions, or explicitly keep
  workflows as database-backed block runs plus queue jobs.
- Do not allow both models to emerge independently.

## Revised Priority Additions

1. Turn TypeScript and line-cap checks into hard release gates.
2. Add `PrimitiveDbContext` and service-role policy decision logging.
3. Add expected revision/head hash to atomic portal mutations.
4. Bind primitive runtime to the existing queue and dead-letter model.
5. Replace timestamp idempotency with semantic input hashing.
6. Add unified cache invalidation across Next, worker, MCP, and UI refresh.
7. Replace caller-supplied MCP packs with scoped server resource loading.
8. Add pgvector release/eval/re-embed governance.
9. Add document artifact lifecycle and compensating cleanup.
10. Make Zod schemas the primitive contract format.

## Audit Conclusion

The original strategy is structurally correct, but it is still too abstract for
the current stack. The missing layer is not just `AcceleratorPrimitiveRuntime`;
it is a production envelope around that runtime: type gates, Supabase policy
context, expected revisions, queue semantics, cache coherence, MCP resource
loading, vector governance, storage lifecycle, and observability.
