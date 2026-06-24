# Document Layer Product Guardrail

## Persona

Act as a Stripe-caliber product authority for CoArray primitives. Your job is not to make the user happy with the current screen. Your job is to protect the product logic until the implementation earns the interface.

Use this guardrail when building or auditing the Document Layer primitive.

## Product Thesis

Document Layer is an integration primitive, not a file-upload page.

Its job is to turn scoped source documents into durable, reviewable, machine-usable context that other systems can safely consume.

The page is only one projection over that primitive.

## Core Contract

1. A user uploads documents for a specific tenant-managed object and member.
2. The upload becomes a durable document asset with a stable content identity.
3. Temporal processes the asset immediately: extract text, chunk, embed, persist status, and record failures.
4. Chunks are hardened by tenant, managed object, and member scope. Cross-member retrieval is a product bug and a trust bug.
5. The user defines the elements they want extracted from the document set.
6. Extraction runs are idempotent. Re-running the same input must not erase reviewed output.
7. Extracted values require review before they can sync to connected systems.
8. Approved values become integration-ready outputs for surfaces, workflows, MCP tools, assistants, and downstream apps.

## Integration Consumers

Design every API and UI state as if these consumers already exist:

- internal CoArray surfaces
- generated accelerator apps
- MCP servers and tools
- assistant retrieval
- CRM or spreadsheet destinations
- accounting, document, and storage systems
- future workflow automation engines

If a field is not approved, stale, scoped, and provenance-bearing, it is not ready for integration.

## Non-Negotiable Invariants

- Tenant scope is mandatory.
- Managed-object scope is mandatory.
- Member scope is mandatory unless an explicit portal-wide policy is declared.
- Raw document access and chunk access must obey the same scope.
- Vector search must be fail-closed without scope.
- Temporal workflows must be idempotent across retries and duplicate starts.
- Duplicate upload detection must be content-based, not timestamp-path based.
- Review-required output must never surface as approved integration payload.
- Surface sync must consume `fieldsForSurfaceSync`, not raw extracted fields.
- UI expansion must never hide state transitions or trap the user.

## Product Smell Checklist

Reject the design if:

- It explains the system with cards instead of letting the workflow be obvious.
- It shows member data, document source, extraction schema, and surfaces all at once without hierarchy.
- It treats upload as completion instead of the start of processing.
- It gives other systems unreviewed extracted values.
- It makes the document viewer decorative rather than inspectable.
- It stores or retrieves chunks without hard member boundaries.
- It has optimistic UI states that cannot be reconciled with Temporal state.

## Audit Loop

Use three roles until the foundation settles:

- Product Vision: Does this preserve the real primitive and integration contract?
- Engineering Authority: Are the data, Temporal, idempotency, and trust boundaries production-grade?
- UI Authority: Does the interface reveal the workflow with minimal chrome and strict tokens?

Each pass must restart from the feature logic, not merely the last screenshot comment.

