import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { generateJsonCompletion } from "@/lib/ai/client";
import {
  runImmigrationWorkspaceAssistant,
  type ImmigrationWorkspaceAssistantResult,
} from "@/lib/immigration/assistant/workspace-assistant";
import { searchImmigrationDocumentContextChunks, type ImmigrationDocumentContextMatch } from "@/lib/immigration/document-context";
import {
  chooseBestPortalAssistCatalogMatch,
  normalizePortalAssistText,
  type PortalAssistCatalogQuestion,
  type PortalAssistLabelMappingCandidate,
} from "@/lib/immigration/portal-assist/matching";
import { listSmartIntakeCanonicalFields } from "@/lib/immigration/smart-intakes/canonical-fields";
import {
  loadImmigrationCanonicalAnswerState,
  resolveImmigrationCanonicalAnswerState,
  scopeImmigrationCanonicalAnswerState,
} from "@/lib/immigration/smart-intakes/canonical-answer-service";
import { loadSmartIntakeBankWorkspace } from "@/lib/immigration/smart-intakes/bank-service";
import type {
  JsonRecord,
  SmartIntakeCanonicalAnswerRecord,
  SmartIntakeCanonicalAnswerState,
} from "@/lib/immigration/smart-intakes/types";
import {
  ensureImmigrationWorkspaceSeedForPortal,
  loadImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/service";
import { sha256Hex } from "@/lib/security/webhook-signatures";
import {
  buildFieldContextFingerprint,
  isAllowedIrccPageUrl,
  normalizeExtensionText,
} from "./registry";
import type {
  BrowserExtensionCaseSummary,
  BrowserExtensionClientMetadata,
  BrowserExtensionAssistantRequest,
  BrowserExtensionPairCompleteResponse,
  BrowserExtensionPairStartResponse,
  BrowserExtensionPersonSummary,
  BrowserExtensionPortalStatus,
  BrowserExtensionSessionContext,
  IrccConfirmFieldRequest,
  IrccEvidenceRef,
  IrccFillEventRequest,
  IrccFieldKind,
  IrccPageFieldSnapshot,
  IrccResolvePageRequest,
  IrccResolvePageResponse,
  IrccResolvedFieldSuggestion,
} from "./types";

type BrowserExtensionDb = Pick<SupabaseClient, "from" | "rpc">;

type MatterSession = {
  portalId: string;
  matterId: string;
  tenantId: string;
};

type MatterRow = {
  id: string;
  portal_id: string;
  tenant_id: string;
  display_name?: string | null;
  pathway?: string | null;
  stream?: string | null;
  file_number?: string | null;
};

type PersonRow = {
  id: string;
  display_name?: string | null;
  role_key?: string | null;
  relationship_label?: string | null;
  is_primary_contact?: boolean | null;
  accompanying?: boolean | null;
};

type MatterSeedRow = {
  client_name?: string | null;
  metadata?: unknown;
};

type PersonSeedRow = PersonRow & {
  email?: string | null;
  citizenship?: string | null;
  residence_country?: string | null;
  date_of_birth?: string | null;
  metadata?: unknown;
};

type SessionRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  matter_id: string;
  connected_output_id?: string | null;
  pairing_code_hash?: string | null;
  pairing_expires_at?: string | null;
  session_token_hash?: string | null;
  session_expires_at?: string | null;
  last_used_at?: string | null;
  revoked_at?: string | null;
  paired_by_user_id?: string | null;
  paired_at?: string | null;
  metadata?: unknown;
};

type LabelMappingRow = {
  id: string;
  normalized_label: string;
  page_signature?: string | null;
  canonical_path: string;
  confidence?: number | null;
  source_kind?: string | null;
  mapping_json?: unknown;
  acceptance_count?: number | null;
};

type ResolvedAnswer = ReturnType<typeof resolveImmigrationCanonicalAnswerState>["resolved"][number];

type CanonicalCandidate = {
  canonicalPath: string;
  label: string;
  inputType: string;
  rawValue: unknown;
  displayValue: string;
  sourceKind: ResolvedAnswer["sourceKind"];
  confirmationState: ResolvedAnswer["confirmationState"];
  hasConflict: boolean;
  personScoped: boolean;
};

type AiSynthesisFieldSuggestion = {
  fieldKey: string;
  sourceCanonicalPath: string | null;
  sourceDocumentChunkId: string | null;
  proposedValue: string | boolean | null;
  confidence: number;
  reason: string | null;
};

type AiVerificationVerdict = {
  fieldKey: string;
  verified: boolean;
  confidence: number;
  issues: string[];
};

const PAIRING_LIFETIME_MS = 10 * 60 * 1000;
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const BROWSER_EXTENSION_PORTAL_KEY = "browser_extension_ircc";
const RESOLUTION_CACHE_LIMIT = 8;
const LEARNED_LABEL_MAPPING_BATCH_SIZE = 12;

const aiSynthesisSchema = z.object({
  suggestions: z.array(z.object({
    fieldKey: z.string(),
    sourceCanonicalPath: z.string().nullable().optional().default(null),
    sourceDocumentChunkId: z.string().nullable().optional().default(null),
    proposedValue: z.union([z.string(), z.boolean(), z.null()]).optional().default(null),
    confidence: z.number().min(0).max(1).optional().default(0),
    reason: z.string().nullable().optional().default(null),
  })),
});

const aiVerificationSchema = z.object({
  verdicts: z.array(z.object({
    fieldKey: z.string(),
    verified: z.boolean(),
    confidence: z.number().min(0).max(1).optional().default(0),
    issues: z.array(z.string()).optional().default([]),
  })),
});

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function addMs(iso: string, ms: number) {
  return new Date(Date.parse(iso) + ms).toISOString();
}

function clampConfidence(value: number) {
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function chunkItems<T>(items: readonly T[], size: number) {
  if (size <= 0) {
    return [items];
  }

  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function buildPairingCode() {
  return randomBytes(4).toString("hex").toUpperCase();
}

function buildSessionToken() {
  return randomBytes(24).toString("hex");
}

function normalizePairingCode(value: string) {
  return value.replace(/[\s-]+/g, "").trim().toUpperCase();
}

function formatPairingCodeDisplay(value: string) {
  const normalized = normalizePairingCode(value);
  if (normalized.length !== 8) {
    return normalized;
  }

  return `${normalized.slice(0, 4)} ${normalized.slice(4)}`;
}

function readBrowserExtensionSessionMetadata(value: unknown) {
  const record = readRecord(value) ?? {};
  return {
    pairedByLabel: readString(record.pairedByLabel),
    pairingCodeDisplay: readString(record.pairingCodeDisplay),
    browserLabel: readString(record.browserLabel),
    clientLabel: readString(record.clientLabel),
  };
}

function isMeaningfulAnswer(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as Record<string, unknown>).length > 0;
  return false;
}

function buildEmptyCanonicalAnswerState(): SmartIntakeCanonicalAnswerState {
  return {
    records: [],
    resolved: [],
    conflicts: [],
  };
}

function hasMeaningfulCanonicalSeedValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0 && value.some((entry) => hasMeaningfulCanonicalSeedValue(entry));
  }
  if (typeof value === "object") {
    return Object.values(value as JsonRecord).some((entry) => hasMeaningfulCanonicalSeedValue(entry));
  }
  return true;
}

function splitSeedDisplayName(displayName: string | null) {
  const parts = (displayName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return {
      familyName: null,
      givenNames: null,
    };
  }

  if (parts.length === 1) {
    return {
      familyName: parts[0] ?? null,
      givenNames: null,
    };
  }

  return {
    familyName: parts[parts.length - 1] ?? null,
    givenNames: parts.slice(0, -1).join(" ") || null,
  };
}

function selectSeedPerson(
  people: readonly PersonSeedRow[],
  namespace: string,
) {
  switch (namespace) {
    case "client":
      return people.find((person) => person.role_key === "principal_applicant" || person.is_primary_contact) ?? people[0] ?? null;
    case "spouse":
      return people.find((person) => person.role_key === "spouse") ?? null;
    case "child":
      return people.find((person) => person.role_key === "child" || person.role_key === "dependent") ?? null;
    case "sponsor":
      return people.find((person) => person.role_key === "sponsor") ?? null;
    default:
      return null;
  }
}

function readSeedMetadataValue(record: JsonRecord | null, keys: readonly string[]) {
  const seedRecord = readRecord(record?.canonicalSeed) ?? record ?? {};
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(seedRecord, key)) {
      continue;
    }
    const value = seedRecord[key];
    if (hasMeaningfulCanonicalSeedValue(value)) {
      return value;
    }
  }
  return null;
}

function buildSeedMetadataKeys(value: string) {
  const camelCase = value.replace(/_([a-z0-9])/g, (_, character: string) => character.toUpperCase());
  return [...new Set([value, camelCase])];
}

