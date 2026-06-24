# BFN Airtable Founder Application Automation

This automation pushes a submitted Airtable founder application into the BFN accelerator workspace and creates or updates the founder portal.

## Airtable Table

Base:

```text
appw7eLKp470JOXXT
```

Table:

```text
tblGkpFHLUFAQqVny
BFN Founder Applications
```

Form editor:

```text
https://airtable.com/appw7eLKp470JOXXT/pag4U1Ki5zEtwjoGD/form
```

The table is already provisioned with the BFN founder application fields and backend sync fields.

## Backend Endpoint

Use the existing BFN founder Airtable ingestion endpoint:

```text
POST /api/intake/founder/airtable
```

This endpoint expects the full Airtable record payload, validates the BFN founder application fields, creates or updates a founder portal inside the BFN accelerator tenant workspace, and records the Airtable source for idempotency.

## Airtable Automation

Trigger:

```text
When record created
```

Table:

```text
BFN Founder Applications
```

Action:

```text
Run a script
```

Input variables:

| Name | Value |
| --- | --- |
| `recordId` | Airtable record ID from the trigger record |
| `tenantSlug` | BFN accelerator tenant slug, for example `bfn` |
| `endpointUrl` | `${NEXT_PUBLIC_APP_URL}/api/intake/founder/airtable` |
| `webhookSecret` | Same value as `AIRTABLE_INGESTION_SECRET` |

Script:

```js
const { recordId, tenantSlug, endpointUrl, webhookSecret } = input.config();

if (!recordId) {
  throw new Error("Missing recordId");
}

if (!tenantSlug) {
  throw new Error("Missing tenantSlug");
}

if (!endpointUrl) {
  throw new Error("Missing endpointUrl");
}

if (!webhookSecret) {
  throw new Error("Missing webhookSecret");
}

const table = base.getTable("BFN Founder Applications");
const record = await table.selectRecordAsync(recordId);

if (!record) {
  throw new Error(`Could not load Airtable record ${recordId}`);
}

const fields = {};
for (const field of table.fields) {
  fields[field.name] = record.getCellValue(field.name);
}

const response = await fetch(endpointUrl, {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${webhookSecret}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    tenantSlug,
    baseId: base.id,
    tableId: table.id,
    tableName: table.name,
    recordId,
    eventId: `${recordId}:${Date.now()}`,
    record: {
      id: recordId,
      fields,
    },
  }),
});

const responseText = await response.text();

await table.updateRecordAsync(recordId, {
  "Last Push Response": responseText.slice(0, 95000),
});

if (!response.ok) {
  throw new Error(`CoArray founder intake push failed ${response.status}: ${responseText}`);
}

console.log(responseText);
```

## Important

Do not put `AIRTABLE_PERSONAL_ACCESS_TOKEN` in Airtable. Airtable only needs `webhookSecret`, which matches `AIRTABLE_INGESTION_SECRET`.

The existing endpoint currently returns validation errors to Airtable but does not write `Portal Status`, `Portal URL`, or `Portal Error` back to Airtable for the BFN founder application path. The response is saved in `Last Push Response`; adding first-class Airtable status writeback for founder applications is the next backend enhancement if you want Airtable to show portal URL/status columns automatically.
