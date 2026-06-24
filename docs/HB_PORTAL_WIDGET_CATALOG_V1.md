# HB Portal — Widget Catalog (v1)

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-20

Companion references:

- [HB_PORTAL_TEMPLATE_SPECS_V1.md](./HB_PORTAL_TEMPLATE_SPECS_V1.md)
- [HB_PERSONAL_MCP_STATE_SYSTEM.md](./HB_PERSONAL_MCP_STATE_SYSTEM.md)

The complete set of widgets used to compose portals for owner, corporate, and investor clients across the five deal stages.

Every widget follows the same contract:

```text
id                     stable identifier, referenced by templates
name                   human-readable label
purpose                one sentence on what it does
customer_types         which customer types can use it
valid_stages           which stages it appears in
required_pack_fields   pack fields it must have to render
optional_pack_fields   pack fields it uses if present
config_options         variants that can be set per template
render_note            what the output looks like
```

Widgets are grouped into four families: `Structural`, `Analytical`, `Narrative`, `Actionable`.

## Structural Widgets

The skeleton. Appear on nearly every portal regardless of type or stage.

### W01 · `portal_header`

```text
name:              Portal header
purpose:           Dual-logo handshake + tenant/client identity + shared avatars
customer_types:    [owner, corporate, investor]
valid_stages:      [intake, discovery, kickoff, proposal, close]
required_pack_fields:
  client.name
  client.type
  meta.tenant_id
optional_pack_fields:
  domain.account.logo_initials
  domain.investor.logo_initials
  meta.owner_of_record
config_options:
  show_avatars: boolean (default true)
  show_tab_nav: boolean (default true)
render_note:
  Two logo squares with ↔ between them. Tenant brand on the left, client brand
  or initials on the right. Shared workspace label in the center. Assignee
  avatars stacked top-right. Tab navigation bar below if enabled.
```

### W02 · `tab_navigation`

```text
name:              Tab navigation
purpose:           Section-level navigation within the portal
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  client.type
  stage
optional_pack_fields:
  none
config_options:
  tabs: array of tab IDs (each type has a default set)
  active_tab: string (defaults to Overview)
render_note:
  Horizontal tab strip with subtle bottom border. Active tab has a 2px underline.
  Inactive tabs are muted. Scrolls horizontally on narrow viewports. Uses tenant
  accent color for the active underline.
```

### W03 · `hero`

```text
name:              Hero
purpose:           First-impression moment — the dual-logo handshake and portal title
customer_types:    [owner, corporate, investor]
valid_stages:      [intake, discovery, kickoff, proposal, close]
required_pack_fields:
  client.name
  meta.tenant_id
optional_pack_fields:
  overrides.custom_copy.hero_subtitle
  domain.property.address_line_1
  domain.account.company
  domain.investor.firm
config_options:
  background: enum (warm | cool | neutral, default warm)
  size: enum (full | compact, default full)
render_note:
  Large centered logo handshake. Title reads "{tenant_name} ↔ {client_name}".
  Subtitle pulls from overrides first, then falls back to a type-specific default.
  Soft gradient background using tenant brand color.
```

### W04 · `overview_card`

```text
name:              Overview card (split)
purpose:           Two-column card — key facts on the left, next steps on the right
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  client.type
  next_steps
  domain.*
optional_pack_fields:
  none
config_options:
  left_title: string (defaults by type: "Your property" | "Stay overview" | "Opportunity")
  right_title: string (default "Next steps")
render_note:
  Single card with 1fr/1.4fr split. Left column has warm tint background, shows
  3-4 key facts. Right column is white, shows next-steps tracker with progress
  bar in header.
```

### W05 · `next_steps_tracker`

```text
name:              Next steps tracker
purpose:           Progress list showing the client's journey through stages
customer_types:    [owner, corporate, investor]
valid_stages:      [intake, discovery, kickoff, proposal, close]
required_pack_fields:
  next_steps
optional_pack_fields:
  none
config_options:
  variant: enum (card | inline, default inline)
  show_timestamps: boolean (default true)
  show_progress_bar: boolean (default true)
render_note:
  Vertical list of steps. Complete: filled circle with checkmark, strikethrough
  label, muted color, timestamp right-aligned. Active: outline circle, bold
  label, status badge right-aligned. Pending: thin outline circle, muted label,
  "Pending" right-aligned. Progress bar in header shows N/M count.
```

