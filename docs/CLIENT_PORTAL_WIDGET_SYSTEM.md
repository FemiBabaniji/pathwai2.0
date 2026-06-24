# Client Portal Widget System

> Product framing for Artefact's client-facing portal.
>
> Keep the product term as **Client Portal**.
> Use **widgets** as the composition model.
> Treat `rooms` as an internal implementation detail, not the primary user-facing concept.

---

## 1. Product Position

Artefact should not present the client-facing surface as a generic workspace, website builder, or sales room tool.

It should present it as:

> **A client portal that stays current from the work**

The portal exists to help an operator:

1. review incoming work,
2. approve what becomes client-visible,
3. publish a polished client portal without rewriting status manually.

The client portal is not the system of record.
It is the **client-facing projection** of the latest approved engagement understanding.

---

## 2. Core Principle

The portal should feel:

- polished,
- current,
- structured,
- trustworthy,
- light to maintain.

It should not feel:

- like an internal dashboard,
- like a folder tree,
- like a CMS,
- like a broad sales-room product,
- like a deck disguised as a webpage.

The system value is:

> **Nothing typed twice. Review beats rewrite.**

---

## 3. External Model

The user-facing model should be:

**Workspace**
-> **Engagement**
-> **Client Portal**
-> **Sections**
-> **Widgets**
-> **Published view**

Not:

**Engagement**
-> **Rooms**

`Rooms` may continue to exist internally for storage, visibility, and source mapping, but they should not be the conceptual spine of the client-facing product.

---

## 4. What The Client Portal Is

The client portal is a structured page that answers:

1. Where does this engagement stand?
2. What changed recently?
3. What decisions were made?
4. What happens next?
5. What documents or outputs matter now?

That means the portal should behave more like a **living engagement page** than a generic document browser.

---

## 5. Widget Model

The right composition model is **portal widgets**.

Widgets are reusable, configurable client-facing modules that render engagement state in a clean format.

Every portal page should be composed from widgets, not hardcoded room shells.

Each widget should support:

- `type`
- `title`
- `visibility`
- `layout`
- `styleVariant`
- `dataBinding`
- `content`
- `status`
- `reviewState`

Conceptually:

```ts
type ClientPortalWidget = {
  id: string;
  type: string;
  title?: string;
  visible: boolean;
  layout?: {
    width?: "full" | "half" | "third";
    order?: number;
    section?: string;
  };
  styleVariant?: string;
  dataBinding?: {
    source?: string;
    filters?: Record<string, unknown>;
  };
  content?: Record<string, unknown>;
  reviewState?: "draft" | "awaiting_review" | "approved" | "published";
};
```

---

## 6. Portal Widget Taxonomy

### Core engagement widgets

These are the primary widgets for the product.

- **Overview**
  A concise summary of the engagement, current status, and what the portal contains.

- **Progress**
  Current phase, milestone progress, and what is complete vs in flight.

- **Decisions**
  The latest approved decisions with rationale and effective date.

- **Next Steps**
  Upcoming actions, owners, due dates, and current blockers.

- **Updates Feed**
  A chronological stream of client-visible changes.

- **Milestones / Timeline**
  Key checkpoints, completed markers, upcoming dates.

- **Documents**
  Important files, reports, decks, and memos.

- **Deliverables**
  The specific work products relevant to the engagement.

- **Stakeholders**
  The key people involved, roles, and contact paths.

- **Risks / Watchouts**
  Only when appropriate and explicitly intended for client visibility.

### Supporting widgets

- **Metric Summary**
  KPI tiles, performance snapshots, progress counters.

- **Contact Card**
  Primary owner, team, response expectation, escalation path.

- **FAQ / Clarifications**
  Common client questions answered directly in the portal.

- **Embed**
  External content like a memo preview, Loom, Figma, or deck frame.

- **Rich Text**
  Flexible narrative block for contextual framing.

- **Image / Video / Link / PDF**
  Basic content widgets for custom cases.

### Optional advanced widgets

- **Checklist**
  For onboarding or implementation programs.

- **Table**
  For decision logs, action registers, deliverable trackers.

- **CTA**
  For explicit client actions like "Review memo", "Upload file", or "Confirm next step".

- **File Manager**
  Controlled document shelf for portal-visible assets.

---

## 7. Recommended Default Portal Structure

The default client portal should not require manual design work.

