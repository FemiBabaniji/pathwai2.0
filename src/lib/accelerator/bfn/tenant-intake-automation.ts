import { createHash } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import type { AdminDb } from "@/lib/supabase/admin";
import { getLogger, serializeError } from "@/lib/observability/logger";
import { buildPortalUrl, createTenantPortal } from "@/lib/tenant/crud";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { resolveTenantBySlug, resolveTenantPrimaryUserId } from "@/lib/tenant/resolve";

type JsonRecord = Record<string, unknown>;
type Logger = ReturnType<typeof getLogger>;

const SOURCE_KIND = "bfn_tenant_intake_airtable";
const PROVIDER = "airtable_tenant_intake";
const WEBHOOK_EVENT_TYPE = "bfn_tenant_intake";
const OBSERVATION_TYPE = "intake_form_submission";
const DEFAULT_STALE_WEBHOOK_MINUTES = 15;

export const BFN_TENANT_INTAKE_STATUSES = [
  "Pending",
  "Provisioning",
  "Provisioned",
  "Needs Review",
  "Failed",
] as const;

export type BfnTenantIntakeStatus = typeof BFN_TENANT_INTAKE_STATUSES[number];

export type AirtableTenantIntakeRecord = {
  id: string;
  createdTime?: string;
  fields: JsonRecord;
};

export type AirtableTenantIntakeClient = {
  fetchRecord(recordId: string): Promise<AirtableTenantIntakeRecord>;
  updateRecord(recordId: string, fields: JsonRecord): Promise<void>;
};

export type BfnTenantIntakeFieldConfig = {
  tenantNameAliases: string[];
  emailAliases: string[];
  phoneAliases: string[];
  propertyUnitAliases: string[];
  propertyAliases: string[];
  unitAliases: string[];
  additionalRequiredFields: string[];
  status: string;
  portalUrl: string;
  portalId: string;
  provisionedAt: string;
  errorMessage: string;
};

export type BfnTenantIntakeAutomationConfig = {
  airtable: {
    apiKey: string;
    baseId: string;
    tableRef: string;
  };
  webhookSecret: string;
  portal: {
    tenantSlug: string;
    fleetId: string | null;
    portalTemplateId: string | null;
    portalTemplateVersionId: string | null;
    initialPhase: string;
    source: string;
  };
  fields: BfnTenantIntakeFieldConfig;
  staleWebhookMinutes: number;
};

type TenantContext = NonNullable<Awaited<ReturnType<typeof resolveTenantBySlug>>>;

type PortalSummary = {
  id: string;
  slug: string | null;
  shareToken: string | null;
  name: string;
};

type ObservationSourceRow = {
  id: string;
  engagement_id: string;
  connection_ref?: string | null;
  config_json?: unknown;
};

type WebhookClaim =
  | { kind: "claimed"; idempotencyKey: string }
  | { kind: "retrying"; idempotencyKey: string }
  | { kind: "in_progress"; idempotencyKey: string }
  | { kind: "duplicate_processed"; idempotencyKey: string; result: JsonRecord };

type TenantIntakeDetails = {
  tenantName: string;
  email: string;
  phone: string;
  propertyUnit: string;
  property: string | null;
  unit: string | null;
};

export type BfnTenantIntakeProcessResult = {
  status: "provisioned" | "existing" | "needs_review" | "failed" | "in_progress";
  recordId: string;
  portalId?: string;
  portalUrl?: string;
  duplicate?: boolean;
  missingFields?: string[];
  errorMessage?: string;
};

export class BfnTenantIntakeError extends Error {
  status: number;
  code: string;

