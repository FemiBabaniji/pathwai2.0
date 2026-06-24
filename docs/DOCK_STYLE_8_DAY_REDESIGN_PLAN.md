# Dock-Style 8-Day Redesign Plan

Goal: redesign the current client portal into a Dock-style client workspace product while staying inside the main dashboard surface.

Core product direction:
- `workspace` is the product object
- `sections` are the visible UX
- `mutual action plan` is the operating spine
- `widgets` remain internal rendering primitives
- `AI` generates and refines section content, not free-form page layout

Design rules:
- one workspace, one clear purpose
- primary actions live on the page, not in the side rail
- progressive disclosure by stage
- decision-driving content above reference content
- buyer motion and stakeholder coordination over static information display

## Day 1: Replace Portal Mental Model With Workspace Model

Define the new first-class product objects and stop treating the experience as a flat widget canvas.

Ship:
- `WorkspaceSection` type
- canonical section types:
  - `overview`
  - `mutual_action_plan`
  - `recommended_plan`
  - `proof`
  - `pricing`
  - `stakeholders`
  - `resources`
  - `contact`
- stage-to-section definitions for:
  - `intake`
  - `discovery`
  - `proposal`
  - `payment_pending`
  - `active_plan`
  - `ongoing_review`

Done means:
- the data model is section-first
- stages define visible sections
- widgets are no longer the primary UX contract

## Day 2: Build The Workspace Shell

Redesign the page structure to feel like a client workspace instead of a card grid.

Ship:
- new workspace header
- current stage and status summary
- primary CTA area
- advisor/client identity strip
- section stack layout

Done means:
- the page reads like one guided room
- the main CTA and current purpose are visible without scrolling
- the right rail is visibly secondary

## Day 3: Build Mutual Action Plan As The Spine

Add a real MAP section and make it central to the room.

Ship:
- shared action plan section
- tasks with:
  - owner
  - due date
  - status
  - blocker
  - comments
- internal-only tasks support
- stage-aware plan presets

Done means:
- the room has a real progression model
- next steps are no longer a passive text list
- each stage can express what must happen next

## Day 4: Redesign Proposal And Approval Stages Around Decisions

Make `proposal` and `payment_pending` behave like sales rooms, not admin pages.

Ship:
- `proposal` layout with:
  - overview
  - recommended plan
  - proof
  - MAP
- `payment_pending` layout with:
  - decision header
  - pricing section
  - agreement / signature section
  - next-step confidence section

Done means:
- proposal stage helps a champion sell internally
- payment stage feels like guided close flow
- pricing/legal/signature are presented as progress steps, not random widgets

## Day 5: Add Progressive Disclosure And Hidden Sections

Make the workspace reveal the right information at the right time.

Ship:
- hidden/revealed section model
- stage-based visibility rules
- optional section expansion for:
  - pricing
  - legal
  - security
  - onboarding
  - implementation details

Done means:
- early stages stay clean
- late-stage deal content appears when relevant
- the page no longer overwhelms the client with equal-weight content

## Day 6: Add Buyer Enablement And Stakeholder Surfaces

Make the room useful when the advisor is not present.

Ship:
- stakeholder section
- business-case / proof section
- champion-support copy blocks
- “what changed” and “why this matters” patterns

Done means:
- the room helps champions loop in internal stakeholders
- proof content supports decisions instead of sitting as a passive document list
- the workspace can be used asynchronously

## Day 7: Move AI To Section-Level Generation

Stop using AI as a free-form widget composer. Use it to generate structured workspace content.

Ship:
- section-level AI generation contract for:
  - overview
  - recommended plan
  - MAP tasks
  - proof summary
  - pricing explanation
  - onboarding summary
- operator review/edit flow per section
- stage-aware AI prompts

Done means:
- AI fills known slots
- outputs are structurally constrained
- rendering stays predictable and product-quality

## Day 8: Polish, Trim, And Validate The Workspace Experience

Remove the remaining literal builder feel and verify the full room flow.

Ship:
- reduced right-rail dependence
- cleaner section headers and CTA language
- mobile and desktop layout polish
- analytics / “new since last visit” placeholders or first-pass implementation
- end-to-end walkthrough of:
  - proposal workspace
  - payment workspace
  - active client workspace

Done means:
- the room feels like a polished product, not a page builder
- the main dashboard portal still feels familiar
- proposal to approval to active-plan flow feels coherent

## Product Shape At The End Of Day 8

- `Workspace` is the main product object
- `Section` is the main UX unit
- `Mutual Action Plan` is central
- `Widgets` are internal render units only
- `AI` writes section content inside a fixed layout model
- `Proposal` and `payment_pending` feel like real sales rooms

## What To Cut During This 8-Day Window

Do not spend this cycle on:
- open-ended widget marketplaces
- unrestricted blank-canvas composition
- too many visual customization controls
- complex multi-slide authoring
- advanced analytics before the workspace structure is correct

## Definition Of Done By Day 8

- the client portal reads as a workspace, not a widget board
- mutual action plan is central to the experience
- proposal and approval stages drive decisions clearly
- section visibility is stage-aware
- AI generation works at section level
- add/reorder/remove no longer dominate the product mental model
- the main dashboard client portal look is preserved while the experience becomes cleaner
