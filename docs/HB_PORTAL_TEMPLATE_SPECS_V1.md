# HB Portal — Template Specifications (v1)

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-20

Primary references:

- [HB_PORTAL_WIDGET_CATALOG_V1.md](./HB_PORTAL_WIDGET_CATALOG_V1.md)
- [HB_PERSONAL_MCP_STATE_SYSTEM.md](./HB_PERSONAL_MCP_STATE_SYSTEM.md)
- [HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md)
- [hb_owner_portal_acme_style.html](</Users/femiade/Downloads/hb_owner_portal_acme_style.html>)
- [hb_corporate_portal_mockup.html](</Users/femiade/Downloads/hb_corporate_portal_mockup.html>)

This document defines the default widget recipe for each `customer_type × stage` portal.

These are the base templates.

They are:

- the source of truth for default composition
- the render target for the portal runtime
- the thing adaptation rules modify after the base recipe is assembled

They are not:

- per-client custom layouts
- freeform canvas builds
- exceptions encoded into templates

## 1. Composition Rules

All templates follow the same composition rules.

### 1.1 Shared shell

Every portal starts with:

1. `portal_header`
2. `tab_navigation`
3. `hero`

Every portal ends with:

1. `portal_footer`

### 1.2 Body model

The body is vertical by default.

Allowed structures:

- single full-width widget
- one `[pair: left + right]`
- stacked sequence of full-width widgets

Not allowed:

- arbitrary 2D page-builder placement
- overlapping widgets
- floating sidebars independent of the widget stack

### 1.3 Pairing rules

Pairs are template-level layout instructions, not widget behavior.

Approved v1 pairs:

- `[pair: comparable_items + call_booking]`
- `[pair: comparable_items + walkthrough_booking]`
- `[pair: case_study_card + call_booking]`
- `[pair: portfolio_summary + call_booking]`
- `[pair: metric_card_grid + agreement_preview]`

### 1.4 Stage framing

Business stages for v1:

- `intake`
- `discovery`
- `kickoff`
- `proposal`
- `close`

These are the product stages.

The current Hospitality runtime still uses a 4-stage technical model in places. Until the runtime is aligned, these 5-stage templates should be treated as the product truth and the technical renderer should map into them.

### 1.5 Adaptation policy

The templates below are the base recipe.

Personal MCP rules may:

- insert a widget
- reorder a widget
- swap a widget variant
- update widget copy/config

Personal MCP rules may not:

- replace the shell
- introduce unsupported widget types
- create structurally different layouts

## 2. Tab Sets

These are the default tab sets used by `tab_navigation`.

### Owner

- `Overview`
- `Analysis`
- `Projections`
- `Terms`
- `Call`
- `Resources`

### Corporate

- `Overview`
- `Units`
- `Pricing`
- `Terms`
- `Booking`
- `Resources`

### Investor

- `Overview`
- `Portfolio`
- `Terms`
- `Call`
- `Resources`

## 3. Owner Templates

The owner portal should feel like a premium advisory analysis, not a dashboard or ops workspace.

The reference composition comes from [hb_owner_portal_acme_style.html](</Users/femiade/Downloads/hb_owner_portal_acme_style.html>).

## 3.1 `owner_intake`

Purpose:

- confirm inquiry receipt
- frame the owner relationship as consultative immediately
- set expectation that analysis is being prepared

Recipe:

```text
owner_intake:
  - portal_header
  - hero (variant: full, background: warm)
  - overview_card
  - next_steps_tracker (variant: card)
  - personal_note
  - resources_list (max_items: 2)
  - portal_footer
```

Notes:

- `tab_navigation` is optional here and may be hidden until discovery because the portal is still thin
- `personal_note` renders only if Santiago has written one
- no analytical widget yet unless enough data already exists to support it credibly

## 3.2 `owner_discovery`

Purpose:

- deliver the first real proof surface
- make the owner feel understood
- convert curiosity into a booked call

Recipe:

```text
owner_discovery:
  - portal_header
  - tab_navigation
  - hero (variant: full, background: warm)
  - overview_card
  - revenue_projection (variant: full)
  - differentiators_list
  - [pair: comparable_items + call_booking]
  - resources_list
  - trust_strip
  - portal_footer
```

Notes:

- this is the primary owner portal moment
- `revenue_projection` is the anchor widget
- `call_booking` is the primary action surface