  constructor(message: string, options: { status?: number; code?: string } = {}) {
    super(message);
    this.name = "BfnTenantIntakeError";
    this.status = options.status ?? 500;
    this.code = options.code ?? "bfn_tenant_intake_error";
  }
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function readEnv(env: NodeJS.ProcessEnv, key: string) {
  return readString(env[key]);
}

function splitCsv(value: string | null) {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function unique(values: string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}

function buildAliases(env: NodeJS.ProcessEnv, key: string, defaults: string[]) {
  return unique([...splitCsv(readEnv(env, key)), ...defaults]);
}

function readPositiveInteger(value: string | null, fallback: number) {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadBfnTenantIntakeAutomationConfig(
  env: NodeJS.ProcessEnv = process.env,
): BfnTenantIntakeAutomationConfig {
  const apiKey = readEnv(env, "AIRTABLE_API_KEY") ?? readEnv(env, "AIRTABLE_TENANT_INTAKE_API_KEY");
  const baseId = readEnv(env, "AIRTABLE_BASE_ID") ?? readEnv(env, "AIRTABLE_TENANT_INTAKE_BASE_ID");
  const tableRef = readEnv(env, "AIRTABLE_TENANT_INTAKE_TABLE_ID")
    ?? readEnv(env, "AIRTABLE_TENANT_INTAKE_TABLE_NAME")
    ?? readEnv(env, "AIRTABLE_TENANT_INTAKE_TABLE");
  const webhookSecret = readEnv(env, "AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET")
    ?? readEnv(env, "AIRTABLE_WEBHOOK_SECRET");
  const tenantSlug = readEnv(env, "BFN_TENANT_INTAKE_TENANT_SLUG");

  const missing = [
    ["AIRTABLE_API_KEY", apiKey],
    ["AIRTABLE_BASE_ID", baseId],
    ["AIRTABLE_TENANT_INTAKE_TABLE_ID or AIRTABLE_TENANT_INTAKE_TABLE_NAME", tableRef],
    ["AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET", webhookSecret],
    ["BFN_TENANT_INTAKE_TENANT_SLUG", tenantSlug],
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new BfnTenantIntakeError(
      `Missing BFN tenant intake environment variables: ${missing.join(", ")}`,
      { status: 500, code: "tenant_intake_config_missing" },
    );
  }

  return {
    airtable: {
      apiKey: apiKey as string,
      baseId: baseId as string,
      tableRef: tableRef as string,
    },
    webhookSecret: webhookSecret as string,
    portal: {
      tenantSlug: tenantSlug as string,
      fleetId: readEnv(env, "BFN_TENANT_INTAKE_FLEET_ID"),
      portalTemplateId: readEnv(env, "BFN_TENANT_INTAKE_PORTAL_TEMPLATE_ID"),
      portalTemplateVersionId: readEnv(env, "BFN_TENANT_INTAKE_PORTAL_TEMPLATE_VERSION_ID"),
      initialPhase: readEnv(env, "BFN_TENANT_INTAKE_INITIAL_PHASE") ?? "intake",
      source: readEnv(env, "BFN_TENANT_INTAKE_PORTAL_SOURCE") ?? SOURCE_KIND,
    },
    fields: {
      tenantNameAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_TENANT_NAME_FIELDS", [
        "Tenant Name",
        "Name",
        "Full Name",
      ]),
      emailAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_EMAIL_FIELDS", [
        "Email",
        "Tenant Email",
        "Email Address",
      ]),
      phoneAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_PHONE_FIELDS", [
        "Phone",
        "Phone Number",
        "Tenant Phone",
        "Contact Phone Number",
      ]),
      propertyUnitAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_PROPERTY_UNIT_FIELDS", [
        "Property/Unit",
        "Property Unit",
        "Property and Unit",
        "Unit/Property",
      ]),
      propertyAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_PROPERTY_FIELDS", [
        "Property",
        "Property Name",
        "Building",
      ]),
      unitAliases: buildAliases(env, "AIRTABLE_TENANT_INTAKE_UNIT_FIELDS", [
        "Unit",
        "Unit Number",
        "Suite",
      ]),
      additionalRequiredFields: splitCsv(readEnv(env, "BFN_TENANT_INTAKE_REQUIRED_FIELDS")),
      status: readEnv(env, "AIRTABLE_TENANT_INTAKE_STATUS_FIELD") ?? "Portal Status",
      portalUrl: readEnv(env, "AIRTABLE_TENANT_INTAKE_PORTAL_URL_FIELD") ?? "Portal URL",
      portalId: readEnv(env, "AIRTABLE_TENANT_INTAKE_PORTAL_ID_FIELD") ?? "Tenant Portal ID",
      provisionedAt: readEnv(env, "AIRTABLE_TENANT_INTAKE_PROVISIONED_AT_FIELD") ?? "Provisioned At",
      errorMessage: readEnv(env, "AIRTABLE_TENANT_INTAKE_ERROR_FIELD") ?? "Portal Error",
    },
    staleWebhookMinutes: readPositiveInteger(
      readEnv(env, "BFN_TENANT_INTAKE_STALE_WEBHOOK_MINUTES"),
      DEFAULT_STALE_WEBHOOK_MINUTES,
    ),
  };
}

function encodeAirtablePathSegment(value: string) {
  return encodeURIComponent(value);
}

async function readAirtableError(response: Response) {
  try {
    const body = await response.json() as JsonRecord;
    const error = asRecord(body.error);
    return readString(error.message) ?? readString(body.message) ?? response.statusText;
  } catch {
    return response.statusText;
  }
}