### W06 · `resources_list`

```text
name:              Resources list
purpose:           Downloadable documents the client can access
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  resources
optional_pack_fields:
  domain.investor.nda.status
  calls.past
  agreement.status
config_options:
  title: string (default "Resources")
  max_items: number (default 5, shows "View all" if more)
render_note:
  Card with title and vertical list of resource rows. Each row: filename bullet
  icon, title + one-line description, format + page count right-aligned. Gated
  resources are filtered out client-side before render.
```

### W07 · `portal_footer`

```text
name:              Portal footer
purpose:           Private workspace label and last-updated timestamp
customer_types:    [owner, corporate, investor]
valid_stages:      [intake, discovery, kickoff, proposal, close]
required_pack_fields:
  client.name
  meta.updated_at
optional_pack_fields:
  domain.property.address_line_1
  domain.account.company
  domain.investor.firm
config_options:
  show_url_expiry: boolean (default false)
render_note:
  Thin horizontal strip with muted background. Left: "Private workspace ·
  {client.name} · {context}". Right: "Last updated {meta.updated_at, formatted}".
  Bottom of every portal.
```

## Analytical Widgets

Show the math. Each customer type has one primary analytical widget, plus supporting detail widgets.

### W08 · `revenue_projection` (owner)

```text
name:              Revenue projection table
purpose:           Self-managed vs HB-managed revenue math with fee breakdown
customer_types:    [owner]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  domain.analysis.self_managed
  domain.analysis.hb_projected
  domain.analysis.fee
  domain.analysis.net_uplift
optional_pack_fields:
  domain.analysis.confidence
  domain.analysis.generated_at
config_options:
  show_fee_row: boolean (default true)
  show_confidence_badge: boolean (default true)
  variant: enum (full | compact, default full)
render_note:
  Table card with rows for self-managed, HB-projected, fee, and net uplift.
  Confidence badge top-right if enabled. Footnote with comp count and methodology.
```

### W09 · `pricing_table` (corporate)

```text
name:              Corporate pricing table
purpose:           Per-unit pricing breakdown with total
customer_types:    [corporate]
valid_stages:      [proposal, close]
required_pack_fields:
  domain.units
  domain.pricing_summary
optional_pack_fields:
  none
config_options:
  show_line_item_addresses: boolean (default true)
  show_includes_line: boolean (default true)
render_note:
  Table card with 5-column rows: unit, nights, nightly rate, billing, total.
  Total footer in serif display type. Below total: "All-in. {includes}. Net 30."
```

### W10 · `portfolio_summary` (investor)

```text
name:              Portfolio summary
purpose:           High-level portfolio metrics — units, cities, occupancy, gross
customer_types:    [investor]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  domain.portfolio
required_pack_fields_conditional:
  domain.investor.nda.status == "signed"
optional_pack_fields:
  domain.city_breakdown
config_options:
  show_city_breakdown: boolean (default true)
  currency_display: enum (USD | CAD | local, default USD)
render_note:
  Grid of 4 metric cards above a city-breakdown table. Gated hard by NDA status.
```

### W11 · `metric_card_grid`

```text
name:              Metric card grid
purpose:           3-4 key numbers displayed as surface cards
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  none (config drives what it displays)
optional_pack_fields:
  domain.*
config_options:
  metrics: array of { label, source_path, format, sublabel }
  columns: enum (3 | 4, default 3)
render_note:
  Grid of muted surface cards. Each card: small muted label, large serif number,
  smaller tertiary sublabel.
```

### W12 · `delta_comparison`