## 3.3 `owner_kickoff`

Purpose:

- keep momentum after the first call
- confirm what was discussed
- make the owner feel the analysis turned into a real plan

Recipe:

```text
owner_kickoff:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: warm)
  - overview_card
  - delta_comparison
  - differentiators_list
  - personal_note
  - [pair: comparable_items + call_booking]
  - resources_list
  - portal_footer
```

Notes:

- `delta_comparison` becomes the fast-read proof surface after the fuller discovery projection
- `personal_note` is especially useful here because the owner has now spoken to a real person

## 3.4 `owner_proposal`

Purpose:

- move from analysis to commitment
- surface agreement context without losing the economic case

Recipe:

```text
owner_proposal:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: warm)
  - overview_card
  - revenue_projection (variant: compact)
  - agreement_preview
  - differentiators_list
  - resources_list
  - trust_strip
  - portal_footer
```

Notes:

- `agreement_preview` is the primary action surface
- `revenue_projection` remains because the owner still needs the commercial rationale visible during proposal review

## 3.5 `owner_close`

Purpose:

- confirm the deal is closed
- move the owner from decision mindset into onboarding confidence

Recipe:

```text
owner_close:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: warm)
  - overview_card
  - agreement_preview
  - payment_confirmation
  - resources_list
  - portal_footer
```

Notes:

- this stage should feel calmer and more operational
- analytical persuasion widgets are mostly retired

## 4. Corporate Templates

The corporate portal should feel like a premium shared buying room, not a workspace.

The reference composition comes from [hb_corporate_portal_mockup.html](</Users/femiade/Downloads/hb_corporate_portal_mockup.html>).

## 4.1 `corporate_intake`

Purpose:

- confirm the request immediately
- show that the inquiry has become a structured room
- begin momentum before the proposal exists

Recipe:

```text
corporate_intake:
  - portal_header
  - hero (variant: full, background: warm)
  - overview_card
  - next_steps_tracker (variant: card)
  - personal_note
  - resources_list (max_items: 2)
  - portal_footer
```

Notes:

- `tab_navigation` may be hidden until discovery if the room is still light
- do not show fake pricing or fake inventory in intake

## 4.2 `corporate_discovery`

Purpose:

- convert the request into an organized proposal room
- give the buyer confidence that Hospitality understands the brief

Recipe:

```text
corporate_discovery:
  - portal_header
  - tab_navigation
  - hero (variant: full, background: warm)
  - overview_card
  - metric_card_grid
  - [pair: case_study_card + call_booking]
  - resources_list
  - trust_strip
  - portal_footer
```

Notes:

- this stage is intentionally lighter than proposal
- `metric_card_grid` summarizes stay context until real pricing exists

## 4.3 `corporate_kickoff`

Purpose:

- keep the buying room active after the first live conversation
- focus attention on walkthrough and proposal preparation

Recipe:

```text
corporate_kickoff:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: warm)
  - overview_card
  - metric_card_grid
  - [pair: case_study_card + walkthrough_booking]
  - resources_list
  - portal_footer
```

Notes:

- this is still a pre-proposal stage
- `walkthrough_booking` replaces generic call booking once coordination becomes more concrete

## 4.4 `corporate_proposal`

Purpose:

- deliver the actual corporate buying room
- make pricing, unit preview, and booking next steps feel decisive and low-friction

Recipe:

```text
corporate_proposal:
  - portal_header
  - tab_navigation
  - hero (variant: full, background: warm)
  - overview_card
  - pricing_table
  - [pair: comparable_items + walkthrough_booking]
  - resources_list
  - portal_footer
```

Notes:

- this is the direct analog of the corporate mockup
- the left widget in the pair should be rendered as the unit-preview style list, even though the catalog id remains `comparable_items` until a dedicated `unit_preview` widget exists
- if and when `live_availability` exists later, it can replace `comparable_items` in this template

## 4.5 `corporate_close`

Purpose:

- transition from proposal approval into agreement and first operational commitment

Recipe:

```text
corporate_close:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: warm)
  - overview_card
  - pricing_table
  - agreement_preview
  - payment_confirmation
  - resources_list
  - portal_footer
```

Notes:

- the room becomes more legal/commercial and less exploratory
- booking scheduling can fall away if agreement and payment are now the gating steps