export function createAirtableTenantIntakeClient(
  config: BfnTenantIntakeAutomationConfig["airtable"],
): AirtableTenantIntakeClient {
  const baseUrl = `https://api.airtable.com/v0/${encodeAirtablePathSegment(config.baseId)}/${encodeAirtablePathSegment(config.tableRef)}`;

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        "content-type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const message = await readAirtableError(response);
      throw new BfnTenantIntakeError(
        `Airtable request failed (${response.status}): ${message}`,
        { status: response.status >= 500 ? 502 : 500, code: "airtable_request_failed" },
      );
    }

    return await response.json() as T;
  }

  return {
    async fetchRecord(recordId: string) {
      const record = await request<AirtableTenantIntakeRecord>(`/${encodeAirtablePathSegment(recordId)}`);
      return {
        id: record.id,
        createdTime: record.createdTime,
        fields: asRecord(record.fields),
      };
    },
    async updateRecord(recordId: string, fields: JsonRecord) {
      await request<AirtableTenantIntakeRecord>(`/${encodeAirtablePathSegment(recordId)}`, {
        method: "PATCH",
        body: JSON.stringify({ fields }),
      });
    },
  };
}

function readField(fields: JsonRecord, aliases: string[]) {
  for (const alias of aliases) {
    if (Object.prototype.hasOwnProperty.call(fields, alias)) {
      const value = fields[alias];
      if (Array.isArray(value)) {
        const joined = value
          .map((entry) => readString(entry))
          .filter((entry): entry is string => Boolean(entry))
          .join(", ");
        if (joined.length > 0) return joined;
      }

      const stringValue = readString(value);
      if (stringValue) return stringValue;
    }
  }

  return null;
}

function hasPresentField(fields: JsonRecord, fieldName: string) {
  if (!Object.prototype.hasOwnProperty.call(fields, fieldName)) return false;
  const value = fields[fieldName];
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.trim().length > 0;
  return value !== null && value !== undefined;
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseTenantIntakeRecord(
  record: AirtableTenantIntakeRecord,
  fields: BfnTenantIntakeFieldConfig,
) {
  const tenantName = readField(record.fields, fields.tenantNameAliases);
  const email = readField(record.fields, fields.emailAliases);
  const phone = readField(record.fields, fields.phoneAliases);
  const property = readField(record.fields, fields.propertyAliases);
  const unit = readField(record.fields, fields.unitAliases);
  const propertyUnit = readField(record.fields, fields.propertyUnitAliases)
    ?? ([property, unit].filter((entry): entry is string => Boolean(entry)).join(" / ") || null);
  const missingFields: string[] = [];

  if (!tenantName) missingFields.push("Tenant Name");
  if (!email) missingFields.push("Email");
  if (!phone) missingFields.push("Phone");
  if (!propertyUnit) missingFields.push("Property/Unit");
  for (const requiredField of fields.additionalRequiredFields) {
    if (!hasPresentField(record.fields, requiredField)) {
      missingFields.push(requiredField);
    }
  }

  if (email && !validateEmail(email)) {
    missingFields.push("Valid Email");
  }

  if (missingFields.length > 0) {
    return {
      ok: false as const,
      missingFields: unique(missingFields),
    };
  }

  return {
    ok: true as const,
    intake: {
      tenantName: tenantName as string,
      email: email as string,
      phone: phone as string,
      propertyUnit: propertyUnit as string,
      property,
      unit,
    } satisfies TenantIntakeDetails,
  };
}

export function parseAirtableTenantIntakeWebhookBody(body: JsonRecord) {
  const record = asRecord(body.record);
  const recordId = readString(body.recordId)
    ?? readString(body.record_id)
    ?? readString(body.airtableRecordId)
    ?? readString(body.airtable_record_id)
    ?? readString(record.id);

  return {
    recordId,
    eventId: readString(body.eventId) ?? readString(body.event_id) ?? readString(body.webhookId),
    baseId: readString(body.baseId) ?? readString(body.base_id),
    tableId: readString(body.tableId) ?? readString(body.table_id),
    tableName: readString(body.tableName) ?? readString(body.table_name),
  };
}

function buildConnectionRef(args: {
  baseId: string;
  tableRef: string;
  recordId: string;
}) {
  return ["airtable", args.baseId, args.tableRef, args.recordId].join(":");
}

function buildWebhookIdempotencyKey(args: {
  baseId: string;
  tableRef: string;
  recordId: string;
  eventId: string | null;
}) {
  return [
    "airtable",
    "bfn-tenant-intake",
    args.baseId,
    args.tableRef,
    args.recordId,
    args.eventId ?? "record",
  ].join(":");
}

function isDuplicateError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const errorRecord = error as JsonRecord;
  const code = readString(errorRecord.code);
  const message = readString(errorRecord.message);
  return code === "23505" || Boolean(message && /duplicate key/i.test(message));
}