The first version should auto-compose a sensible structure like:

### Header

- engagement name
- client name
- last updated timestamp
- current status
- primary owner / contact

### Section 1: Current view

- Overview widget
- Progress widget

### Section 2: What changed

- Updates Feed widget
- Decisions widget

### Section 3: What happens next

- Next Steps widget
- Milestones / Timeline widget

### Section 4: Reference material

- Documents widget
- Deliverables widget

### Footer area

- Contact Card
- optional CTA

This gives a strong default without asking the operator to design a page from scratch.

---

## 8. Portal Templates

The portal should support templates, but the templates must stay tightly aligned to engagement workflows.

Recommended portal templates:

- **Advisory portal**
- **Client delivery portal**
- **Onboarding portal**
- **Board reporting portal**
- **Fundraising / investor update portal**
- **Project delivery portal**

Each template should primarily differ by:

- default widget set,
- order of sections,
- visual emphasis,
- copy defaults,
- recommended outputs.

Templates should not become an open-ended website theme system.

---

## 9. Customization Model

Customization should exist, but it should be constrained and relevant.

The operator should be able to:

- add a widget,
- remove a widget,
- reorder widgets,
- reorder sections,
- hide a widget,
- choose from a small set of display variants,
- rename widget titles,
- bind a widget to a different approved data source,
- preview what is client-visible before publish.

The operator should not need to:

- design a page from a blank canvas,
- hand-code layout,
- rebuild content manually,
- manage arbitrary site structure,
- author bespoke responsive behavior.

This should feel like:

> **Configuring a polished client portal**

not:

> **Building a website**

---

## 10. Review Model

The client portal must remain review-first.

Widget changes should pass through a review flow before they become client-visible.

The reviewer should be able to see:

- what changed,
- which widgets changed,
- why the change happened,
- source references,
- what will become visible in the portal.

Ideal reviewer actions:

- approve widget update,
- edit widget copy,
- hide change,
- publish portal,
- publish later.

The key product promise is:

> The portal stays current without auto-publishing surprises.

---

## 11. Truth-To-Widget Update Model

The system should support **semi-manual widgets**.

That means an operator can:

- write directly into a widget,
- accept AI-proposed widget updates,
- bind a widget to reviewed truth so it stays current,
- override automated content when needed.

This is the right balance.

The portal should not be:

- fully manual, where the operator rewrites everything,
- fully automatic, where AI silently rewrites the client-visible page.

The correct model is:

> **Operator-authored, AI-assisted, review-controlled widgets**

### Core rule

AI ingestion should not directly mutate published widgets.

Instead:

1. evidence is ingested,
2. truth is proposed or updated,
3. widget drafts are suggested or refreshed,
4. the operator can accept, edit, or ignore those widget updates,
5. approved widget drafts are published.

### Widget editing modes

Each widget should support a `mode`:

- **Manual**
  The widget is fully operator-authored.
  AI can suggest content, but nothing updates automatically.

- **Bound**
  The widget is connected to reviewed truth and refreshes its draft state when source truth changes.

- **Hybrid**
  The widget is truth-connected, but the operator can manually edit title, framing, ordering, and emphasis while still receiving AI refresh suggestions.

Recommended default:

- most widgets should start as **Hybrid**

Conceptually:

```ts
type WidgetMode = "manual" | "bound" | "hybrid";

type WidgetBinding = {
  mode: WidgetMode;
  sourceType?: "decision" | "next_step" | "milestone" | "document" | "update" | "summary";
  sourceQuery?: Record<string, unknown>;
  lastSyncedAt?: string | null;
  hasPendingAIUpdate?: boolean;
};
```

### What AI should be allowed to update

AI should be allowed to propose updates for:

- decision summaries,
- next-step lists,
- milestone status,
- update feed entries,
- progress summaries,
- document descriptions,
- overview drafts.

AI should not freely change:

- widget layout,
- page structure,
- widget visibility,
- portal navigation,
- final published content without review.

### Operator controls

For every widget, the operator should be able to:

- edit content directly,
- switch between manual, hybrid, and bound,
- see what changed from AI,
- accept all,
- accept partial changes,
- reject changes,
- lock a widget from automatic refresh,
- reset to truth-derived draft.

### Practical examples

#### Example 1: Decisions widget