```text
name:              Delta comparison
purpose:           Before/after side-by-side with annual uplift footer
customer_types:    [owner]
valid_stages:      [discovery, kickoff, proposal, close]
required_pack_fields:
  domain.analysis.self_managed.monthly_revenue
  domain.analysis.hb_projected.monthly_revenue
  domain.analysis.net_uplift.annual
optional_pack_fields:
  none
config_options:
  primary_framing: enum (dollar | percentage, default dollar)
render_note:
  Card with warm tint. Left column shows self-managed. Right column shows HB.
  Footer shows estimated annual uplift in serif display.
```

## Narrative Widgets

Selling copy, social proof, differentiation. Used heavily in discovery and kickoff stages.

### W13 · `differentiators_list`

```text
name:              Differentiators list
purpose:           Three-to-five numbered reasons to choose this operator
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal]
required_pack_fields:
  domain.differentiators
optional_pack_fields:
  none
config_options:
  title: string (default "What {tenant} does differently")
  max_items: number (default 3)
render_note:
  Card with title. Numbered vertical list. Each item: zero-padded number, bold
  title, one-line description in body text.
```

### W14 · `comparable_items` (owner)

```text
name:              Comparable items
purpose:           Three similar units with their HB-managed revenue as social proof
customer_types:    [owner]
valid_stages:      [discovery, kickoff, proposal]
required_pack_fields:
  domain.comps
optional_pack_fields:
  none
config_options:
  max_items: number (default 3)
  show_photos: boolean (default true)
render_note:
  Card with "Comparable units" title. Vertical list of rows. Each row: small
  photo thumbnail or placeholder, unit name, distance descriptor, monthly
  revenue figure.
```

### W15 · `case_study_card`

```text
name:              Case study card
purpose:           Highlight one specific past client outcome
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal]
required_pack_fields:
  configured per template — typically points to a resource or a separate case_study block
optional_pack_fields:
  none
config_options:
  case_study_id: string
  variant: enum (inline | card, default card)
render_note:
  Card showing client name, one-sentence context, one headline outcome, and a
  "Read the full case study" link. Use one per portal maximum.
```

### W16 · `trust_strip`

```text
name:              Trust strip
purpose:           Three-figure horizontal bar for portfolio stats and social proof
customer_types:    [owner, corporate]
valid_stages:      [discovery, kickoff]
required_pack_fields:
  pulls from tenant config, not client pack
optional_pack_fields:
  none
config_options:
  metrics: array of { value, label } (default pulls from tenant portfolio stats)
render_note:
  Horizontal strip with muted background. Three equally-sized cells separated by
  thin vertical dividers. Each cell: serif display number, small label below.
```

### W17 · `personal_note`

```text
name:              Personal note
purpose:           A short written note from the host to the client
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff, proposal]
required_pack_fields:
  overrides.from_santiago
optional_pack_fields:
  none
config_options:
  author_label: string (default "A note from {host_first_name}")
  show_avatar: boolean (default true)
render_note:
  Left-rule card with small avatar and author name at top, body text in
  editorial serif italic, 2-4 sentences max. Renders only if overrides content
  exists.
```

## Actionable Widgets

The moment of commitment. Each is tied to a specific stage transition.

### W18 · `call_booking`

```text
name:              Call booking
purpose:           Three-day slot selector with confirm CTA
customer_types:    [owner, corporate, investor]
valid_stages:      [discovery, kickoff]
required_pack_fields:
  calls
optional_pack_fields:
  meta.tenant_id
config_options:
  title: string (default "Book a call with {host_first_name}")
  description: string (default "30 minutes. No commitment.")
  slot_source: enum (cal_com | calendly | custom_api, default cal_com)
render_note:
  Card with title and one-line description. Three day-option cards in a row.
  Selected state has filled background. Below: primary CTA button with time +
  date. Triggers stage transition discovery → kickoff on confirm.
```

### W19 · `walkthrough_booking` (corporate)

```text
name:              Walkthrough booking
purpose:           Schedule an in-person or video site visit before MSA sign
customer_types:    [corporate]
valid_stages:      [kickoff, proposal]
required_pack_fields:
  domain.walkthrough
optional_pack_fields:
  none
config_options:
  title: string (default "Book a walkthrough")
  description: string (default "30 min with the HB booking ops team to finalize assignments.")
render_note:
  Same structural card as call_booking but with booking ops copy. Used in
  corporate flow after initial call, before MSA.
```