function buildSeedCanonicalValue(args: {
  canonicalPath: string;
  matter: MatterSeedRow | null;
  people: readonly PersonSeedRow[];
}) {
  const [namespace, ...suffixParts] = args.canonicalPath.split(".");
  const suffix = suffixParts.join(".");
  const person = selectSeedPerson(args.people, namespace ?? "client");
  const personMetadata = readRecord(person?.metadata);
  const matterMetadata = readRecord(args.matter?.metadata);
  const spouse = selectSeedPerson(args.people, "spouse");
  const childCount = args.people.filter((candidate) => candidate.role_key === "child" || candidate.role_key === "dependent").length;
  const splitName = splitSeedDisplayName(readString(person?.display_name));
  const metadataKeys = buildSeedMetadataKeys(suffix);

  const explicitValue = (() => {
    switch (suffix) {
      case "full_name":
        return readString(person?.display_name);
      case "family_name":
        return splitName.familyName;
      case "given_names":
        return splitName.givenNames;
      case "dob":
        return readString(person?.date_of_birth)
          ?? readString(readSeedMetadataValue(personMetadata, ["dob", "dateOfBirth"]));
      case "uci":
        return readString(readSeedMetadataValue(personMetadata, ["uci"]));
      case "passport_number":
        return readString(readSeedMetadataValue(personMetadata, ["passportNumber", "passport_number"]));
      case "passport_expiry":
        return readString(readSeedMetadataValue(personMetadata, ["passportExpiry", "passport_expiry"]));
      case "sex":
        return readString(readSeedMetadataValue(personMetadata, ["sex"]));
      case "country_of_birth":
        return readString(readSeedMetadataValue(personMetadata, ["countryOfBirth", "country_of_birth"]));
      case "city_of_birth":
        return readString(readSeedMetadataValue(personMetadata, ["cityOfBirth", "city_of_birth"]));
      case "country_of_citizenship":
        return readString(person?.citizenship)
          ?? readString(readSeedMetadataValue(personMetadata, ["countryOfCitizenship", "country_of_citizenship"]));
      case "current_address":
        return readSeedMetadataValue(personMetadata, ["currentAddress", "current_address", "address"]);
      case "email":
        return readString(person?.email)
          ?? readString(readSeedMetadataValue(personMetadata, ["email"]));
      case "phone_primary":
      case "phone":
        return readString(readSeedMetadataValue(personMetadata, ["phonePrimary", "phone_primary", "phone"]));
      case "marital_status":
        return readString(readSeedMetadataValue(personMetadata, ["maritalStatus", "marital_status"]))
          ?? (namespace === "client" ? (spouse ? "Married" : "Single") : null);
      case "travel_history_10y":
        return readSeedMetadataValue(personMetadata, ["travelHistory10y", "travel_history_10y"]);
      case "application_fee_paid":
        return readSeedMetadataValue(personMetadata, ["applicationFeePaid", "application_fee_paid"])
          ?? readSeedMetadataValue(matterMetadata, ["applicationFeePaid", "application_fee_paid"]);
      case "children_count":
      case "count":
        return namespace === "children" ? childCount : null;
      case "children_list":
      case "list":
        if (namespace !== "children") {
          return null;
        }
        return args.people
          .filter((candidate) => candidate.role_key === "child" || candidate.role_key === "dependent")
          .map((candidate) => readString(candidate.display_name))
          .filter((entry): entry is string => Boolean(entry))
          .join(", ");
      case "accompanying":
        return person?.accompanying === null || person?.accompanying === undefined
          ? null
          : (person.accompanying ? "Yes" : "No");
      case "family_size_for_pof":
        return 1 + (spouse ? 1 : 0) + childCount;
      default:
        return null;
    }
  })();

  if (hasMeaningfulCanonicalSeedValue(explicitValue)) {
    return explicitValue;
  }

  if (namespace === "matter") {
    return readSeedMetadataValue(matterMetadata, metadataKeys);
  }

  return readSeedMetadataValue(personMetadata, metadataKeys)
    ?? (namespace === "client" ? readSeedMetadataValue(matterMetadata, metadataKeys) : null);
}

function buildSyntheticCanonicalAnswerRecord(args: {
  canonicalPath: string;
  answer: unknown;
  personId?: string | null;
}) : SmartIntakeCanonicalAnswerRecord | null {
  if (!hasMeaningfulCanonicalSeedValue(args.answer)) {
    return null;
  }

  const now = "2026-05-08T00:00:00.000Z";
  return {
    id: `synthetic:${args.personId ?? "__matter__"}:${args.canonicalPath}`,
    personId: readString(args.personId),
    requestId: null,
    sourceSubmissionId: null,
    sourceDocumentId: null,
    sourceKey: `synthetic:${args.personId ?? "__matter__"}:${args.canonicalPath}`,
    sourceKind: "system_backfill",
    questionId: null,
    canonicalPath: args.canonicalPath,
    answer: args.answer,
    confirmationState: "confirmed_by_rcic",
    extractedConfidence: null,
    metadata: {
      sourceSurface: "browser_extension_seed",
      sourceLabel: "Portal seed",
      synthetic: true,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function buildSeedCanonicalAnswerRecords(args: {
  canonicalPaths: readonly string[];
  state: SmartIntakeCanonicalAnswerState;
  matter: MatterSeedRow | null;
  people: readonly PersonSeedRow[];
}) : readonly SmartIntakeCanonicalAnswerRecord[] {
  const existingPaths = new Set(args.state.records.map((record) => record.canonicalPath));
  const syntheticRecords: SmartIntakeCanonicalAnswerRecord[] = [];

  [...new Set(args.canonicalPaths)]
    .map((canonicalPath) => readString(canonicalPath))
    .filter((canonicalPath): canonicalPath is string => Boolean(canonicalPath))
    .forEach((canonicalPath) => {
      if (existingPaths.has(canonicalPath)) {
        return;
      }

      const answer = buildSeedCanonicalValue({
        canonicalPath,
        matter: args.matter,
        people: args.people,
      });
      if (!hasMeaningfulCanonicalSeedValue(answer)) {
        return;
      }

      const namespace = canonicalPath.split(".")[0] ?? "client";
      const personId = selectSeedPerson(args.people, namespace)?.id ?? null;
      const syntheticRecord = buildSyntheticCanonicalAnswerRecord({
        canonicalPath,
        answer,
        personId,
      });
      if (!syntheticRecord) {
        return;
      }

      syntheticRecords.push(syntheticRecord);
      existingPaths.add(canonicalPath);
    });

  return syntheticRecords;
}

function formatStructuredValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((entry) => formatStructuredValue(entry)).filter(Boolean).join("\n");
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => {
        const childString = formatStructuredValue(child);
        return childString ? `${key.replace(/_/g, " ")}: ${childString}` : null;
      })
      .filter((entry): entry is string => Boolean(entry))
      .join(", ");
  }

  if (value == null) {
    return "";
  }

  return String(value).trim();
}

function normalizeBooleanLike(value: unknown) {
  if (typeof value === "boolean") {
    return value ? "yes" : "no";
  }

  const text = typeof value === "string" ? value.trim().toLowerCase() : typeof value === "number" ? String(value) : null;
  if (!text) {
    return null;
  }

  if (["yes", "true", "y", "1"].includes(text)) return "yes";
  if (["no", "false", "n", "0"].includes(text)) return "no";
  return null;
}

function normalizeDateString(value: unknown) {
  const text = typeof value === "string" ? value.trim() : null;
  if (!text) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  if (text.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(text.slice(0, 10))) {
    return text.slice(0, 10);
  }

  return null;
}

function isMatterScopedCanonicalPath(canonicalPath: string) {
  return canonicalPath.startsWith("matter.");
}

function normalizeOptionValue(value: string | boolean | null) {
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  return (value ?? "").trim().toLowerCase();
}

function matchOption(field: IrccPageFieldSnapshot, value: string | boolean | null) {
  const normalizedTarget = normalizeOptionValue(value);
  if (!normalizedTarget) {
    return null;
  }

  return field.options.find((option) => (
    normalizeOptionValue(option.value) === normalizedTarget
      || normalizeOptionValue(option.text) === normalizedTarget
  )) ?? null;
}

function inferDatePartHint(field: IrccPageFieldSnapshot) {
  const normalizedBundle = [
    field.fieldKey,
    field.label,
    field.section ?? "",
    ...field.nearby,
  ].map((entry) => normalizeExtensionText(entry)).join(" | ");

  if (normalizedBundle.includes("year")) return "year";
  if (normalizedBundle.includes("month")) return "month";
  if (normalizedBundle.includes("day")) return "day";
  return null;
}

function inferNamePartHint(field: IrccPageFieldSnapshot) {
  const normalizedBundle = [
    field.fieldKey,
    field.label,
    field.section ?? "",
    ...field.nearby,
  ].map((entry) => normalizeExtensionText(entry)).join(" | ");

  if (normalizedBundle.includes("family name") || normalizedBundle.includes("last name") || normalizedBundle.includes("surname")) {
    return "family" as const;
  }
  if (normalizedBundle.includes("given name") || normalizedBundle.includes("given names") || normalizedBundle.includes("first name")) {
    return "given" as const;
  }
  return null;
}

function splitNameValue(value: string) {
  const tokens = value
    .trim()
    .split(/\s+/g)
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (tokens.length < 2) {
    return null;
  }

  return {
    family: tokens[tokens.length - 1] ?? value.trim(),
    given: tokens.slice(0, -1).join(" "),
  };
}

