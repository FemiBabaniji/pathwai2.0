# HB Personalized Property Analysis — Template

**Doc ID:** 1.4 (highest-priority Phase 1 deliverable)
**Use:** Replaces the current emailed AI-PDF after Free Market Analysis form submission. Renders inside the owner workspace; PDF export available.
**Voice:** Editorial, declarative, quiet-luxury. Match HB's existing site tone — *"Not a stay. A chapter."*
**Format:** Section-by-section copy below. `{{dynamic fields}}` populate from intake form + market data + Hostaway/PriceLabs/AirDNA pulls.

---

## 0. Cover page

**Visual:** Full-bleed property photo at top (auto-pulled from address via Google Places API or owner upload), `#16292B` overlay at 60% opacity, white serif typography (Playfair Display).

**Copy:**

> ### Your Property, Rebuilt as an Asset
> A market analysis prepared for **{{owner_first_name}} {{owner_last_name}}**
> {{property_address}} · {{city}}
>
> Prepared by The Hospitality Brand
> {{date_generated}}

Below the fold (above the page break):

> *"Your property should perform like an asset, not just a lease."*
>
> The next eighteen pages tell you what that means in numbers — what your unit could earn, what it currently isn't earning, and what the gap looks like over three years.
>
> Read it once. Then we'll talk.

---

## 1. The opening line (the hook)

**Visual:** Single number, large (96pt Playfair), centered, `#16292B`. Subhead in DM Sans below.

> # **{{currency_symbol}}{{projected_annual_revenue}}**
> *Projected annual gross revenue, year one, with HB management.*

**Below the number:**

> Your unit's current trajectory: **{{currency_symbol}}{{traditional_rental_annual}}** as a long-term lease.
>
> The gap: **{{currency_symbol}}{{revenue_uplift}}** — {{revenue_uplift_pct}}% more, in the same year, in the same property.
>
> Here's how we get there.

---

## 2. What we know about your property

**Visual:** Two-column layout. Left: property photo + map. Right: a clean specs panel.

**Copy:**

> ## The Unit
>
> {{bedrooms}}BR · {{bathrooms}}BA · {{square_feet}} sq ft · sleeps {{max_guests}}
> {{building_name}} · {{neighborhood}}, {{city}}
>
> **Building amenities recognized in the market:**
> {{building_amenities_list}}
>
> **Distinguishing features (from your submission):**
> {{owner_described_features}}

**Then a short editorial paragraph (auto-composed from the city + neighborhood):**

For Toronto units:
> {{neighborhood}} sits inside the band of Toronto where premium-stay demand compounds — corporate travelers, executive relocations, and the consistent international flow into the financial core. Your building is on the right side of that line.

For Miami units:
> {{neighborhood}} is part of the corridor where Latin America, the Caribbean, and the American corporate world converge. Properties here aren't competing with vacation rentals — they're competing with hotels, and they win on space, privacy, and a kitchen.

For Bogotá / Medellín units:
> {{neighborhood}} is where the international professional class lands first — coworking, restaurants, walkability, and a security layer that out-of-country guests look for. Demand here doesn't depend on tourism cycles.

(Pre-write 2–3 paragraph variants per neighborhood. Auto-select.)

---

## 3. The market read (data-driven, not opinion)

**Visual:** A metrics row — four boxes side by side. Each box: number on top (large), label below.

> ## Your Market, Right Now

| {{neighborhood}} ADR | Occupancy benchmark | Comparable units within 2km | Demand seasonality |
|---|---|---|---|
| **{{currency_symbol}}{{neighborhood_adr}}/night** | **{{occupancy_benchmark}}%** | **{{comp_count}}** | **{{seasonality_descriptor}}** |
| Average daily rate for premium-tier short-stay units | Top-quartile operators in your neighborhood | Premium-tier short-stay units we benchmarked | {{seasonality_explanation}} |

**Below the row:**

> Pulled from PriceLabs and AirDNA on {{date_generated}}. We benchmark against the top-quartile operators only — not the long tail. Your competition for premium guests is a small, sophisticated set.

---

## 4. The revenue projection (the conversion moment)

**Visual:** A 3-column table — Conservative / Expected / Ambitious. Each column shows month-by-month revenue.

> ## Your Revenue, Modeled Three Ways
>
> Three scenarios. All three assume HB management. The difference is occupancy, not pricing.

