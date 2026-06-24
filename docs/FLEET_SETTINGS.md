# Fleet Settings

## Purpose

`Fleet Settings` is the configuration surface for how fleets behave.

It is not a generic workspace page.
It exists to define:

- how records enter intake
- how live rooms enter fleets
- how room defaults are generated
- how portal previews inherit fleet-level defaults
- how automation and review gates work across fleets

The core rule:

**Fleet Settings governs fleet behavior and portal-default behavior.**

---

## What It Controls

### 1. Fleet Identity

Defines the operator-facing owner and brand context for the system.

Examples:

- owner name
- company name
- domain
- brand name
- accent color

This data feeds:

- fleet-level presentation
- room defaults
- portal preview defaults

---

### 2. Intake And Source Routing

Defines how records enter the room system.

Examples:

- intake mode
  - CRM-driven
  - form-driven
  - manual
  - hybrid
- enabled source types
  - CRM
  - email
  - calendar
  - docs

This data governs:

- which records appear in Intake Queue
- which records are expected to stay synced
- which sources are considered valid truth inputs for rooms

---

### 3. Fleet Automation

Defines how the system moves records and rooms without manual intervention.

Examples:

- auto-create clean rooms
- hold for review
- notify owners

This controls:

- whether intake records can become live rooms automatically
- when human review is required
- when owners are notified of state changes

---

### 4. Portal Defaults

Defines the fleet-level defaults used when rooms render client-facing portals.

Examples:

- default portal template
- default headline
- default intro
- brand name
- accent color

This data should influence:

- room draft defaults
- portal preview defaults
- shared presentation language across fleets

It should not replace room-level truth or room-type rules.

---

### 5. Operations Health

Shows whether the fleet system is healthy enough to trust.

Examples:

- degraded integrations
- stale integrations
- pending intake
- failed jobs
- failed webhooks
- unpublished portals

This area is operational visibility, not core settings, but it belongs nearby because operators need to see whether the system behind fleets is stable.

---

## What Fleet Settings Does Not Control

### Not Room Type Governance

Room type rules belong in:

- `/dashboard/room-types`

That includes:

- entry rules
- required before live
- automation specific to a room type
- exceptions specific to a room type

### Not Intake Review

Intake review belongs in:

- `/dashboard/intake`
- `/dashboard/fleet/[type]/triage`

That includes:

- duplicates
- missing required data
- blocked records
- accept / hold / merge / reject

### Not Live Room Operation

Live room operation belongs in:

- `/dashboard/fleet/[type]`
- `/dashboard/rooms/[id]`

That includes:

- fix
- review
- publish
- truth
- documents

---

## Product Position

`Fleet Settings` should sit within the Fleets area, not as a separate major product area.

Reason:

- operators think about fleet behavior in the context of fleet operations
- settings should feel like a control panel, not a different product
- the page should be denser and calmer than a setup wizard

So the preferred relationship is:

```text
Fleets
-> Fleet Settings
-> Room Types
-> Intake Queue
```

---

## IA Rules

### Placement

Fleet Settings should be reachable from:

- `/dashboard/fleets`

It should not dominate global navigation.

### Styling

Fleet Settings should feel:

- compact
- panel-based
- dashboard-aligned
- low-overflow
- operational

It should not feel like:

- onboarding wizard
- builder
- long setup form

### Structure

Preferred sections:

1. Identity
2. Intake and sources
3. Automation
4. Portal defaults
5. Operations health

---

## Relationship To Portal Preview

Fleet Settings matters because fleets are dealing directly with client-facing portal behavior.

So fleet settings should influence:

- default portal structure
- default portal voice
- preview defaults
- whether rooms auto-enter review/publish workflows

But fleet settings must not directly overwrite:

- room-level truth
- room-level draft changes
- published room state

Those belong to the room itself.

---

## Non-Negotiable Rules

- Fleet Settings must be subordinate to Fleets, not a separate top-level product.
- Fleet Settings must be compact and dashboard-aligned.
- Room Types remain a separate governance surface.
- Intake Queue remains a separate operational surface.
- Fleet Settings can define defaults, not room truth.
- Fleet Settings should shape portal preview behavior, not replace room-level publishing.

