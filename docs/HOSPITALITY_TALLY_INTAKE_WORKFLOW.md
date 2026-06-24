# Hospitality Tally Intake Workflow

Status: Active  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [docs/n8n/hospitality-tally-to-portal.json](./n8n/hospitality-tally-to-portal.json)
- [scripts/create-tally-hospitality-forms.ts](../scripts/create-tally-hospitality-forms.ts)
- [src/app/api/intake/tally/route.ts](../src/app/api/intake/tally/route.ts)
- [src/lib/hospitality/tally.ts](../src/lib/hospitality/tally.ts)
- [src/lib/hospitality/create-portal.ts](../src/lib/hospitality/create-portal.ts)

## 1. Purpose

This is the exact intake setup for:

- `Tally -> n8n -> /api/automation/v1/rooms`
- `Tally -> /api/intake/tally -> internal portal creation`

Use the `n8n` workflow when you want external orchestration and branching.

Use `/api/intake/tally` when you want the app to accept the Tally webhook directly and create the Hospitality portal internally.

Use `npm run create:tally:hospitality-forms` when you want to create the three Hospitality forms directly in Tally via the API.

## 2. Live Forms

Live base share URLs:

- Investor: `https://tally.so/r/7R9Mx9`
- Corporate: `https://tally.so/r/aQrvdE`
- Owner: `https://tally.so/r/68QMNO`

Use these routed URLs in the website and campaigns so Tally submissions arrive with the correct tenant, template, lead source, and campaign automatically:

- Investor: `https://tally.so/r/7R9Mx9?tenant_slug=thehospitalitybrand&template_override=investor&lead_source=website&campaign=investor_q2_2026`
- Corporate: `https://tally.so/r/aQrvdE?tenant_slug=thehospitalitybrand&template_override=corporate&lead_source=website&campaign=corporate_q2_2026`
- Owner: `https://tally.so/r/68QMNO?tenant_slug=thehospitalitybrand&template_override=owner&lead_source=website&campaign=owner_q2_2026`

Notes:

- Prefer the routed URLs everywhere user-facing.
- The Tally forms still need hidden fields for `tenant_slug`, `template_override`, `lead_source`, and `campaign`.
- The app routes off `template_override` first, then falls back to `inquiry_type` only if needed.

## 3. Webhook Target

Public webhook endpoint:

```text
POST https://your-domain/api/intake/tally
```

Examples:

- production app: `https://app.example.com/api/intake/tally`
- local tunnel: `https://abc123.ngrok-free.app/api/intake/tally`

Important:

- Tally must call a public HTTPS URL.
- `http://localhost:3000/api/intake/tally` will not work because Tally resolves `localhost` on Tally's own servers.
- `lvh.me` has the same problem for inbound Tally webhooks.

Fast local test flow:

1. Run the app locally on port `3000`.
2. Expose it with a tunnel such as `ngrok http 3000` or `cloudflared tunnel --url http://127.0.0.1:3000`.
3. Paste the public tunnel URL into Tally as the webhook target:
   `https://your-tunnel-domain/api/intake/tally`
4. Set the same signing secret in both places:
   - Tally webhook config
   - `.env.local` as `TALLY_WEBHOOK_SECRET=...`

## 4. n8n Environment Variables

Set these in `n8n`:

```text
COARRAY_BASE_URL=https://app.example.com
COARRAY_AUTOMATION_TOKEN=ldrm_xxx
COARRAY_RESEND_API_KEY=re_xxx
COARRAY_HOSPITALITY_FROM_EMAIL=Hospitality Brand <intake@example.com>
COARRAY_HOSPITALITY_CORPORATE_OWNER_NAME=David Chen
COARRAY_HOSPITALITY_CORPORATE_OWNER_EMAIL=david@example.com
COARRAY_HOSPITALITY_OWNER_OWNER_NAME=Owner Acquisitions
COARRAY_HOSPITALITY_OWNER_OWNER_EMAIL=owners@example.com
COARRAY_HOSPITALITY_INVESTOR_OWNER_NAME=Investor Relations
COARRAY_HOSPITALITY_INVESTOR_OWNER_EMAIL=investors@example.com
COARRAY_OWNER_OVERRIDE_MIKE_NAME=Mike
COARRAY_OWNER_OVERRIDE_MIKE_EMAIL=mike@example.com
```

Notes:

- The bundled workflow uses Resend through a plain `HTTP Request` node for the follow-up email.
- If you use another mail provider, swap only the `Send Follow-Up Email` node and keep the payload-prep node unchanged.
- `COARRAY_HOSPITALITY_FROM_EMAIL` should be a verified sender for the mail provider you configure in `n8n`.

## 5. App Environment Variables