function formatResolvedValueForField(args: {
  field: IrccPageFieldSnapshot;
  rawValue: unknown;
}) : { value: string | boolean | null; displayValue: string | null } | null {
  if (!isMeaningfulAnswer(args.rawValue)) {
    return null;
  }

  if (args.field.kind === "checkbox") {
    const normalized = normalizeBooleanLike(args.rawValue);
    if (normalized !== "yes") {
      return null;
    }
    return {
      value: true,
      displayValue: "Yes",
    };
  }

  if (args.field.kind === "radio") {
    const normalized = normalizeBooleanLike(args.rawValue) ?? formatStructuredValue(args.rawValue);
    const option = matchOption(args.field, normalized);
    if (option) {
      return {
        value: option.value,
        displayValue: option.text,
      };
    }
    return normalized
      ? {
          value: normalized,
          displayValue: normalized,
        }
      : null;
  }

  if (args.field.kind === "select") {
    const isoDate = normalizeDateString(args.rawValue);
    if (isoDate) {
      const [year, month, day] = isoDate.split("-");
      const datePartHint = inferDatePartHint(args.field);
      const partValue = datePartHint === "year"
        ? year
        : datePartHint === "month"
          ? month
          : datePartHint === "day"
            ? day
            : null;
      if (partValue) {
        const option = matchOption(args.field, partValue)
          ?? matchOption(args.field, String(Number.parseInt(partValue, 10)))
          ?? matchOption(args.field, new Date(`${year}-${month}-${day}T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" }))
          ?? matchOption(args.field, new Date(`${year}-${month}-${day}T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" }));
        if (option) {
          return {
            value: option.value,
            displayValue: option.text,
          };
        }
      }
    }

    const scalar = normalizeBooleanLike(args.rawValue) ?? formatStructuredValue(args.rawValue);
    const option = matchOption(args.field, scalar);
    return option
      ? {
          value: option.value,
          displayValue: option.text,
        }
      : null;
  }

  const scalar = (() => {
    if (typeof args.rawValue === "boolean") {
      return args.rawValue ? "Yes" : "No";
    }

    const isoDate = normalizeDateString(args.rawValue);
    if (isoDate) {
      return isoDate;
    }

    return formatStructuredValue(args.rawValue);
  })();

  if (!scalar) {
    return null;
  }

  if (args.field.maxLength && scalar.length > args.field.maxLength) {
    return null;
  }

  const namePartHint = inferNamePartHint(args.field);
  if (namePartHint && typeof args.rawValue === "string") {
    const split = splitNameValue(args.rawValue);
    const splitValue = split?.[namePartHint] ?? null;
    if (splitValue && (!args.field.maxLength || splitValue.length <= args.field.maxLength)) {
      return {
        value: splitValue,
        displayValue: splitValue,
      };
    }
  }

  return {
    value: scalar,
    displayValue: scalar,
  };
}

function buildPeopleSummary(rows: readonly PersonRow[]): readonly BrowserExtensionPersonSummary[] {
  return rows.map((row) => ({
    id: String(row.id),
    displayName: readString(row.display_name) ?? "Unnamed person",
    roleKey: readString(row.role_key),
    relationshipLabel: readString(row.relationship_label),
    isPrimaryContact: row.is_primary_contact === true,
    accompanying: row.accompanying !== false,
  }));
}

function buildSourceSummary(args: {
  canonicalPath: string;
  label: string;
  resolved: ResolvedAnswer;
  usedMatterFallback: boolean;
}): IrccEvidenceRef {
  const personId = args.resolved.supportingAnswers.find((entry) => typeof entry.personId === "string")?.personId ?? null;
  return {
    type: "canonical_answer",
    label: args.label,
    canonicalPath: args.canonicalPath,
    personId,
    confidence: args.usedMatterFallback ? 0.72 : 0.92,
    metadata: {
      sourceKind: args.resolved.sourceKind,
      confirmationState: args.resolved.confirmationState,
      hasConflict: args.resolved.hasConflict,
    },
  };
}

function buildLearnedMappingEvidence(mapping: PortalAssistLabelMappingCandidate): IrccEvidenceRef {
  return {
    type: "learned_mapping",
    label: "Learned browser-extension mapping",
    canonicalPath: mapping.canonicalPath,
    confidence: mapping.confidence,
    metadata: {
      sourceKind: mapping.sourceKind,
      mappingId: mapping.id ?? null,
    },
  };
}

function buildDocumentEvidence(match: ImmigrationDocumentContextMatch): IrccEvidenceRef {
  return {
    type: "document_chunk",
    label: match.label,
    documentId: match.sourceDocumentId,
    personId: match.personId,
    chunkId: match.chunkId,
    snippet: match.content,
    similarity: match.similarity,
    metadata: {
      sourceKind: match.sourceKind,
      documentClassification: match.documentClassification,
    },
  };
}

function buildMappingPageSignature(pageSignature: string, field: Pick<IrccPageFieldSnapshot, "kind" | "nearbyTextHash" | "optionSignature">) {
  return `${pageSignature}::${buildFieldContextFingerprint({
    kind: field.kind,
    nearbyTextHash: field.nearbyTextHash,
    optionSignature: field.optionSignature,
  })}`;
}

function resolveFieldLookupLabel(field: IrccPageFieldSnapshot) {
  const label = readString(field.label) ?? "Field";
  const normalizedLabel = normalizeExtensionText(label);
  const generic = normalizedLabel.length === 0
    || normalizedLabel.startsWith("select ")
    || ["year", "month", "day", "please make a selection"].includes(normalizedLabel);

  if (!generic) {
    return label;
  }

  const nearby = field.nearby.find((entry) => {
    const normalized = normalizeExtensionText(entry);
    return normalized.length > 0 && normalized !== normalizedLabel && !normalized.startsWith("select ");
  });
  return nearby ?? field.section ?? label;
}

async function resolveMatterSession(args: {
  db: BrowserExtensionDb;
  portalId: string;
  tenantId: string;
}) : Promise<MatterSession> {
  await ensureImmigrationWorkspaceSeedForPortal({
    db: args.db as never,
    portalId: args.portalId,
  });

  const result = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, portal_id")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (result.error || !result.data?.id || !result.data.tenant_id) {
    throw new Error(result.error?.message || "Failed to resolve immigration matter.");
  }
  if (String(result.data.tenant_id) !== args.tenantId) {
    throw new Error("This matter does not belong to the authenticated tenant.");
  }

  return {
    portalId: String(result.data.portal_id ?? args.portalId),
    matterId: String(result.data.id),
    tenantId: String(result.data.tenant_id),
  };
}

async function loadMatterSummary(args: {
  db: BrowserExtensionDb;
  matterId: string;
}) : Promise<BrowserExtensionCaseSummary> {
  const result = await args.db
    .from("immigration_matters")
    .select("id, portal_id, tenant_id, display_name, pathway, stream, file_number")
    .eq("id", args.matterId)
    .maybeSingle();

  if (result.error || !result.data?.id || !result.data.portal_id) {
    throw new Error(result.error?.message || "Failed to load immigration matter summary.");
  }

  const row = result.data as MatterRow;
  return {
    portalId: String(row.portal_id),
    matterId: String(row.id),
    displayName: readString(row.display_name) ?? "Immigration case",
    pathway: readString(row.pathway),
    stream: readString(row.stream),
    fileNumber: readString(row.file_number),
  };
}

async function loadMatterPeople(args: {
  db: BrowserExtensionDb;
  matterId: string;
}) {
  const result = await args.db
    .from("immigration_people")
    .select("id, display_name, role_key, relationship_label, is_primary_contact, accompanying")
    .eq("matter_id", args.matterId)
    .order("is_primary_contact", { ascending: false })
    .order("display_name", { ascending: true });

  if (result.error) {
    throw new Error(result.error.message || "Failed to load immigration case people.");
  }

  return buildPeopleSummary((result.data ?? []) as PersonRow[]);
}

async function loadMatterSeedInputs(args: {
  db: BrowserExtensionDb;
  matterId: string;
}) {
  const [{ data: matterRow, error: matterError }, { data: peopleRows, error: peopleError }] = await Promise.all([
    args.db
      .from("immigration_matters")
      .select("client_name, metadata")
      .eq("id", args.matterId)
      .maybeSingle(),
    args.db
      .from("immigration_people")
      .select("id, role_key, display_name, email, citizenship, residence_country, date_of_birth, relationship_label, is_primary_contact, accompanying, metadata")
      .eq("matter_id", args.matterId)
      .order("is_primary_contact", { ascending: false })
      .order("display_name", { ascending: true }),
  ]);

  if (matterError) {
    throw new Error(matterError.message || "Failed to load immigration matter seed metadata.");
  }
  if (peopleError) {
    throw new Error(peopleError.message || "Failed to load immigration matter seed people.");
  }

  return {
    matter: (matterRow ?? null) as MatterSeedRow | null,
    people: ((peopleRows ?? []) as PersonSeedRow[]),
  };
}

function buildFallbackMatterSummary(session: SessionRow): BrowserExtensionCaseSummary {
  return {
    portalId: String(session.portal_id),
    matterId: String(session.matter_id),
    displayName: "Immigration case",
    pathway: null,
    stream: null,
    fileNumber: null,
  };
}

async function revokeActiveSessionsForMatter(args: {
  db: BrowserExtensionDb;
  matterId: string;
  tenantId: string;
  nowIso: string;
}) {
  const result = await args.db
    .from("immigration_browser_extension_sessions")
    .update({
      revoked_at: args.nowIso,
      updated_at: args.nowIso,
    })
    .eq("matter_id", args.matterId)
    .eq("tenant_id", args.tenantId)
    .is("revoked_at", null);

  if (result.error) {
    throw new Error(result.error.message || "Failed to revoke active browser extension sessions.");
  }
}

async function recordActivityEvent(args: {
  db: BrowserExtensionDb;
  tenantId: string;
  portalId: string;
  matterId: string;
  eventType: string;
  summary: string;
  actorId?: string | null;
  actorType: string;
  personId?: string | null;
  payload?: JsonRecord;
}) {
  const result = await args.db
    .from("immigration_activity_events")
    .insert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      matter_id: args.matterId,
      person_id: args.personId ?? null,
      actor_id: args.actorId ?? null,
      actor_type: args.actorType,
      event_type: args.eventType,
      summary: args.summary,
      payload_json: args.payload ?? {},
    });

  if (result.error) {
    throw new Error(result.error.message || "Failed to record browser extension activity.");
  }
}

async function requireActiveExtensionSession(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  nowIso: string;
  touch?: boolean;
}) {
  const result = await args.db
    .from("immigration_browser_extension_sessions")
    .select("id, tenant_id, portal_id, matter_id, connected_output_id, pairing_code_hash, pairing_expires_at, session_token_hash, session_expires_at, last_used_at, revoked_at, paired_by_user_id, paired_at, metadata")
    .eq("session_token_hash", sha256Hex(args.sessionToken))
    .maybeSingle();

  if (result.error || !result.data?.id) {
    throw new Error("Invalid browser extension session.");
  }

  const row = result.data as SessionRow;
  if (readString(row.revoked_at)) {
    throw new Error("This browser extension session has been revoked.");
  }

  const sessionExpiresAt = readString(row.session_expires_at);
  if (!sessionExpiresAt || Date.parse(sessionExpiresAt) <= Date.parse(args.nowIso)) {
    throw new Error("This browser extension session has expired.");
  }

  if (args.touch !== false) {
    const updateResult = await args.db
      .from("immigration_browser_extension_sessions")
      .update({ last_used_at: args.nowIso, updated_at: args.nowIso })
      .eq("id", row.id);

    if (updateResult.error) {
      throw new Error(updateResult.error.message || "Failed to refresh browser extension session activity.");
    }
  }

  return row;
}

async function buildSessionContext(args: {
  db: BrowserExtensionDb;
  session: SessionRow;
}) : Promise<BrowserExtensionSessionContext> {
  const [caseSummary, people] = await Promise.all([
    loadMatterSummary({
      db: args.db,
      matterId: args.session.matter_id,
    }),
    loadMatterPeople({
      db: args.db,
      matterId: args.session.matter_id,
    }),
  ]);

  return {
    portalId: String(args.session.portal_id),
    matterId: String(args.session.matter_id),
    caseSummary,
    people,
    defaultPersonId: people.find((person) => person.isPrimaryContact)?.id ?? people[0]?.id ?? null,
    sessionExpiresAt: readString(args.session.session_expires_at) ?? new Date(0).toISOString(),
  };
}

async function loadCatalogQuestions(args: {
  db: BrowserExtensionDb;
  tenantId: string;
}) {
  const questions: PortalAssistCatalogQuestion[] = [];

  try {
    const workspace = await loadSmartIntakeBankWorkspace({
      db: args.db as never,
      tenantId: args.tenantId,
    });

    workspace.questions.forEach((question) => {
      questions.push({
        canonicalPath: question.canonicalIdentifier,
        prompt: question.prompt,
        inputType: question.inputType,
        options: question.options.map((option) => ({
          id: option.id,
          label: option.label,
        })),
      });
    });
  } catch {
    // Fall back to in-repo canonical field hints when the SQL-backed bank is unavailable.
  }

  if (questions.length > 0) {
    return questions;
  }

  return listSmartIntakeCanonicalFields().map((field) => ({
    canonicalPath: field.path,
    prompt: field.label,
    inputType: field.type === "single_select" ? "select" : field.type,
    options: field.options?.map((option) => ({
      id: option.id,
      label: option.label,
    })) ?? [],
  }));
}

