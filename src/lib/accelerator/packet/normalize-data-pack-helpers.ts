import type { AcceleratorResourceCard, AcceleratorTeamCard } from "@/lib/accelerator/sections/types";
import {
  readAcceleratorDocumentContentOrigin,
  readAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import {
  readMeaningfulString,
  readMeaningfulStringArray,
} from "@/lib/accelerator/intake/quality";
import {
  normalizeFounderQuestionnaireDrafts,
  normalizeFounderQuestionnaireResponses,
} from "@/lib/accelerator/questionnaires";
import {
  normalizePublicRuntimeDocumentPolicyState,
  serializePublicRuntimeDocumentPolicyState,
} from "@/lib/public-runtime/contracts/document-policy-state";
import type {
  AcceleratorConflictMarker,
  AcceleratorContextLedgerEntry,
  AcceleratorDocumentsProfile,
} from "./types";

type JsonObject = Record<string, unknown>;

function asRecord(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : {};
}

function readString(value: unknown): string | null {
  return readMeaningfulString(value);
}

function readStringArray(value: unknown) {
  return readMeaningfulStringArray(value);
}

export function normalizeTeamCards(value: unknown): AcceleratorTeamCard[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => asRecord(entry))
    .map((entry) => ({
      name: readString(entry.name) ?? "",
      role: readString(entry.role) ?? "Team member",
      bio: readString(entry.bio),
      location: readString(entry.location),
      link: readString(entry.link) ?? readString(entry.linkedin) ?? readString(entry.website),
    }))
    .filter((entry) => entry.name.length > 0);
}

function normalizeResourceCard(
  value: unknown,
  fallbackKind: AcceleratorResourceCard["kind"],
): AcceleratorResourceCard | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(record.title) ?? readString(record.name);
  if (!label) return null;

  const kind = record.kind === "deck" || record.kind === "document" || record.kind === "resource" || record.kind === "link"
    ? record.kind
    : fallbackKind;
  const href = readString(record.href) ?? readString(record.url);
  if (kind === "link" && !href) {
    return null;
  }
  const documentClassification = readFounderDocumentClassification(record.documentClassification);
  const portalGroup = readAcceleratorDocumentPortalGroup(record.portalGroup ?? record.portal_group);
  const contentOrigin = readAcceleratorDocumentContentOrigin(record.contentOrigin ?? record.content_origin);
  const uploadedAt = readString(record.uploadedAt) ?? readString(record.uploaded_at) ?? readString(record.updatedAt);
  const actorType = readString(record.actorType) ?? readString(record.actor_type);
  const contentType = readString(record.contentType) ?? readString(record.content_type);
  const thumbnailUrl = readString(record.thumbnailUrl) ?? readString(record.thumbnail_url);
  const storagePath = readString(record.storagePath) ?? readString(record.storage_path);
  const thumbnailStoragePath = readString(record.thumbnailStoragePath) ?? readString(record.thumbnail_storage_path);
  const serializedPolicy = serializePublicRuntimeDocumentPolicyState(
    normalizePublicRuntimeDocumentPolicyState(record),
  );

  return {
    label,
    description: readString(record.description) ?? readString(record.summary),
    href,
    ...(thumbnailUrl ? { thumbnailUrl } : {}),
    ...(storagePath ? { storagePath } : {}),
    ...(thumbnailStoragePath ? { thumbnailStoragePath } : {}),
    kind,
    ...(documentClassification ? { documentClassification } : {}),
    ...(portalGroup ? { portalGroup } : {}),
    ...(contentOrigin ? { contentOrigin } : {}),
    ...(uploadedAt ? { uploadedAt } : {}),
    ...(actorType ? { actorType } : {}),
    ...(contentType ? { contentType } : {}),
    ...(serializedPolicy.sensitivity ? { sensitivity: serializedPolicy.sensitivity } : {}),
    ...(serializedPolicy.scanStatus ? { scanStatus: serializedPolicy.scanStatus } : {}),
    ...(serializedPolicy.retentionPolicy ? { retentionPolicy: serializedPolicy.retentionPolicy } : {}),
    ...(serializedPolicy.retentionExpiresAt ? { retentionExpiresAt: serializedPolicy.retentionExpiresAt } : {}),
    ...(serializedPolicy.quarantinedAt ? { quarantinedAt: serializedPolicy.quarantinedAt } : {}),
    ...(serializedPolicy.accessPolicy ? { accessPolicy: serializedPolicy.accessPolicy } : {}),
  };
}

export function normalizeDocuments(value: unknown): AcceleratorDocumentsProfile {
  const record = asRecord(value);
  const resources = record.resources ?? record.documents;
  return {
    deck: normalizeResourceCard(record.deck, "deck"),
    resources: Array.isArray(resources)
      ? resources
          .map((entry: unknown) => normalizeResourceCard(entry, "resource"))
          .filter((entry: AcceleratorResourceCard | null): entry is AcceleratorResourceCard => Boolean(entry))
      : [],
  };
}

export function normalizeQuestionnaires(value: unknown) {
  const record = asRecord(value);
  return {
    drafts: normalizeFounderQuestionnaireDrafts(record.drafts),
    responses: normalizeFounderQuestionnaireResponses(record.responses),
  };
}

function normalizeContextLedgerEntry(value: unknown): AcceleratorContextLedgerEntry | null {
  const record = asRecord(value);
  if (
    typeof record.submissionId !== "string"
    || typeof record.createdAt !== "string"
    || (record.proposalId !== null && typeof record.proposalId !== "string" && record.proposalId !== undefined)
  ) {
    return null;
  }

  return {
    submissionId: record.submissionId,
    proposalId: typeof record.proposalId === "string" ? record.proposalId : null,
    createdAt: record.createdAt,
    kind: record.kind === "document" || record.kind === "context" || record.kind === "update" || record.kind === "summary"
      ? record.kind
      : "text",
    visibilityScope: record.visibilityScope === "private_to_pathwai" || record.visibilityScope === "ai_only"
      ? record.visibilityScope
      : "publishable_to_portal",
    proposalStatus: record.proposalStatus === "proposed"
      || record.proposalStatus === "edited"
      || record.proposalStatus === "confirmed"
      || record.proposalStatus === "rejected"
      || record.proposalStatus === "reverted"
      ? record.proposalStatus
      : null,
    widgetLabel: readString(record.widgetLabel),
    note: readString(record.note),
    fileRef: readString(record.fileRef),
    proposalSummary: readString(record.proposalSummary),
    proposedFields: readStringArray(record.proposedFields),
  };
}

export function normalizeContextLedger(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeContextLedgerEntry(entry))
    .filter((entry): entry is AcceleratorContextLedgerEntry => Boolean(entry));
}

function normalizeConflictMarker(value: unknown): AcceleratorConflictMarker | null {
  const record = asRecord(value);
  if (
    record.kind !== "operator_override"
    || typeof record.canonicalPath !== "string"
    || typeof record.fieldLabel !== "string"
    || typeof record.currentSourceLabel !== "string"
  ) {
    return null;
  }

  return {
    kind: "operator_override",
    canonicalPath: record.canonicalPath,
    fieldLabel: record.fieldLabel,
    widgetLabel: readString(record.widgetLabel),
    currentSourceLabel: record.currentSourceLabel,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : null,
  };
}

export function normalizeConflictMarkers(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeConflictMarker(entry))
    .filter((entry): entry is AcceleratorConflictMarker => Boolean(entry));
}
