import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
} from "./schema";

export type PortfolioProposalEvidence = {
  label: string;
  title: string | null;
  excerpt: string | null;
  supportingNote: string | null;
  fileRef: string | null;
  extracted: boolean;
  documentClassificationLabel: string | null;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildSourceLabel(kind: string | null | undefined) {
  switch (kind) {
    case "document":
      return "Document evidence";
    case "context":
      return "Background context";
    case "update":
      return "Founder update";
    default:
      return "Founder note";
  }
}

function buildDocumentTitle(fileRef: string | null) {
  if (!fileRef) return null;

  try {
    const parsed = new URL(fileRef);
    const pathname = parsed.pathname.split("/").filter(Boolean).pop();
    return pathname ? decodeURIComponent(pathname) : parsed.hostname;
  } catch {
    return fileRef.split("/").filter(Boolean).pop() ?? fileRef;
  }
}

export function resolvePortfolioProposalEvidence(args: {
  proposal?: PortfolioEnrichmentProposal | null;
  submission?: PortfolioContextSubmission | null;
}) : PortfolioProposalEvidence | null {
  const proposalMetadata = asRecord(args.proposal?.metadata);
  const evidenceMetadata = asRecord(proposalMetadata.evidence);
  const submissionMetadata = asRecord(args.submission?.metadata);
  const resolvedContext = asRecord(submissionMetadata.resolvedContext);

  const submissionKind = args.submission?.kind ?? args.proposal?.inputKind ?? null;
  const label = readString(evidenceMetadata.label)
    ?? buildSourceLabel(readString(evidenceMetadata.sourceKind) ?? submissionKind);
  const title = readString(evidenceMetadata.title)
    ?? readString(resolvedContext.title)
    ?? readString(submissionMetadata.fileName)
    ?? buildDocumentTitle(readString(evidenceMetadata.fileRef) ?? args.submission?.fileRef ?? null);
  const excerpt = readString(evidenceMetadata.excerpt)
    ?? readString(args.submission?.text);
  const supportingNote = readString(evidenceMetadata.supportingNote);
  const fileRef = readString(evidenceMetadata.fileRef) ?? args.submission?.fileRef ?? null;
  const extracted = evidenceMetadata.extracted === true || resolvedContext.extracted === true;
  const documentClassificationLabel = readString(evidenceMetadata.documentClassificationLabel)
    ?? readString(submissionMetadata.documentClassificationLabel);

  if (!title && !excerpt && !supportingNote && !fileRef && !extracted && !documentClassificationLabel) {
    return null;
  }

  return {
    label: label ?? "Source evidence",
    title,
    excerpt,
    supportingNote,
    fileRef,
    extracted,
    documentClassificationLabel,
  };
}