async function loadLearnedLabelMappings(args: {
  db: BrowserExtensionDb;
  tenantId: string;
  pageSignature: string;
  fields: readonly IrccPageFieldSnapshot[];
}) {
  const queries = args.fields.map((field) => ({
    normalizedLabel: normalizePortalAssistText(resolveFieldLookupLabel(field)),
    pageSignature: buildMappingPageSignature(args.pageSignature, field),
  })).filter((entry) => entry.normalizedLabel.length > 0);

  if (queries.length === 0) {
    return new Map<string, PortalAssistLabelMappingCandidate[]>();
  }

  const labelsByPageSignature = new Map<string, Set<string>>();
  queries.forEach((entry) => {
    const labels = labelsByPageSignature.get(entry.pageSignature) ?? new Set<string>();
    labels.add(entry.normalizedLabel);
    labelsByPageSignature.set(entry.pageSignature, labels);
  });

  const batches = chunkItems(
    [...labelsByPageSignature.entries()],
    LEARNED_LABEL_MAPPING_BATCH_SIZE,
  );
  const results = await Promise.all(batches.map(async (batch) => {
    const pageSignatures = batch.map(([pageSignature]) => pageSignature);
    const normalizedLabels = [...new Set(batch.flatMap(([, labels]) => [...labels]))];
    const query = await args.db
      .from("immigration_portal_assist_label_mappings")
      .select("id, normalized_label, page_signature, canonical_path, confidence, source_kind, mapping_json, metadata_json, acceptance_count")
      .eq("tenant_id", args.tenantId)
      .eq("portal_key", BROWSER_EXTENSION_PORTAL_KEY)
      .in("normalized_label", normalizedLabels)
      .in("page_signature", pageSignatures);

    if (query.error) {
      throw new Error(query.error.message || "Failed to load browser-extension label mappings.");
    }

    return (query.data ?? []) as LabelMappingRow[];
  }));

  const rowById = new Map<string, LabelMappingRow>();
  results.flat().forEach((row) => {
    rowById.set(row.id, row);
  });
  const rows = [...rowById.values()];
  const byKey = new Map<string, PortalAssistLabelMappingCandidate[]>();
  rows.forEach((row) => {
    const normalizedLabel = normalizePortalAssistText(row.normalized_label);
    const pageSignature = readString(row.page_signature) ?? "";
    const key = `${normalizedLabel}::${pageSignature}`;
    const existing = byKey.get(key) ?? [];
    existing.push({
      id: row.id,
      canonicalPath: row.canonical_path,
      pageSignature,
      confidence: clampConfidence(readNumber(row.confidence) ?? 0.5),
      sourceKind: readString(row.source_kind) ?? "accepted_suggestion",
      mappingJson: readRecord(row.mapping_json) ?? {},
    });
    byKey.set(key, existing);
  });

  byKey.forEach((value, key) => {
    byKey.set(key, value.sort((left, right) => right.confidence - left.confidence));
  });

  return byKey;
}

function selectResolvedAnswer(args: {
  personResolvedByPath: ReadonlyMap<string, ResolvedAnswer>;
  matterResolvedByPath: ReadonlyMap<string, ResolvedAnswer>;
  canonicalPath: string;
}) {
  const person = args.personResolvedByPath.get(args.canonicalPath);
  if (person && isMeaningfulAnswer(person.answer)) {
    return {
      answer: person,
      usedMatterFallback: false,
    };
  }

  const suffixIndex = args.canonicalPath.indexOf(".");
  const canonicalSuffix = suffixIndex >= 0 ? args.canonicalPath.slice(suffixIndex) : null;
  if (canonicalSuffix) {
    const scopedVariant = [...args.personResolvedByPath.values()].find((entry) => (
      entry.canonicalPath.endsWith(canonicalSuffix) && isMeaningfulAnswer(entry.answer)
    ));
    if (scopedVariant) {
      return {
        answer: scopedVariant,
        usedMatterFallback: false,
      };
    }
  }

  if (!isMatterScopedCanonicalPath(args.canonicalPath)) {
    return null;
  }

  const matter = args.matterResolvedByPath.get(args.canonicalPath);
  if (matter && isMeaningfulAnswer(matter.answer)) {
    return {
      answer: matter,
      usedMatterFallback: true,
    };
  }

  return null;
}

function buildCanonicalCandidatePool(args: {
  state: SmartIntakeCanonicalAnswerState;
  personId: string;
  catalogByPath: ReadonlyMap<string, PortalAssistCatalogQuestion>;
}) {
  const personOnlyState = resolveImmigrationCanonicalAnswerState(
    args.state.records.filter((record) => record.personId === args.personId) as readonly SmartIntakeCanonicalAnswerRecord[],
  );
  const matterOnlyState = scopeImmigrationCanonicalAnswerState({
    state: args.state,
    personId: null,
  });

  const personResolvedByPath = new Map(personOnlyState.resolved.map((entry) => [entry.canonicalPath, entry] as const));
  const matterResolvedByPath = new Map(
    matterOnlyState.resolved
      .filter((entry) => isMatterScopedCanonicalPath(entry.canonicalPath))
      .map((entry) => [entry.canonicalPath, entry] as const),
  );

  const candidateByPath = new Map<string, CanonicalCandidate>();
  [...personResolvedByPath.values(), ...matterResolvedByPath.values()].forEach((entry) => {
    if (!isMeaningfulAnswer(entry.answer)) {
      return;
    }

    const question = args.catalogByPath.get(entry.canonicalPath);
    candidateByPath.set(entry.canonicalPath, {
      canonicalPath: entry.canonicalPath,
      label: question?.prompt ?? entry.canonicalPath,
      inputType: question?.inputType ?? "text",
      rawValue: entry.answer,
      displayValue: formatStructuredValue(entry.answer),
      sourceKind: entry.sourceKind,
      confirmationState: entry.confirmationState,
      hasConflict: entry.hasConflict,
      personScoped: entry.supportingAnswers.some((answer) => answer.personId === args.personId),
    });
  });

  return {
    personResolvedByPath,
    matterResolvedByPath,
    candidateByPath,
  };
}

function classifyResolutionStatus(args: {
  value: string | boolean | null;
  verified: boolean;
  confidence: number;
}) {
  if (args.value == null || !args.verified || args.confidence < 0.6) {
    return "unresolved" as const;
  }

  if (args.confidence >= 0.85) {
    return "fill_ready" as const;
  }

  return "suggest_only" as const;
}

async function loadCaseDocumentEvidence(args: {
  db: BrowserExtensionDb;
  portalId: string;
  matterId: string;
  personId: string;
  page: IrccResolvePageRequest["page"];
  personLabel: string;
}) {
  const queryParts = [
    args.personLabel,
    args.page.pageTitle ?? null,
    ...args.page.headings,
    ...args.page.fields.map((field) => resolveFieldLookupLabel(field)),
  ].map((entry) => readString(entry)).filter((entry): entry is string => Boolean(entry));

  if (queryParts.length === 0) {
    return [] as ImmigrationDocumentContextMatch[];
  }

  const matches = await searchImmigrationDocumentContextChunks({
    db: args.db as SupabaseClient,
    portalId: args.portalId,
    matterId: args.matterId,
    personId: args.personId,
    includeMatterWide: true,
    query: queryParts.join("\n"),
    matchCount: 6,
  }).catch(() => []);

  return [...matches].sort((left, right) => {
    const leftRank = left.personId === args.personId ? 0 : left.personId == null ? 1 : 2;
    const rightRank = right.personId === args.personId ? 0 : right.personId == null ? 1 : 2;
    return leftRank - rightRank || right.similarity - left.similarity;
  }).slice(0, 6);
}

function collectPageCanonicalPaths(args: {
  pageSignature: string;
  fields: readonly IrccPageFieldSnapshot[];
  learnedMappings: ReadonlyMap<string, PortalAssistLabelMappingCandidate[]>;
  catalogQuestions: readonly PortalAssistCatalogQuestion[];
}) {
  const canonicalPaths = new Set<string>();
  const addCanonicalPathVariants = (canonicalPath: string | null | undefined) => {
    const normalizedPath = readString(canonicalPath);
    if (!normalizedPath) {
      return;
    }

    canonicalPaths.add(normalizedPath);
    const [namespace, ...suffixParts] = normalizedPath.split(".");
    const suffix = suffixParts.join(".");
    if (!suffix || namespace === "matter") {
      return;
    }

    ["client", "spouse", "child", "sponsor"].forEach((candidateNamespace) => {
      canonicalPaths.add(`${candidateNamespace}.${suffix}`);
    });
  };

  args.fields.forEach((field) => {
    const lookupLabel = resolveFieldLookupLabel(field);
    const normalizedLookupLabel = normalizePortalAssistText(lookupLabel);
    const learnedMapping = args.learnedMappings.get(
      `${normalizedLookupLabel}::${buildMappingPageSignature(args.pageSignature, field)}`,
    )?.[0] ?? null;
    addCanonicalPathVariants(learnedMapping?.canonicalPath);

    const catalogMatch = chooseBestPortalAssistCatalogMatch({
      field: { label: lookupLabel },
      questions: args.catalogQuestions,
    });
    addCanonicalPathVariants(catalogMatch?.canonicalPath);
  });

  if (canonicalPaths.size > 0) {
    return [...canonicalPaths];
  }

  return [...new Set(args.catalogQuestions.map((question) => question.canonicalPath))];
}

async function loadCanonicalAnswerStateWithSeedFallback(args: {
  db: BrowserExtensionDb;
  matterId: string;
  pageSignature: string;
  fields: readonly IrccPageFieldSnapshot[];
  catalogQuestions: readonly PortalAssistCatalogQuestion[];
  learnedMappings: ReadonlyMap<string, PortalAssistLabelMappingCandidate[]>;
}) {
  const canonicalPaths = collectPageCanonicalPaths({
    pageSignature: args.pageSignature,
    fields: args.fields,
    learnedMappings: args.learnedMappings,
    catalogQuestions: args.catalogQuestions,
  });

  if (canonicalPaths.length === 0) {
    return buildEmptyCanonicalAnswerState();
  }

  let baseState = buildEmptyCanonicalAnswerState();
  try {
    baseState = await loadImmigrationCanonicalAnswerState({
      db: args.db,
      matterId: args.matterId,
      canonicalPaths,
    });
  } catch (error) {
    console.warn("Browser extension canonical-answer load failed; attempting seed fallback.", error);
  }

  const resolvedPaths = new Set(baseState.resolved.map((entry) => entry.canonicalPath));
  const missingCanonicalPaths = canonicalPaths.filter((canonicalPath) => !resolvedPaths.has(canonicalPath));
  if (missingCanonicalPaths.length === 0) {
    return baseState;
  }

  try {
    const { matter, people } = await loadMatterSeedInputs({
      db: args.db,
      matterId: args.matterId,
    });
    const syntheticRecords = buildSeedCanonicalAnswerRecords({
      canonicalPaths: missingCanonicalPaths,
      state: baseState,
      matter,
      people,
    });

    return syntheticRecords.length > 0
      ? resolveImmigrationCanonicalAnswerState([
          ...baseState.records,
          ...syntheticRecords,
        ])
      : baseState;
  } catch (error) {
    console.warn("Browser extension seed fallback failed; continuing without synthesized answers.", error);
    return baseState;
  }
}