function parseDate(value: unknown) {
  const stringValue = readString(value);
  if (!stringValue) return null;
  const timestamp = Date.parse(stringValue);
  return Number.isFinite(timestamp) ? new Date(timestamp) : null;
}

function isWebhookStale(receivedAt: unknown, now: Date, staleMinutes: number) {
  const date = parseDate(receivedAt);
  if (!date) return false;
  return now.getTime() - date.getTime() > staleMinutes * 60_000;
}

async function claimWebhookEvent(args: {
  db: AdminDb;
  body: JsonRecord;
  idempotencyKey: string;
  staleWebhookMinutes: number;
  now: Date;
}): Promise<WebhookClaim> {
  const insert = await args.db
    .from("webhook_events")
    .insert({
      provider: "airtable",
      event_type: WEBHOOK_EVENT_TYPE,
      payload: args.body,
      processed: false,
      idempotency_key: args.idempotencyKey,
    })
    .select("id, processed, processing_result, received_at")
    .single();

  if (!insert.error) {
    return { kind: "claimed", idempotencyKey: args.idempotencyKey };
  }

  if (!isDuplicateError(insert.error)) {
    throw new Error(insert.error.message || "Failed to record Airtable tenant intake webhook");
  }

  const existing = await args.db
    .from("webhook_events")
    .select("id, processed, processing_result, received_at")
    .eq("idempotency_key", args.idempotencyKey)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message || "Failed to load existing Airtable tenant intake webhook");
  }

  const row = asRecord(existing.data);
  const result = asRecord(row.processing_result);
  const resultStatus = readString(result.status);

  if (row.processed === true && resultStatus !== "failed" && resultStatus !== "needs_review") {
    return {
      kind: "duplicate_processed",
      idempotencyKey: args.idempotencyKey,
      result,
    };
  }

  if (
    resultStatus === "failed"
    || resultStatus === "needs_review"
    || isWebhookStale(row.received_at, args.now, args.staleWebhookMinutes)
  ) {
    return { kind: "retrying", idempotencyKey: args.idempotencyKey };
  }

  return { kind: "in_progress", idempotencyKey: args.idempotencyKey };
}

async function markWebhookEvent(args: {
  db: AdminDb;
  idempotencyKey: string;
  processed: boolean;
  result: JsonRecord;
}) {
  const { error } = await args.db
    .from("webhook_events")
    .update({
      processed: args.processed,
      processing_result: args.result,
    })
    .eq("idempotency_key", args.idempotencyKey);

  if (error) {
    getLogger({ component: "bfn.tenant-intake" }).warn(
      { error: error.message, idempotencyKey: args.idempotencyKey },
      "Failed to update Airtable tenant intake webhook event",
    );
  }
}

function buildAirtableStatusFields(args: {
  config: BfnTenantIntakeFieldConfig;
  status: BfnTenantIntakeStatus;
  portalId?: string | null;
  portalUrl?: string | null;
  provisionedAt?: string | null;
  errorMessage?: string | null;
  clearPortalFields?: boolean;
}) {
  const fields: JsonRecord = {
    [args.config.status]: args.status,
    [args.config.errorMessage]: args.errorMessage ?? "",
  };

  if (args.portalId !== undefined || args.clearPortalFields) {
    fields[args.config.portalId] = args.portalId ?? null;
  }
  if (args.portalUrl !== undefined || args.clearPortalFields) {
    fields[args.config.portalUrl] = args.portalUrl ?? null;
  }
  if (args.provisionedAt !== undefined || args.clearPortalFields) {
    fields[args.config.provisionedAt] = args.provisionedAt ?? null;
  }

  return fields;
}

async function updateAirtableStatus(args: {
  airtable: AirtableTenantIntakeClient;
  recordId: string;
  config: BfnTenantIntakeFieldConfig;
  status: BfnTenantIntakeStatus;
  portalId?: string | null;
  portalUrl?: string | null;
  provisionedAt?: string | null;
  errorMessage?: string | null;
  clearPortalFields?: boolean;
}) {
  await args.airtable.updateRecord(
    args.recordId,
    buildAirtableStatusFields(args),
  );
}

async function loadAutomationUser(db: AdminDb, userId: string, fallbackEmail: string | null) {
  if (!db.auth?.admin?.getUserById) {
    return {
      id: userId,
      email: fallbackEmail ?? undefined,
    } as User;
  }

  const result = await db.auth.admin.getUserById(userId);
  if (result.error) {
    getLogger({ component: "bfn.tenant-intake" }).warn(
      { error: result.error.message, userId },
      "Failed to load BFN tenant intake automation user",
    );
  }

  return (result.data?.user ?? {
    id: userId,
    email: fallbackEmail ?? undefined,
  }) as User;
}

