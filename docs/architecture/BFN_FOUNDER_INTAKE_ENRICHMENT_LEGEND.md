# BFN Founder Intake Mapping And AI Enrichment Legend

Status: Implementation contract  
Audience: Product engineering, platform engineering, AI implementation agents  
Last Updated: 2026-04-29

Related docs:
- [PACKET_DRIVEN_PORTAL_ARCHITECTURE.md](./PACKET_DRIVEN_PORTAL_ARCHITECTURE.md)
- [../BFN_FOUNDER_PACKET_OWNERSHIP_MATRIX.md](../BFN_FOUNDER_PACKET_OWNERSHIP_MATRIX.md)
- [../BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md](../BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md)

## Purpose

This document makes the BFN founder pipeline explicit:

- what is mapped directly from intake
- what is derived during packet and presentation build
- what is allowed to be AI enriched later
- which widget sections should never depend on hidden AI mutations during initial portfolio creation

The target rule is simple:

- `mapping.ts` owns deterministic intake-to-patch mapping
- packet builders own normalization and merge
- projection owns presentation shaping
- AI enrichment lives in a separate proposed-patch layer

## Portfolio Reference

Use this BFN portfolio composition as the section legend reference.

![BFN portfolio legend reference](../assets/bfn-portfolio-legend-reference.png)

## Hard Rule

Direct intake map stays in:

- [src/lib/accelerator/intake/mapping.ts](../../src/lib/accelerator/intake/mapping.ts)

That file must only do deterministic transformation of founder intake payloads into a patch shape.

It must not:

- call an LLM
- decide lifecycle approval
- mutate published widget props directly
- hide enrichment side effects inside normalization

AI enrichment must be a separate step that produces a distinct proposed patch with explicit provenance.

## Source Modes

Use these modes when reasoning about any founder-profile field or widget:

| Mode | Meaning | Can create initial portfolio? | Can mutate after initial create? |
| --- | --- | --- | --- |
| `direct_map` | Deterministic mapping from intake/update payloads | Yes | Yes |
| `derived_projection` | Computed from packet fields during presentation build | Yes | Yes, but only through upstream field changes |
| `ai_enriched` | LLM or AI-assisted proposed patch applied after initial mapping | No | Yes |
| `operator_override` | Human-approved/manual correction | No | Yes |

## Initial Founder Flow

```mermaid
flowchart LR
  A["Founder intake form"] --> B["mapping.ts<br/>mapAcceleratorIntakePayloadToPatch()"]
  B --> C["Deterministic patch"]
  C --> D["buildUpdatedAcceleratorPortalState()"]
  D --> E["buildAcceleratorPortalState()"]
  E --> F["buildAcceleratorDataPack()"]
  F --> G["buildAcceleratorPresentation()"]
  G --> H["Initial startup portfolio render"]
```

Interpretation:

- the first portfolio must be renderable from deterministic intake data alone
- no AI step should be required to create the first founder-facing portfolio
- AI can improve the profile later, but it must not be a hidden prerequisite for first render

## Post-Intake AI Enrichment Flow

```mermaid
flowchart LR
  A["Founder update note<br/>operator note<br/>uploaded context"] --> B["AI note ingester"]
  B --> C["Structured enrichment result"]
  C --> D["Proposed patch<br/>source = ai_enriched"]
  D --> E["Approval or auto-apply policy"]
  E --> F["buildUpdatedAcceleratorPortalState()"]
  F --> G["Rebuilt data packet"]
  G --> H["Rebuilt presentation"]
  H --> I["Portfolio refresh"]
```

Interpretation:

- AI enrichment is a patch producer, not a truth owner
- the canonical packet still owns truth after enrichment is applied
- widget surfaces must still read from the packet, not directly from enrichment output

## Widget Legend

The BFN founder profile should use this section-level source legend.

