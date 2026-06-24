import { isImmigrationSensitiveDocumentClassification } from "@/lib/accelerator/document-security";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";

export type PortalDocumentPiiEntityType =
  | "PERSON"
  | "EMAIL_ADDRESS"
  | "PHONE_NUMBER"
  | "DATE_OF_BIRTH"
  | "PASSPORT_NUMBER"
  | "PASSPORT_MRZ"
  | "GOVERNMENT_ID"
  | "POSTAL_ADDRESS"
  | "FINANCIAL_ACCOUNT";

export type PortalDocumentPiiMatch = {
  entityType: PortalDocumentPiiEntityType;
  start: number;
  end: number;
  text: string;
  detector: "regex" | "heuristic";
  placeholder: string;
};

export type PortalDocumentPiiScanResult = {
  version: "pii-scan-v1";
  sensitive: boolean;
  matchCount: number;
  matches: PortalDocumentPiiMatch[];
  redactedText: string;
};

export type PreparedPortalDocumentText = {
  contentHashInput: string;
  indexedText: string;
  piiScan: PortalDocumentPiiScanResult;
  storedText: string;
};

const PLACEHOLDER_BY_ENTITY: Record<PortalDocumentPiiEntityType, string> = {
  PERSON: "[person redacted]",
  EMAIL_ADDRESS: "[email redacted]",
  PHONE_NUMBER: "[phone redacted]",
  DATE_OF_BIRTH: "[date of birth redacted]",
  PASSPORT_NUMBER: "[passport number redacted]",
  PASSPORT_MRZ: "[passport mrz redacted]",
  GOVERNMENT_ID: "[government id redacted]",
  POSTAL_ADDRESS: "[address redacted]",
  FINANCIAL_ACCOUNT: "[financial account redacted]",
};