async function loadPortalSummary(db: AdminDb, tenantId: string, portalId: string) {
  const { data, error } = await db
    .from("engagements")
    .select("id, slug, name, share_token")
    .eq("tenant_id", tenantId)
    .eq("id", portalId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant intake portal");
  }
  if (!data || typeof data.id !== "string") return null;

  return {
    id: data.id,
    slug: readString(data.slug),
    shareToken: readString(data.share_token),
    name: readString(data.name) ?? "Tenant Portal",
  } satisfies PortalSummary;
}

async function findPortalByConnectionRef(db: AdminDb, tenantId: string, connectionRef: string) {
  const { data, error } = await db
    .from("engagement_observation_sources")
    .select("id, engagement_id, connection_ref, config_json")
    .eq("tenant_id", tenantId)
    .eq("source_kind", SOURCE_KIND)
    .eq("provider", PROVIDER)
    .eq("connection_ref", connectionRef)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load Airtable tenant intake source");
  }

  const source = (data ?? null) as ObservationSourceRow | null;
  if (!source?.engagement_id) return null;

  const portal = await loadPortalSummary(db, tenantId, source.engagement_id);
  if (!portal) return null;

  return { portal, source };
}

async function ensureObservationSource(args: {
  db: AdminDb;
  tenant: TenantContext;
  engagementId: string;
  connectionRef: string;
  config: JsonRecord;
}) {
  const existing = await args.db
    .from("engagement_observation_sources")
    .select("id, engagement_id, connection_ref, config_json")
    .eq("tenant_id", args.tenant.id)
    .eq("engagement_id", args.engagementId)
    .eq("source_kind", SOURCE_KIND)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message || "Failed to load Airtable tenant intake observation source");
  }

  const existingRow = (existing.data ?? null) as ObservationSourceRow | null;
  if (existingRow?.id) {
    const { data, error } = await args.db
      .from("engagement_observation_sources")
      .update({
        provider: PROVIDER,
        status: "active",
        connection_ref: args.connectionRef,
        config_json: args.config,
        last_seen_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", existingRow.id)
      .select("id, engagement_id, connection_ref, config_json")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to update Airtable tenant intake observation source");
    }

    return data as ObservationSourceRow;
  }

  const { data, error } = await args.db
    .from("engagement_observation_sources")
    .insert({
      tenant_id: args.tenant.id,
      engagement_id: args.engagementId,
      source_kind: SOURCE_KIND,
      provider: PROVIDER,
      status: "active",
      connection_ref: args.connectionRef,
      config_json: args.config,
      last_seen_at: new Date().toISOString(),
    })
    .select("id, engagement_id, connection_ref, config_json")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create Airtable tenant intake observation source");
  }

  return data as ObservationSourceRow;
}

async function ensureConsentGrant(args: {
  db: AdminDb;
  tenantId: string;
  engagementId: string;
  fields: string[];
}) {
  const { data: existing, error: existingError } = await args.db
    .from("consent_grants")
    .select("id")
    .eq("tenant_id", args.tenantId)
    .eq("engagement_id", args.engagementId)
    .eq("source_kind", SOURCE_KIND)
    .eq("status", "active")
    .maybeSingle();

  if (existingError) {
    throw new Error(existingError.message || "Failed to load tenant intake consent grant");
  }

  if (typeof existing?.id === "string") {
    return existing.id;
  }

  const { data, error } = await args.db
    .from("consent_grants")
    .insert({
      tenant_id: args.tenantId,
      engagement_id: args.engagementId,
      source_kind: SOURCE_KIND,
      status: "active",
      scope_json: {
        fields: args.fields,
        purpose: "bfn_tenant_portal_provisioning",
        source: "airtable",
      },
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || "Failed to create tenant intake consent grant");
  }

  return data.id as string;
}

async function recordObservation(args: {
  db: AdminDb;
  tenantId: string;
  engagementId: string;
  sourceId: string;
  consentGrantId: string;
  externalId: string | null;
  occurredAt: string;
  rawContentJson: JsonRecord;
}) {
  const rawContentHash = createHash("sha256")
    .update(JSON.stringify(args.rawContentJson))
    .digest("hex");

  const { data, error } = await args.db
    .from("raw_observations")
    .insert({
      tenant_id: args.tenantId,
      engagement_id: args.engagementId,
      source_id: args.sourceId,
      consent_grant_id: args.consentGrantId,
      observation_type: OBSERVATION_TYPE,
      provider: PROVIDER,
      external_id: args.externalId,
      occurred_at: args.occurredAt,
      raw_content_json: args.rawContentJson,
      raw_content_hash: rawContentHash,
      status: "processed",
    })
    .select("id")
    .single();

  if (!error && data?.id) {
    return data.id as string;
  }

  if (error && isDuplicateError(error)) {
    const existing = await args.db
      .from("raw_observations")
      .select("id")
      .eq("source_id", args.sourceId)
      .eq("raw_content_hash", rawContentHash)
      .maybeSingle();

    if (existing.data?.id) {
      return existing.data.id as string;
    }
  }

  throw new Error(error?.message || "Failed to record Airtable tenant intake observation");
}