---

## Current Recommended UX

Within `/dashboard/fleets`, include a `Fleet Settings` section with links to:

- Fleet settings
- Room types
- Intake queue

Then the settings page itself should remain available as the deeper configuration surface, but styled as a dense operational control page rather than a wizard.

---

## Sketch

### Fleets Page Section

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ FLEET SETTINGS                                                              │
│ Configure intake, room rules, and portal defaults without leaving Fleets.   │
└──────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────┬────────────────────────────┬────────────────────┐
│ Fleet Settings            │ Room Types                 │ Intake Queue        │
│ Source routing            │ Entry rules                │ Blocked records     │
│ Automation                │ Required before live       │ Duplicates          │
│ Portal defaults           │ Exceptions                 │ Missing data        │
│ [Open]                    │ [Open]                     │ [Open]              │
└────────────────────────────┴────────────────────────────┴────────────────────┘
```

### Fleet Settings Page

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ FLEET SETTINGS                                              [Save settings] │
│ Configure how fleets ingest records, generate portal defaults, and govern   │
│ room behavior across the room system.                                       │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────┬───────────────────────────────────────┐
│ FLEET OWNER AND BRAND                │ PORTAL DEFAULTS                       │
│ Full name                            │ Template                              │
│ Company                              │ Brand name                            │
│ Domain                               │ Accent color                          │
│ Referral                             │ Headline                              │
│                                      │ Intro                                 │
└──────────────────────────────────────┴───────────────────────────────────────┘

┌──────────────────────────────────────┬───────────────────────────────────────┐
│ INTAKE AND SOURCES                   │ AUTOMATION                            │
│ Intake mode                          │ Auto-create clean rooms               │
│ CRM                                  │ Hold for review                       │
│ Email                                │ Notify owners                         │
│ Calendar                             │                                       │
│ Docs                                 │                                       │
└──────────────────────────────────────┴───────────────────────────────────────┘

┌──────────────────────────────────────┬───────────────────────────────────────┐
│ OPERATIONS HEALTH                    │ PORTAL DEFAULTS PREVIEW               │
│ Degraded sources                     │ Compact preview of default room       │
│ Pending intake                       │ how portal copy and structure render  │
│ Failed jobs                          │ before applying to live rooms         │
│ Unpublished portals                  │                                       │
└──────────────────────────────────────┴───────────────────────────────────────┘
```

### Portal Preview Showcase

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ PORTAL PREVIEW DEFAULTS                                                      │
│ This is how fleet-level defaults will shape draft and live room previews.    │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ HEADER                                                                       │
│ Brand name · Room title                                                      │
│ Headline                                                                     │
│ Intro copy                                                                   │
└──────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────┬─────────────────────────────────────────────────┐
│ LEFT RAIL / ISSUES         │ PORTAL BODY                                     │
│ Operational status         │ Welcome / Summary                               │
│ Publish status             │ Progress / Next step                            │
│ Truth health               │ Documents / Resources                           │
│ Draft changes pending      │ Contact / CTA                                   │
└────────────────────────────┴─────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ PREVIEW MODES                                                                 │
│ [ Draft default ] [ Live default ] [ Client-facing look ]                    │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ DEFAULTS APPLIED                                                              │
│ Template: Executive                                                           │
│ Brand: Artefact                                                               │
│ Accent: #c7aa53                                                               │
│ Sources expected: CRM, Email, Docs                                            │
│ Review rule: Hold for review                                                  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Portal Preview Purpose

```text
- show how fleet defaults affect room previews
- keep the preview calm and client-facing
- expose operational chrome outside the main portal body
- help operators confirm default copy, structure, and tone
- never treat fleet defaults as room truth
```

### Design Direction

```text
- compact panels
- dashboard spacing
- no onboarding stepper
- no oversized preview canvas
- no long wizard flow
- settings should feel like a control surface, not a builder
```