function buildDeterministicSuggestion(args: {
  field: IrccPageFieldSnapshot;
  pageSignature: string;
  learnedMappings: ReadonlyMap<string, PortalAssistLabelMappingCandidate[]>;
  catalogQuestions: readonly PortalAssistCatalogQuestion[];
  catalogByPath: ReadonlyMap<string, PortalAssistCatalogQuestion>;
  personResolvedByPath: ReadonlyMap<string, ResolvedAnswer>;
  matterResolvedByPath: ReadonlyMap<string, ResolvedAnswer>;
}) : IrccResolvedFieldSuggestion | null {
  const lookupLabel = resolveFieldLookupLabel(args.field);
  const normalizedLookupLabel = normalizePortalAssistText(lookupLabel);
  const learnedMappings = args.learnedMappings.get(`${normalizedLookupLabel}::${buildMappingPageSignature(args.pageSignature, args.field)}`) ?? [];
  const learnedMapping = learnedMappings[0] ?? null;
  const catalogMatch = learnedMapping
    ? null
    : chooseBestPortalAssistCatalogMatch({
        field: { label: lookupLabel },
        questions: args.catalogQuestions,
      });

  const canonicalPath = learnedMapping?.canonicalPath ?? catalogMatch?.canonicalPath ?? null;
  if (!canonicalPath) {
    return null;
  }

  const selected = selectResolvedAnswer({
    personResolvedByPath: args.personResolvedByPath,
    matterResolvedByPath: args.matterResolvedByPath,
    canonicalPath,
  });

  if (!selected) {
    return null;
  }

  const formatted = formatResolvedValueForField({
    field: args.field,
    rawValue: selected.answer.answer,
  });
  if (!formatted) {
    return null;
  }

  const sourceCanonicalPath = selected.answer.canonicalPath;
  const sourceLabel = args.catalogByPath.get(sourceCanonicalPath)?.prompt
    ?? args.catalogByPath.get(canonicalPath)?.prompt
    ?? sourceCanonicalPath;
  let confidence = learnedMapping?.confidence ?? catalogMatch?.confidence ?? 0.62;
  if (selected.usedMatterFallback) {
    confidence -= 0.08;
  }
  if (selected.answer.hasConflict) {
    confidence -= 0.18;
  }
  if (!learnedMapping && normalizeExtensionText(lookupLabel) !== args.field.normalizedLabel) {
    confidence -= 0.05;
  }
  confidence = clampConfidence(confidence);

  const evidence: IrccEvidenceRef[] = [
    buildSourceSummary({
      canonicalPath,
      label: sourceLabel,
      resolved: selected.answer,
      usedMatterFallback: selected.usedMatterFallback,
    }),
  ];
  if (learnedMapping) {
    evidence.push(buildLearnedMappingEvidence(learnedMapping));
  }

  const verified = formatted.value != null;
  return {
    fieldKey: args.field.fieldKey,
    label: args.field.label,
    kind: args.field.kind,
    locator: args.field.locator,
    status: classifyResolutionStatus({
      value: formatted.value,
      verified,
      confidence,
    }),
    value: formatted.value,
    displayValue: formatted.displayValue,
    confidence,
    verified,
    reason: learnedMapping
      ? "Matched a learned field mapping and resolved a scoped case value."
      : "Matched the field against the canonical case bank.",
    sourceCanonicalPath: sourceCanonicalPath,
    sourceKind: selected.answer.sourceKind,
    confirmationState: selected.answer.confirmationState,
    hasConflict: selected.answer.hasConflict,
    usedMatterFallback: selected.usedMatterFallback,
    normalizedLabel: normalizedLookupLabel,
    nearbyTextHash: args.field.nearbyTextHash,
    optionSignature: args.field.optionSignature,
    evidence,
  };
}

async function runAiSynthesis(args: {
  tenantId: string;
  caseSummary: BrowserExtensionCaseSummary;
  person: BrowserExtensionPersonSummary;
  page: IrccResolvePageRequest["page"];
  targetFields: readonly IrccPageFieldSnapshot[];
  candidatePool: readonly CanonicalCandidate[];
  evidenceMatches: readonly ImmigrationDocumentContextMatch[];
}) {
  if (args.targetFields.length === 0) {
    return [] as AiSynthesisFieldSuggestion[];
  }

  const response = await generateJsonCompletion<z.infer<typeof aiSynthesisSchema>>({
    tenantId: args.tenantId,
    purpose: "browser_extension_dynamic_resolution",
    preferredProviders: ["openai", "anthropic"],
    temperature: 0,
    systemPrompt: [
      "You resolve IRCC form fields for a browser extension using ONLY the provided scoped case facts and document snippets.",
      "Do not invent information.",
      "Never use facts for any person other than the selected case member.",
      "Prefer sourceCanonicalPath when a canonical case fact matches the field.",
      "Only use sourceDocumentChunkId when no canonical case fact is sufficient.",
      "Return JSON only.",
    ].join("\n"),
    messages: [{
      role: "user",
      content: JSON.stringify({
        caseSummary: args.caseSummary,
        selectedPerson: args.person,
        page: {
          pageUrl: args.page.pageUrl,
          pageTitle: args.page.pageTitle,
          pageSignature: args.page.pageSignature,
          headings: args.page.headings,
        },
        targetFields: args.targetFields.map((field) => ({
          fieldKey: field.fieldKey,
          label: field.label,
          kind: field.kind,
          section: field.section,
          nearby: field.nearby,
          options: field.options.slice(0, 25),
        })),
        canonicalCandidates: args.candidatePool.map((candidate) => ({
          canonicalPath: candidate.canonicalPath,
          label: candidate.label,
          value: candidate.displayValue,
          sourceKind: candidate.sourceKind,
          confirmationState: candidate.confirmationState,
          personScoped: candidate.personScoped,
        })),
        documentSnippets: args.evidenceMatches.map((match) => ({
          chunkId: match.chunkId,
          label: match.label,
          personId: match.personId,
          similarity: match.similarity,
          content: match.content,
        })),
        outputContract: {
          suggestions: [{
            fieldKey: "string",
            sourceCanonicalPath: "string|null",
            sourceDocumentChunkId: "string|null",
            proposedValue: "string|boolean|null",
            confidence: "number 0..1",
            reason: "string|null",
          }],
        },
      }),
    }],
  });

  const parsed = aiSynthesisSchema.safeParse(response.value);
  if (!parsed.success) {
    return [];
  }

  return parsed.data.suggestions.map((suggestion) => ({
    fieldKey: suggestion.fieldKey,
    sourceCanonicalPath: suggestion.sourceCanonicalPath,
    sourceDocumentChunkId: suggestion.sourceDocumentChunkId,
    proposedValue: suggestion.proposedValue,
    confidence: clampConfidence(suggestion.confidence),
    reason: suggestion.reason,
  }));
}

async function runAiVerification(args: {
  tenantId: string;
  caseSummary: BrowserExtensionCaseSummary;
  person: BrowserExtensionPersonSummary;
  targetFields: readonly IrccPageFieldSnapshot[];
  synthesizedSuggestions: readonly AiSynthesisFieldSuggestion[];
  candidatePool: readonly CanonicalCandidate[];
  evidenceMatches: readonly ImmigrationDocumentContextMatch[];
}) {
  if (args.synthesizedSuggestions.length === 0) {
    return new Map<string, AiVerificationVerdict>();
  }

  const response = await generateJsonCompletion<z.infer<typeof aiVerificationSchema>>({
    tenantId: args.tenantId,
    purpose: "browser_extension_dynamic_verification",
    preferredProviders: ["openai", "anthropic"],
    temperature: 0,
    systemPrompt: [
      "You verify proposed IRCC browser-extension autofill mappings.",
      "Only mark a suggestion verified when the selected person scope is correct, evidence exists, and the field type/options are compatible.",
      "Return JSON only.",
    ].join("\n"),
    messages: [{
      role: "user",
      content: JSON.stringify({
        caseSummary: args.caseSummary,
        selectedPerson: args.person,
        targetFields: args.targetFields,
        synthesizedSuggestions: args.synthesizedSuggestions,
        canonicalCandidates: args.candidatePool.map((candidate) => ({
          canonicalPath: candidate.canonicalPath,
          label: candidate.label,
          value: candidate.displayValue,
          personScoped: candidate.personScoped,
        })),
        documentSnippets: args.evidenceMatches.map((match) => ({
          chunkId: match.chunkId,
          personId: match.personId,
          similarity: match.similarity,
          content: match.content,
        })),
        outputContract: {
          verdicts: [{
            fieldKey: "string",
            verified: "boolean",
            confidence: "number 0..1",
            issues: ["string"],
          }],
        },
      }),
    }],
  });

  const parsed = aiVerificationSchema.safeParse(response.value);
  if (!parsed.success) {
    return new Map<string, AiVerificationVerdict>();
  }

  return new Map(parsed.data.verdicts.map((verdict) => [verdict.fieldKey, {
    fieldKey: verdict.fieldKey,
    verified: verdict.verified,
    confidence: clampConfidence(verdict.confidence),
    issues: verdict.issues,
  }] as const));
}

