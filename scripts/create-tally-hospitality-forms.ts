import { randomUUID } from "node:crypto";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const TALLY_API_BASE = "https://api.tally.so";
const apiKey = process.env.TALLY_API_KEY;
const workspaceId = process.env.TALLY_WORKSPACE_ID || undefined;

if (!apiKey) {
  console.error("Missing TALLY_API_KEY");
  process.exit(1);
}

type JsonObject = Record<string, unknown>;

type FormSummary = {
  id: string;
  name: string;
  status: string;
  workspaceId: string;
  createdAt?: string;
  updatedAt?: string;
};

type Block = {
  uuid: string;
  type: string;
  groupUuid: string;
  groupType: string;
  payload: JsonObject;
};

type FormDefinition = {
  key: "corporate" | "owner" | "investor";
  name: string;
  title: string;
  introHtml: string;
  submitLabel: string;
  hiddenFields: string[];
  blocks: Block[];
};

function createStandaloneUuid() {
  return randomUUID();
}

function createQuestionBlock(title: string, type: string, payload: JsonObject): Block[] {
  const titleGroupUuid = randomUUID();
  const inputGroupUuid = randomUUID();

  return [
    {
      uuid: randomUUID(),
      type: "TITLE",
      groupUuid: titleGroupUuid,
      groupType: "QUESTION",
      payload: { html: title },
    },
    {
      uuid: inputGroupUuid,
      type,
      groupUuid: inputGroupUuid,
      groupType: type,
      payload,
    },
  ];
}

function createTextBlock(html: string): Block {
  const uuid = createStandaloneUuid();
  return {
    uuid,
    type: "TEXT",
    groupUuid: uuid,
    groupType: "TEXT",
    payload: { html },
  };
}

function createDropdownQuestion(title: string, options: string[]): Block[] {
  const titleGroupUuid = randomUUID();
  const optionGroupUuid = randomUUID();

  return [
    {
      uuid: randomUUID(),
      type: "TITLE",
      groupUuid: titleGroupUuid,
      groupType: "QUESTION",
      payload: { html: title },
    },
    ...options.map((option, index) => ({
      uuid: randomUUID(),
      type: "DROPDOWN_OPTION",
      groupUuid: optionGroupUuid,
      groupType: "DROPDOWN",
      payload: {
        index,
        isFirst: index === 0,
        isLast: index === options.length - 1,
        text: option,
      },
    })),
  ];
}

function createMultiSelectQuestion(title: string, options: string[]): Block[] {
  const titleGroupUuid = randomUUID();
  const optionGroupUuid = randomUUID();

  return [
    {
      uuid: randomUUID(),
      type: "TITLE",
      groupUuid: titleGroupUuid,
      groupType: "QUESTION",
      payload: { html: title },
    },
    ...options.map((option, index) => ({
      uuid: randomUUID(),
      type: "MULTI_SELECT_OPTION",
      groupUuid: optionGroupUuid,
      groupType: "MULTI_SELECT",
      payload: {
        index,
        isFirst: index === 0,
        isLast: index === options.length - 1,
        text: option,
      },
    })),
  ];
}

function createFormBlocks(definition: FormDefinition) {
  const formTitleUuid = createStandaloneUuid();
  const hiddenFieldsUuid = createStandaloneUuid();

  return [
    {
      uuid: formTitleUuid,
      type: "FORM_TITLE",
      groupUuid: formTitleUuid,
      groupType: "FORM_TITLE",
      payload: {
        title: definition.title,
        html: definition.title,
        button: {
          label: definition.submitLabel,
        },
      },
    },
    createTextBlock(definition.introHtml),
    {
      uuid: hiddenFieldsUuid,
      type: "HIDDEN_FIELDS",
      groupUuid: hiddenFieldsUuid,
      groupType: "HIDDEN_FIELDS",
      payload: {
        hiddenFields: definition.hiddenFields.map((name) => ({
          uuid: randomUUID(),
          name,
        })),
      },
    },
    ...definition.blocks,
  ];
}

