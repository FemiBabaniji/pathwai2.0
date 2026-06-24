import { loadLocalEnvFiles } from "./_load-env";

type AirtableField = {
  name: string;
  type: string;
  description?: string;
  options?: Record<string, unknown>;
};

type AirtableTable = {
  id: string;
  name: string;
  fields: Array<{ id: string; name: string; type: string }>;
};

type AirtableSchema = {
  tables: AirtableTable[];
};

loadLocalEnvFiles();

const token = process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;
const existingBaseId = process.env.AIRTABLE_BASE_ID;
const workspaceId = process.env.AIRTABLE_WORKSPACE_ID;
const tableName = process.env.AIRTABLE_BFN_INTAKE_TABLE_NAME || "BFN Founder Applications";

if (!token) {
  throw new Error("AIRTABLE_PERSONAL_ACCESS_TOKEN is required.");
}

function requiredEnv(value: string | undefined, name: string) {
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

async function airtable<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`https://api.airtable.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Airtable ${init.method ?? "GET"} ${path} failed (${response.status}): ${body}`);
  }

  return await response.json() as T;
}

function selectChoices(values: readonly string[]) {
  return {
    choices: values.map((name) => ({ name })),
  };
}

const yesNoChoices = ["Yes", "No"];
const yesNoMaybeChoices = ["Yes", "No", "Maybe / not sure"];
const startupStages = ["Idea", "Prototype", "MVP", "Pilot", "Revenue-generating", "Scaling"];
const revenueStatuses = ["Pre-revenue", "Pilot revenue", "Early recurring revenue", "Growing revenue"];
const apparelSizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
const supportAreas = [
  "Product Development/Tech Strategy",
  "Go-to-Market/Sales Strategy",
  "Marketing/Branding/PR",
  "Business Model/Pricing",
  "Financial Planning/Fundraising",
  "Legal",
  "Team Building/HR",
  "Operations/Project Management",
  "Market Research",
  "Pitching/Storytelling",
  "Other",
];
const openTo = ["Co-founder", "Investors", "Brand Partners", "Mentorship", "Hiring", "Customers", "Peer Support", "Press"];
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const portalStatuses = ["Pending", "Provisioning", "Provisioned", "Needs Review", "Failed"];