| Widget | Visible section | Primary packet inputs | Initial source mode | AI enrichment allowed? | Notes |
| --- | --- | --- | --- | --- | --- |
| `bfn_top_utility` | back action, connect, message, share chrome | `visible.utility`, `visible.founder.name`, `visible.venture.name` | `derived_projection` | No | Shell action chrome only; not business truth. |
| `founder_identity` | founder name, role, location, summary, socials | `founder.*`, `startup.name`, `documents.resources` | `direct_map` | Partial | Identity and contact truth stay direct; displayed summary may later be improved through enriched `pitch.summary`. |
| `metric_strip` | revenue, stage, and other portfolio metrics | `traction.revenueStatus`, `startup.stage`, `traction.metrics`, `program.cohort`, `networking.*` | mixed: `direct_map` + `derived_projection` | Partial | Revenue and stage should come from explicit intake selectors. Additional metric-strip cards may still be derived from packet state. |
| `founder_snapshot` | bio, strengths, growing areas | `founder.bio`, `networking.strengths`, `networking.growthAreas` | mixed: `direct_map` + `ai_enriched` | Yes | `bio` is direct by default; strengths and growth areas are prime AI note-ingestion targets. |
| `venture_summary` | venture name, pitch, industry, business model | `startup.name`, `startup.oneLiner`, `startup.industries`, `startup.businessModel`, `pitch.summary` | mixed: `direct_map` + `ai_enriched` | Yes | Base company description is direct; AI may tighten pitch framing and business-model summary from notes. |
| `program_goals` | goals, milestones, near-term targets | `program.goals`, `program.milestones` | `direct_map` | Limited | Goals should originate from founder or operator truth; AI may rephrase summaries but should not invent goals without approval. |
| `open_to` | networking intent and collaboration asks | `networking.openTo` | `direct_map` | Limited | `Open To` should be an explicit intake selector mapped directly into the packet, not inferred from unrelated networking fields. |
| `contact` | email, phone, LinkedIn, scheduling, website | `founder.email`, `founder.phone`, `founder.link`, `startup.website`, `startup.demoUrl` | `direct_map` | No | Contact and scheduling channels should remain explicit founder-provided truth. |

## Section Ownership Summary

```mermaid
flowchart TD
  subgraph Direct["Direct-map first"]
    A["Founder identity"]
    B["Program goals"]
    C["Open To"]
    D["Contact"]
  end

  subgraph Mixed["Direct first, AI may improve later"]
    E["Founder snapshot"]
    F["Venture summary"]
    G["Metric strip inputs"]
  end

  subgraph Derived["Always derived from packet"]
    H["Top utility shell"]
    I["Rendered badges and readiness wording"]
  end
```

## Field-Level Contract

Use the following founder-profile split when building or reviewing patches:

### Must stay direct-first

- founder legal/display identity
- founder email
- founder phone
- founder external links
- startup name
- startup stage selector
- revenue status selector
- program goals chosen by founder or operator
- open-to selector choices
- schedule URL

### Can be AI enriched after initial create

- founder strengths
- founder growth areas
- pitch summary
- venture positioning summary
- networking/open-to phrasing
- suggested collaboration asks
- traction highlights extracted from update notes

### Must remain derived

- KPI strip selection logic
- readiness score and readiness label
- tag grouping and display ordering
- widget-level layout props

## Where The Current Code Fits

Current deterministic path:

- intake mapping: [src/lib/accelerator/intake/mapping.ts](../../src/lib/accelerator/intake/mapping.ts)
- update service: [src/lib/accelerator/update-packet/service.ts](../../src/lib/accelerator/update-packet/service.ts)
- packet build: [src/lib/accelerator/packet/build-packet.ts](../../src/lib/accelerator/packet/build-packet.ts)
- projection build: [src/lib/accelerator/projection/build-presentation.ts](../../src/lib/accelerator/projection/build-presentation.ts)
- public BFN shell: [src/components/accelerator/shell/BfnStartupPortfolioShell.tsx](../../src/components/accelerator/shell/BfnStartupPortfolioShell.tsx)

Current truth:

- initial founder portfolio creation is deterministic
- there is no dedicated accelerator AI enrichment layer in the founder path yet

That means this legend is both:

- a map of how the current direct path works
- a contract for where the future AI note-ingestion layer is allowed to write

## Future AI Note Ingester Contract

When implemented, the AI note ingester should follow this contract:

1. Accept founder or operator note input as raw context.
2. Produce a structured proposed patch only for fields marked `ai_enriched` or `mixed`.
3. Stamp provenance so reviewers can distinguish AI output from mapped intake truth.
4. Rebuild the packet through the same update service as every other mutation path.
5. Never write directly to widget props or bypass packet ownership rules.

Recommended enrichment targets:

- `networking.strengths`
- `networking.growthAreas`
- `pitch.summary`
- `startup.oneLiner`
- `startup.businessModel`
- `networking.mentorExpertise`
- `networking.qualitiesSought`
- `networking.qualitiesContext`
- `networking.personalDevelopmentGoals`

## Review Checklist

Before approving founder-profile changes, confirm:

- direct intake mapping still lives only in `mapping.ts`
- initial portfolio still renders without any AI dependency
- revenue and stage come from explicit intake selectors
- open-to comes from an explicit intake selector
- AI output is introduced as a separate proposed patch
- enriched sections match the widget legend above
- identity and contact fields were not silently rewritten by AI
- packet rebuild and projection rebuild still happen through the standard accelerator path