function buildAiSuggestion(args: {
  field: IrccPageFieldSnapshot;
  synthesized: AiSynthesisFieldSuggestion;
  verification: AiVerificationVerdict | null;
  candidateByPath: ReadonlyMap<string, CanonicalCandidate>;
  documentMatchesByChunkId: ReadonlyMap<string, ImmigrationDocumentContextMatch>;
}) : IrccResolvedFieldSuggestion | null {
  const canonicalCandidate = args.synthesized.sourceCanonicalPath
    ? args.candidateByPath.get(args.synthesized.sourceCanonicalPath)
    : null;
  const documentMatch = args.synthesized.sourceDocumentChunkId
    ? args.documentMatchesByChunkId.get(args.synthesized.sourceDocumentChunkId)
    : null;

  const formatted = canonicalCandidate
    ? formatResolvedValueForField({
        field: args.field,
        rawValue: canonicalCandidate.rawValue,
      })
    : formatResolvedValueForField({
        field: args.field,
        rawValue: args.synthesized.proposedValue,
      });

  if (!formatted) {
    return null;
  }

  const localVerified = Boolean(
    canonicalCandidate
      || documentMatch,
  );
  const aiVerified = args.verification?.verified ?? false;
  const verified = localVerified && aiVerified;
  let confidence = clampConfidence(Math.min(
    args.synthesized.confidence,
    args.verification?.confidence ?? args.synthesized.confidence,
  ));
  if (documentMatch && !canonicalCandidate) {
    confidence = clampConfidence(Math.min(confidence, documentMatch.similarity >= 0.9 ? confidence : 0.84));
  }

  const evidence: IrccEvidenceRef[] = [];
  if (canonicalCandidate) {
    evidence.push({
      type: "canonical_answer",
      label: canonicalCandidate.label,
      canonicalPath: canonicalCandidate.canonicalPath,
      confidence,
      metadata: {
        sourceKind: canonicalCandidate.sourceKind,
        confirmationState: canonicalCandidate.confirmationState,
      },
    });
  }
  if (documentMatch) {
    evidence.push(buildDocumentEvidence(documentMatch));
  }
  if (args.verification) {
    evidence.push({
      type: "ai_verification",
      label: "AI verification pass",
      confidence: args.verification.confidence,
      metadata: {
        issues: args.verification.issues,
      },
    });
  }

  const status = classifyResolutionStatus({
    value: formatted.value,
    verified,
    confidence,
  });

  return {
    fieldKey: args.field.fieldKey,
    label: args.field.label,
    kind: args.field.kind,
    locator: args.field.locator,
    status,
    value: formatted.value,
    displayValue: formatted.displayValue,
    confidence,
    verified,
    reason: args.verification?.issues?.length
      ? args.verification.issues.join(" ")
      : args.synthesized.reason,
    sourceCanonicalPath: canonicalCandidate?.canonicalPath ?? null,
    sourceKind: canonicalCandidate?.sourceKind ?? (documentMatch ? "document_context" : "ai_synthesized"),
    confirmationState: canonicalCandidate?.confirmationState ?? null,
    hasConflict: canonicalCandidate?.hasConflict ?? false,
    usedMatterFallback: canonicalCandidate ? !canonicalCandidate.personScoped : false,
    normalizedLabel: normalizePortalAssistText(resolveFieldLookupLabel(args.field)),
    nearbyTextHash: args.field.nearbyTextHash,
    optionSignature: args.field.optionSignature,
    evidence,
  };
}

function readResolutionCache(metadata: unknown) {
  const resolutionCache = readRecord(readRecord(metadata)?.resolutionCache);
  if (!resolutionCache) {
    return {} as Record<string, IrccResolvePageResponse>;
  }

  return Object.entries(resolutionCache).reduce<Record<string, IrccResolvePageResponse>>((accumulator, [key, value]) => {
    const record = readRecord(value);
    if (!record) {
      return accumulator;
    }

    const pageSignature = readString(record.pageSignature);
    const pageUrl = readString(record.pageUrl);
    const pageContentHash = readString(record.pageContentHash);
    const resolvedAt = readString(record.resolvedAt);
    if (!pageSignature || !pageUrl || !pageContentHash || !resolvedAt || !Array.isArray(record.orderedFieldKeys) || !readRecord(record.suggestions)) {
      return accumulator;
    }

    accumulator[key] = value as IrccResolvePageResponse;
    return accumulator;
  }, {});
}

async function persistResolutionCache(args: {
  db: BrowserExtensionDb;
  sessionId: string;
  metadata: unknown;
  cacheKey: string;
  response: IrccResolvePageResponse;
}) {
  const existing = readRecord(args.metadata) ?? {};
  const cache = {
    ...readResolutionCache(args.metadata),
    [args.cacheKey]: args.response,
  };

  const orderedKeys = Object.entries(cache)
    .sort((left, right) => {
      const leftTime = Date.parse(left[1].resolvedAt);
      const rightTime = Date.parse(right[1].resolvedAt);
      return rightTime - leftTime;
    })
    .slice(0, RESOLUTION_CACHE_LIMIT)
    .map(([key]) => key);
  const trimmed = orderedKeys.reduce<Record<string, IrccResolvePageResponse>>((accumulator, key) => {
    const entry = cache[key];
    if (entry) {
      accumulator[key] = entry;
    }
    return accumulator;
  }, {});

  await args.db
    .from("immigration_browser_extension_sessions")
    .update({
      metadata: {
        ...existing,
        resolutionCache: trimmed,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", args.sessionId);
}

async function upsertLearnedBrowserExtensionMapping(args: {
  db: BrowserExtensionDb;
  tenantId: string;
  actorUserId: string | null;
  pageSignature: string;
  fieldKey: string;
  fieldLabel: string;
  fieldKind: IrccFieldKind;
  normalizedLabel: string;
  nearbyTextHash: string;
  optionSignature: string;
  canonicalPath: string;
  confidence: number;
  modification: "accepted" | "edited";
  pageUrl: string;
  pageTitle: string | null;
}) {
  const scopedPageSignature = `${args.pageSignature}::${buildFieldContextFingerprint({
    kind: args.fieldKind,
    nearbyTextHash: args.nearbyTextHash,
    optionSignature: args.optionSignature,
  })}`;
  const lookup = await args.db
    .from("immigration_portal_assist_label_mappings")
    .select("id, confidence, source_kind, acceptance_count, mapping_json")
    .eq("tenant_id", args.tenantId)
    .eq("portal_key", BROWSER_EXTENSION_PORTAL_KEY)
    .eq("normalized_label", args.normalizedLabel)
    .eq("page_signature", scopedPageSignature)
    .eq("canonical_path", args.canonicalPath)
    .maybeSingle();

  if (lookup.error) {
    throw new Error(lookup.error.message || "Failed to load the existing learned browser-extension mapping.");
  }

  const now = new Date().toISOString();
  const existing = lookup.data as {
    id?: string | null;
    confidence?: number | null;
    source_kind?: string | null;
    acceptance_count?: number | null;
    mapping_json?: unknown;
  } | null;
  const confidenceBoost = args.modification === "edited" ? 0.03 : 0.08;
  const nextConfidence = clampConfidence(Math.max(readNumber(existing?.confidence) ?? 0.5, args.confidence) + confidenceBoost);
  const nextAcceptanceCount = (readNumber(existing?.acceptance_count) ?? 0) + 1;
  const nextMappingJson = {
    ...(readRecord(existing?.mapping_json) ?? {}),
    fieldKey: args.fieldKey,
    fieldLabel: args.fieldLabel,
    fieldKind: args.fieldKind,
    nearbyTextHash: args.nearbyTextHash,
    optionSignature: args.optionSignature,
    acceptanceCount: nextAcceptanceCount,
    lastAcceptedAt: now,
    lastAcceptedFrom: "browser_extension",
    pageUrl: args.pageUrl,
    pageTitle: args.pageTitle,
  };

  if (existing?.id) {
    const updateResult = await args.db
      .from("immigration_portal_assist_label_mappings")
      .update({
        confidence: nextConfidence,
        source_kind: readString(existing.source_kind) ?? "accepted_suggestion",
        acceptance_count: nextAcceptanceCount,
        last_seen_at: now,
        mapping_json: nextMappingJson,
        updated_at: now,
      })
      .eq("id", existing.id);

    if (updateResult.error) {
      throw new Error(updateResult.error.message || "Failed to update learned browser-extension mapping.");
    }
    return;
  }

  const insertResult = await args.db
    .from("immigration_portal_assist_label_mappings")
    .insert({
      tenant_id: args.tenantId,
      portal_key: BROWSER_EXTENSION_PORTAL_KEY,
      normalized_label: args.normalizedLabel,
      page_signature: scopedPageSignature,
      canonical_path: args.canonicalPath,
      confidence: nextConfidence,
      source_kind: "accepted_suggestion",
      acceptance_count: 1,
      dismissal_count: 0,
      last_seen_at: now,
      mapping_json: nextMappingJson,
      metadata_json: {
        source: "browser_extension",
      },
      created_by: args.actorUserId,
    });

  if (insertResult.error) {
    throw new Error(insertResult.error.message || "Failed to create learned browser-extension mapping.");
  }
}

export async function startImmigrationBrowserExtensionPairing(args: {
  db: BrowserExtensionDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  now?: Date;
  pairingCode?: string;
}) : Promise<BrowserExtensionPairStartResponse> {
  const session = await resolveMatterSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });

  const nowIso = (args.now ?? new Date()).toISOString();
  await revokeActiveSessionsForMatter({
    db: args.db,
    matterId: session.matterId,
    tenantId: session.tenantId,
    nowIso,
  });

  const pairingCode = normalizePairingCode(args.pairingCode ?? buildPairingCode());
  const pairingExpiresAt = addMs(nowIso, PAIRING_LIFETIME_MS);
  const insertResult = await args.db
    .from("immigration_browser_extension_sessions")
    .insert({
      tenant_id: session.tenantId,
      portal_id: session.portalId,
      matter_id: session.matterId,
      connected_output_id: null,
      pairing_code_hash: sha256Hex(pairingCode),
      pairing_expires_at: pairingExpiresAt,
      session_token_hash: null,
      session_expires_at: null,
      last_used_at: null,
      revoked_at: null,
      paired_by_user_id: args.actorUserId,
      paired_at: null,
      metadata: {
        pairedByLabel: args.actorLabel ?? null,
      },
      updated_at: nowIso,
    });

  if (insertResult.error) {
    throw new Error(insertResult.error.message || "Failed to start browser extension pairing.");
  }

  return {
    pairingCode,
    pairingExpiresAt,
  };
}

export async function completeImmigrationBrowserExtensionPairing(args: {
  db: BrowserExtensionDb;
  pairingCode: string;
  now?: Date;
  sessionToken?: string;
  clientMetadata?: BrowserExtensionClientMetadata | null;
}) : Promise<BrowserExtensionPairCompleteResponse> {
  const normalizedCode = normalizePairingCode(args.pairingCode);
  if (!normalizedCode) {
    throw new Error("Enter a valid pairing code.");
  }

  const nowIso = (args.now ?? new Date()).toISOString();
  const result = await args.db
    .from("immigration_browser_extension_sessions")
    .select("id, tenant_id, portal_id, matter_id, connected_output_id, pairing_code_hash, pairing_expires_at, session_token_hash, session_expires_at, last_used_at, revoked_at, paired_by_user_id, paired_at, metadata")
    .eq("pairing_code_hash", sha256Hex(normalizedCode))
    .maybeSingle();

  if (result.error || !result.data?.id) {
    throw new Error("Invalid pairing code.");
  }

  const pendingSession = result.data as SessionRow;
  if (readString(pendingSession.revoked_at)) {
    throw new Error("This pairing code has been revoked.");
  }

  const pairingExpiresAt = readString(pendingSession.pairing_expires_at);
  if (!pairingExpiresAt || Date.parse(pairingExpiresAt) <= Date.parse(nowIso)) {
    throw new Error("This pairing code has expired.");
  }

  const sessionToken = args.sessionToken ?? buildSessionToken();
  const sessionExpiresAt = addMs(nowIso, SESSION_LIFETIME_MS);
  const existingMetadata = readBrowserExtensionSessionMetadata(pendingSession.metadata);
  const updateResult = await args.db
    .from("immigration_browser_extension_sessions")
    .update({
      pairing_code_hash: null,
      pairing_expires_at: null,
      session_token_hash: sha256Hex(sessionToken),
      session_expires_at: sessionExpiresAt,
      last_used_at: nowIso,
      paired_at: nowIso,
      metadata: {
        pairedByLabel: existingMetadata.pairedByLabel,
        pairingCodeDisplay: formatPairingCodeDisplay(normalizedCode),
        browserLabel: readString(args.clientMetadata?.browserLabel) ?? existingMetadata.browserLabel,
        clientLabel: readString(args.clientMetadata?.clientLabel) ?? existingMetadata.clientLabel,
      },
      updated_at: nowIso,
    })
    .eq("id", pendingSession.id);

  if (updateResult.error) {
    throw new Error(updateResult.error.message || "Failed to activate browser extension pairing.");
  }

  await recordActivityEvent({
    db: args.db,
    tenantId: pendingSession.tenant_id,
    portalId: pendingSession.portal_id,
    matterId: pendingSession.matter_id,
    actorId: pendingSession.paired_by_user_id ?? null,
    actorType: "browser_extension",
    eventType: "browser_extension_paired",
    summary: "Paired the browser extension to this immigration case.",
    payload: {
      sessionExpiresAt,
    },
  });

  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken,
    nowIso,
  });

  return {
    sessionToken,
    sessionExpiresAt,
    context: await buildSessionContext({
      db: args.db,
      session: activeSession,
    }),
  };
}

