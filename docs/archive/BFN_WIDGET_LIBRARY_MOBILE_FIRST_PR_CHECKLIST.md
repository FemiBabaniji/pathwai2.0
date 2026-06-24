# BFN Widget Library Mobile-First PR Checklist

Status: Active mobile reconfiguration checklist  
Audience: Design engineer, product engineer, reviewer, AI coding agent  
Last Updated: 2026-05-01

Related docs:
- [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) — canonical BFN UI system, including shared mobile rules
- [BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md](./BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md) — overall BFN UI quality bar and white-surface reference
- [BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md](./BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md) — broader accelerator runtime and review contract
- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md) — renderer/runtime discipline

Reference inputs studied on 2026-05-01:
- [What’s new in iOS 26](https://developer.apple.com/ios/whats-new/)
- [Apple Human Interface Guidelines: Widgets](https://developer.apple.com/design/human-interface-guidelines/widgets)
- [Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/liquid-glass)
- [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)
- [Optimizing your widget for accented rendering mode and Liquid Glass](https://developer.apple.com/documentation/widgetkit/optimizing-your-widget-for-accented-rendering-mode-and-liquid-glass)
- [Apple Human Interface Guidelines: Materials](https://developer.apple.com/design/Human-Interface-Guidelines/materials)

## Purpose

This checklist turns the current `widget-library-demo` composition surface into a mobile-first founder widget system without losing the existing BFN white-surface dossier identity.

The shared mobile rules in [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) apply first. This checklist adds widget-library-specific review criteria on top of that common baseline.

The target is not:

- shrink the desktop composition until it barely fits on a phone
- keep desktop left/right reading order as the mobile reading order
- move every desktop control into a wrapped toolbar row
- overuse glass, blur, or translucent effects inside the content layer
- create a pretty phone shell while leaving widget density and scan order unchanged

The target is:

- a phone-first composition surface with a clear first-screen story
- widgets that feel glanceable, tappable, and intentional at mobile widths
- a clean separation between control chrome and content chrome
- a composition model that still scales back up to laptop and desktop widths
- a system that borrows the right lessons from iOS 26 widgets without imitating native Apple UI literally

## iOS 26 Widget-System Interpretation

Apple’s current widget and Liquid Glass guidance implies the following rules for this web surface:

1. The first screen must be glanceable.
2. Each widget should tell one story quickly.
3. Content density should expand with size, not simply scale.
4. Navigation and control chrome should sit above content as a separate layer.
5. The content layer should stay calm, legible, and mostly opaque.
6. Accent color should guide attention, not carry meaning by itself.
7. Typography must stay legible at small sizes; avoid tiny metadata.
8. Widget spacing should feel disciplined and repeatable, closer to a 16px default margin than to roomy desktop card padding.
9. Mobile layouts should prioritize relevance order over desktop column origin.
10. Secondary tools should be compact chips, sheets, or rails, not full-width slabs competing with the founder story.

Repo interpretation:

- Treat the top mobile surface like a stack of high-signal widgets, not a dashboard.
- Treat desktop two-column composition as an enhancement, not the default mental model.
- Borrow iOS 26’s hierarchy and restraint, but keep BFN’s white-surface institutional tone instead of literal native styling.

## Product Target

The `http://lvh.me:3000/widget-library-demo?tab=composition&view=top` surface should behave like this on mobile:

1. The first visible region shows founder identity and immediate status.
2. The next widgets answer:
   - what stage is this founder at
   - what is the venture
   - what does this founder want help with
3. Secondary editing or AI helper surfaces stay present, but visually demoted.
4. Add-widget flows open as a mobile-appropriate sheet, not a desktop floating box.
5. Desktop column ownership may continue to drive authoring, but mobile render order must be intentionally curated.
6. No widget should require horizontal scanning to understand its primary message.

## Current Baseline

As of 2026-05-01, the current composition surface is close to the white-surface reference but still desktop-biased in several ways:

1. Mobile reading order inherits desktop left/right column order from [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx).
2. Composition controls cluster into a desktop toolbar pattern instead of a clear mobile hierarchy in [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx).
3. The widget picker uses a centered dark modal that feels desktop-first in [src/components/accelerator/shell/BfnWidgetPicker.tsx](../src/components/accelerator/shell/BfnWidgetPicker.tsx).
4. The identity and metric widgets still carry denser desktop assumptions in:
   - [src/components/accelerator/portfolio/widgets/founder-identity/default.tsx](../src/components/accelerator/portfolio/widgets/founder-identity/default.tsx)
   - [src/components/accelerator/portfolio/widgets/metric-strip/default.tsx](../src/components/accelerator/portfolio/widgets/metric-strip/default.tsx)
5. The `Open to` widget widens early enough to feel cramped on intermediate widths in [src/components/accelerator/portfolio/widgets/open-to/default.tsx](../src/components/accelerator/portfolio/widgets/open-to/default.tsx).

## Global Rules

These apply to every mobile-first PR in this checklist:

1. Mobile is the default composition experience.
2. Desktop enhancements may begin at `lg`, not before, unless a smaller breakpoint is clearly safe.
3. Mobile reading order must be explicitly chosen, not inherited from desktop authoring columns.
4. Liquid Glass lessons apply to hierarchy, not to literal glass effects across content cards.
5. The content layer stays warm-white and mostly opaque.
6. Controls may feel lighter and more compact, but primary content cards must keep strong contrast and structure.
7. Secondary panels must not outrank founder identity, traction, venture context, or asks.
8. Mobile improvements must preserve packet-driven widget rendering and composer ownership.
9. No PR may fork widget logic into separate mobile-only component trees unless the shared renderer model truly fails.
10. Every change must keep desktop composition intact enough that the BFN bento checklist still passes.

## Review Contract

Every PR or implementation pass derived from this checklist must include:

1. `Goal`
2. `Mobile problem fixed`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `How mobile order differs from desktop order`
6. `What iOS 26 widget guidance influenced the change`
7. `What was deferred`
8. `Execution result: ready | blocked | rejected`
9. `Tests actually run`

## Dependency Graph

```mermaid
flowchart TD
  M1["MW-1 Shell hierarchy"] --> M2["MW-2 Mobile widget order"]
  M2 --> M3["MW-3 Widget compaction"]
  M2 --> M4["MW-4 Mobile picker and helper surfaces"]
  M3 --> M5["MW-5 QA and regression gates"]
  M4 --> M5
```

## MW-1 Shell Hierarchy And Control Compression

### Goal

Make the composition shell read like a mobile product surface before it reads like an editor.

### Allowed Existing Files

- [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx)

### Allowed New Files

- none required

### Banned Files

- hospitality renderers
- tenant resolution
- packet schema files

### Implementation Checklist

1. Reduce mobile-first outer spacing so the page starts closer to content.
2. Keep the founder name/title region visually primary.
3. Compress auxiliary control groups into tighter chips or segmented controls.
4. Ensure action groups wrap or scroll gracefully without creating a toolbar wall.
5. Keep desktop widths and spacing available as enhancements at larger breakpoints.

### Acceptance Criteria

1. The first screen on a phone clearly shows page identity plus primary content entry.
2. Tool chrome does not overpower the founder widget stack.
3. No control group forces awkward clipping or extra-wide horizontal scanning.

### Reject If

- mobile still feels like a desktop toolbar pasted onto a narrow canvas
- control chrome is visually louder than the founder identity widget

### Required Tests

- route render smoke test
- local visual verification at phone and laptop widths

## MW-2 Mobile Reading Order And Rail Sequencing

### Goal

Create an intentional phone reading order independent from desktop column ownership.

### Allowed Existing Files

- [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx)

### Allowed New Files

- none required

### Banned Files

- widget definitions registry
- packet builders
- API routes

### Implementation Checklist

1. Keep desktop left/right authoring columns for larger widths.
2. Build a mobile priority order for composed widgets.
3. Render a mobile stack that follows importance, not column origin.
4. Preserve widget remove/add behavior in the mobile stack.
5. Keep the utility rail present but clearly secondary on mobile.

### Mobile Priority Target

1. founder identity
2. traction / metrics
3. collaboration asks
4. founder snapshot
5. venture summary
6. goals
7. supporting artifacts

### Acceptance Criteria

1. The first three mobile widgets explain who the founder is, where they are, and what they need.
2. Desktop still renders the expected two-column composition.
3. Mobile no longer feels like left column then right column pasted vertically.

### Reject If

- mobile stack order still mirrors desktop columns by accident
- `open_to` or metrics fall below low-priority artifacts on first render

### Required Tests

- local route verification in composition mode
- manual add/remove widget sanity check

## MW-3 Core Widget Compaction

### Goal

Make the identity, metric, and ask widgets read cleanly at phone widths.

### Allowed Existing Files

- [src/components/accelerator/portfolio/widgets/founder-identity/default.tsx](../src/components/accelerator/portfolio/widgets/founder-identity/default.tsx)
- [src/components/accelerator/portfolio/widgets/metric-strip/default.tsx](../src/components/accelerator/portfolio/widgets/metric-strip/default.tsx)
- [src/components/accelerator/portfolio/widgets/open-to/default.tsx](../src/components/accelerator/portfolio/widgets/open-to/default.tsx)

### Allowed New Files

- none required

### Banned Files

- widget packet sources
- unrelated shell widgets

### Implementation Checklist

1. Remove desktop-only divider assumptions from stacked mobile metric rows.
2. Reduce base metric density so primary numbers stack cleanly.
3. Delay two-column `open_to` layout until a comfortably wide breakpoint.
4. Preserve current desktop polish once the wider breakpoint is reached.

### Acceptance Criteria

1. No primary widget feels cramped or over-segmented on phone width.
2. Primary values remain glanceable without horizontal scanning.
3. Supporting metadata remains legible without dropping below the visual hierarchy floor.

### Reject If

- the phone layout still looks like boxed dashboard tiles
- stacked rows carry stray desktop dividers or awkward spacing

### Required Tests

- local route verification
- visual check on founder identity, metrics, and open-to widgets

## MW-4 Mobile Picker And Helper Surfaces

### Goal

Make add-widget and secondary helper surfaces feel native to mobile composition work.

### Allowed Existing Files

- [src/components/accelerator/shell/BfnWidgetPicker.tsx](../src/components/accelerator/shell/BfnWidgetPicker.tsx)
- [src/components/accelerator/shell/WidgetLibraryDemoChatAssistant.tsx](../src/components/accelerator/shell/WidgetLibraryDemoChatAssistant.tsx)
- [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx)

### Allowed New Files

- none required

### Banned Files

- chat API route
- unrelated portal editing contexts

### Implementation Checklist

1. Convert the picker from a desktop-feeling centered modal to a mobile-friendly sheet treatment.
2. Keep category scanning fast and thumb-reachable.
3. Let desktop keep a centered dialog treatment where it still fits better.
4. Keep AI helper surfaces secondary in hierarchy and full-width on mobile if rendered in a rail.

### Acceptance Criteria

1. Add-widget flows feel usable on a phone.
2. The picker does not look lost in the center of the viewport on mobile.
3. Secondary helpers remain useful without interrupting the content story.

### Reject If

- the picker still feels like a laptop modal at phone widths
- the helper rail outranks primary founder widgets

### Required Tests

- manual open/close picker verification
- manual widget selection sanity check

## MW-5 Visual QA And Regression Gates

### Goal

Lock the mobile-first bar into a repeatable review process.

### Allowed Existing Files

- this checklist
- optional targeted tests for composition layout if added later

### Allowed New Files

- targeted screenshots or route-level tests if needed

### Banned Files

- unrelated product surfaces

### Implementation Checklist

1. Verify phone, tablet, and laptop widths.
2. Check that reading order stays intentional with sparse and average data.
3. Verify add/remove widget flows after reordering logic changes.
4. Check that desktop bento structure still holds at `lg` and above.
5. Record any remaining issues as explicit follow-up items, not vague future polish.

### Acceptance Criteria

1. Mobile layout reads as a deliberate stack, not a collapsed dashboard.
2. Desktop remains aligned with the BFN bento checklist.
3. Remaining gaps are documented with file-level follow-up targets.

### Reject If

- mobile improvements introduce desktop regressions
- known layout bugs are left undocumented

### Required Tests

- `pnpm exec tsc --noEmit`
- targeted route or component tests when available
- local browser verification on the composition route

### Follow-Up Items

1. [src/components/accelerator/portfolio/BfnEditableDemoComposition.tsx](../src/components/accelerator/portfolio/BfnEditableDemoComposition.tsx): add a deterministic sparse-data fixture or toggle so `MW-5` can validate low-signal widget content without mutating the live demo session by hand.
2. [tests/e2e/widget-library-demo-composition-mobile-first.spec.ts](../tests/e2e/widget-library-demo-composition-mobile-first.spec.ts): promote the opt-in multi-viewport QA gate to screenshot-baseline comparison once approved phone, tablet, and laptop references exist.
3. [src/components/accelerator/shell/BfnPortfolioDesign.tsx](../src/components/accelerator/shell/BfnPortfolioDesign.tsx): add stable test hooks for the mobile stack and desktop bento regions if future layout assertions need less class-coupled selectors.

## Current Recommended Execution Order

1. MW-1 shell hierarchy and control compression
2. MW-2 mobile reading order and rail sequencing
3. MW-3 core widget compaction
4. MW-4 mobile picker and helper surfaces
5. MW-5 QA and regression gates

## Explicit Deferrals

This checklist intentionally does not require:

1. a native iPhone frame emulator inside the web composer
2. a container-query rewrite of every widget
3. a brand-new visual language that abandons the BFN white-surface dossier reference
4. packet-schema changes just to support mobile presentation
5. a full redesign of non-composer accelerator routes

Those can become a follow-on checklist if the first mobile-first pass proves the need.