| Month | Conservative ({{conservative_occ}}% occ) | Expected ({{expected_occ}}% occ) | Ambitious ({{ambitious_occ}}% occ) |
|---|---|---|---|
| Jan | {{currency_symbol}}{{jan_low}} | {{currency_symbol}}{{jan_mid}} | {{currency_symbol}}{{jan_high}} |
| Feb | … | … | … |
| … | | | |
| Dec | {{currency_symbol}}{{dec_low}} | {{currency_symbol}}{{dec_mid}} | {{currency_symbol}}{{dec_high}} |
| **Annual gross** | **{{currency_symbol}}{{annual_low}}** | **{{currency_symbol}}{{annual_mid}}** | **{{currency_symbol}}{{annual_high}}** |
| Net to owner ({{commission_rate}}% management) | **{{currency_symbol}}{{net_low}}** | **{{currency_symbol}}{{net_mid}}** | **{{currency_symbol}}{{net_high}}** |

**Below the table:**

> Most of our Toronto owners hit the Expected column inside their first six months. A few hit Ambitious — the ones with the right unit, the right pricing discipline, and the right service tier.
>
> The Conservative column is what we underwrite our HB Investment model against. If we're confident in Conservative, we're confident in the deal.

**(World Cup callout box — only renders for Toronto/Miami units, only if `today < 2026-06-11`):**

> ### A note on June–August 2026
>
> We model {{wc_uplift_pct}}% rate uplift in your unit during the FIFA World Cup window. {{wc_extra_revenue}} of additional gross revenue is conservatively achievable if your unit launches before June 1.
>
> Every week of delay shrinks that number.

---

## 5. The comparison (long-term lease vs HB-managed)

**Visual:** Two-column comparison. Left: traditional lease. Right: HB-managed. Numbers stacked.

> ## What You're Choosing Between

|  | Traditional Long-Term Lease | HB-Managed |
|---|---|---|
| **Annual gross** | {{currency_symbol}}{{traditional_rental_annual}} | {{currency_symbol}}{{hb_expected_annual}} |
| **Net to you (after fees)** | {{currency_symbol}}{{traditional_net}} | {{currency_symbol}}{{hb_net}} |
| **Tenant control** | Year-long commitment | You choose your minimum stay |
| **Maintenance** | Wear without recourse | Inspected and refreshed every turnover |
| **Furnishing investment** | None | Covered under HB Investment |
| **Time required from you** | Periodic | None — monthly report only |
| **Liquidity** | 12-month lock | Re-rentable on 30 days notice |

**Closer:**

> The traditional path is simpler. It's also smaller. Three years of HB-managed revenue compounds into asset appreciation a long-term lease can't produce — premium operators sell for 10–20% more than equivalent untouched units in the same building.

---

## 6. What HB would do with your property

**Visual:** A vertical timeline — 5 stages, each with a small icon and a paragraph.

> ## The 30-Day Activation
>
> From signed agreement to first booking, in four weeks.

**Stage 1 — Days 1–5: Compliance and design**
> We confirm short-stay eligibility against your building's by-laws and the city's regulations. In parallel, our design team surveys the unit and delivers a furnishing plan. Under HB Investment, we cover the cost.

**Stage 2 — Days 6–12: The transformation**
> Photography-grade furnishing installed. Smart lock fitted. Climate, lighting, and entertainment systems integrated. Premium linens, kitchen equipment, and amenity layer set up.

**Stage 3 — Days 13–18: Photography and listing**
> Professional shoot. Listing copy written in HB's voice. Distributed across our channels: direct booking, Airbnb, Booking.com, VRBO, and our corporate procurement network.

**Stage 4 — Days 19–25: Pricing activation**
> PriceLabs algorithms calibrated to your unit. Initial rate strategy set conservatively, then adjusted weekly based on booking velocity.

**Stage 5 — Days 26–30: First booking, first guest**
> Most units in your neighborhood book their first night in the third week. Yours will too.

---

## 7. Service tiers — pick where you want to live in our model

**Visual:** Three columns, side by side. Each with a name, a short pitch, what's included, and the commission rate.

> ## How We Manage Your Property
>
> Three tiers. Same operational backbone. Different service ceilings.

### HB Essential
*Premium operations, hands-off ownership.*
- Listing management across all channels
- Dynamic pricing via PriceLabs
- Guest communication and screening
- Cleaning and turnover (operated through our SERV network)
- Maintenance dispatch
- Monthly performance report
- **Commission: {{essential_commission}}%**