## 5. Investor Templates

The investor portal should feel private, disciplined, and institutionally calm.

It is the most gated flow.

## 5.1 `investor_intake`

Purpose:

- replace a generic thank-you page with a credible private room
- gate the room immediately if NDA is required

Recipe:

```text
investor_intake:
  - nda_gate
```

Notes:

- `nda_gate` is a full-portal replacement widget
- none of the standard shell widgets render until NDA is signed

## 5.2 `investor_discovery`

Purpose:

- reveal portfolio-level proof once NDA is complete
- position the room as a disciplined diligence surface

Recipe:

```text
investor_discovery:
  - portal_header
  - tab_navigation
  - hero (variant: full, background: neutral)
  - overview_card
  - portfolio_summary
  - metric_card_grid
  - [pair: case_study_card + call_booking]
  - resources_list
  - portal_footer
```

Notes:

- `portfolio_summary` is the anchor widget
- `metric_card_grid` is used for thesis-fit or underwriting snapshot metrics

## 5.3 `investor_kickoff`

Purpose:

- continue diligence after the initial discussion
- keep the room tight and signal-heavy

Recipe:

```text
investor_kickoff:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: neutral)
  - overview_card
  - portfolio_summary
  - personal_note
  - [pair: metric_card_grid + call_booking]
  - resources_list
  - portal_footer
```

Notes:

- `personal_note` is especially useful for investor conversations because nuance and confidence matter

## 5.4 `investor_proposal`

Purpose:

- move from diligence into concrete commercial structure

Recipe:

```text
investor_proposal:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: neutral)
  - overview_card
  - portfolio_summary
  - case_study_card
  - resources_list
  - portal_footer
```

Notes:

- no investor-specific agreement widget exists in v1, so this stage leans on resources and portfolio proof
- if a dedicated investor term-sheet widget is added later, it should anchor this stage

## 5.5 `investor_close`

Purpose:

- provide a quiet, final diligence/decision surface

Recipe:

```text
investor_close:
  - portal_header
  - tab_navigation
  - hero (variant: compact, background: neutral)
  - overview_card
  - portfolio_summary
  - resources_list
  - portal_footer
```

Notes:

- investor close should be more restrained than owner/corporate close
- if an investor-specific closing or diligence-complete widget is added later, it belongs here

## 6. Template Summary Matrix

```text
owner_intake         = shell + overview + next steps + optional note + resources
owner_discovery      = shell + overview + revenue projection + differentiators + comps/call + resources + trust
owner_kickoff        = shell + overview + delta comparison + differentiators + note + comps/call + resources
owner_proposal       = shell + overview + compact projection + agreement + differentiators + resources + trust
owner_close          = shell + overview + agreement + payment + resources

corporate_intake     = shell + overview + next steps + optional note + resources
corporate_discovery  = shell + overview + metric summary + case study/call + resources + trust
corporate_kickoff    = shell + overview + metric summary + case study/walkthrough + resources
corporate_proposal   = shell + overview + pricing + units/booking + resources
corporate_close      = shell + overview + pricing + agreement + payment + resources

investor_intake      = nda gate only
investor_discovery   = shell + overview + portfolio + metric grid + case study/call + resources
investor_kickoff     = shell + overview + portfolio + note + metrics/call + resources
investor_proposal    = shell + overview + portfolio + case study + resources
investor_close       = shell + overview + portfolio + resources
```

## 7. What This Document Does

- fixes the default composition for all 15 base templates
- gives the renderer a direct recipe target
- gives adaptation rules a stable before-state to modify
- keeps templates short while keeping widgets expressive

## 8. What This Document Does Not Do

- define the visual implementation of widgets
- define event or signal logic
- define client overrides
- define stage transition rules in detail

Those belong in:

- the widget catalog
- the Personal MCP state-system document
- the stage machine
- the renderer implementation

## 9. Immediate Implementation Consequence

The runtime should stop treating `summary`, `documents`, `data_grid`, and other legacy room widgets as the product-facing vocabulary for Hospitality customer view.

Instead, the Hospitality customer renderer should:

1. resolve the current `customer_type`
2. resolve the current `business stage`
3. load the matching base template recipe from this document
4. bind widgets to declared state
5. apply adaptation rules from observed state
6. render the final ordered widget list through the mockup-style shell