async function recordProvisioningAuditEvent(args: {
  db: AdminDb;
  portalId: string;
  actorUserId: string;
  payload: JsonRecord;
}) {
  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: "bfn_tenant_intake_provisioning_attempt",
    p_payload: args.payload,
    p_actor_id: args.actorUserId,
    p_actor_type: "user",
    p_automation_account_id: null,
  });

  if (error) {
    getLogger({ component: "bfn.tenant-intake" }).warn(
      { error: error.message, portalId: args.portalId },
      "Failed to record BFN tenant intake provisioning audit event",
    );
  }
}

function buildPortalNotes(intake: TenantIntakeDetails, recordId: string) {
  return [
    `Airtable record: ${recordId}`,
    `Phone: ${intake.phone}`,
    `Property/unit: ${intake.propertyUnit}`,
  ].join("\n");
}

function resolvePortalUrl(tenant: TenantContext, portal: PortalSummary) {
  return buildPortalUrl(
    tenant.hostname,
    portal.slug ?? portal.name,
    portal.shareToken,
    null,
  );
}

async function resolveTenantAndActor(args: {
  db: AdminDb;
  config: BfnTenantIntakeAutomationConfig;
  fallbackEmail: string | null;
}) {
  const tenant = await resolveTenantBySlug(args.config.portal.tenantSlug);
  if (!tenant) {
    throw new BfnTenantIntakeError(
      `BFN tenant ${args.config.portal.tenantSlug} was not found`,
      { status: 500, code: "tenant_not_found" },
    );
  }

  const vertical = await loadTenantVertical(args.db, tenant.id);
  if (vertical !== "accelerator") {
    throw new BfnTenantIntakeError(
      `Configured BFN intake tenant ${args.config.portal.tenantSlug} is not an accelerator workspace`,
      { status: 500, code: "tenant_not_accelerator" },
    );
  }

  const actorUserId = await resolveTenantPrimaryUserId(args.db, tenant.id);
  if (!actorUserId) {
    throw new BfnTenantIntakeError(
      "BFN tenant intake automation user is not configured",
      { status: 500, code: "tenant_actor_missing" },
    );
  }

  const actorUser = await loadAutomationUser(args.db, actorUserId, args.fallbackEmail);
  return { tenant, actorUserId, actorUser };
}

async function provisionPortal(args: {
  db: AdminDb;
  config: BfnTenantIntakeAutomationConfig;
  tenant: TenantContext;
  actorUser: User;
  intake: TenantIntakeDetails;
  recordId: string;
}) {
  const createdPortal = await createTenantPortal({
    db: args.db,
    context: {
      tenant: args.tenant,
      user: args.actorUser,
    },
    name: args.intake.tenantName,
    clientName: args.intake.tenantName,
    clientType: "person",
    clientNotes: buildPortalNotes(args.intake, args.recordId),
    clientTags: unique([
      "bfn-tenant-intake",
      args.intake.property ?? "",
      args.intake.unit ?? "",
    ]),
    fleetId: args.config.portal.fleetId,
    initialPhase: args.config.portal.initialPhase,
    source: args.config.portal.source,
    portalTemplateId: args.config.portal.portalTemplateId,
    portalTemplateVersionId: args.config.portal.portalTemplateVersionId,
    ownerName: args.intake.tenantName,
    ownerEmail: args.intake.email,
  });

  return {
    id: createdPortal.id,
    slug: readString(createdPortal.slug),
    shareToken: readString(createdPortal.share_token) ?? readString(createdPortal.shareToken),
    name: readString(createdPortal.name) ?? args.intake.tenantName,
  } satisfies PortalSummary;
}

function resultFromProcessedDuplicate(recordId: string, result: JsonRecord): BfnTenantIntakeProcessResult {
  const portalId = readString(result.portalId);
  const portalUrl = readString(result.portalUrl);
  return {
    status: "existing",
    recordId,
    duplicate: true,
    ...(portalId ? { portalId } : {}),
    ...(portalUrl ? { portalUrl } : {}),
  };
}