export async function loadImmigrationBrowserExtensionSessionContext(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  now?: Date;
}) {
  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken: args.sessionToken,
    nowIso: (args.now ?? new Date()).toISOString(),
  });

  return buildSessionContext({
    db: args.db,
    session: activeSession,
  });
}

export async function loadImmigrationBrowserExtensionPortalStatus(args: {
  db: BrowserExtensionDb;
  portalId: string;
  tenantId: string;
  now?: Date;
}) : Promise<BrowserExtensionPortalStatus> {
  const session = await resolveMatterSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  const nowIso = (args.now ?? new Date()).toISOString();

  const result = await args.db
    .from("immigration_browser_extension_sessions")
    .select("id, tenant_id, portal_id, matter_id, connected_output_id, pairing_code_hash, pairing_expires_at, session_token_hash, session_expires_at, last_used_at, revoked_at, paired_by_user_id, paired_at, metadata")
    .eq("matter_id", session.matterId)
    .eq("tenant_id", session.tenantId)
    .order("paired_at", { ascending: false })
    .order("updated_at", { ascending: false });

  if (result.error) {
    throw new Error(result.error.message || "Failed to load browser extension status.");
  }

  const activeSession = ((result.data ?? []) as SessionRow[]).find((row) => {
    if (readString(row.revoked_at)) {
      return false;
    }
    if (!readString(row.session_token_hash)) {
      return false;
    }
    const sessionExpiresAt = readString(row.session_expires_at);
    return Boolean(sessionExpiresAt && Date.parse(sessionExpiresAt) > Date.parse(nowIso));
  });

  if (!activeSession) {
    return { state: "idle" };
  }

  const matterSummary = await loadMatterSummary({
    db: args.db,
    matterId: session.matterId,
  });
  const metadata = readBrowserExtensionSessionMetadata(activeSession.metadata);

  return {
    state: "active",
    sessionExpiresAt: readString(activeSession.session_expires_at),
    pairedAt: readString(activeSession.paired_at),
    pairingCodeDisplay: metadata.pairingCodeDisplay,
    caseDisplayName: matterSummary.displayName,
    streamLabel: matterSummary.stream,
    browserLabel: metadata.browserLabel,
    clientLabel: metadata.clientLabel,
  };
}

function humanizeCaseMemberScope(value: string | null | undefined) {
  if (!value) {
    return "Case member";
  }

  return value.replace(/_/g, " ");
}

function buildBrowserExtensionAssistantContext(args: {
  caseSummary: BrowserExtensionCaseSummary;
  person: BrowserExtensionPersonSummary;
  page?: BrowserExtensionAssistantRequest["page"] | null;
}) {
  const lines = [
    "[Live Browser Context]",
    "The user is asking from the Chrome side panel while working inside a live browser form flow.",
    `Selected case member: ${args.person.displayName} (${args.person.relationshipLabel ?? humanizeCaseMemberScope(args.person.roleKey)})`,
    `Case portal: ${args.caseSummary.displayName}`,
    args.page?.pageTitle
      ? `Current page: ${args.page.pageTitle}`
      : "Current page: Not detected",
  ];

  if (args.page?.pageUrl) {
    lines.push(`Current page URL: ${args.page.pageUrl}`);
  }

  if (args.page?.pageSignature) {
    lines.push(`Current page signature: ${args.page.pageSignature}`);
  }

  if (typeof args.page?.hostAllowed === "boolean") {
    lines.push(`Supported page host: ${args.page.hostAllowed ? "yes" : "no"}`);
  }

  if (typeof args.page?.detectedFieldCount === "number") {
    lines.push(`Detected fields on page: ${args.page.detectedFieldCount}`);
  }

  if (
    typeof args.page?.fillReadyCount === "number"
    || typeof args.page?.suggestOnlyCount === "number"
    || typeof args.page?.unresolvedCount === "number"
  ) {
    lines.push(
      `Live page suggestion summary: ${args.page?.fillReadyCount ?? 0} fill ready, ${args.page?.suggestOnlyCount ?? 0} review only, ${args.page?.unresolvedCount ?? 0} unresolved.`,
    );
  }

  lines.push("Keep answers scoped to the selected case member unless the user explicitly asks to compare across the whole case.");

  return lines.join("\n");
}

export async function runImmigrationBrowserExtensionAssistant(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  request: BrowserExtensionAssistantRequest;
  now?: Date;
}) : Promise<ImmigrationWorkspaceAssistantResult> {
  const nowIso = (args.now ?? new Date()).toISOString();
  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken: args.sessionToken,
    nowIso,
  });

  const people = await loadMatterPeople({
    db: args.db,
    matterId: activeSession.matter_id,
  });
  const person = people.find((entry) => entry.id === args.request.personId) ?? null;
  if (!person) {
    throw new Error("Selected case member was not found for this browser extension session.");
  }

  const [caseSummary, snapshot] = await Promise.all([
    loadMatterSummary({
      db: args.db,
      matterId: activeSession.matter_id,
    }),
    loadImmigrationWorkspacePublicSnapshot({
      db: args.db as never,
      portalId: activeSession.portal_id,
    }),
  ]);

  if (!snapshot) {
    throw new Error("Portal workspace is not available yet.");
  }

  return runImmigrationWorkspaceAssistant({
    db: args.db as never,
    portalId: activeSession.portal_id,
    tenantId: activeSession.tenant_id,
    portalLabel: snapshot.portalSummary.portalName
      ?? snapshot.template.productConfig?.brandName
      ?? caseSummary.displayName,
    messages: args.request.messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
    snapshot: {
      ...snapshot,
      workspace: {
        ...snapshot.workspace,
        currentFamilyMemberId: person.id,
      },
    },
    sourceContextScope: {
      matterId: activeSession.matter_id,
      personId: person.id,
      includeMatterWide: true,
    },
    supplementalContext: buildBrowserExtensionAssistantContext({
      caseSummary,
      person,
      page: args.request.page ?? null,
    }),
  });
}

