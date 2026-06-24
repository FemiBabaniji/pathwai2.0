# HB Pack Schema — Pre-Spec Audit

Status: Audit, pre-spec
Author: Engineering
Last Updated: 2026-04-20
Purpose: Answer the three open questions from the strategist and surface code realities that reshape the pack-schema spec before drafting.

Read the strategist's ask first (reply on portal rendering status check). This doc is the engineer's reply.

---

## 1. Widget payload audit

The instruction "audit what widgets actually consume today" surfaced one finding that changes the spec: **all 15 widgets share a single polymorphic payload shape. There are no per-widget custom shapes.**

**Source of truth:** [src/components/portal/widgets/types.ts:85-106](src/components/portal/widgets/types.ts#L85-L106) defines `ClientPortalWidgetPayload` as an object with seven optional fields:

- `headline: string`
- `body: string`
- `items: Array<{...}>`
- `meta: Record<string, string>`
- `documents: Document[]`
- `sites: Site[]`
- `contact: Contact`

**Single renderer:** [src/components/portal/widgets/components/WidgetCard.tsx:49](src/components/portal/widgets/components/WidgetCard.tsx#L49) is where every widget type renders. No dedicated renderer per widget. `widget.type` is used for a label/icon swap; the body is conditional on which optional fields the payload happens to have.

**Per-widget field usage (observed, not declared):**

| Widget | Reads from payload |
|---|---|
| welcome | headline, body, meta, items, contact |
| intake_snapshot | headline, meta, items, body |
| discovery_summary | headline, items, body |
| priorities | items |
| proposal_summary | headline, body, meta, items |
| payment_status | headline, meta, body |
| agreement_signature | headline, body, items, meta |
| progress_status | headline, items, body |
| next_steps | headline, items, meta |
| communication_summary | items, body |
| documents | documents[] |
| document_gallery | headline, body, documents[] |
| resource_library | items, body |
| contact | body, contact |
| site_preview | headline, body, sites[] |

The "reads from" column is what a human can infer by reading WidgetCard. **Nothing in code declares it.**

**What this means for the spec:**

1. A pack is not "a set of fields that widget payloads union into." Widget payloads are already a fixed polymorphic shape. The pack's job is to project into that shape, not redefine it.
2. The spec's central primitive is a **projection function**: `(pack, widgetType) → ClientPortalWidgetPayload`.
3. "Required fields per widget" becomes "which subset of the seven payload slots does this widget type use" — a small, enumerable problem, not a free-form schema.

---

## 2. Answers to the three open questions

### Q1 — Does `HospitalityIntakeContext` become the pack?

**No.** Introduce a new type. Here's why.

`HospitalityIntakeContext` lives at [src/lib/hospitality/intake-context.ts:29-56](src/lib/hospitality/intake-context.ts#L29-L56) and carries:

- `templateRef`, `templateSlug`, `rawSeedData`, `seedData` — intake provenance
- `normalized.*` — flat CRM fields (clientName, contactName, contactEmail, primaryMarket, markets, volumeValue, volumeBand, budgetBand, timelineLabel, specialRequirements)
- `enrichments.{deterministic, n8n}` — enrichment request state and results
- `provenance[]`, `generatedAt` — audit trail

This is **intake-phase, pre-pack data**. It's what the form gave us, normalized. It is not what widgets read from.

What widgets render (revenue, occupancy, proposal math, comparable units, payment status, agreement state) does not live on IntakeContext. Collapsing them into IntakeContext would pollute an already well-scoped intake type with render-layer concerns.

**Proposed:**

- Introduce `HospitalityPack` as a new type.
- Build function: `buildPackFromIntake(intake: HospitalityIntakeContext, template: HospitalityTemplate) → HospitalityPack`.
- `HospitalityPack` is the live, widget-facing shape. `HospitalityIntakeContext` stays as the intake-phase input.
- No migration needed — both types coexist. The pack is a *derivation* of intake + enrichments + operator overrides.

### Q2 — How are templates represented today?

**Templates are richer structures, not arrays of widget IDs, but they use an abstract widget kind — not the concrete registry types.** This is a live mismatch that the spec has to address.

**Template definitions:** [src/lib/hospitality/templates.ts:122-763](src/lib/hospitality/templates.ts#L122-L763), constant-resident (not DB-persisted). Shape at [src/lib/hospitality/templates.ts:102-115](src/lib/hospitality/templates.ts#L102-L115):

```
HospitalityTemplate = {
  slug: "owner" | "corporate" | "investor" | "cleaner"
  name, section, summary
  stages: HospitalityStageSchema[]  // per-stage widget arrays
  intakeFields: HospitalityFieldSchema[]
  enrichmentSources: string[]
  documents: string[]
  portfolioPreview: HospitalityPortfolioPreviewStage[]
  listenerConfig, automationConfig
}
```

**The mismatch:** `HospitalityStageSchema.widgets` is typed as `HospitalityWidgetKind[]` ([src/lib/hospitality/templates.ts:8-16](src/lib/hospitality/templates.ts#L8-L16)) — abstract values like `summary`, `data_grid`, `documents`. These do **not** map 1:1 to the 15 `ClientPortalWidgetType` values in [src/components/portal/widgets/registry.ts:7-23](src/components/portal/widgets/registry.ts#L7-L23).

So today there are two parallel widget vocabularies:

- Abstract: `HospitalityWidgetKind` (used by templates for intake/enrichment config)
- Concrete: `ClientPortalWidgetType` (used by the portal renderer)

Render-time resolution goes through [src/lib/portal-state.ts](src/lib/portal-state.ts) `createStageConfigsFromTemplates` → `buildPortalWidgets(engagement)` in mock.ts, which currently ignores the template's widget array and emits **hardcoded mock payloads per stage**.

**Owner/corporate/investor are not yet differentiated at the rendered-widget level.** They branch in enrichment (`buildTemplateN8nRequests`, [src/lib/hospitality/templates.ts:277-360](src/lib/hospitality/templates.ts#L277-L360)), but produce identical mock portals.

**Proposed for the spec:**

- Pick a side. Either: (a) collapse `HospitalityWidgetKind` into `ClientPortalWidgetType` so templates reference concrete registry types, or (b) keep both layers and add a deterministic `kind → type` resolver. Recommending (a) — the abstract layer is leaking into nothing useful today.
- Template stage definition becomes: `{ stage: string, widgets: ClientPortalWidgetType[] }`. Owner template lists welcome + intake_snapshot + proposal_summary + next_steps. Corporate lists welcome + site_preview + resource_library + contact + next_steps. Differentiation is real at the template level.

### Q3 — What does a widget's "required fields" declaration look like now?

**Absent.** Nothing declares it anywhere.

- [src/components/portal/widgets/registry.ts:130-140](src/components/portal/widgets/registry.ts#L130-L140) `PortalWidgetDefinition` has no `requiredFields` or similar.
- [src/components/portal/widgets/types.ts:114-126](src/components/portal/widgets/types.ts#L114-L126) `ClientPortalWidget` has no declaration of what its payload must contain.
- [src/components/portal/widgets/components/mock.ts](src/components/portal/widgets/components/mock.ts) `StageDefinition` tracks `requiredWidgets`, `optionalWidgets`, `defaultWidgets` — but that's **which widgets appear on a stage**, not **which pack fields a widget reads**.

**Proposed:**

- Add `readsFrom: PackPath[]` to `PortalWidgetDefinition` in the registry.
- `PackPath` is a typed dotted-path string (`"client.name"`, `"analysis.self_managed.monthly_revenue"`, `"proposal.projected.monthly_revenue"`).
- The resolver (Q1) reads the widget's `readsFrom`, extracts those fields from the pack, and populates the seven payload slots. Which slots a widget uses is a property of the widget's renderer behavior (audit table above) — the registry encodes it as `writesTo: PayloadSlot[]` alongside `readsFrom`.

So a widget definition gains two things:

```
readsFrom: PackPath[]    // which pack fields feed this widget
writesTo: PayloadSlot[]  // which payload slots this widget uses (from the 7)
```

That's the contract the strategist asked for. It's small, declarative, and lets us validate at template-composition time that the pack carries the fields a template's widgets depend on.

---

## 3. Engineer's 2-week scope (revised from strategist's proposal)

Strategist's three deliverables, with engineer's concrete shape:

### A. Pack schema for owner + corporate

**Type: `HospitalityPack`.** Lives in a new file, `src/lib/hospitality/pack.ts`. TS types only (no Zod for v1 — deferred).

Shape, first cut:

```ts
HospitalityPack = {
  tenant: "hb"  // hardcoded, as strategist asked
  client: {
    name: string
    contactName: string
    contactEmail: string
    customerType: "owner" | "corporate"
  }
  intake: {
    summary: string
    primaryMarket: string
    volumeBand: string
    timelineLabel: string
  }
  analysis: {
    // owner-only
    self_managed?: {
      monthly_revenue: number
      occupancy_rate: number
      current_management_fee: number
    }
    // corporate-only
    corporate_need?: {
      city: string
      nights_per_year: number
      avg_stay_length_nights: number
    }
  }
  proposal: {
    // owner-only
    projected?: {
      monthly_revenue: number
      occupancy_rate: number
      fee_rate: number
      net_to_owner: number
    }
    // corporate-only
    inventory?: Array<{ unitId, address, bedrooms, rate }>
  }
  nextSteps: Array<{ label, action, href? }>
  contact: { name, email, phone? }
}
```

Fields are additive per customer type — owner and corporate share everything above `analysis`, then diverge under `analysis` and `proposal`.

### B. Widget resolution layer

Single function: `resolvePack(widget: ClientPortalWidget, pack: HospitalityPack) → ClientPortalWidgetPayload`.

Lives in `src/components/portal/widgets/resolve.ts`. Replaces the mock-generating branch in [src/components/portal/widgets/components/mock.ts](src/components/portal/widgets/components/mock.ts) `buildPortalWidgets`. The change inside the renderer is one call site.

Implementation: a switch on `widget.type`, each case projecting pack fields into the relevant payload slots per the audit table. ~100 LOC total.

### C. Per-customer-type template projection

Update [src/lib/hospitality/templates.ts](src/lib/hospitality/templates.ts) owner and corporate templates so their stages declare concrete `ClientPortalWidgetType[]`:

- **Owner "discovery" stage:** `welcome`, `intake_snapshot`, `priorities`, `proposal_summary`, `next_steps`, `contact`
- **Corporate "proposal" stage:** `welcome`, `site_preview`, `resource_library`, `proposal_summary`, `next_steps`, `contact`

Render path reads `template.stages[0].widgets` (single stage for v1, as strategist asked) and instantiates each widget with `resolvePack(widget, pack)`.

### D. Fixtures

Two pack fixtures in `src/lib/hospitality/fixtures/`:

- `owner-michael.ts` — plausible Toronto condo owner, real-looking numbers, corresponds to the demo script
- `corporate-nubank.ts` — plausible relocation-manager booking in Bogotá, corresponds to the demo script

These fixtures are what the demo renders from. Not fetched, not API'd — imported directly.

### Non-scope (confirmed deferred, no code for these)

- Multi-tenancy (hardcode `tenant: "hb"`)
- Zod runtime validation (TS types only)
- Stage-based widget switching (one stage per portal for the demo)
- Investor template (no fixture, no projection, no render path)
- Pack persistence (fixtures are static imports; no DB write path)
- Editor UI for overriding pack fields (out of scope for demo; operator prepares pack in code)

---

## 4. Flags for strategist before spec draft

Three things the strategist's proposal doesn't address that the audit surfaced. Answer before the spec is final.

**Flag 1 — the polymorphic payload changes the spec's center of gravity.** The strategist wrote the proposal assuming per-widget schemas. Reality: all 15 widgets share a 7-slot polymorphic shape. Does the strategist still want per-widget "required fields" declarations, or is it enough to document which slots each widget uses? (Engineer's take: use both — `readsFrom` for pack fields, `writesTo` for payload slots.)

**Flag 2 — `HospitalityWidgetKind` vs `ClientPortalWidgetType` is a live mismatch.** The strategist didn't see this; it's only visible from the code. Recommendation is to collapse (see Q2). If the strategist prefers to keep the abstract layer, the spec gets larger — needs a resolver and a documented mapping.

**Flag 3 — "one stage per portal for the demo" throws away real structure.** Templates are already multi-stage in code. "Discovery" for owner and "proposal" for corporate is correct for the demo, but the engineer wants to build the render path to loop over stages (even if v1 only populates one) so stage-switching doesn't require a re-architecture in v2. Confirming: is that acceptable, or does the strategist want single-stage hardcoded at the render layer?

---

## 5. Proposed next step

Engineer writes the full pack-schema spec, 15–20 pages, based on answers above + strategist's three flags. Structure:

1. The projection primitive (`resolvePack`)
2. The pack type (`HospitalityPack`)
3. The widget contract (`readsFrom`, `writesTo`)
4. Template projection for owner + corporate
5. Fixtures and render path
6. Non-scope + what gets deferred
7. Migration plan when v2 lifts deferrals

Target draft by end of week. Strategist reviews against pack-as-contract / additive-overrides / widget-contract-discipline / template-projection-as-discipline principles.
