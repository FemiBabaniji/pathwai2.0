# Immigration Workspace Widget System Reference

Source summary for the user-provided HTML prototype shared on 2026-05-06 for the Immigration Workspace tenant family.

Canonical raw artifact:
`docs/IMMIGRATION_WORKSPACE_WIDGET_SYSTEM_REFERENCE_SOURCE.html`

## Intent

This reference defines the target interaction language and widget composition for accelerator-backed immigration tenants such as Cantova and future Immigration Workspace tenants. It is not a legacy hospitality template. It is the visual and structural reference for future divergence from the shared BFN-style accelerator workspace.

## Page Model

- Top bar with firm identity, immigration specialization, breadcrumb path, and quick actions.
- Client hero with identity, verification state, matter type, geography, stage, file id, and recent activity.
- Six-column widget canvas with compact dashboard cards.
- Three-level drill stack with right-side layered panels.

## Primary Dashboard Widgets

The provided prototype establishes this first-pass widget family:

1. `Note from your consultant`
2. `Your case`
3. `For you to do`
4. `Application stages`
5. `Documents`
6. `At a glance`
7. `Book a call`
8. `Family checklist`

## Detailed Drilldown Surfaces

The prototype also defines drilldown behavior for:

- Full case detail page
- Action items list and individual tasks
- Application stages and stage updates
- Document drilldowns
- Recent activity
- End-to-end immigration journey / timeline
- Scheduler / booking flow
- Family member checklist switching

## Interaction Rules

- Dashboard cards are compact summary widgets with a consistent header, icon, label, and drill affordance.
- Every major widget can drill into a richer panel rather than navigating away immediately.
- Nested drilldowns can stack to three layers.
- The top-level surface keeps the same client and case context while deeper panels focus on one object or task.

## Copy Direction

- Use immigration-facing nouns on visible surfaces: `Client`, `Case`, `Consultant`, `Application stages`, `Documents`, `Book a call`, `Family checklist`.
- Keep accelerator internals and database field names unchanged.
- Preserve Cantova-style bracketed dual labels where the reusable Immigration Workspace copy layer is active.

## Layout Direction

- Overall density is editorial and compact rather than card-heavy enterprise UI.
- The canvas uses a six-column rhythm with mixed `span-6`, `span-4`, `span-3`, and `span-2` widgets.
- The case widget is the primary large summary block.
- Action items, glance metrics, and scheduling are smaller side widgets.
- Family checklist is a switchable compact overview with deeper per-member drilldown.

## Styling Signals

- Light neutral background with restrained borders and soft emphasis states.
- Fine-grained typography hierarchy with understated uppercase widget labels.
- Green for verified / in-progress completion states.
- Amber for deadlines and pending risk.
- Violet reserved for AI / automation affordances.

## Implementation Note

When evolving the reusable Immigration Workspace product preset, treat this document as the baseline reference for:

- widget arrangement
- case-centric drilldown flows
- family checklist behavior
- journey timeline treatment
- scheduler treatment

The current runtime remains accelerator-backed. This reference is for future tenant-specific workspace and widget evolution, not for introducing a separate runtime vertical.