export async function processBfnTenantIntakeWebhook(args: {
  db: AdminDb;
  body: JsonRecord;
  config: BfnTenantIntakeAutomationConfig;
  airtable?: AirtableTenantIntakeClient;
  now?: Date;
  logger?: Logger;
}): Promise<BfnTenantIntakeProcessResult> {
  const logger = args.logger ?? getLogger({ component: "bfn.tenant-intake" });
  const airtable = args.airtable ?? createAirtableTenantIntakeClient(args.config.airtable);
  const now = args.now ?? new Date();
  const envelope = parseAirtableTenantIntakeWebhookBody(args.body);

  if (!envelope.recordId) {
    throw new BfnTenantIntakeError("recordId is required", {
      status: 400,
      code: "record_id_required",
    });
  }

  if (envelope.baseId && envelope.baseId !== args.config.airtable.baseId) {
    throw new BfnTenantIntakeError("Airtable baseId does not match this tenant intake endpoint", {
      status: 400,
      code: "airtable_base_mismatch",
    });
  }

  const connectionRef = buildConnectionRef({
    baseId: args.config.airtable.baseId,
    tableRef: args.config.airtable.tableRef,
    recordId: envelope.recordId,
  });
  const idempotencyKey = buildWebhookIdempotencyKey({
    baseId: args.config.airtable.baseId,
    tableRef: args.config.airtable.tableRef,
    recordId: envelope.recordId,
    eventId: envelope.eventId,
  });

  const claim = await claimWebhookEvent({
    db: args.db,
    body: args.body,
    idempotencyKey,
    staleWebhookMinutes: args.config.staleWebhookMinutes,
    now,
  });

  if (claim.kind === "duplicate_processed") {
    logger.info({ recordId: envelope.recordId, idempotencyKey }, "Skipped duplicate BFN tenant intake webhook");
    return resultFromProcessedDuplicate(envelope.recordId, claim.result);
  }

  if (claim.kind === "in_progress") {
    logger.info({ recordId: envelope.recordId, idempotencyKey }, "BFN tenant intake webhook already in progress");
    return {
      status: "in_progress",
      recordId: envelope.recordId,
      duplicate: true,
    };
  }

  let portalForFailure: { portalId: string; actorUserId: string } | null = null;

  try {
    logger.info({ recordId: envelope.recordId, idempotencyKey, mode: claim.kind }, "Processing BFN tenant intake webhook");

    const record = await airtable.fetchRecord(envelope.recordId);
    const validation = parseTenantIntakeRecord(record, args.config.fields);
    if (!validation.ok) {
      const message = `Missing required intake fields: ${validation.missingFields.join(", ")}`;
      await updateAirtableStatus({
        airtable,
        recordId: envelope.recordId,
        config: args.config.fields,
        status: "Needs Review",
        errorMessage: message,
        clearPortalFields: true,
      });
      await markWebhookEvent({
        db: args.db,
        idempotencyKey,
        processed: true,
        result: {
          status: "needs_review",
          recordId: envelope.recordId,
          missingFields: validation.missingFields,
        },
      });

      logger.warn({ recordId: envelope.recordId, missingFields: validation.missingFields }, "BFN tenant intake requires review");
      return {
        status: "needs_review",
        recordId: envelope.recordId,
        missingFields: validation.missingFields,
        errorMessage: message,
      };
    }

    const { tenant, actorUserId, actorUser } = await resolveTenantAndActor({
      db: args.db,
      config: args.config,
      fallbackEmail: validation.intake.email,
    });

    const airtablePortalId = readString(record.fields[args.config.fields.portalId]);
    const existingByAirtable = airtablePortalId
      ? await loadPortalSummary(args.db, tenant.id, airtablePortalId)
      : null;
    const existingBySource = await findPortalByConnectionRef(args.db, tenant.id, connectionRef);
    const existingPortal = existingBySource?.portal ?? existingByAirtable;

    if (existingPortal) {
      const portalUrl = resolvePortalUrl(tenant, existingPortal);
      await updateAirtableStatus({
        airtable,
        recordId: envelope.recordId,
        config: args.config.fields,
        status: "Provisioned",
        portalId: existingPortal.id,
        portalUrl,
        provisionedAt: readString(record.fields[args.config.fields.provisionedAt]) ?? now.toISOString(),
        errorMessage: "",
      });
      await recordProvisioningAuditEvent({
        db: args.db,
        portalId: existingPortal.id,
        actorUserId,
        payload: {
          status: "Provisioned",
          mode: "existing",
          recordId: envelope.recordId,
          source: SOURCE_KIND,
        },
      });
      await markWebhookEvent({
        db: args.db,
        idempotencyKey,
        processed: true,
        result: {
          status: "provisioned",
          mode: "existing",
          recordId: envelope.recordId,
          portalId: existingPortal.id,
          portalUrl,
        },
      });

      return {
        status: "existing",
        recordId: envelope.recordId,
        portalId: existingPortal.id,
        portalUrl,
      };
    }

    await updateAirtableStatus({
      airtable,
      recordId: envelope.recordId,
      config: args.config.fields,
      status: "Provisioning",
      errorMessage: "",
    });

    const portal = await provisionPortal({
      db: args.db,
      config: args.config,
      tenant,
      actorUser,
      intake: validation.intake,
      recordId: envelope.recordId,
    });
    const portalUrl = resolvePortalUrl(tenant, portal);
    portalForFailure = { portalId: portal.id, actorUserId };

    await updateAirtableStatus({
      airtable,
      recordId: envelope.recordId,
      config: args.config.fields,
      status: "Provisioning",
      portalId: portal.id,
      portalUrl,
      errorMessage: "",
    });

    const source = await ensureObservationSource({
      db: args.db,
      tenant,
      engagementId: portal.id,
      connectionRef,
      config: {
        channel: "airtable_tenant_intake",
        baseId: args.config.airtable.baseId,
        tableRef: args.config.airtable.tableRef,
        recordId: envelope.recordId,
        eventId: envelope.eventId,
      },
    });
    const consentGrantId = await ensureConsentGrant({
      db: args.db,
      tenantId: tenant.id,
      engagementId: portal.id,
      fields: Object.keys(record.fields),
    });
    const observationId = await recordObservation({
      db: args.db,
      tenantId: tenant.id,
      engagementId: portal.id,
      sourceId: source.id,
      consentGrantId,
      externalId: envelope.eventId ?? envelope.recordId,
      occurredAt: record.createdTime ?? now.toISOString(),
      rawContentJson: {
        airtable: {
          baseId: args.config.airtable.baseId,
          tableRef: args.config.airtable.tableRef,
          recordId: envelope.recordId,
          eventId: envelope.eventId,
        },
        fields: record.fields,
        normalized: {
          tenantName: validation.intake.tenantName,
          email: validation.intake.email,
          phone: validation.intake.phone,
          propertyUnit: validation.intake.propertyUnit,
          property: validation.intake.property,
          unit: validation.intake.unit,
        },
      },
    });

    await recordProvisioningAuditEvent({
      db: args.db,
      portalId: portal.id,
      actorUserId,
      payload: {
        status: "Provisioned",
        mode: "created",
        recordId: envelope.recordId,
        observationId,
        source: SOURCE_KIND,
      },
    });

    const provisionedAt = now.toISOString();
    await updateAirtableStatus({
      airtable,
      recordId: envelope.recordId,
      config: args.config.fields,
      status: "Provisioned",
      portalId: portal.id,
      portalUrl,
      provisionedAt,
      errorMessage: "",
    });

    await markWebhookEvent({
      db: args.db,
      idempotencyKey,
      processed: true,
      result: {
        status: "provisioned",
        mode: "created",
        recordId: envelope.recordId,
        portalId: portal.id,
        portalUrl,
        observationId,
      },
    });

    logger.info({ recordId: envelope.recordId, portalId: portal.id }, "Provisioned BFN tenant intake portal");
    return {
      status: "provisioned",
      recordId: envelope.recordId,
      portalId: portal.id,
      portalUrl,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to provision tenant portal";
    logger.error(
      { recordId: envelope.recordId, err: serializeError(error) },
      "BFN tenant intake provisioning failed",
    );

    try {
      await updateAirtableStatus({
        airtable,
        recordId: envelope.recordId,
        config: args.config.fields,
        status: "Failed",
        errorMessage: message,
      });
    } catch (airtableError) {
      logger.error(
        { recordId: envelope.recordId, err: serializeError(airtableError) },
        "Failed to write BFN tenant intake failure back to Airtable",
      );
    }

    if (portalForFailure) {
      await recordProvisioningAuditEvent({
        db: args.db,
        portalId: portalForFailure.portalId,
        actorUserId: portalForFailure.actorUserId,
        payload: {
          status: "Failed",
          recordId: envelope.recordId,
          errorMessage: message,
          source: SOURCE_KIND,
        },
      });
    }

    await markWebhookEvent({
      db: args.db,
      idempotencyKey,
      processed: true,
      result: {
        status: "failed",
        recordId: envelope.recordId,
        errorMessage: message,
        ...(portalForFailure ? { portalId: portalForFailure.portalId } : {}),
      },
    });

    throw error;
  }
}