### HB Perform
*Premium operations, plus active revenue optimization.*
- Everything in Essential
- Dedicated revenue manager assigned to your unit
- Quarterly strategic reviews
- Concierge-level guest experience layer
- Wellness and workspace upgrades available
- Weekly performance report
- **Commission: {{perform_commission}}%**

### HB Signature
*Full-service executive operations.*
- Everything in Perform
- Personal portfolio coordinator
- White-glove guest services (airport transfers, curated local experiences, restaurant access)
- Direct relationship with our corporate clients (priority booking)
- Co-investment opportunities in HB-owned units
- Real-time dashboard and direct line to operations leadership
- **Commission: {{signature_commission}}%**

**Below:**

> Most owners start in Essential. The unit performs. Then they upgrade to Perform when they realize the difference between operations and operations-plus-revenue-management is real money.
>
> We'll recommend a starting tier on our call.

---

## 8. The HB Investment model

**Visual:** A clean info box, deep teal background, white type. Larger spacing than the rest of the doc.

> ## HB Investment — When You Don't Want to Front the Furnishing Cost
>
> You own the property. We invest the design, furnishing, and setup capital.
> You keep the asset. We share in the upside.
>
> **What this means in practice:**
> - You sign the management agreement. No upfront capital required from you.
> - We invest **{{currency_symbol}}{{hb_investment_estimate}}** in design, furnishing, smart-home, photography, and launch.
> - Revenue split adjusts to reflect that investment for the first {{investment_recoupment_period}} months.
> - After the recoupment period, the relationship reverts to standard tier commission rates.
> - You own everything — the furniture stays with the unit.
>
> Most first-time short-stay owners take HB Investment. It removes the only barrier between a working asset and a launched one.

---

## 9. The risk frame (short, important)

> ## What Could Go Wrong, And How We Handle It

**Regulation changes**
> Toronto, Miami, Bogotá, and Medellín all have evolving short-stay regulations. We track them daily. If your building or city restricts short-stays, we transition the unit to mid-term corporate housing under the same management agreement. The revenue floor stays intact.

**Soft seasons**
> Every market has them. Our pricing engine compresses ADR in soft months to maintain occupancy. The Conservative column in the projection above already accounts for this.

**Maintenance and damage**
> Every guest is screened, every stay is insured, and every turnover includes a documented inspection. Damage costs flow through the guest, not you.

**Underperformance**
> If your unit doesn't hit Conservative in the first six months, we restructure. We've never had to refund — but it's in the agreement.

---

## 10. What happens next (the call to action)

**Visual:** Centered, generous whitespace. A held call slot displayed inline.

> ## Your Strategy Call Is Held
>
> We've held a 30-minute slot for **{{call_holder_day}} {{call_holder_date}} at {{call_holder_time}} {{call_holder_tz}}** to walk through this analysis with you, answer questions, and decide whether HB management makes sense for your unit.
>
> [→ Confirm this slot]
> [→ Pick a different time]
>
> On the call, we'll cover:
> 1. Anything in this analysis you want challenged or refined
> 2. Which service tier fits your unit
> 3. Whether HB Investment makes sense for you
> 4. Timeline to launch
>
> If we're a fit, you'll have a proposal in your workspace within 24 hours of the call. If we're not, you'll have a data-rich market analysis to keep regardless. No follow-up required.

---

## 11. Closing page

**Visual:** Quiet, editorial. Photo of one of HB's hero units (Quadros Miami / Vitra Art Bogotá / California Condos). Title overlay.

> ### *"You participate."*
>
> Our portfolio isn't generic furnished apartments. Each unit is designed around the principle of performance living — for guests who refuse to compromise on how they live while doing their work, and for owners who want the same standard applied to their asset.
>
> We'd like yours in the network.
>
> — The Hospitality Brand
> Toronto · Miami · Medellín · Bogotá

---

# Dynamic fields reference

Fields the workspace populates automatically on render:

### From intake form (owner-submitted)
- `{{owner_first_name}}`, `{{owner_last_name}}`
- `{{property_address}}`, `{{city}}`, `{{neighborhood}}`, `{{building_name}}`
- `{{bedrooms}}`, `{{bathrooms}}`, `{{square_feet}}`, `{{max_guests}}`
- `{{owner_described_features}}`

### From market data pull (PriceLabs + AirDNA + Google Places)
- `{{neighborhood_adr}}`, `{{occupancy_benchmark}}`, `{{comp_count}}`, `{{seasonality_descriptor}}`, `{{seasonality_explanation}}`
- `{{building_amenities_list}}`
- Property photo