const fields: AirtableField[] = [
  { name: "Application", type: "singleLineText", description: "Primary label for this founder application." },
  { name: "First Name", type: "singleLineText" },
  { name: "Last Name", type: "singleLineText" },
  { name: "Email", type: "email" },
  { name: "Contact Phone Number", type: "phoneNumber" },
  { name: "Mailing Address", type: "multilineText" },
  { name: "Personal Social Media Handles (Optional)", type: "multilineText" },
  { name: "What cohort were you accepted into?", type: "singleLineText" },
  { name: "UofT Student Number and Affiliation", type: "singleLineText" },
  { name: "Brief Founder Bio", type: "multilineText" },
  { name: "Founder Strengths", type: "multilineText" },
  { name: "Founder Growth Areas", type: "multilineText" },
  { name: "Startup Name", type: "singleLineText" },
  { name: "Company Name (if different)", type: "singleLineText" },
  { name: "Current Startup Stage", type: "singleSelect", options: selectChoices(startupStages) },
  { name: "Current Revenue Status", type: "singleSelect", options: selectChoices(revenueStatuses) },
  { name: "Industry Affiliation (Please select 1-4)", type: "multipleSelects", options: selectChoices([
    "AI/ML",
    "B2B SaaS",
    "Consumer",
    "Education",
    "Fintech",
    "Health & Wellness",
    "Social Impact",
    "Marketplace",
    "Climate",
    "Other",
  ]) },
  { name: "Company Website", type: "url" },
  { name: "Company Social Media Handles", type: "multilineText" },
  { name: "Are you Incorporated?", type: "singleSelect", options: selectChoices(yesNoChoices) },
  { name: "Startup Mailing Address", type: "multilineText" },
  { name: "Company Vision & Mission", type: "multilineText" },
  { name: "Company Bio/Elevator Pitch", type: "multilineText" },
  { name: "Briefly describe your business model. How do you make money?", type: "multilineText" },
  { name: "Have you raised any external funding?", type: "multilineText" },
  { name: "Top 3 goals", type: "multilineText" },
  { name: "Milestones", type: "multilineText" },
  { name: "Current challenges", type: "multilineText" },
  { name: "Support Ranking", type: "multipleSelects", options: selectChoices(supportAreas) },
  { name: "Biggest Hurdle", type: "multilineText" },
  { name: "Specific Support Questions", type: "multilineText" },
  { name: "Technical Needs - Current Status", type: "singleSelect", options: selectChoices(yesNoMaybeChoices) },
  { name: "What type of mentor/advisor expertise would be most helpful right now?", type: "multilineText" },
  { name: "How do you prefer to learn", type: "multilineText" },
  { name: "Resource Gaps", type: "multilineText" },
  { name: "Do you have legal counsel", type: "singleSelect", options: selectChoices(yesNoChoices) },
  { name: "What type of legal support", type: "multilineText" },
  { name: "What expertise areas can you offer peers?", type: "multilineText" },
  { name: "What peer advice topics are you open to?", type: "multilineText" },
  { name: "How do you like to help others?", type: "multilineText" },
  { name: "Open To", type: "multipleSelects", options: selectChoices(openTo) },
  { name: "What qualities do you value in other founders?", type: "multilineText" },
  { name: "Please specify qualities", type: "multilineText" },
  { name: "Working style", type: "multilineText" },
  { name: "Personal development goals", type: "multilineText" },
  { name: "Well-being support", type: "multilineText" },
  { name: "Feedback approach", type: "multilineText" },
  { name: "What would a successful program experience look like for you?", type: "multilineText" },
  { name: "Program expectations", type: "multilineText" },
  { name: "Prior accelerator programs", type: "singleSelect", options: selectChoices(yesNoChoices) },
  { name: "Hours per week", type: "singleLineText" },
  { name: "Absences", type: "multilineText" },
  { name: "Preferred virtual days", type: "multipleSelects", options: selectChoices(weekdays) },
  { name: "Preferred virtual times", type: "singleLineText" },
  { name: "Virtual accessibility needs", type: "multilineText" },
  { name: "Preferred in-person days", type: "multipleSelects", options: selectChoices(weekdays) },
  { name: "Preferred in-person times", type: "singleLineText" },
  { name: "In-person accessibility needs", type: "multilineText" },
  { name: "Current Tools", type: "multilineText" },
  { name: "Shirt Size", type: "singleSelect", options: selectChoices(apparelSizes) },
  { name: "Crewneck Size", type: "singleSelect", options: selectChoices(apparelSizes) },
  { name: "Dietary Restrictions", type: "singleLineText" },
  { name: "Portal Status", type: "singleSelect", options: selectChoices(portalStatuses) },
  { name: "Portal URL", type: "url" },
  { name: "Tenant Portal ID", type: "singleLineText" },
  { name: "Provisioned At", type: "dateTime", options: { dateFormat: { name: "iso" }, timeFormat: { name: "24hour" }, timeZone: "utc" } },
  { name: "Portal Error", type: "multilineText" },
  { name: "Last Push Response", type: "multilineText" },
];

async function createBase() {
  const resolvedWorkspaceId = requiredEnv(workspaceId, "AIRTABLE_WORKSPACE_ID");
  const base = await airtable<{ id: string }>("/v0/meta/bases", {
    method: "POST",
    body: JSON.stringify({
      name: "BFN Intake",
      workspaceId: resolvedWorkspaceId,
      tables: [{
        name: tableName,
        fields,
      }],
    }),
  });

  return base.id;
}

async function ensureTable(baseId: string) {
  const schema = await airtable<AirtableSchema>(`/v0/meta/bases/${baseId}/tables`);
  const existing = schema.tables.find((table) => table.name === tableName);
  if (existing) {
    return existing;
  }

  return await airtable<AirtableTable>(`/v0/meta/bases/${baseId}/tables`, {
    method: "POST",
    body: JSON.stringify({
      name: tableName,
      fields,
    }),
  });
}

async function ensureFields(baseId: string, table: AirtableTable) {
  const existingNames = new Set(table.fields.map((field) => field.name));
  const created: string[] = [];
  const skipped: string[] = [];

  for (const field of fields) {
    if (existingNames.has(field.name)) {
      skipped.push(field.name);
      continue;
    }

    const createdField = await airtable<{ id: string; name: string }>(
      `/v0/meta/bases/${baseId}/tables/${table.id}/fields`,
      {
        method: "POST",
        body: JSON.stringify(field),
      },
    );
    created.push(createdField.name);
  }

  return { created, skipped };
}

async function main() {
  const baseId = existingBaseId || await createBase();
  const table = await ensureTable(baseId);
  const result = await ensureFields(baseId, table);

  console.log(JSON.stringify({
    baseId,
    tableId: table.id,
    tableName: table.name,
    createdFieldCount: result.created.length,
    skippedFieldCount: result.skipped.length,
    createdFields: result.created,
  }, null, 2));
}

void main();