### W20 · `agreement_preview`

```text
name:              Agreement preview
purpose:           Show the drafted agreement with inline sign CTA
customer_types:    [owner, corporate]
valid_stages:      [proposal, close]
required_pack_fields:
  agreement.status
  agreement.url
optional_pack_fields:
  agreement.drafted_at
  agreement.version
config_options:
  show_preview_embed: boolean (default false)
render_note:
  Card with agreement title. Drafted: "Ready for your review" + CTA. In review:
  review state with timestamp. Signed: muted success state with signed_at. Link
  out to signing platform by default.
```

### W21 · `nda_gate` (investor)

```text
name:              NDA gate
purpose:           Locked-portal state until NDA is signed
customer_types:    [investor]
valid_stages:      [intake, discovery]
required_pack_fields:
  domain.investor.nda.status
optional_pack_fields:
  domain.investor.firm
config_options:
  teaser_copy: string (default shows tenant portfolio tagline, no numbers)
render_note:
  Full-portal replacement. When NDA is not signed, the portal is replaced with
  this widget. Shows tenant logo, client firm name, teaser copy, and an NDA sign
  CTA. After NDA signs, the full portal loads on next visit.
```

### W22 · `payment_confirmation`

```text
name:              Payment confirmation
purpose:           First payment setup after agreement signs
customer_types:    [owner, corporate]
valid_stages:      [close]
required_pack_fields:
  agreement.status == "signed"
  tenant-configured payment processor URL
optional_pack_fields:
  none
config_options:
  amount_display: enum (show | masked, default show)
  method: enum (stripe | direct_debit | invoice, default stripe)
render_note:
  Card with "Set up payment" title and first-payment amount. Primary CTA opens
  the configured payment flow. Once payment is confirmed, this widget is
  archived and success state moves into next_steps_tracker.
```

## Widget Count Summary

```text
Structural:   7 widgets   (W01–W07)
Analytical:   5 widgets   (W08–W12)
Narrative:    5 widgets   (W13–W17)
Actionable:   5 widgets   (W18–W22)

Total:        22 widgets
```

Of these:

- `12 widgets` are universal across customer types.
- `10 widgets` are type-specific.
- Every stage of every customer type has at least `4 widgets` available.

## What The Catalog Does

- Gives templates a fixed vocabulary. A template can only reference widgets from this list.
- Gives the pack schema its shape. Every `required_pack_field` across all widgets becomes a field the schema must support.
- Gives operators a bounded menu. When they customize a portal, they choose from these 22 widgets.
- Keeps the portal coherent. Every section of every portal shares a visual grammar because every section is one of 22 known things.

## What The Catalog Does Not Do

- Define the visual details of each widget. The catalog is the contract; the component is the implementation.
- Define widget-to-widget interactions. Coordination happens in the server-side stage machine.
- Support dynamic widget creation. New widget types require engineering.
- Handle layout positioning. Widgets stack vertically. Some can pair horizontally in templates. No 2D drag-and-drop.

## Deferred Widgets

Reserved for later, not built now:

- `testimonials`
- `faq_inline`
- `video_embed`
- `live_availability`
- `referral_widget`
- `portfolio_performance_chart`

Each of these is a known future addition, not a surprise. Adding them later is cheap because the catalog structure is already in place.

## The Next Deliverable This Unlocks

With the widget catalog in hand, the next document is the template specifications: for each of the 15 `customer_type × stage` combinations, which widgets appear and in what order.

Example:

```text
owner_discovery:
  - portal_header
  - tab_navigation
  - hero (variant: full)
  - overview_card (with next_steps_tracker inside)
  - revenue_projection (variant: full)
  - differentiators_list
  - [pair: comparable_items + call_booking]
  - resources_list
  - trust_strip
  - portal_footer
```

Each template becomes a short recipe. Complexity sits in widgets, not templates.