export async function resolveImmigrationBrowserExtensionPage(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  request: IrccResolvePageRequest;
  now?: Date;
}) : Promise<IrccResolvePageResponse> {
  const nowIso = (args.now ?? new Date()).toISOString();
  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken: args.sessionToken,
    nowIso,
  });

  if (!isAllowedIrccPageUrl(args.request.page.pageUrl) || !args.request.page.hostAllowed) {
    throw new Error("This extension only resolves supported pages and local browser-extension test forms.");
  }

  const people = await loadMatterPeople({
    db: args.db,
    matterId: activeSession.matter_id,
  });
  const person = people.find((entry) => entry.id === args.request.personId) ?? null;
  if (!person) {
    throw new Error("Selected case member was not found for this browser extension session.");
  }

  const cacheKey = `${person.id}::${args.request.page.pageSignature}::${args.request.page.pageContentHash}`;
  const cached = !args.request.forceRefresh
    ? readResolutionCache(activeSession.metadata)[cacheKey]
    : null;
  if (cached) {
    return {
      ...cached,
      cacheHit: true,
    };
  }

  const buildUnresolvedSuggestion = (field: IrccPageFieldSnapshot, reason?: string | null): IrccResolvedFieldSuggestion => ({
    fieldKey: field.fieldKey,
    label: field.label,
    kind: field.kind,
    locator: field.locator,
    status: "unresolved",
    value: null,
    displayValue: null,
    confidence: 0,
    verified: false,
    reason: reason?.trim() || "No safe scoped case value could be resolved for this field yet.",
    sourceCanonicalPath: null,
    sourceKind: null,
    confirmationState: null,
    hasConflict: false,
    usedMatterFallback: false,
    normalizedLabel: normalizePortalAssistText(resolveFieldLookupLabel(field)),
    nearbyTextHash: field.nearbyTextHash,
    optionSignature: field.optionSignature,
    evidence: [],
  });

  const buildUnresolvedResponse = (reason?: string | null): IrccResolvePageResponse => {
    const suggestions: Record<string, IrccResolvedFieldSuggestion> = {};
    args.request.page.fields.forEach((field) => {
      suggestions[field.fieldKey] = buildUnresolvedSuggestion(field, reason);
    });

    return {
      pageUrl: args.request.page.pageUrl,
      pageTitle: args.request.page.pageTitle,
      pageSignature: args.request.page.pageSignature,
      pageContentHash: args.request.page.pageContentHash,
      resolvedAt: nowIso,
      cacheHit: false,
      orderedFieldKeys: args.request.page.fields.map((field) => field.fieldKey),
      suggestions,
      fillReadyCount: 0,
      suggestOnlyCount: 0,
      unresolvedCount: args.request.page.fields.length,
    };
  };

  let response: IrccResolvePageResponse;
  try {
    const [catalogQuestions, caseSummary, learnedMappings, evidenceMatches] = await Promise.all([
      loadCatalogQuestions({
        db: args.db,
        tenantId: activeSession.tenant_id,
      }),
      loadMatterSummary({
        db: args.db,
        matterId: activeSession.matter_id,
      }).catch((error) => {
        console.warn("Browser extension matter summary load failed; using session fallback.", error);
        return buildFallbackMatterSummary(activeSession);
      }),
      loadLearnedLabelMappings({
        db: args.db,
        tenantId: activeSession.tenant_id,
        pageSignature: args.request.page.pageSignature,
        fields: args.request.page.fields,
      }).catch((error) => {
        console.warn("Browser extension learned-mapping load failed; continuing without learned mappings.", error);
        return new Map<string, PortalAssistLabelMappingCandidate[]>();
      }),
      loadCaseDocumentEvidence({
        db: args.db,
        portalId: activeSession.portal_id,
        matterId: activeSession.matter_id,
        personId: person.id,
        page: args.request.page,
        personLabel: person.displayName,
      }),
    ]);
    const state = await loadCanonicalAnswerStateWithSeedFallback({
      db: args.db,
      matterId: activeSession.matter_id,
      pageSignature: args.request.page.pageSignature,
      fields: args.request.page.fields,
      catalogQuestions,
      learnedMappings,
    });

    const catalogByPath = new Map(catalogQuestions.map((question) => [question.canonicalPath, question] as const));
    const candidatePool = buildCanonicalCandidatePool({
      state,
      personId: person.id,
      catalogByPath,
    });
    const deterministicByFieldKey = new Map<string, IrccResolvedFieldSuggestion>();
    args.request.page.fields.forEach((field) => {
      const suggestion = buildDeterministicSuggestion({
        field,
        pageSignature: args.request.page.pageSignature,
        learnedMappings,
        catalogQuestions,
        catalogByPath,
        personResolvedByPath: candidatePool.personResolvedByPath,
        matterResolvedByPath: candidatePool.matterResolvedByPath,
      });
      if (suggestion) {
        deterministicByFieldKey.set(field.fieldKey, suggestion);
      }
    });

    const weakFields = args.request.page.fields.filter((field) => {
      const suggestion = deterministicByFieldKey.get(field.fieldKey);
      return !suggestion || suggestion.status !== "fill_ready";
    });
    const aiSynthesis = await runAiSynthesis({
      tenantId: activeSession.tenant_id,
      caseSummary,
      person,
      page: args.request.page,
      targetFields: weakFields,
      candidatePool: [...candidatePool.candidateByPath.values()],
      evidenceMatches,
    }).catch(() => []);
    const aiVerification = await runAiVerification({
      tenantId: activeSession.tenant_id,
      caseSummary,
      person,
      targetFields: weakFields,
      synthesizedSuggestions: aiSynthesis,
      candidatePool: [...candidatePool.candidateByPath.values()],
      evidenceMatches,
    }).catch(() => new Map<string, AiVerificationVerdict>());
    const evidenceMatchesByChunkId = new Map(evidenceMatches.map((match) => [match.chunkId, match] as const));

    const suggestions: Record<string, IrccResolvedFieldSuggestion> = {};
    args.request.page.fields.forEach((field) => {
      const deterministic = deterministicByFieldKey.get(field.fieldKey);
      const synthesized = aiSynthesis.find((entry) => entry.fieldKey === field.fieldKey) ?? null;
      const aiSuggestion = synthesized
        ? buildAiSuggestion({
            field,
            synthesized,
            verification: aiVerification.get(field.fieldKey) ?? null,
            candidateByPath: candidatePool.candidateByPath,
            documentMatchesByChunkId: evidenceMatchesByChunkId,
          })
        : null;

      const preferred = (() => {
        if (deterministic?.status === "fill_ready") {
          return deterministic;
        }
        if (aiSuggestion && (!deterministic || aiSuggestion.confidence >= deterministic.confidence)) {
          return aiSuggestion;
        }
        return deterministic ?? aiSuggestion;
      })();

      suggestions[field.fieldKey] = preferred ?? buildUnresolvedSuggestion(field);
    });

    response = {
      pageUrl: args.request.page.pageUrl,
      pageTitle: args.request.page.pageTitle,
      pageSignature: args.request.page.pageSignature,
      pageContentHash: args.request.page.pageContentHash,
      resolvedAt: nowIso,
      cacheHit: false,
      orderedFieldKeys: args.request.page.fields.map((field) => field.fieldKey),
      suggestions,
      fillReadyCount: Object.values(suggestions).filter((suggestion) => suggestion.status === "fill_ready").length,
      suggestOnlyCount: Object.values(suggestions).filter((suggestion) => suggestion.status === "suggest_only").length,
      unresolvedCount: Object.values(suggestions).filter((suggestion) => suggestion.status === "unresolved").length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to resolve browser extension page";
    console.error("Browser extension resolve-page degraded to unresolved suggestions:", error);
    response = buildUnresolvedResponse(message);
  }

  await persistResolutionCache({
    db: args.db,
    sessionId: activeSession.id,
    metadata: activeSession.metadata,
    cacheKey,
    response,
  }).catch(() => undefined);

  await recordActivityEvent({
    db: args.db,
    tenantId: activeSession.tenant_id,
    portalId: activeSession.portal_id,
    matterId: activeSession.matter_id,
    actorType: "browser_extension",
    eventType: "browser_extension_previewed",
    personId: person.id,
    summary: `Resolved ${response.fillReadyCount} fill-ready field${response.fillReadyCount === 1 ? "" : "s"} for ${person.displayName}.`,
    payload: {
      pageSignature: args.request.page.pageSignature,
      pageUrl: args.request.page.pageUrl,
      fillReadyCount: response.fillReadyCount,
      suggestOnlyCount: response.suggestOnlyCount,
      unresolvedCount: response.unresolvedCount,
    },
  }).catch(() => undefined);

  return response;
}

export async function confirmImmigrationBrowserExtensionFields(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  request: IrccConfirmFieldRequest;
  now?: Date;
}) {
  const nowIso = (args.now ?? new Date()).toISOString();
  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken: args.sessionToken,
    nowIso,
  });

  const people = await loadMatterPeople({
    db: args.db,
    matterId: activeSession.matter_id,
  });
  const person = people.find((entry) => entry.id === args.request.personId) ?? null;
  if (!person) {
    throw new Error("Selected case member was not found for this browser extension session.");
  }

  for (const confirmation of args.request.confirmations) {
    if (!readString(confirmation.canonicalPath)) {
      continue;
    }

    const eventKind = confirmation.modification === "edited" ? "suggestion_edited" : "suggestion_accepted";
    const auditInsert = await args.db
      .from("immigration_portal_assist_audit_events")
      .insert({
        tenant_id: activeSession.tenant_id,
        portal_id: activeSession.portal_id,
        matter_id: activeSession.matter_id,
        session_id: null,
        actor_id: activeSession.paired_by_user_id ?? null,
        actor_type: "browser_extension",
        event_kind: eventKind,
        field_key: confirmation.fieldKey,
        field_label: confirmation.label,
        canonical_path: confirmation.canonicalPath,
        confidence: clampConfidence(confirmation.confidence),
        accepted_value: confirmation.acceptedValue == null ? null : String(confirmation.acceptedValue),
        source_json: {
          personId: person.id,
          selectedPerson: person.displayName,
        },
        payload_json: {
          pageUrl: args.request.pageUrl,
          pageSignature: args.request.pageSignature,
          pageTitle: args.request.pageTitle ?? null,
          pageContentHash: args.request.pageContentHash ?? null,
          fieldKind: confirmation.fieldKind,
          normalizedLabel: confirmation.normalizedLabel,
          nearbyTextHash: confirmation.nearbyTextHash,
          optionSignature: confirmation.optionSignature,
          evidence: confirmation.evidence ?? [],
        },
      });

    if (auditInsert.error) {
      throw new Error(auditInsert.error.message || "Failed to record browser-extension confirmation.");
    }

    await upsertLearnedBrowserExtensionMapping({
      db: args.db,
      tenantId: activeSession.tenant_id,
      actorUserId: activeSession.paired_by_user_id ?? null,
      pageSignature: args.request.pageSignature,
      fieldKey: confirmation.fieldKey,
      fieldLabel: confirmation.label,
      fieldKind: confirmation.fieldKind,
      normalizedLabel: confirmation.normalizedLabel,
      nearbyTextHash: confirmation.nearbyTextHash,
      optionSignature: confirmation.optionSignature,
      canonicalPath: confirmation.canonicalPath,
      confidence: confirmation.confidence,
      modification: confirmation.modification,
      pageUrl: args.request.pageUrl,
      pageTitle: args.request.pageTitle ?? null,
    });
  }

  return {
    ok: true,
    confirmedCount: args.request.confirmations.length,
  };
}

export async function recordImmigrationBrowserExtensionFillEvent(args: {
  db: BrowserExtensionDb;
  sessionToken: string;
  request: IrccFillEventRequest;
  now?: Date;
}) {
  const nowIso = (args.now ?? new Date()).toISOString();
  const activeSession = await requireActiveExtensionSession({
    db: args.db,
    sessionToken: args.sessionToken,
    nowIso,
  });

  const eventType = args.request.eventType === "fill_failed"
    ? "browser_extension_fill_failed"
    : "browser_extension_filled";
  const personId = readString(args.request.personId);
  await recordActivityEvent({
    db: args.db,
    tenantId: activeSession.tenant_id,
    portalId: activeSession.portal_id,
    matterId: activeSession.matter_id,
    actorType: "browser_extension",
    eventType,
    personId,
    summary: args.request.eventType === "fill_failed"
      ? "Browser extension fill failed on the current page."
      : `Filled ${args.request.filledCount} field${args.request.filledCount === 1 ? "" : "s"} on the current page.`,
    payload: {
      pageSignature: args.request.pageSignature,
      pageUrl: args.request.pageUrl,
      attemptedCount: args.request.attemptedCount,
      filledCount: args.request.filledCount,
      skippedCount: args.request.skippedCount,
      failedCount: args.request.failedCount,
      details: args.request.details ?? {},
    },
  });

  return { ok: true };
}
