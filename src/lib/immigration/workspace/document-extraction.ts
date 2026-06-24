import { getOpenAiClient } from "@/lib/ai/client";
import { extractFirstJsonObject } from "@/lib/ai/guardrails";
import {
  classifyFounderDocument,
  readFounderDocumentClassification,
  type FounderDocumentClassification,
} from "@/lib/immigration/founder-document-classification";
import {
  resolvePortfolioContextSource,
  type ResolvedContextSource,
} from "@/lib/immigration/portfolio/resolve-context-source";

type JsonRecord = Record<string, unknown>;

type CanonicalAnswerValue = {
  canonicalPath: string;
  value: string;
  confidence: number;
  metadata?: JsonRecord;
};

type ImageVisionExtractionResult = {
  title?: string | null;
  extractedText?: string | null;
  fields?: Record<string, unknown> | null;
};

export type ImmigrationDocumentUploadAnalysis = {
  classification: FounderDocumentClassification;
  classificationHint: FounderDocumentClassification | null;
  inferredClassification: FounderDocumentClassification | null;
  sourceKind: "pdf" | "html" | "text" | "unsupported";
  extractionMethod: "pdf_text" | "html_text" | "plain_text" | "image_vision" | "none";
  extractedTitle: string | null;
  extractedText: string | null;
  derivedFields: JsonRecord;
  confidence: number;
  issuingCountry: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  canonicalAnswerCount: number;
};

export const IMMIGRATION_DOCUMENT_EXTRACTION_VERSION = "2026-05-08.v1";

const MONTH_INDEX = new Map<string, number>([
  ["jan", 0],
  ["january", 0],
  ["feb", 1],
  ["february", 1],
  ["mar", 2],
  ["march", 2],
  ["apr", 3],
  ["april", 3],
  ["may", 4],
  ["jun", 5],
  ["june", 5],
  ["jul", 6],
  ["july", 6],
  ["aug", 7],
  ["august", 7],
  ["sep", 8],
  ["sept", 8],
  ["september", 8],
  ["oct", 9],
  ["october", 9],
  ["nov", 10],
  ["november", 10],
  ["dec", 11],
  ["december", 11],
] as const);