async function tallyRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${TALLY_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Tally request failed (${response.status} ${response.statusText}): ${text}`);
  }

  return text ? JSON.parse(text) as T : {} as T;
}

function buildCorporateDefinition(): FormDefinition {
  return {
    key: "corporate",
    name: "Hospitality Corporate Intake",
    title: "Get a personalized corporate housing proposal",
    introHtml:
      "Tell us what your team needs and we’ll build your Hospitality workspace with tailored availability and next steps.",
    submitLabel: "Build my workspace",
    hiddenFields: [
      "tenant_slug",
      "template_override",
      "lead_source",
      "campaign",
      "owner_override",
    ],
    blocks: [
      ...createQuestionBlock("Company", "INPUT_TEXT", {
        isRequired: true,
        placeholder: "Meridian Labs",
      }),
      ...createQuestionBlock("Contact name", "INPUT_TEXT", {
        isRequired: true,
        placeholder: "Maya Patel",
      }),
      ...createQuestionBlock("Contact email", "INPUT_EMAIL", {
        isRequired: true,
        placeholder: "maya@meridianlabs.example",
      }),
      ...createMultiSelectQuestion("Markets", [
        "Toronto",
        "Miami",
        "Montreal",
        "Vancouver",
        "Calgary",
        "New York",
        "Other",
      ]),
      ...createQuestionBlock("Volume", "INPUT_NUMBER", {
        isRequired: true,
        placeholder: "15",
      }),
      ...createDropdownQuestion("Avg stay length", [
        "Less than 1 month",
        "1-3 months",
        "3-6 months",
        "6+ months",
      ]),
      ...createDropdownQuestion("Budget band", [
        "Under $3k per stay",
        "$3-6k per stay",
        "$6-10k per stay",
        "$10k+ per stay",
      ]),
      ...createQuestionBlock("Timeline", "INPUT_DATE", {
        isRequired: true,
      }),
      ...createQuestionBlock("Special requirements", "TEXTAREA", {
        placeholder: "Downtown preference, walk-to-work needs, billing requirements, preferred neighborhoods, compliance needs...",
      }),
      ...createQuestionBlock("Website", "INPUT_LINK", {
        placeholder: "https://company.example",
      }),
    ],
  };
}

function buildOwnerDefinition(): FormDefinition {
  return {
    key: "owner",
    name: "Hospitality Owner Intake",
    title: "See what your property could earn with Hospitality",
    introHtml:
      "Share your property details and we’ll prepare an owner workspace with a revenue-fit review and next steps.",
    submitLabel: "Build my owner workspace",
    hiddenFields: [
      "tenant_slug",
      "template_override",
      "lead_source",
      "campaign",
      "owner_override",
    ],
    blocks: [
      ...createQuestionBlock("Owner name", "INPUT_TEXT", {
        isRequired: true,
        placeholder: "Sofia Ramirez",
      }),
      ...createQuestionBlock("Owner email", "INPUT_EMAIL", {
        isRequired: true,
        placeholder: "sofia@example.com",
      }),
      ...createQuestionBlock("Property address", "INPUT_TEXT", {
        isRequired: true,
        placeholder: "123 Front St W, Toronto",
      }),
      ...createDropdownQuestion("Unit size", [
        "Studio",
        "1 bed",
        "2 bed",
        "3+ bed",
      ]),
      ...createDropdownQuestion("Furnishings", [
        "Fully furnished",
        "Partially furnished",
        "Unfurnished",
      ]),
      ...createQuestionBlock("Target yield", "INPUT_NUMBER", {
        placeholder: "4200",
      }),
      ...createDropdownQuestion("Exclusivity", [
        "Open to exclusivity",
        "Need more information",
        "Not ready for exclusivity",
      ]),
      ...createQuestionBlock("Website", "INPUT_LINK", {
        placeholder: "https://ownerholdings.example",
      }),
    ],
  };
}

function buildInvestorDefinition(): FormDefinition {
  return {
    key: "investor",
    name: "Hospitality Investor Intake",
    title: "Evaluate a Hospitality operating partnership",
    introHtml:
      "Tell us about the deal you’re underwriting and we’ll prepare an investor workspace with a preliminary deal-fit view.",
    submitLabel: "Build my investor workspace",
    hiddenFields: [
      "tenant_slug",
      "template_override",
      "lead_source",
      "campaign",
      "owner_override",
    ],
    blocks: [
      ...createQuestionBlock("Investor name", "INPUT_TEXT", {
        isRequired: true,
        placeholder: "Northline Capital",
      }),
      ...createQuestionBlock("Contact email", "INPUT_EMAIL", {
        isRequired: true,
        placeholder: "team@northline.example",
      }),
      ...createDropdownQuestion("Deal type", [
        "Building acquisition",
        "Portfolio acquisition",
        "Operating partnership",
        "JV / structured deal",
      ]),
      ...createQuestionBlock("Unit count", "INPUT_NUMBER", {
        isRequired: true,
        placeholder: "48",
      }),
      ...createMultiSelectQuestion("Markets", [
        "Toronto",
        "Miami",
        "Montreal",
        "Vancouver",
        "Calgary",
        "Other",
      ]),
      ...createQuestionBlock("Target close", "INPUT_DATE", {}),
      ...createQuestionBlock("Yield threshold", "INPUT_NUMBER", {
        placeholder: "18",
      }),
      ...createQuestionBlock("Website", "INPUT_LINK", {
        placeholder: "https://northline.example",
      }),
    ],
  };
}

async function createForm(definition: FormDefinition) {
  const payload: JsonObject = {
    status: "PUBLISHED",
    blocks: createFormBlocks(definition),
  };

  if (workspaceId) {
    payload.workspaceId = workspaceId;
  }

  const form = await tallyRequest<FormSummary>("/forms", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    key: definition.key,
    id: form.id,
    name: form.name,
    status: form.status,
    workspaceId: form.workspaceId,
    shareUrl: `https://tally.so/r/${form.id}`,
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
  };
}

async function main() {
  const workspaces = await tallyRequest<Array<{ id: string; name?: string }>>("/workspaces", {
    method: "GET",
  }).catch(() => []);

  const definitions = [
    buildCorporateDefinition(),
    buildOwnerDefinition(),
    buildInvestorDefinition(),
  ];

  const results = [];
  for (const definition of definitions) {
    const result = await createForm(definition);
    results.push(result);
  }

  console.log(JSON.stringify({
    ok: true,
    workspaceId: workspaceId || results[0]?.workspaceId || null,
    workspaces,
    forms: results,
  }, null, 2));
}

main().catch((error) => {
  console.error("create-tally-hospitality-forms: failed");
  console.error(error);
  process.exit(1);
});
