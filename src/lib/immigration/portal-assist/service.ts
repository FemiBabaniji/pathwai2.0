import type { SupabaseClient } from "@supabase/supabase-js";
import { loadSmartIntakeBankWorkspace } from "@/lib/immigration/smart-intakes/bank-service";
import { listSmartIntakeCanonicalFields } from "@/lib/immigration/smart-intakes/canonical-fields";
import { ensureImmigrationWorkspaceSeedForPortal } from "@/lib/immigration/workspace/service";
import type {
  ImmigrationPortalAssistFieldInput,
  ImmigrationPortalAssistResolveResult,
  ImmigrationPortalAssistSuggestion,
  ImmigrationPortalAssistSuggestionSource,
  JsonRecord,
} from "./types";
import {
  chooseBestPortalAssistCatalogMatch,
  choosePortalAssistLabelMapping,
  formatPortalAssistResolvedValue,
  normalizePortalAssistText,
  readPortalAssistProfileValue,
  type PortalAssistCatalogQuestion,
  type PortalAssistLabelMappingCandidate,
} from "./matching";

type PortalAssistDb = Pick<SupabaseClient, "from">;

type MatterSession = {
  portalId: string;
  matterId: string;
  tenantId: string;
  displayName: string;
  clientName: string | null;
  fileNumber: string | null;
};

type ProfileVersionRow = {
  id: string;
  profile_json?: unknown;
  field_meta_json?: unknown;
  committed_at?: string | null;
};

type LabelMappingRow = {
  id: string;
  normalized_label: string;
  page_signature?: string | null;
  canonical_path: string;
  confidence?: number | null;
  source_kind?: string | null;
  mapping_json?: unknown;
  metadata_json?: unknown;
  acceptance_count?: number | null;
};

type SessionRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  matter_id: string;
  portal_key: string;
  page_signature?: string | null;
  page_url?: string | null;
  resolved_fields_json?: unknown;
};

