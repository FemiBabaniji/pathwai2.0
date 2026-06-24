import type { ResolvedContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import {
  scoreFounderDocumentClassification,
  scoreFounderDocumentExcerptLine,
} from "./founder-document-classification-helpers";

export const FOUNDER_DOCUMENT_CLASSIFICATIONS = [
  "pitch_deck",
  "one_pager",
  "traction_report",
  "case_study",
  "press",
  "passport",
  "police_certificate",
  "id_document",
  "financial_proof",
  "immigration_form",
  "supporting_document",
] as const;

export type FounderDocumentClassification = (typeof FOUNDER_DOCUMENT_CLASSIFICATIONS)[number];

type FounderDocumentPortalBucket = "deck" | "documents";

const CLASSIFICATION_LABELS: Record<FounderDocumentClassification, string> = {
  pitch_deck: "Pitch deck",
  one_pager: "One-pager",
  traction_report: "Traction report",
  case_study: "Case study",
  press: "Press coverage",
  passport: "Passport",
  police_certificate: "Police certificate",
  id_document: "Identity document",
  financial_proof: "Financial proof",
  immigration_form: "Immigration form",
  supporting_document: "Supporting document",
};

const CLASSIFICATION_REFERENCES: Record<FounderDocumentClassification, string> = {
  pitch_deck: "pitch deck",
  one_pager: "one-pager",
  traction_report: "traction report",
  case_study: "case study",
  press: "press coverage",
  passport: "passport",
  police_certificate: "police certificate",
  id_document: "identity document",
  financial_proof: "financial proof",
  immigration_form: "immigration form",
  supporting_document: "supporting document",
};

const CLASSIFICATION_RESOURCE_KIND: Record<FounderDocumentClassification, "deck" | "document"> = {
  pitch_deck: "deck",
  one_pager: "document",
  traction_report: "document",
  case_study: "document",
  press: "document",
  passport: "document",
  police_certificate: "document",
  id_document: "document",
  financial_proof: "document",
  immigration_form: "document",
  supporting_document: "document",
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeText(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

function compactLines(value: string | null | undefined) {
  return (value ?? "")
    .split(/\n+/g)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

function uniqueLines(lines: readonly string[]) {
  const seen = new Set<string>();
  return lines.filter((line) => {
    const key = line.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function readFounderDocumentClassification(value: unknown): FounderDocumentClassification | null {
  return typeof value === "string" && FOUNDER_DOCUMENT_CLASSIFICATIONS.includes(value as FounderDocumentClassification)
    ? value as FounderDocumentClassification
    : null;
}

export function getFounderDocumentClassificationLabel(classification: FounderDocumentClassification | null | undefined) {
  return classification ? CLASSIFICATION_LABELS[classification] : "Document";
}

export function getFounderDocumentClassificationReference(classification: FounderDocumentClassification | null | undefined) {
  return classification ? CLASSIFICATION_REFERENCES[classification] : "document";
}

export function buildFounderDocumentUploadSummary(classification: FounderDocumentClassification | null | undefined) {
  if (classification === "press") {
    return "Founder uploaded press coverage.";
  }

  return `Founder uploaded a ${getFounderDocumentClassificationReference(classification)}.`;
}

export function getFounderDocumentPortalBucket(classification: FounderDocumentClassification | null | undefined): FounderDocumentPortalBucket {
  return classification === "pitch_deck" ? "deck" : "documents";
}

export function getFounderDocumentResourceKind(classification: FounderDocumentClassification | null | undefined) {
  return CLASSIFICATION_RESOURCE_KIND[classification ?? "supporting_document"];
}

export function getFounderDocumentAiInstructions(classification: FounderDocumentClassification | null | undefined) {
  switch (classification) {
    case "pitch_deck":
      return "Prioritize positioning, customer problem, solution framing, market narrative, traction proof, and explicit asks.";
    case "one_pager":
      return "Prioritize crisp venture overview copy, what the company does, who it serves, and the clearest high-signal positioning.";
    case "traction_report":
      return "Prioritize concrete traction, growth signals, pilot progress, customer counts, and metrics that improve matchmaking and investor context.";
    case "case_study":
      return "Prioritize customer proof, implementation outcomes, measurable impact, and evidence that strengthens credibility.";
    case "press":
      return "Prioritize press-worthy positioning, external validation, named features, and market narrative, not speculative profile rewrites.";
    case "passport":
    case "police_certificate":
    case "id_document":
      return "Treat this as sensitive identity evidence. Extract only the minimum factual details required for case operations and avoid broad profile rewrites.";
    case "financial_proof":
      return "Treat this as sensitive financial evidence. Extract only amounts, date ranges, and eligibility-relevant facts needed for case operations.";
    case "immigration_form":
      return "Treat this as a filing artifact. Prioritize form-specific facts, missing sections, and compliance-related details rather than narrative marketing copy.";
    default:
      return "Prioritize only the founder-facing facts the document clearly supports.";
  }
}

export function classifyFounderDocument(args: {
  fileName?: string | null;
  mimeType?: string | null;
  resolvedContext?: ResolvedContextSource | null;
}) : FounderDocumentClassification {
  const fileName = normalizeText(args.fileName);
  const mimeType = normalizeText(args.mimeType);
  const text = normalizeText(
    [
      readString(args.resolvedContext?.title),
      args.resolvedContext?.extractedText,
    ].filter((value): value is string => Boolean(value)).join("\n"),
  );

  const candidates: Array<Exclude<FounderDocumentClassification, "supporting_document">> = [
    "pitch_deck",
    "one_pager",
    "traction_report",
    "case_study",
    "press",
    "passport",
    "police_certificate",
    "id_document",
    "financial_proof",
    "immigration_form",
  ];

  const winner = candidates
    .map((classification) => ({
      classification,
      score: scoreFounderDocumentClassification({
        classification,
        fileName,
        mimeType,
        text,
      }),
    }))
    .sort((left, right) => right.score - left.score)[0];

  if (!winner || winner.score < 2) {
    return "supporting_document";
  }

  return winner.classification;
}

export function adaptResolvedContextForFounderDocumentClassification(args: {
  classification: FounderDocumentClassification | null | undefined;
  resolvedContext?: ResolvedContextSource | null;
}) : ResolvedContextSource | null {
  const resolvedContext = args.resolvedContext ?? null;
  const classification = args.classification ?? null;
  if (!resolvedContext || !classification || !resolvedContext.extractedText) {
    return resolvedContext;
  }

  const lines = uniqueLines(compactLines(resolvedContext.extractedText));
  if (lines.length === 0) {
    return resolvedContext;
  }

  const selected = lines
    .map((line, index) => ({
      line,
      index,
      score: scoreFounderDocumentExcerptLine({
        line,
        classification,
        index,
      }),
    }))
    .sort((left, right) => (
      right.score - left.score
      || left.index - right.index
    ))
    .slice(0, 12)
    .sort((left, right) => left.index - right.index)
    .map((entry) => entry.line);

  const extractedText = (selected.length > 0 ? selected : lines.slice(0, 8)).join("\n").slice(0, 4000);
  if (!extractedText) {
    return resolvedContext;
  }

  return {
    ...resolvedContext,
    extractedText,
  };
}
