# BFN Airtable Tenant Intake Automation

This webhook provisions a portal inside the existing BFN accelerator tenant workspace from an Airtable intake record. It does not create a new platform tenant.

Endpoint:

```text
POST /api/webhooks/airtable/tenant-intake
```

## Flow

1. A tenant submits the Airtable intake form.
2. Airtable creates a row in the tenant intake table.
3. Airtable automation posts the Airtable record ID to CoArray.
4. CoArray fetches the full Airtable record with the server-side Airtable API key.
5. CoArray validates required fields.
6. CoArray creates or reuses the portal inside the configured BFN accelerator tenant workspace.
7. CoArray writes portal status, URL, portal ID, timestamp, and errors back to Airtable.

## Required Airtable Fields

Create these fields in the tenant intake table:

| Field | Purpose |
| --- | --- |
| `Tenant Name` | Required tenant display name. |
| `Email` | Required tenant email. |
| `Phone` | Required tenant phone number. |
| `Property/Unit` | Required combined property and unit value. You can also use separate `Property` and `Unit` fields. |
| `Portal Status` | Single select with `Pending`, `Provisioning`, `Provisioned`, `Needs Review`, `Failed`. |
| `Portal URL` | URL or text field written by the backend. |
| `Tenant Portal ID` | Text field written by the backend. |
| `Provisioned At` | Date/time field written by the backend. |
| `Portal Error` | Long text field for human-readable validation or provisioning errors. |

Set `Portal Status` to default to `Pending` for new intake records.

If BFN has extra required fields, list their Airtable column names in `BFN_TENANT_INTAKE_REQUIRED_FIELDS` as a comma-separated list.

## Environment Variables

Set these in the backend environment:

```bash
AIRTABLE_API_KEY=
AIRTABLE_BASE_ID=
AIRTABLE_TENANT_INTAKE_TABLE_ID=
# or AIRTABLE_TENANT_INTAKE_TABLE_NAME=
AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET=

BFN_TENANT_INTAKE_TENANT_SLUG=
BFN_TENANT_INTAKE_FLEET_ID=
BFN_TENANT_INTAKE_PORTAL_TEMPLATE_ID=
BFN_TENANT_INTAKE_PORTAL_TEMPLATE_VERSION_ID=
BFN_TENANT_INTAKE_INITIAL_PHASE=intake
BFN_TENANT_INTAKE_REQUIRED_FIELDS=
```

Field names can be overridden with the `AIRTABLE_TENANT_INTAKE_*_FIELD` and `AIRTABLE_TENANT_INTAKE_*_FIELDS` variables in `.env.example`.

`BFN_TENANT_INTAKE_TENANT_SLUG` must resolve to an accelerator tenant. The webhook fails closed if it points at a non-accelerator workspace.

Do not put `AIRTABLE_API_KEY` in Airtable scripts. Airtable only sends the record ID and webhook secret; CoArray fetches the record server-side.

## Airtable Automation Setup

Create an Airtable automation:

1. Trigger: when a record is created in the tenant intake table.
2. Action: send a webhook request.
3. Method: `POST`.
4. URL: `https://YOUR_APP_HOST/api/webhooks/airtable/tenant-intake`.
5. Headers:

```text
Authorization: Bearer YOUR_AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET
Content-Type: application/json
```

6. Body:

```json
{
  "recordId": "{{record.id}}"
}
```

Optional but recommended if your Airtable automation can provide one:

```json
{
  "recordId": "{{record.id}}",
  "eventId": "{{automationRun.id}}"
}
```

## Local Testing

Start the app, then run:

```bash
npm run simulate:bfn-tenant-intake-webhook -- http://localhost:3000/api/webhooks/airtable/tenant-intake recXXXXXXXXXXXXXX
```

Equivalent curl:

```bash
curl -X POST http://localhost:3000/api/webhooks/airtable/tenant-intake \
  -H "Authorization: Bearer $AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"recordId":"recXXXXXXXXXXXXXX","eventId":"local-test"}'
```

## Idempotency And Retries

The route records each webhook in `webhook_events` with an idempotency key, checks Airtable for an existing `Tenant Portal ID`, and records the Airtable source on the portal. Duplicate webhook deliveries do not create duplicate portals.

`Needs Review` and `Failed` webhook results are retryable. Fix the Airtable row and resend the webhook to try again.