type SuggestionSnapshot = ImmigrationPortalAssistSuggestion & {
  normalizedLabel: string;
  resolvedPath: string;
  pageSignature: string;
  matchSource: "dictionary" | "catalog";
  matchSourceKind: string;
  mappingId: string | null;
  mappingJson: JsonRecord;
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function normalizePageSignature(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function buildSourceMeta(args: {
  fieldMetaJson: JsonRecord;
  canonicalPath: string;
  resolvedPath: string;
  profileCommittedAt: string | null;
}) : ImmigrationPortalAssistSuggestionSource {
  const fieldMeta = asRecord(args.fieldMetaJson[args.resolvedPath] ?? args.fieldMetaJson[args.canonicalPath]);
  const sourceDocumentName = readString(fieldMeta.sourceDocumentName) ?? readString(fieldMeta.documentName);
  const sourceQuestionId = readString(fieldMeta.sourceQuestionId);
  const committedAt = readString(fieldMeta.lastCommittedAt) ?? args.profileCommittedAt;

  if (sourceDocumentName) {
    return {
      type: "document_extraction",
      label: sourceDocumentName,
      committedAt,
      sourceQuestionId,
      sourceDocumentName,
    };
  }

  if (sourceQuestionId) {
    return {
      type: "questionnaire_commit",
      label: "Committed Smart Intake profile",
      committedAt,
      sourceQuestionId,
      sourceDocumentName: null,
    };
  }

  return {
    type: "profile_version",
    label: "Committed case profile",
    committedAt,
    sourceQuestionId: null,
    sourceDocumentName: null,
  };
}

async function resolveMatterSession(args: {
  db: PortalAssistDb;
  portalId: string;
  tenantId: string;
}) : Promise<MatterSession> {
  await ensureImmigrationWorkspaceSeedForPortal({
    db: args.db as never,
    portalId: args.portalId,
  });

  const { data, error } = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, portal_id, display_name, client_name, file_number")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (error || !data?.id || !data.tenant_id) {
    throw new Error(error?.message || "Failed to resolve immigration matter.");
  }

  if (String(data.tenant_id) !== args.tenantId) {
    throw new Error("This matter does not belong to the authenticated tenant.");
  }

  return {
    portalId: String(data.portal_id ?? args.portalId),
    matterId: String(data.id),
    tenantId: String(data.tenant_id),
    displayName: data.display_name,
    clientName: readString(data.client_name),
    fileNumber: readString(data.file_number),
  };
}

async function loadCatalogQuestions(args: {
  db: PortalAssistDb;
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
    // Fallback to the in-repo canonical field list when the richer bank tables are unavailable.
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

async function loadLatestProfileVersion(args: {
  db: PortalAssistDb;
  matterId: string;
}) {
  const result = await args.db
    .from("immigration_profile_versions")
    .select("id, profile_json, field_meta_json, committed_at")
    .eq("matter_id", args.matterId)
    .order("committed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (result.error) {
    throw new Error(result.error.message || "Failed to load the latest immigration profile version.");
  }

  return (result.data ?? null) as ProfileVersionRow | null;
}

async function loadLabelMappings(args: {
  db: PortalAssistDb;
  tenantId: string;
  portalKey: string;
  pageSignature: string;
  normalizedLabels: readonly string[];
}) {
  if (args.normalizedLabels.length === 0) {
    return [] as LabelMappingRow[];
  }

  let query = args.db
    .from("immigration_portal_assist_label_mappings")
    .select("id, normalized_label, page_signature, canonical_path, confidence, source_kind, mapping_json, metadata_json, acceptance_count")
    .eq("tenant_id", args.tenantId)
    .eq("portal_key", args.portalKey)
    .in("normalized_label", [...args.normalizedLabels]);

  const pageSignatures = args.pageSignature ? [args.pageSignature, ""] : [""];
  query = query.in("page_signature", pageSignatures);

  const result = await query;
  if (result.error) {
    throw new Error(result.error.message || "Failed to load portal assist label mappings.");
  }

  return (result.data ?? []) as LabelMappingRow[];
}

function normalizeLabelMappings(rows: readonly LabelMappingRow[]) {
  const byLabel = new Map<string, PortalAssistLabelMappingCandidate[]>();

  rows.forEach((row) => {
    const normalizedLabel = normalizePortalAssistText(row.normalized_label);
    if (!normalizedLabel) {
      return;
    }

    const entries = byLabel.get(normalizedLabel) ?? [];
    entries.push({
      id: readString(row.id),
      canonicalPath: row.canonical_path,
      pageSignature: normalizePageSignature(row.page_signature),
      confidence: readNumber(row.confidence) ?? 0.5,
      sourceKind: readString(row.source_kind) ?? "manual",
      mappingJson: {
        ...asRecord(row.mapping_json),
        acceptanceCount: readNumber(row.acceptance_count) ?? 0,
      },
    });
    byLabel.set(normalizedLabel, entries);
  });

  return byLabel;
}

function normalizeSuggestionConfidence(value: number) {
  return Number(Math.max(0, Math.min(1, value)).toFixed(2));
}

function buildWarning(args: {
  confidence: number;
  derivedWarning: string | null;
}) {
  const warnings = [
    args.derivedWarning,
    args.confidence < 0.85 ? "Low confidence. Please verify." : null,
  ].filter((entry): entry is string => Boolean(entry));

  return warnings.length > 0 ? warnings.join(" ") : null;
}

async function createResolveSession(args: {
  db: PortalAssistDb;
  session: MatterSession;
  actorUserId: string;
  portalKey: string;
  pageUrl: string | null;
  pageSignature: string;
  fields: readonly ImmigrationPortalAssistFieldInput[];
  suggestions: readonly SuggestionSnapshot[];
}) {
  const { data, error } = await args.db
    .from("immigration_portal_assist_sessions")
    .insert({
      tenant_id: args.session.tenantId,
      portal_id: args.session.portalId,
      matter_id: args.session.matterId,
      consultant_user_id: args.actorUserId,
      portal_key: args.portalKey,
      page_url: args.pageUrl,
      page_signature: args.pageSignature,
      request_fields_json: args.fields,
      resolved_fields_json: args.suggestions,
      status: "resolved",
      last_activity_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || "Failed to create portal assist resolve session.");
  }

  return String(data.id);
}

function parseSuggestionSnapshots(value: unknown) {
  return readArray(value)
    .map((entry) => asRecord(entry))
    .filter((entry) => typeof entry.fieldKey === "string")
    .map((entry) => ({
      fieldKey: String(entry.fieldKey),
      label: readString(entry.label) ?? "",
      canonicalPath: readString(entry.canonicalPath) ?? "",
      value: readString(entry.value) ?? "",
      displayValue: readString(entry.displayValue) ?? "",
      confidence: readNumber(entry.confidence) ?? 0,
      warning: readString(entry.warning),
      normalizedLabel: readString(entry.normalizedLabel) ?? "",
      resolvedPath: readString(entry.resolvedPath) ?? readString(entry.canonicalPath) ?? "",
      pageSignature: normalizePageSignature(readString(entry.pageSignature)),
      matchSource: entry.matchSource === "dictionary" ? "dictionary" : "catalog",
      matchSourceKind: readString(entry.matchSourceKind) ?? "catalog",
      mappingId: readString(entry.mappingId),
      mappingJson: asRecord(entry.mappingJson),
      source: {
        type: readString(asRecord(entry.source).type) ?? "profile_version",
        label: readString(asRecord(entry.source).label),
        committedAt: readString(asRecord(entry.source).committedAt),
        sourceQuestionId: readString(asRecord(entry.source).sourceQuestionId),
        sourceDocumentName: readString(asRecord(entry.source).sourceDocumentName),
      },
    })) satisfies SuggestionSnapshot[];
}

export async function resolveImmigrationPortalAssistSuggestions(args: {
  db: PortalAssistDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  portalKey: string;
  pageUrl?: string | null;
  pageSignature?: string | null;
  fields: readonly ImmigrationPortalAssistFieldInput[];
}) : Promise<ImmigrationPortalAssistResolveResult> {
  const session = await resolveMatterSession(args);
  const pageSignature = normalizePageSignature(args.pageSignature);
  const [catalogQuestions, latestProfileVersion] = await Promise.all([
    loadCatalogQuestions({ db: args.db, tenantId: session.tenantId }),
    loadLatestProfileVersion({ db: args.db, matterId: session.matterId }),
  ]);

  const normalizedLabels = [...new Set(
    args.fields
      .map((field) => normalizePortalAssistText(field.label))
      .filter((entry) => entry.length > 0),
  )];

  const labelMappings = await loadLabelMappings({
    db: args.db,
    tenantId: session.tenantId,
    portalKey: args.portalKey,
    pageSignature,
    normalizedLabels,
  });

  const mappingByLabel = normalizeLabelMappings(labelMappings);
  const profileJson = asRecord(latestProfileVersion?.profile_json);
  const fieldMetaJson = asRecord(latestProfileVersion?.field_meta_json);
  const suggestions: SuggestionSnapshot[] = [];
  const unmatchedFields: string[] = [];

  args.fields.forEach((field) => {
    const normalizedLabel = normalizePortalAssistText(field.label);
    if (!normalizedLabel) {
      unmatchedFields.push(field.fieldKey);
      return;
    }

    const mappingCandidate = choosePortalAssistLabelMapping({
      mappings: mappingByLabel.get(normalizedLabel) ?? [],
      pageSignature,
    });

    const catalogMatch = mappingCandidate
      ? null
      : chooseBestPortalAssistCatalogMatch({
          field,
          questions: catalogQuestions,
        });

    const canonicalPath = mappingCandidate?.canonicalPath ?? catalogMatch?.canonicalPath ?? null;
    if (!canonicalPath) {
      unmatchedFields.push(field.fieldKey);
      return;
    }

    const valueResult = readPortalAssistProfileValue({
      profile: profileJson,
      canonicalPath,
      mappingJson: mappingCandidate?.mappingJson ?? null,
    });

    if (!valueResult) {
      unmatchedFields.push(field.fieldKey);
      return;
    }

    const formattedValue = formatPortalAssistResolvedValue({
      field,
      rawValue: valueResult.value,
      inputType: catalogMatch?.question.inputType ?? null,
      mappingJson: mappingCandidate?.mappingJson ?? null,
    });

    if (!formattedValue) {
      unmatchedFields.push(field.fieldKey);
      return;
    }

    const baseConfidence = mappingCandidate?.confidence ?? catalogMatch?.confidence ?? 0.6;
    const confidence = normalizeSuggestionConfidence(
      valueResult.warning ? baseConfidence - 0.12 : baseConfidence,
    );
    const source = buildSourceMeta({
      fieldMetaJson,
      canonicalPath,
      resolvedPath: valueResult.resolvedPath,
      profileCommittedAt: readString(latestProfileVersion?.committed_at),
    });

    suggestions.push({
      fieldKey: field.fieldKey,
      label: field.label,
      canonicalPath,
      value: formattedValue.value,
      displayValue: formattedValue.displayValue,
      confidence,
      warning: buildWarning({
        confidence,
        derivedWarning: valueResult.warning,
      }),
      source,
      normalizedLabel,
      resolvedPath: valueResult.resolvedPath,
      pageSignature,
      matchSource: mappingCandidate ? "dictionary" : "catalog",
      matchSourceKind: mappingCandidate?.sourceKind ?? "catalog",
      mappingId: mappingCandidate?.id ?? null,
      mappingJson: mappingCandidate?.mappingJson ?? {
        matchedText: catalogMatch?.matchedText ?? field.label,
      },
    });
  });

  const sessionId = await createResolveSession({
    db: args.db,
    session,
    actorUserId: args.actorUserId,
    portalKey: args.portalKey,
    pageUrl: readString(args.pageUrl),
    pageSignature,
    fields: args.fields,
    suggestions,
  });

  return {
    sessionId,
    portal: {
      id: session.portalId,
      matterId: session.matterId,
      displayName: session.displayName,
      clientName: session.clientName,
      fileNumber: session.fileNumber,
    },
    suggestions: suggestions.map((suggestion) => ({
      fieldKey: suggestion.fieldKey,
      label: suggestion.label,
      canonicalPath: suggestion.canonicalPath,
      value: suggestion.value,
      displayValue: suggestion.displayValue,
      confidence: suggestion.confidence,
      warning: suggestion.warning,
      source: suggestion.source,
    })) satisfies ImmigrationPortalAssistSuggestion[],
    unmatchedFields,
  };
}

async function loadPortalAssistSession(args: {
  db: PortalAssistDb;
  sessionId: string;
  portalId: string;
  tenantId: string;
}) {
  const result = await args.db
    .from("immigration_portal_assist_sessions")
    .select("id, tenant_id, portal_id, matter_id, portal_key, page_signature, page_url, resolved_fields_json")
    .eq("id", args.sessionId)
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (result.error || !result.data?.id) {
    throw new Error(result.error?.message || "Portal assist session not found.");
  }

  const row = result.data as SessionRow;
  if (String(row.tenant_id) !== args.tenantId) {
    throw new Error("Portal assist session does not belong to the authenticated tenant.");
  }

  return row;
}

async function upsertAcceptedLabelMapping(args: {
  db: PortalAssistDb;
  tenantId: string;
  actorUserId: string;
  portalKey: string;
  pageSignature: string;
  snapshot: SuggestionSnapshot;
}) {
  if (!args.snapshot.canonicalPath || !args.snapshot.normalizedLabel) {
    return false;
  }

  const lookup = await args.db
    .from("immigration_portal_assist_label_mappings")
    .select("id, confidence, source_kind, acceptance_count, mapping_json")
    .eq("tenant_id", args.tenantId)
    .eq("portal_key", args.portalKey)
    .eq("normalized_label", args.snapshot.normalizedLabel)
    .eq("page_signature", args.pageSignature)
    .eq("canonical_path", args.snapshot.canonicalPath)
    .maybeSingle();

  if (lookup.error) {
    throw new Error(lookup.error.message || "Failed to load the existing portal assist label mapping.");
  }

  const now = new Date().toISOString();
  const existing = lookup.data as {
    id?: string | null;
    confidence?: number | null;
    source_kind?: string | null;
    acceptance_count?: number | null;
    mapping_json?: unknown;
  } | null;
  const nextConfidence = normalizeSuggestionConfidence(
    Math.max(readNumber(existing?.confidence) ?? 0, args.snapshot.confidence),
  );
  const nextAcceptanceCount = (readNumber(existing?.acceptance_count) ?? 0) + 1;
  const nextMappingJson = {
    ...asRecord(existing?.mapping_json),
    ...args.snapshot.mappingJson,
    acceptanceCount: nextAcceptanceCount,
    lastAcceptedAt: now,
  };

  if (existing?.id) {
    const updateResult = await args.db
      .from("immigration_portal_assist_label_mappings")
      .update({
        confidence: nextConfidence,
        source_kind: readString(existing.source_kind) ?? args.snapshot.matchSourceKind ?? "accepted_suggestion",
        acceptance_count: nextAcceptanceCount,
        last_seen_at: now,
        mapping_json: nextMappingJson,
        updated_at: now,
      })
      .eq("id", existing.id)
      .select("id")
      .single();

    if (updateResult.error || !updateResult.data?.id) {
      throw new Error(updateResult.error?.message || "Failed to update portal assist label mapping.");
    }

    return true;
  }

  const insertResult = await args.db
    .from("immigration_portal_assist_label_mappings")
    .insert({
      tenant_id: args.tenantId,
      portal_key: args.portalKey,
      normalized_label: args.snapshot.normalizedLabel,
      page_signature: args.pageSignature,
      canonical_path: args.snapshot.canonicalPath,
      confidence: nextConfidence,
      source_kind: "accepted_suggestion",
      acceptance_count: 1,
      last_seen_at: now,
      mapping_json: nextMappingJson,
      metadata_json: {},
      created_by: args.actorUserId,
    })
    .select("id")
    .single();

  if (insertResult.error || !insertResult.data?.id) {
    throw new Error(insertResult.error?.message || "Failed to create portal assist label mapping.");
  }

  return true;
}

export async function recordImmigrationPortalAssistAcceptance(args: {
  db: PortalAssistDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  sessionId: string;
  fieldKey: string;
  acceptedValue?: string | null;
  modification?: "accepted" | "edited";
}) {
  const session = await resolveMatterSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  const sessionRow = await loadPortalAssistSession({
    db: args.db,
    sessionId: args.sessionId,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  const suggestionSnapshots = parseSuggestionSnapshots(sessionRow.resolved_fields_json);
  const snapshot = suggestionSnapshots.find((entry) => entry.fieldKey === args.fieldKey) ?? null;

  if (!snapshot) {
    throw new Error("No resolved suggestion exists for that field in this portal assist session.");
  }

  const acceptedValue = readString(args.acceptedValue) ?? snapshot.value;
  const now = new Date().toISOString();
  const eventKind = args.modification === "edited" ? "suggestion_edited" : "suggestion_accepted";
  const auditInsert = await args.db
    .from("immigration_portal_assist_audit_events")
    .insert({
      tenant_id: session.tenantId,
      portal_id: session.portalId,
      matter_id: session.matterId,
      session_id: sessionRow.id,
      actor_id: args.actorUserId,
      actor_type: "consultant",
      event_kind: eventKind,
      field_key: snapshot.fieldKey,
      field_label: snapshot.label,
      canonical_path: snapshot.canonicalPath,
      confidence: snapshot.confidence,
      accepted_value: acceptedValue,
      source_json: snapshot.source,
      payload_json: {
        pageSignature: normalizePageSignature(sessionRow.page_signature),
        pageUrl: readString(sessionRow.page_url),
        suggestedValue: snapshot.value,
        suggestedDisplayValue: snapshot.displayValue,
        acceptedValue,
        warning: snapshot.warning,
        matchSource: snapshot.matchSource,
        mappingJson: snapshot.mappingJson,
      },
    })
    .select("id")
    .single();

  if (auditInsert.error || !auditInsert.data?.id) {
    throw new Error(auditInsert.error?.message || "Failed to write portal assist audit event.");
  }

  await args.db
    .from("immigration_portal_assist_sessions")
    .update({
      status: "accepted",
      last_activity_at: now,
    })
    .eq("id", sessionRow.id);

  const mappingUpdated = await upsertAcceptedLabelMapping({
    db: args.db,
    tenantId: session.tenantId,
    actorUserId: args.actorUserId,
    portalKey: sessionRow.portal_key,
    pageSignature: normalizePageSignature(sessionRow.page_signature),
    snapshot,
  });

  return {
    eventId: String(auditInsert.data.id),
    mappingUpdated,
  };
}