const PERSON_LABEL_PATTERN = /\b(?:name|full name|surname|family name|given names?|first name|last name|applicant|holder|client|customer|beneficiary|employee)\s*[:#-]\s*([A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+){0,4})/giu;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu;
const PHONE_PATTERN = /(?<!\w)(?:\+?\d[\d() .-]{7,}\d)(?!\w)/g;
const DATE_OF_BIRTH_PATTERN = /\b(?:date of birth|dob|birth date)\s*[:#-]?\s*([A-Z][a-z]{2,9}\s+\d{1,2},\s+\d{4}|\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})/giu;
const PASSPORT_NUMBER_PATTERN = /\b(?:passport(?:\s*(?:number|no|#))?)\s*[:#-]?\s*([A-Z0-9<>\-]{6,20})/giu;
const PASSPORT_MRZ_PATTERN = /(?:^|\n)(P<[A-Z0-9<]{20,})(?=\n|$)/g;
const GOVERNMENT_ID_PATTERN = /\b(?:document(?:\s*(?:number|no|#))?|national id|identity(?:\s*(?:number|no|#))?|id(?:\s*(?:number|no|#))?|uci|client id|client identifier)\s*[:#-]?\s*([A-Z0-9-]{5,20})/giu;
const ADDRESS_PATTERN = /\b(?:address|residential address|mailing address)\s*[:#-]?\s*([^\n]+)/giu;
const FINANCIAL_ACCOUNT_PATTERN = /\b(?:account(?:\s*(?:number|no|#))?|iban|routing(?:\s*(?:number|no|#))?|swift|transit(?:\s*(?:number|no|#))?)\s*[:#-]?\s*([A-Z0-9-]{5,34})/giu;

function collectRegexMatches(args: {
  text: string;
  pattern: RegExp;
  entityType: PortalDocumentPiiEntityType;
  detector?: "regex" | "heuristic";
  groupIndex?: number;
}) {
  const matches: PortalDocumentPiiMatch[] = [];
  const pattern = new RegExp(
    args.pattern.source,
    args.pattern.flags.includes("g") ? args.pattern.flags : `${args.pattern.flags}g`,
  );

  for (const match of args.text.matchAll(pattern)) {
    const fullText = match[0];
    const matchIndex = typeof match.index === "number" ? match.index : -1;
    if (!fullText || matchIndex < 0) {
      continue;
    }

    const groupIndex = args.groupIndex ?? 0;
    const targetText = match[groupIndex];
    if (!targetText) {
      continue;
    }

    const offset = groupIndex === 0 ? 0 : fullText.indexOf(targetText);
    if (offset < 0) {
      continue;
    }

    const start = matchIndex + offset;
    const end = start + targetText.length;
    if (end <= start) {
      continue;
    }

    matches.push({
      entityType: args.entityType,
      start,
      end,
      text: targetText,
      detector: args.detector ?? "regex",
      placeholder: PLACEHOLDER_BY_ENTITY[args.entityType],
    });
  }

  return matches;
}

function collapseOverlappingMatches(matches: PortalDocumentPiiMatch[]) {
  const collapsed: PortalDocumentPiiMatch[] = [];
  const sorted = [...matches]
    .sort((left, right) => (
      left.start - right.start
      || (right.end - right.start) - (left.end - left.start)
      || left.entityType.localeCompare(right.entityType)
    ));

  for (const candidate of sorted) {
    const overlaps = collapsed.some((existing) => (
      candidate.start < existing.end
      && existing.start < candidate.end
    ));
    if (!overlaps) {
      collapsed.push(candidate);
    }
  }

  return collapsed;
}

function applyRedactions(text: string, matches: PortalDocumentPiiMatch[]) {
  return [...matches]
    .sort((left, right) => right.start - left.start || right.end - left.end)
    .reduce((result, match) => (
      `${result.slice(0, match.start)}${match.placeholder}${result.slice(match.end)}`
    ), text);
}

export function scanPortalDocumentPii(args: {
  text: string;
  classification?: FounderDocumentClassification | null;
}): PortalDocumentPiiScanResult {
  const sensitive = isImmigrationSensitiveDocumentClassification(args.classification ?? null);
  const matches = collapseOverlappingMatches([
    ...collectRegexMatches({
      text: args.text,
      pattern: PERSON_LABEL_PATTERN,
      entityType: "PERSON",
      detector: "heuristic",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: EMAIL_PATTERN,
      entityType: "EMAIL_ADDRESS",
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: PHONE_PATTERN,
      entityType: "PHONE_NUMBER",
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: DATE_OF_BIRTH_PATTERN,
      entityType: "DATE_OF_BIRTH",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: PASSPORT_NUMBER_PATTERN,
      entityType: "PASSPORT_NUMBER",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: PASSPORT_MRZ_PATTERN,
      entityType: "PASSPORT_MRZ",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: GOVERNMENT_ID_PATTERN,
      entityType: "GOVERNMENT_ID",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: ADDRESS_PATTERN,
      entityType: "POSTAL_ADDRESS",
      groupIndex: 1,
    }),
    ...collectRegexMatches({
      text: args.text,
      pattern: FINANCIAL_ACCOUNT_PATTERN,
      entityType: "FINANCIAL_ACCOUNT",
      groupIndex: 1,
    }),
  ]);

  return {
    version: "pii-scan-v1",
    sensitive,
    matchCount: matches.length,
    matches,
    redactedText: sensitive ? applyRedactions(args.text, matches) : args.text,
  };
}

export function preparePortalDocumentTextForIndexing(args: {
  text: string;
  classification?: FounderDocumentClassification | null;
}): PreparedPortalDocumentText {
  const piiScan = scanPortalDocumentPii(args);
  const effectiveText = piiScan.sensitive ? piiScan.redactedText : args.text;

  return {
    storedText: effectiveText,
    indexedText: effectiveText,
    piiScan,
    contentHashInput: piiScan.sensitive
      ? `${piiScan.version}\n${effectiveText}`
      : args.text,
  };
}