- AI detects a newly approved decision from meeting evidence.
- The decision enters reviewed truth.
- The `Decisions` widget gets a draft update.
- Operator reviews it.
- Operator either:
  - accepts as-is,
  - rewrites the language,
  - hides it from the portal.

#### Example 2: Overview widget

- AI proposes a refreshed summary after several truth changes.
- Operator keeps the overall framing but edits tone and headline.
- Widget remains in `hybrid` mode.

#### Example 3: Documents widget

- A new approved memo is generated.
- The widget auto-adds it to draft state.
- Operator reorders the document list and updates one label manually.

### Draft and published widget state

Each widget should conceptually have:

- **draft state**
  The latest working version, including AI suggestions and operator edits.

- **published state**
  The last client-visible version.

This allows the portal to remain current in preview while still being stable in production.

Conceptually:

```ts
type ClientPortalWidgetState = {
  widgetId: string;
  draftPayload: Record<string, unknown>;
  publishedPayload: Record<string, unknown> | null;
  mode: "manual" | "bound" | "hybrid";
  dirty: boolean;
  hasPendingSuggestions: boolean;
  lastPublishedAt?: string | null;
};
```

### Product principle

The key principle is:

> **AI helps maintain the widget. The operator owns what the client sees.**

---

## 12. Preview Model

Preview should render the **actual client portal**, not a separate mock shell.

There should be two states:

- **Operator preview**
  The real portal rendered inside preview chrome, with extra controls.

- **Published portal**
  The exact same portal renderer without operator controls.

That means:

- preview and live should share the same widget renderer,
- the preview should show real widget layout and styling,
- operator controls should wrap the portal, not replace it.

The preview chrome can include:

- portal URL,
- draft/published badge,
- open full portal action,
- publish actions,
- last updated status.

---

## 13. Visual Direction

The client portal should look like a premium shared space.

It should feel:

- clean,
- warm,
- credible,
- editorial,
- lightweight,
- intentionally client-facing.

It should not feel:

- like an admin console,
- like a Notion clone,
- like a CRM,
- like a file browser,
- like a template marketplace.

Strong visual signals:

- page-level hierarchy,
- restrained chrome,
- clear sections,
- rich cards for decisions/documents,
- compact status and timestamps,
- calm typography,
- obvious "current state" framing.

---

## 14. Internal Mapping To Current Architecture

The current codebase is already close in one important way:

- the portal is driven by engagement data,
- the engagement model already supports visibility and ordered content,
- blocks are already typed,
- the live portal renderer already exists.

That means the migration path should be:

### Keep internally

- `engagement`
- `engagement.rooms`
- `engagement.blocks`
- room visibility and ordering
- typed block renderers

### Add externally

- `clientPortal`
- `portalSections`
- `portalWidgets`
- widget-to-data bindings
- widget presentation config

### Mapping strategy

- a widget can map to:
  - one room,
  - multiple rooms,
  - a filtered set of blocks,
  - a derived output,
  - a generated summary.

Example:

- `Decisions widget`
  can aggregate decision blocks from meeting-related internal structures

- `Next Steps widget`
  can derive from action-oriented blocks and reviewer-approved updates

- `Documents widget`
  can surface only client-visible files and memo outputs

This allows the product to remain portal-first without throwing away the current internals.

---

## 15. Naming Guidance

### Use in UI

- Client Portal
- Portal Preview
- Portal Widgets
- Customize Portal
- Publish Portal
- Portal Template

### Avoid in UI

- Rooms
- Room visibility
- Data room
- Sales room
- Workspace blocks

### Internal-only

- room
- block
- visibility
- render intent

---

## 16. MVP Recommendation

For the first strong version of the client portal system:

### Portal builder / customization

- widget palette with product-relevant widgets
- default portal template per engagement type
- reorder / hide / add widget
- real portal preview

### Widget set

- Overview
- Progress
- Decisions
- Next Steps
- Updates Feed
- Documents
- Timeline
- Contact Card

### Review flow

- widget-level change highlights
- approve before publish
- source-backed reasoning

### Publish flow

- publish client portal
- publish later
- show last published timestamp

This is enough for a meaningful v1 without drifting into website-builder complexity.

---

## 17. Product Statement

Artefact should be described as:

> **A client portal system that turns live engagement work into a current, reviewable, client-facing portal.**

The portal should be:

- modular through widgets,
- generated from real work,
- reviewed before publish,
- customized without becoming a generic site builder.

That is the right framing for the product.