Set these in the app when using `/api/intake/tally`:

```text
TALLY_WEBHOOK_SECRET=your-tally-signing-secret
TALLY_DEFAULT_TENANT_SLUG=thehospitalitybrand
TALLY_HOSPITALITY_CORPORATE_OWNER_NAME=David Chen
TALLY_HOSPITALITY_CORPORATE_OWNER_EMAIL=david@example.com
TALLY_HOSPITALITY_OWNER_OWNER_NAME=Owner Acquisitions
TALLY_HOSPITALITY_OWNER_OWNER_EMAIL=owners@example.com
TALLY_HOSPITALITY_INVESTOR_OWNER_NAME=Investor Relations
TALLY_HOSPITALITY_INVESTOR_OWNER_EMAIL=investors@example.com
TALLY_OWNER_OVERRIDE_MIKE_NAME=Mike
TALLY_OWNER_OVERRIDE_MIKE_EMAIL=mike@example.com
```

## 6. Exact n8n Workflow JSON

Exact import artifact:

- [hospitality-tally-to-portal.json](./n8n/hospitality-tally-to-portal.json)

Optional sync utility:

- `npm run sync:n8n:hospitality`

This script reads `docs/n8n/hospitality-tally-to-portal.json` and creates or updates the workflow in your `n8n` instance using:

- `N8N_BASE_URL`
- `N8N_API_KEY`
- optional `N8N_API_VERSION` defaulting to `v1`

The sync script updates the workflow definition, but you still need to publish the workflow in `n8n` so webhook production URLs go live.

This workflow contains:

1. `Tally Webhook`
2. `Parse Tally Submission`
3. `Route Template And Owner`
4. `Create Portal`
5. `Normalize Portal Result`
6. `Prepare Follow-Up Email Payload`
7. `Follow-Up Email Ready?`
8. `Send Follow-Up Email`
9. `Should Push Portal Enrichments?`
10. `Build Portal Enrichment Updates`
11. `Push Intake Enrichment To Portal`

Behavior:

- sends the portal-link follow-up email for any submission that produces a portal and contact email
- pushes three enrichment callbacks back into the portal for `corporate`, `owner`, and `investor` rooms:
  - `hospitality_inventory_match`
  - `hospitality_company_profile`
  - `hospitality_stakeholder_brief`
- uses template-specific payload shaping inside the `Build Portal Enrichment Updates` node so the same workflow keys can enrich all three room types without changing the callback route

## 7. Recommended Tally Form Shape

Use three separate Tally forms:

- one for `corporate`
- one for `owner`
- one for `investor`
- shared hidden routing fields for tenant / template / attribution

The live website should link to the routed URLs in section 2, not the raw share URLs.

### 7.1 Common Hidden Fields

Add these hidden fields to every submission:

| Label | Key | Type | Required | Example | Purpose |
|---|---|---|---|---|---|
| `tenant_slug` | `tenant_slug` | Hidden | Yes unless `TALLY_DEFAULT_TENANT_SLUG` is set | `thehospitalitybrand` | Chooses which tenant gets the portal |
| `lead_source` | `lead_source` | Hidden | No | `linkedin` | Stored into `seedData.lead_source` |
| `campaign` | `campaign` | Hidden | No | `summer_outbound` | Stored into `seedData.campaign` |
| `template_override` | `template_override` | Hidden | No | `corporate` | Forces template selection |
| `owner_override` | `owner_override` | Hidden | No | `mike` | Forces owner routing |

### 7.2 Corporate Schema

Use these visible fields for the corporate flow:

| Label | Key | Type | Required | Example |
|---|---|---|---|---|
| `company` | `company` | Text | Yes | `Meridian Labs` |
| `contact_name` | `contact_name` | Text | Yes | `Maya Patel` |
| `contact_email` | `contact_email` | Email | Yes | `maya@meridianlabs.example` |
| `markets` | `markets` | Multi-select | Yes | `Toronto`, `Miami` |
| `volume` | `volume` | Number | Yes | `15` |
| `avg_stay_length` | `avg_stay_length` | Dropdown | Yes | `1-3 months` |
| `budget_band` | `budget_band` | Dropdown | No | `$3-6k per stay` |
| `timeline` | `timeline` | Date | Yes | `2026-06-01` |
| `special_requirements` | `special_requirements` | Long text | No | `Downtown walk-to-work inventory` |
| `website` | `website` | URL | No | `https://meridianlabs.example` |

### 7.3 Owner Schema

Use these visible fields for the owner-acquisition flow:

| Label | Key | Type | Required | Example |
|---|---|---|---|---|
| `owner_name` | `owner_name` | Text | Yes | `Sofia Ramirez` |
| `owner_email` | `owner_email` | Email | Yes | `sofia@example.com` |
| `property_address` | `property_address` | Text / Address | Yes | `123 Front St W, Toronto` |
| `unit_size` | `unit_size` | Dropdown | Yes | `2 bed` |
| `furnishings` | `furnishings` | Dropdown | Yes | `Fully furnished` |
| `target_yield` | `target_yield` | Number | No | `4200` |
| `exclusivity` | `exclusivity` | Dropdown | No | `Open to exclusivity` |
| `website` | `website` | URL | No | `https://ownerholdings.example` |

### 7.4 Investor Schema

Use these visible fields for the investor flow:

| Label | Key | Type | Required | Example |
|---|---|---|---|---|
| `investor_name` | `investor_name` | Text | Yes | `Northline Capital` |
| `contact_email` | `contact_email` | Email | Yes | `team@northline.example` |
| `deal_type` | `deal_type` | Dropdown | Yes | `Building acquisition` |
| `unit_count` | `unit_count` | Number | Yes | `48` |
| `markets` | `markets` | Multi-select | Yes | `Toronto` |
| `target_close` | `target_close` | Date | No | `2026-09-30` |
| `yield_threshold` | `yield_threshold` | Number | No | `18` |
| `website` | `website` | URL | No | `https://northline.example` |

## 8. Direct App Endpoint

Direct webhook endpoint:

```text
POST /api/intake/tally
```

Behavior:

- verifies `Tally-Signature` when `TALLY_WEBHOOK_SECRET` is set
- parses Tally `FORM_RESPONSE` payloads
- maps `inquiry_type` or `template_override` to one of:
  - `corporate`
  - `owner`
  - `investor`
- routes owner assignment
- dedupes on `tally:<formId>:<submissionId>`
- creates the portal internally through the shared Hospitality portal creation helper

Success responses:

- `201 created`
- `200 duplicate`

## 9. Exact Internal Mapping

The Tally route and the `n8n` workflow both normalize to this room-create payload:

```json
{
  "name": "Meridian Labs workspace",
  "templateRef": "corporate",
  "client": {
    "name": "Meridian Labs",
    "externalRef": "sub-1",
    "type": "organization",
    "website": "https://meridianlabs.example"
  },
  "owner": {
    "name": "David Chen",
    "email": "david@example.com"
  },
  "source": "tally:form-1:sub-1",
  "seedData": {
    "company": "Meridian Labs",
    "contact_name": "Maya Patel",
    "contact_email": "maya@meridianlabs.example",
    "markets": ["Toronto", "Miami"],
    "volume": 15,
    "avg_stay_length": "1-3 months",
    "budget_band": "$3-6k per stay",
    "timeline": "2026-06-01",
    "special_requirements": "Downtown walk-to-work inventory",
    "lead_source": "tally",
    "campaign": null,
    "tally_submission_id": "sub-1",
    "tally_form_id": "form-1",
    "tally_form_name": "Hospitality Intake"
  }
}
```

Notes:

- For owner submissions, `client.type` becomes `individual`.
- For corporate and investor submissions, `client.type` becomes `organization`.

## 10. Portal Enrichment Callback

The `n8n` workflow posts completed enrichment output back into the room here:

```text
POST /api/automation/v1/rooms/:roomId/intake-enrichments
```

Required headers:

- `Authorization: Bearer <COARRAY_AUTOMATION_TOKEN>`
- `Idempotency-Key: tally-enrichment:<roomId>:<workflowKey>:<submissionId>`

Example callback payload:

```json
{
  "workflowKey": "hospitality_inventory_match",
  "status": "completed",
  "executionId": "n8n:room-123:hospitality_inventory_match",
  "output": {
    "inventorySummary": "Meridian Labs is looking for 15 placements across Toronto, Miami, with 1-3 months and $3-6k per stay.",
    "recommendedNeighborhoods": ["Toronto", "Miami"],
    "portfolio": {
      "matchCount": 12,
      "firstAvailableDate": "2026-06-01"
    }
  }
}
```

The bundled workflow ships deterministic enrichment drafts from the Tally submission so the portal updates immediately. It now supports all three Hospitality intake templates with the same callback contract. Replace or augment the `Build Portal Enrichment Updates` node when you want real external company, inventory, owner-comps, or stakeholder providers in the flow.

## 11. Notes

- Prefer `Tally -> n8n -> /api/automation/v1/rooms` when you want branching, enrichment, Slack, or CRM follow-up in the workflow.
- Prefer `Tally -> /api/intake/tally` when you want the app to own the first portal-creation step directly and respond to Tally in one call.
- Do not write Tally submissions directly into the database bypassing portal creation logic.
