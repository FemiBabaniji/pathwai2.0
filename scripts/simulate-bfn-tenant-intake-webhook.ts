const targetUrl = process.argv[2] ?? "http://localhost:3000/api/webhooks/airtable/tenant-intake";
const recordId = process.argv[3] ?? process.env.AIRTABLE_TENANT_INTAKE_TEST_RECORD_ID;
const secret = process.env.AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET;

if (!recordId) {
  throw new Error("Pass an Airtable record ID as argv[3] or set AIRTABLE_TENANT_INTAKE_TEST_RECORD_ID.");
}

if (!secret) {
  throw new Error("AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET is required.");
}

const response = await fetch(targetUrl, {
  method: "POST",
  headers: {
    authorization: `Bearer ${secret}`,
    "content-type": "application/json",
  },
  body: JSON.stringify({
    recordId,
    eventId: `local-${Date.now()}`,
  }),
});

const text = await response.text();
console.log(`${response.status} ${response.statusText}`);
console.log(text);

if (!response.ok) {
  process.exitCode = 1;
}