const MRZ_COUNTRY_NAMES: Record<string, string> = {
  AUS: "Australia",
  BRA: "Brazil",
  CAN: "Canada",
  CHN: "China",
  FRA: "France",
  GBR: "United Kingdom",
  IND: "India",
  IRN: "Iran",
  NGA: "Nigeria",
  NZL: "New Zealand",
  PAK: "Pakistan",
  PHL: "Philippines",
  USA: "United States",
  UAE: "United Arab Emirates",
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function compactLines(value: string | null | undefined) {
  return (value ?? "")
    .replace(/\r/g, "\n")
    .split(/\n+/g)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

function titleCaseWords(value: string) {
  if (!/[A-Z]/.test(value) || value !== value.toUpperCase()) {
    return value.trim();
  }

  return value
    .toLowerCase()
    .split(/\s+/g)
    .map((token) => token.length > 0 ? `${token.slice(0, 1).toUpperCase()}${token.slice(1)}` : token)
    .join(" ")
    .trim();
}

function normalizeCountryName(value: string | null | undefined) {
  const trimmed = readString(value);
  if (!trimmed) {
    return null;
  }

  const normalizedCode = trimmed.replace(/[^A-Z]/gi, "").toUpperCase();
  if (normalizedCode.length === 3 && MRZ_COUNTRY_NAMES[normalizedCode]) {
    return MRZ_COUNTRY_NAMES[normalizedCode];
  }

  return titleCaseWords(trimmed);
}

function normalizeName(parts: Array<string | null | undefined>) {
  const joined = parts
    .map((part) => readString(part))
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return joined.length > 0 ? titleCaseWords(joined) : null;
}

function parseTwoDigitYear(value: number) {
  return value >= 50 ? 1900 + value : 2000 + value;
}

function formatIsoDate(date: Date) {
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function parseStructuredDate(value: string | null | undefined) {
  const input = readString(value);
  if (!input) {
    return null;
  }

  const isoMatch = input.match(/\b(\d{4})[-/](\d{2})[-/](\d{2})\b/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${year}-${month}-${day}`;
  }

  const dayMonthYearMatch = input.match(/\b(\d{1,2})[.\-/ ](\d{1,2})[.\-/ ](\d{2,4})\b/);
  if (dayMonthYearMatch) {
    const day = Number.parseInt(dayMonthYearMatch[1] ?? "", 10);
    const month = Number.parseInt(dayMonthYearMatch[2] ?? "", 10);
    const rawYear = Number.parseInt(dayMonthYearMatch[3] ?? "", 10);
    const year = rawYear < 100 ? parseTwoDigitYear(rawYear) : rawYear;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    }
  }

  const monthNameMatch = input.match(/\b(\d{1,2})[ -]([A-Za-z]{3,9})[ ,.-]*(\d{2,4})\b/);
  if (monthNameMatch) {
    const day = Number.parseInt(monthNameMatch[1] ?? "", 10);
    const month = MONTH_INDEX.get((monthNameMatch[2] ?? "").toLowerCase());
    const rawYear = Number.parseInt(monthNameMatch[3] ?? "", 10);
    const year = rawYear < 100 ? parseTwoDigitYear(rawYear) : rawYear;
    if (month !== undefined && day >= 1 && day <= 31) {
      return `${year.toString().padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    }
  }

  const parsed = new Date(input);
  return formatIsoDate(parsed);
}

function normalizePassportNumber(value: string | null | undefined) {
  const trimmed = readString(value)?.replace(/\s+/g, "").replace(/[^A-Za-z0-9]/g, "") ?? null;
  return trimmed && trimmed.length >= 6 ? trimmed.toUpperCase() : null;
}

function normalizeBalanceValue(value: string | null | undefined) {
  const input = readString(value);
  if (!input) {
    return null;
  }

  const match = input.match(/(?:CAD|C\$|\$)?\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?|[0-9]+(?:\.[0-9]{2})?)/i);
  if (!match?.[1]) {
    return null;
  }

  return match[1].replace(/,/g, "");
}

function pushCanonicalAnswer(
  collection: CanonicalAnswerValue[],
  canonicalPath: string,
  value: string | null | undefined,
  confidence: number,
  metadata?: JsonRecord,
) {
  const normalizedValue = readString(value);
  if (!normalizedValue) {
    return;
  }

  if (collection.some((entry) => entry.canonicalPath === canonicalPath && entry.value === normalizedValue)) {
    return;
  }

  collection.push({
    canonicalPath,
    value: normalizedValue,
    confidence,
    metadata,
  });
}

function normalizeClassificationAlias(value: string | null | undefined) {
  const normalized = readString(value)?.toLowerCase() ?? null;
  if (!normalized) {
    return null;
  }

  if (normalized === "proof_of_funds" || normalized === "bank_statement") {
    return "financial_proof";
  }

  if (normalized === "government_id" || normalized === "identity_document") {
    return "id_document";
  }

  if (normalized === "ircc_form" || normalized === "ircc_document") {
    return "immigration_form";
  }

  return normalized;
}

export function normalizeImmigrationWorkspaceDocumentClassification(value: string | null | undefined) {
  const normalized = normalizeClassificationAlias(value);
  return readFounderDocumentClassification(normalized);
}

function extractLabeledValue(lines: readonly string[], labels: readonly string[]) {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const normalized = line.toLowerCase();
    for (const label of labels) {
      const safeLabel = label.toLowerCase();
      const escapedLabel = safeLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const embedded = line.match(new RegExp(`^${escapedLabel}\\b\\s*[:#-]?\\s*(.+)$`, "i"));
      if (embedded?.[1]) {
        return embedded[1].trim();
      }

      if (normalized === safeLabel || normalized.startsWith(`${safeLabel}:`) || normalized.startsWith(`${safeLabel} `)) {
        const nextLine = lines[index + 1] ?? "";
        if (nextLine && !labels.some((candidate) => nextLine.toLowerCase().startsWith(candidate.toLowerCase()))) {
          return nextLine.trim();
        }
      }
    }
  }

  return null;
}

function extractFirstMatchingLine(lines: readonly string[], matcher: RegExp) {
  return lines.find((line) => matcher.test(line)) ?? null;
}

function parsePassportMrz(lines: readonly string[]) {
  const mrzStart = lines.findIndex((line) => /^P<[A-Z<]{3}/.test(line.replace(/\s+/g, "")));
  if (mrzStart < 0) {
    return null;
  }

  const line1 = (lines[mrzStart] ?? "").replace(/\s+/g, "");
  const line2 = (lines[mrzStart + 1] ?? "").replace(/\s+/g, "");
  if (line1.length < 40 || line2.length < 40) {
    return null;
  }

  const nameSection = line1.slice(5).split("<<");
  const surname = nameSection[0]?.replace(/</g, " ").trim() ?? "";
  const givenNames = (nameSection[1] ?? "").replace(/</g, " ").trim();
  const passportNumber = normalizePassportNumber(line2.slice(0, 9));
  const nationality = normalizeCountryName(line2.slice(10, 13));
  const dobRaw = line2.slice(13, 19);
  const expiryRaw = line2.slice(21, 27);

  const parseMrzDate = (value: string) => {
    if (!/^\d{6}$/.test(value)) {
      return null;
    }

    const year = parseTwoDigitYear(Number.parseInt(value.slice(0, 2), 10));
    const month = Number.parseInt(value.slice(2, 4), 10);
    const day = Number.parseInt(value.slice(4, 6), 10);
    return `${year.toString().padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  return {
    surname: surname ? titleCaseWords(surname) : null,
    givenNames: givenNames ? titleCaseWords(givenNames) : null,
    fullName: normalizeName([givenNames, surname]),
    passportNumber,
    nationality,
    dob: parseMrzDate(dobRaw),
    expiry: parseMrzDate(expiryRaw),
  };
}

function extractPassportFields(args: {
  lines: readonly string[];
  text: string | null;
  visionFields?: Record<string, unknown> | null;
}) {
  const mrz = parsePassportMrz(args.lines);
  const vision = args.visionFields ?? {};
  const surname = readString(vision.surname)
    ?? readString(vision.familyName)
    ?? extractLabeledValue(args.lines, ["surname", "family name", "last name"])
    ?? mrz?.surname
    ?? null;
  const givenNames = readString(vision.givenNames)
    ?? readString(vision.givenName)
    ?? extractLabeledValue(args.lines, ["given names", "given name", "first name", "first names"])
    ?? mrz?.givenNames
    ?? null;
  const fullName = normalizeName([
    readString(vision.fullName)
      ?? extractLabeledValue(args.lines, ["name", "full name"])
      ?? mrz?.fullName,
    surname && givenNames ? null : normalizeName([givenNames, surname]),
  ]) ?? normalizeName([givenNames, surname]);
  const passportNumber = normalizePassportNumber(
    readString(vision.passportNumber)
      ?? extractLabeledValue(args.lines, ["passport number", "passport no", "document number", "document no"])
      ?? mrz?.passportNumber,
  );
  const dob = parseStructuredDate(
    readString(vision.dateOfBirth)
      ?? readString(vision.birthDate)
      ?? extractLabeledValue(args.lines, ["date of birth", "birth date", "dob"])
      ?? mrz?.dob,
  );
  const expiry = parseStructuredDate(
    readString(vision.expiryDate)
      ?? readString(vision.dateOfExpiry)
      ?? extractLabeledValue(args.lines, ["date of expiry", "expiry date", "expiration date", "date of expiration", "expires"])
      ?? mrz?.expiry,
  );
  const nationality = normalizeCountryName(
    readString(vision.nationality)
      ?? readString(vision.countryOfCitizenship)
      ?? extractLabeledValue(args.lines, ["nationality", "citizenship"])
      ?? mrz?.nationality,
  );
  const countryOfBirth = normalizeCountryName(
    readString(vision.countryOfBirth)
      ?? readString(vision.placeOfBirth)
      ?? extractLabeledValue(args.lines, ["country of birth", "place of birth", "birth place"]),
  );
  const issuingCountry = normalizeCountryName(
    readString(vision.issuingCountry)
      ?? extractLabeledValue(args.lines, ["issuing country", "authority", "country code"]),
  );

  return {
    surname,
    givenNames,
    fullName,
    passportNumber,
    dob,
    expiry,
    nationality,
    countryOfBirth,
    issuingCountry,
  };
}

function extractFinancialProofFields(args: {
  lines: readonly string[];
  visionFields?: Record<string, unknown> | null;
}) {
  const vision = args.visionFields ?? {};
  const bankLine = extractFirstMatchingLine(args.lines, /\b(bank|credit union|trust|caisse)\b/i);
  const bankName = readString(vision.bankName)
    ?? extractLabeledValue(args.lines, ["financial institution", "bank", "institution"])
    ?? bankLine;
  const balance = normalizeBalanceValue(
    readString(vision.accountBalance)
      ?? readString(vision.availableBalance)
      ?? extractLabeledValue(args.lines, ["available balance", "current balance", "closing balance", "ledger balance", "ending balance", "balance"]),
  );
  const statementDate = parseStructuredDate(
    readString(vision.statementDate)
      ?? extractLabeledValue(args.lines, ["statement date", "date", "as of"]),
  );

  return {
    bankName,
    balance,
    statementDate,
  };
}

function extractPoliceCertificateFields(args: {
  lines: readonly string[];
  visionFields?: Record<string, unknown> | null;
}) {
  const vision = args.visionFields ?? {};
  const fullName = normalizeName([
    readString(vision.fullName)
      ?? extractLabeledValue(args.lines, ["name", "applicant name", "holder name"]),
  ]);
  const dob = parseStructuredDate(
    readString(vision.dateOfBirth)
      ?? extractLabeledValue(args.lines, ["date of birth", "birth date", "dob"]),
  );
  const issuedAt = parseStructuredDate(
    readString(vision.issueDate)
      ?? extractLabeledValue(args.lines, ["date of issue", "issue date", "issued on"]),
  );

  return {
    fullName,
    dob,
    issuedAt,
  };
}

async function extractImageFieldsWithVision(args: {
  fileRef: string;
  fileName: string;
  classificationHint: FounderDocumentClassification | null;
}) : Promise<ImageVisionExtractionResult | null> {
  const client = getOpenAiClient();
  if (!client) {
    return null;
  }

  const response = await client.chat.completions.create({
    model: process.env.OPENAI_IMMIGRATION_DOCUMENT_VISION_MODEL || "gpt-4o-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: [
          "You extract structured facts from immigration support documents.",
          "Return JSON only.",
          "Do not invent values that are not visible.",
          "If a field is missing, use null.",
          "Prefer exact spellings from the document.",
        ].join("\n"),
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: [
              `Filename: ${args.fileName}`,
              `Classification hint: ${args.classificationHint ?? "unknown"}`,
              "Return a JSON object with:",
              "- title",
              "- extractedText",
              "- fields: { fullName, surname, givenNames, passportNumber, dateOfBirth, expiryDate, nationality, countryOfBirth, issuingCountry, bankName, accountBalance, statementDate, issueDate }",
            ].join("\n"),
          },
          {
            type: "image_url",
            image_url: {
              url: args.fileRef,
            },
          },
        ] as never,
      },
    ],
  });

  const payload = extractFirstJsonObject(response.choices?.[0]?.message?.content ?? "{}");
  const record = readRecord(payload);
  return {
    title: readString(record?.title),
    extractedText: readString(record?.extractedText),
    fields: readRecord(record?.fields),
  };
}

export async function analyzeImmigrationWorkspaceDocument(args: {
  fileName: string;
  mimeType?: string | null;
  classificationHint?: string | null;
  processingFileRef?: string | null;
  resolvedContext?: ResolvedContextSource | null;
}) : Promise<ImmigrationDocumentUploadAnalysis> {
  const classificationHint = normalizeImmigrationWorkspaceDocumentClassification(args.classificationHint);
  let resolvedContext = args.resolvedContext ?? null;
  let extractionMethod: ImmigrationDocumentUploadAnalysis["extractionMethod"] = "none";
  let sourceKind: ImmigrationDocumentUploadAnalysis["sourceKind"] = "unsupported";
  let visionFields: Record<string, unknown> | null = null;

  if (!resolvedContext && readString(args.processingFileRef) && !String(args.mimeType ?? "").toLowerCase().startsWith("image/")) {
    resolvedContext = await resolvePortfolioContextSource(String(args.processingFileRef)).catch(() => null);
  }

  if (!resolvedContext && readString(args.processingFileRef) && String(args.mimeType ?? "").toLowerCase().startsWith("image/")) {
    const imageVision = await extractImageFieldsWithVision({
      fileRef: String(args.processingFileRef),
      fileName: args.fileName,
      classificationHint,
    }).catch(() => null);

    if (imageVision?.extractedText) {
      resolvedContext = {
        fileRef: String(args.processingFileRef),
        kind: "text",
        contentType: args.mimeType ?? null,
        title: imageVision.title ?? args.fileName,
        extractedText: imageVision.extractedText,
      };
      visionFields = imageVision.fields ?? null;
      extractionMethod = "image_vision";
      sourceKind = "text";
    }
  }

  if (resolvedContext) {
    sourceKind = resolvedContext.kind;
    if (extractionMethod === "none") {
      extractionMethod = resolvedContext.kind === "pdf"
        ? "pdf_text"
        : resolvedContext.kind === "html"
          ? "html_text"
          : resolvedContext.kind === "text"
            ? "plain_text"
            : "none";
    }
  }

  const inferredClassification = readFounderDocumentClassification(
    classifyFounderDocument({
      fileName: args.fileName,
      mimeType: args.mimeType,
      resolvedContext,
    }),
  );
  const classification = classificationHint
    ?? inferredClassification
    ?? "supporting_document";
  const lines = compactLines(resolvedContext?.extractedText);
  const canonicalAnswers: CanonicalAnswerValue[] = [];
  const structuredFields: JsonRecord = {};
  let issuingCountry: string | null = null;
  let issuedAt: string | null = null;
  let expiresAt: string | null = null;

  if (classification === "passport" || classification === "id_document") {
    const fields = extractPassportFields({
      lines,
      text: resolvedContext?.extractedText ?? null,
      visionFields,
    });

    structuredFields.identity = fields;
    issuingCountry = fields.issuingCountry ?? null;
    expiresAt = fields.expiry ?? null;

    pushCanonicalAnswer(canonicalAnswers, "client.full_name", fields.fullName, fields.fullName && fields.passportNumber ? 0.98 : 0.93);
    pushCanonicalAnswer(canonicalAnswers, "client.dob", fields.dob, fields.dob && fields.passportNumber ? 0.98 : 0.92);
    pushCanonicalAnswer(canonicalAnswers, "client.passport_number", fields.passportNumber, 0.99);
    pushCanonicalAnswer(canonicalAnswers, "client.passport_expiry", fields.expiry, 0.97);
    pushCanonicalAnswer(canonicalAnswers, "client.country_of_citizenship", fields.nationality, 0.95);
    pushCanonicalAnswer(canonicalAnswers, "client.country_of_birth", fields.countryOfBirth, 0.9);
  } else if (classification === "financial_proof") {
    const fields = extractFinancialProofFields({
      lines,
      visionFields,
    });

    structuredFields.financial = fields;
    issuedAt = fields.statementDate ?? null;

    pushCanonicalAnswer(canonicalAnswers, "client.bank_name", fields.bankName, 0.88);
    pushCanonicalAnswer(canonicalAnswers, "client.account_balance_cad", fields.balance, 0.86);
    pushCanonicalAnswer(canonicalAnswers, "client.statement_date", fields.statementDate, 0.9);
  } else if (classification === "police_certificate") {
    const fields = extractPoliceCertificateFields({
      lines,
      visionFields,
    });

    structuredFields.policeCertificate = fields;
    issuedAt = fields.issuedAt ?? null;

    pushCanonicalAnswer(canonicalAnswers, "client.full_name", fields.fullName, 0.82);
    pushCanonicalAnswer(canonicalAnswers, "client.dob", fields.dob, 0.8);
  }

  const derivedFields: JsonRecord = {
    extractionVersion: IMMIGRATION_DOCUMENT_EXTRACTION_VERSION,
    extractionMethod,
    classification,
    classificationHint,
    inferredClassification,
    extractedTitle: readString(resolvedContext?.title) ?? null,
    extractedText: readString(resolvedContext?.extractedText) ?? null,
    sourceKind,
    canonicalAnswers,
    structuredFields,
  };

  const confidence = canonicalAnswers.length >= 4
    ? 0.97
    : canonicalAnswers.length > 0
      ? 0.88
      : classification !== "supporting_document"
        ? 0.72
        : 0.45;

  return {
    classification,
    classificationHint,
    inferredClassification,
    sourceKind,
    extractionMethod,
    extractedTitle: readString(resolvedContext?.title) ?? null,
    extractedText: readString(resolvedContext?.extractedText) ?? null,
    derivedFields,
    confidence,
    issuingCountry,
    issuedAt,
    expiresAt,
    canonicalAnswerCount: canonicalAnswers.length,
  };
}