### From HB pricing model
- `{{conservative_occ}}`, `{{expected_occ}}`, `{{ambitious_occ}}` — typically 50%, 65%, 75%
- `{{jan_low}}` … `{{dec_high}}` — monthly modeled revenue per scenario
- `{{annual_low}}`, `{{annual_mid}}`, `{{annual_high}}`
- `{{net_low}}`, `{{net_mid}}`, `{{net_high}}` — applies tier commission
- `{{commission_rate}}` — defaults to Essential rate; tier-flexible
- `{{traditional_rental_annual}}`, `{{traditional_net}}` — pulled from MLS lease comps
- `{{hb_expected_annual}}`, `{{hb_net}}`
- `{{revenue_uplift}}`, `{{revenue_uplift_pct}}`

### Conditional renders
- World Cup callout box: only if `{{city}} ∈ {Toronto, Miami}` and `today < 2026-06-11`
- City-specific paragraph in §2: auto-selected by `{{city}}` and `{{neighborhood}}`
- Currency symbol: `CAD` for Toronto, `USD` for Miami, `COP` for Colombia

### Tier commissions (Santiago confirms his actual rates; placeholders below)
- `{{essential_commission}}` — placeholder 20%
- `{{perform_commission}}` — placeholder 25%
- `{{signature_commission}}` — placeholder 30%

### HB Investment fields (Santiago confirms)
- `{{hb_investment_estimate}}` — typical $25K–$60K depending on unit size
- `{{investment_recoupment_period}}` — typical 18–24 months

### Call slot (held automatically by Calendly integration)
- `{{call_holder_day}}`, `{{call_holder_date}}`, `{{call_holder_time}}`, `{{call_holder_tz}}`

---

# Visual / layout direction

- **Format:** 12 sections, 18–22 pages when rendered as PDF. Lighter when viewed inside the workspace (collapsible sections, sticky CTA).
- **Typography:** Playfair Display for headlines and the hero number; DM Sans for body and tables; Lexend Deca for UI labels.
- **Palette:** `#16292B` deep teal as primary, `#F4F1EC` warm off-white for backgrounds, `#9C8B6E` muted bronze for accents (use sparingly — most of the doc is teal-on-white).
- **Photography:** Lead photo of the property up top (auto-fetched). Hero photos of HB-portfolio units in §11. No stock photography anywhere — if a real photo isn't available, use whitespace.
- **Tables:** Generous row height (44px+), thin `#16292B` rules at 30% opacity. Numbers right-aligned. Currency symbols always shown.
- **CTAs:** Single-color teal buttons, white text, 16px DM Sans medium. No gradients, no shadows.

---

# How this document renders in the workspace

When the owner submits the Free Market Analysis form, this happens in <30 seconds:

1. Form data flows to the back end.
2. Market data API pulls (PriceLabs, AirDNA, Google Places) trigger in parallel.
3. The HB pricing model runs — three scenarios, monthly granularity.
4. The template renders inside a new branded workspace (one workspace per inquiry, owner-specific URL).
5. A held strategy-call slot is auto-reserved on the next available business afternoon.
6. One email goes to the owner: *"Your HB property analysis is ready,"* with a link to the workspace.
7. The workspace shows: this analysis (interactive sections), the held call slot (one-click confirm), a 90-second Loom from Santiago, three case studies from HB's portfolio.
8. After confirm, the owner gets a calendar invite and a *"What to expect"* one-pager (Doc 1.6).

The PDF version is exportable from the workspace at any point — owner can download to share with a partner, accountant, or property manager. Same content, same branding.

---

# How this document changes the meeting

This is the artifact to bring on screen when Santiago asks "what would I actually be sending my owners?" Walking him through the Cover → Hook → Projection → CTA flow is the demo.

Two things to point out:

1. **The hook is one number.** Today's emailed PDF buries the projected revenue inside a generic AI report. This document leads with it. That single change reframes the entire owner experience.
2. **The call slot is held.** Today's funnel asks the owner to come back and find a time. This document holds a slot for them. That's the largest single drop-off point in his current funnel, fixed in one design move.

If he sees the cover page and the hook section, he'll understand the full thesis in 30 seconds.

---

*End of template — Doc 1.4.*
*Next priorities: Doc 1.7 (three-tier proposal template) and Doc 1.9 (MSA template skeleton).*
