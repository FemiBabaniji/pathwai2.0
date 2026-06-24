import {
  buildPortalDocumentsEntryFromItems,
  type PortalDocumentAsset,
  type PortalDocumentsRenderEntry,
  resolvePortalDocumentsFilterSystemFromConfig,
} from "@/lib/portal-system/documents";
import {
  getFounderDocumentResourceKind,
  readFounderDocumentClassification,
} from "@/lib/immigration/founder-document-classification";
import { buildPortalDocumentAccessUrl } from "@/lib/immigration/portal-document-access";
import type {
  ImmigrationWorkspaceDocumentSummary,
  ImmigrationWorkspacePublicSnapshot,
} from "./types";

function formatLabel(value: string | null | undefined) {
  if (!value) return null;
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function compact(values: ReadonlyArray<string | null | undefined | false>) {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

function inferContentType(document: ImmigrationWorkspaceDocumentSummary) {
  const source = `${document.fileName ?? ""} ${document.storagePath ?? ""}`.toLowerCase();

  if (source.includes(".pdf")) return "application/pdf";
  if (source.includes(".png")) return "image/png";
  if (source.includes(".jpg") || source.includes(".jpeg")) return "image/jpeg";
  if (source.includes(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (source.includes(".doc")) return "application/msword";
  if (source.includes(".pptx")) return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (source.includes(".ppt")) return "application/vnd.ms-powerpoint";
  if (source.includes(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (source.includes(".xls")) return "application/vnd.ms-excel";
  if (source.includes(".csv")) return "text/csv";
  if (source.includes(".tsv")) return "text/tab-separated-values";

  return null;
}

function isPublishedImmigrationDocument(document: ImmigrationWorkspaceDocumentSummary) {
  return Boolean(
    compact([
      document.storagePath,
      document.fileName,
      document.uploadStatus === "uploaded" ? "uploaded" : null,
    ]).length > 0,
  );
}

function resolveDocumentStatus(document: ImmigrationWorkspaceDocumentSummary) {
  if (document.verificationStatus === "verified") {
    return "Verified";
  }

  if (document.reviewStatus === "approved") {
    return "Approved";
  }

  if (document.reviewStatus === "review_needed") {
    return "Review needed";
  }

  if (document.processingOutcome) {
    return formatLabel(document.processingOutcome);
  }

  if (document.uploadStatus === "uploaded") {
    return "Uploaded";
  }

  return formatLabel(document.uploadStatus) ?? "Pending";
}

export function buildImmigrationDocumentsWidget(args: {
  snapshot: ImmigrationWorkspacePublicSnapshot;
  slug?: string | null;
  token?: string | null;
  invite?: string | null;
  personId?: string | null;
}) : PortalDocumentsRenderEntry {
  const documentsFilterConfig = args.snapshot.template.productConfig
    ? args.snapshot.template.productConfig
    : {
        runtimeFamily: args.snapshot.runtimeFamily,
        widgetSetKey: "immigration_workspace_matter_v2" as const,
        workspaceStructureKey: "immigration_reference_stack_v1" as const,
      };
  const peopleById = new Map(args.snapshot.workspace.people.map((person) => [person.id, person]));
  const showMemberFolderPrefix = !args.personId && args.snapshot.workspace.people.length > 1;

  const items: PortalDocumentAsset[] = args.snapshot.workspace.documents
    .filter((document) => !args.personId || !document.personId || document.personId === args.personId)
    .filter(isPublishedImmigrationDocument)
    .sort((left, right) => {
      const leftPerson = left.personId ? peopleById.get(left.personId)?.displayName ?? "" : "";
      const rightPerson = right.personId ? peopleById.get(right.personId)?.displayName ?? "" : "";
      return leftPerson.localeCompare(rightPerson)
        || left.label.localeCompare(right.label)
        || String(left.id).localeCompare(String(right.id));
    })
    .map((document) => {
      const classification = readFounderDocumentClassification(document.classification);
      const person = document.personId ? peopleById.get(document.personId) ?? null : null;
      const href = args.slug && document.storagePath
        ? buildPortalDocumentAccessUrl({
            slug: args.slug,
            storagePath: document.storagePath,
            token: args.token ?? null,
            invite: args.invite ?? null,
            runtimeFamily: "immigration",
          })
        : null;
      const memberFolderLabel = person?.displayName
        ? `${person.displayName} / ${document.label}`
        : document.label;

      return {
        label: showMemberFolderPrefix ? memberFolderLabel : document.label,
        description: compact([
          showMemberFolderPrefix ? null : person?.displayName ?? null,
          document.uploadedVia === "generated_preview" ? "Generated preview" : null,
          resolveDocumentStatus(document),
          document.processingOutcome ? formatLabel(document.processingOutcome) : null,
        ]).join(" · ") || null,
        href,
        kind: getFounderDocumentResourceKind(classification),
        documentClassification: classification,
        contentOrigin: "upload",
        contentType: inferContentType(document),
      };
    });

  return buildPortalDocumentsEntryFromItems({
    items,
    sourceLabel: "Immigration workspace",
    emptyStateText: "No case documents have been uploaded yet.",
    filterSystem: resolvePortalDocumentsFilterSystemFromConfig(documentsFilterConfig),
    editingNotes: [
      "Documents are sourced from the live immigration workspace snapshot and open through secure founder document access routes.",
    ],
    provenanceNotes: [
      "workspace.documents -> Immigration workspace snapshot",
      "workspace.documents.storagePath -> Secure founder document access route",
    ],
  });
}
