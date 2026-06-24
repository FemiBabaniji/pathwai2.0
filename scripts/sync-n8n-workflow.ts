import fs from "node:fs";
import path from "node:path";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

type JsonObject = Record<string, unknown>;

type ParsedArgs = {
  filePath: string;
  workflowName: string | null;
};

type N8nWorkflowPayload = {
  name: string;
  nodes: unknown[];
  connections: JsonObject;
  settings: JsonObject;
  pinData?: JsonObject;
};

type N8nWorkflowSummary = {
  id: string;
  name: string;
};

function parseArgs(argv: string[]): ParsedArgs {
  let filePath = "docs/n8n/hospitality-tally-to-portal.json";
  let workflowName: string | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    const next = argv[index + 1];

    if (current === "--file" && next) {
      filePath = next.trim();
      index += 1;
      continue;
    }

    if (current === "--name" && next) {
      workflowName = next.trim();
      index += 1;
    }
  }

  return { filePath, workflowName };
}

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : {};
}

function asWorkflowSummary(value: unknown): N8nWorkflowSummary | null {
  const record = asObject(value);
  const id = typeof record.id === "string" ? record.id : null;
  const name = typeof record.name === "string" ? record.name : null;
  if (!id || !name) return null;
  return { id, name };
}

function collectWorkflowSummaries(value: unknown): N8nWorkflowSummary[] {
  if (Array.isArray(value)) {
    return value
      .map((entry) => asWorkflowSummary(entry))
      .filter((entry): entry is N8nWorkflowSummary => Boolean(entry));
  }

  const record = asObject(value);

  for (const key of ["data", "items", "results", "workflows"]) {
    if (Array.isArray(record[key])) {
      return collectWorkflowSummaries(record[key]);
    }
  }

  const single = asWorkflowSummary(record);
  return single ? [single] : [];
}

function normalizeBaseUrl(value: string) {
  return value.replace(/\/+$/, "");
}

function readWorkflowFile(filePath: string): N8nWorkflowPayload {
  const absolutePath = path.resolve(process.cwd(), filePath);
  const raw = fs.readFileSync(absolutePath, "utf8");
  const parsed = JSON.parse(raw) as JsonObject;

  const payload: N8nWorkflowPayload = {
    name: typeof parsed.name === "string" ? parsed.name : "Imported n8n workflow",
    nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
    connections: asObject(parsed.connections),
    settings: asObject(parsed.settings),
  };

  const pinData = asObject(parsed.pinData);
  if (Object.keys(pinData).length > 0) {
    payload.pinData = pinData;
  }

  return payload;
}

async function n8nRequest(baseUrl: string, apiKey: string, pathName: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${pathName}`, {
    ...init,
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
      "X-N8N-API-KEY": apiKey,
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) as unknown : null;

  if (!response.ok) {
    throw new Error(`n8n request failed (${response.status} ${response.statusText}) for ${pathName}: ${text}`);
  }

  return data;
}

async function updateWorkflow(
  baseUrl: string,
  apiKey: string,
  workflowId: string,
  body: N8nWorkflowPayload,
) {
  const jsonBody = JSON.stringify(body);

  try {
    return await n8nRequest(baseUrl, apiKey, `/workflows/${workflowId}`, {
      method: "PATCH",
      body: jsonBody,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes("(404") && !message.includes("(405")) {
      throw error;
    }

    return n8nRequest(baseUrl, apiKey, `/workflows/${workflowId}`, {
      method: "PUT",
      body: jsonBody,
    });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const apiKey = process.env.N8N_API_KEY?.trim();
  const configuredBaseUrl = process.env.N8N_BASE_URL?.trim();
  const apiVersion = process.env.N8N_API_VERSION?.trim() || "v1";

  if (!configuredBaseUrl || !apiKey) {
    console.error("Missing N8N_BASE_URL or N8N_API_KEY");
    console.error("Example:");
    console.error("  N8N_BASE_URL=https://n8n.yourdomain.com");
    console.error("  N8N_API_KEY=...");
    process.exit(1);
  }

  const workflow = readWorkflowFile(args.filePath);
  const workflowName = args.workflowName || workflow.name;
  const apiBase = `${normalizeBaseUrl(configuredBaseUrl)}/api/${apiVersion}`;

  const listResponse = await n8nRequest(apiBase, apiKey, "/workflows");
  const workflows = collectWorkflowSummaries(listResponse);
  const existing = workflows.find((entry) => entry.name === workflowName);

  const payload: N8nWorkflowPayload = {
    ...workflow,
    name: workflowName,
  };

  if (!existing) {
    const created = await n8nRequest(apiBase, apiKey, "/workflows", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const summary = asWorkflowSummary(created) ?? asWorkflowSummary(asObject(created).data);
    console.log(JSON.stringify({
      ok: true,
      action: "created",
      workflowName,
      workflowId: summary?.id ?? null,
      apiBase,
      note: "Workflow was created in n8n. Publish it in n8n so webhook production URLs go live.",
    }, null, 2));
    return;
  }

  await updateWorkflow(apiBase, apiKey, existing.id, payload);

  console.log(JSON.stringify({
    ok: true,
    action: "updated",
    workflowName,
    workflowId: existing.id,
    apiBase,
    note: "Workflow was updated in n8n. Publish it in n8n if you want the latest version live.",
  }, null, 2));
}

main().catch((error) => {
  console.error("sync-n8n-workflow: failed");
  console.error(error);
  process.exit(1);
});
