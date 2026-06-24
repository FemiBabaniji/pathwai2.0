import type {
  ImmigrationPortalAssistFieldInput,
  JsonRecord,
} from "./types";

export type PortalAssistCatalogQuestion = {
  canonicalPath: string;
  prompt: string;
  inputType: string;
  options?: readonly { id: string; label: string }[];
};

export type PortalAssistLabelMappingCandidate = {
  id?: string | null;
  canonicalPath: string;
  pageSignature: string;
  confidence: number;
  sourceKind: string;
  mappingJson: JsonRecord;
};

export type PortalAssistCatalogMatch = {
  canonicalPath: string;
  confidence: number;
  matchedText: string;
  question: PortalAssistCatalogQuestion;
};

const STOP_WORDS = new Set([
  "a",
  "all",
  "and",
  "any",
  "as",
  "at",
  "by",
  "do",
  "does",
  "for",
  "from",
  "have",
  "if",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "should",
  "shown",
  "that",
  "the",
  "this",
  "to",
  "use",
  "we",
  "what",
  "when",
  "which",
  "who",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

const PHRASE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "gender": ["sex"],
  "sex": ["gender"],
  "document number": ["passport number"],
  "passport number": ["document number"],
  "telephone number": ["phone number"],
  "phone number": ["telephone number"],
  "country ies of citizenship": ["country of citizenship"],
  "language of correspondence": ["preferred correspondence language"],
};

const LEGACY_PATH_FALLBACKS: Record<string, readonly string[]> = {
  "client.current_address": ["client.address"],
  "client.email_primary": ["client.email"],
  "client.family_name": ["client.full_name"],
  "client.given_names": ["client.full_name"],
  "client.phone_primary": ["client.phone"],
  "spouse.current_address": ["spouse.address"],
  "spouse.family_name": ["spouse.full_name"],
  "spouse.given_names": ["spouse.full_name"],
  "child.family_name": ["child.full_name"],
  "child.given_names": ["child.full_name"],
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function hasMeaningfulValue(value: unknown) {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === "object") {
    return Object.keys(asRecord(value)).length > 0;
  }
  return true;
}

function formatStructuredValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((entry) => formatStructuredValue(entry)).filter(Boolean).join("\n");
  }

  if (value && typeof value === "object") {
    const record = asRecord(value);
    const parts = Object.entries(record)
      .map(([key, child]) => {
        const childString = formatStructuredValue(child);
        return childString ? `${key.replace(/_/g, " ")}: ${childString}` : null;
      })
      .filter((entry): entry is string => Boolean(entry));
    return parts.join(", ");
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function flattenProfile(value: unknown, prefix?: string) {
  const record = asRecord(value);
  const entries = new Map<string, unknown>();

  Object.entries(record).forEach(([key, child]) => {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(child)) {
      entries.set(nextKey, child);
      return;
    }

    if (child && typeof child === "object") {
      const nested = flattenProfile(child, nextKey);
      nested.forEach((nestedValue, nestedKey) => entries.set(nestedKey, nestedValue));
      return;
    }

    entries.set(nextKey, child);
  });

  return entries;
}

function humanizeCanonicalPath(value: string) {
  return value
    .split(".")
    .pop()
    ?.replace(/_/g, " ")
    .trim()
    ?? value;
}

function trimPromptLead(prompt: string) {
  return prompt
    .replace(/^what\s+is\s+your\s+/i, "")
    .replace(/^what\s+are\s+your\s+/i, "")
    .replace(/^what\s+is\s+the\s+/i, "")
    .replace(/^which\s+/i, "")
    .replace(/^describe\s+/i, "")
    .replace(/^list\s+/i, "")
    .replace(/^have\s+you\s+ever\s+/i, "")
    .replace(/^will\s+your\s+/i, "")
    .trim();
}

function tokenize(value: string) {
  const normalized = normalizePortalAssistText(value);
  if (!normalized) {
    return [] as string[];
  }

  const rawTokens = normalized.split(" ").filter(Boolean);
  const filtered = rawTokens.filter((token) => !STOP_WORDS.has(token));
  return filtered.length > 0 ? filtered : rawTokens;
}

function buildSemanticVariants(value: string) {
  const normalized = normalizePortalAssistText(value);
  if (!normalized) {
    return [] as string[];
  }

  const variants = new Set<string>([normalized]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const current of [...variants]) {
      for (const [needle, replacements] of Object.entries(PHRASE_ALIASES)) {
        if (!current.includes(needle)) {
          continue;
        }
        for (const replacement of replacements) {
          const next = current.replaceAll(needle, replacement);
          if (variants.has(next)) {
            continue;
          }
          variants.add(next);
          changed = true;
        }
      }
    }
  }

  return [...variants];
}

function scoreNormalizedCandidate(normalizedLabel: string, normalizedCandidate: string) {
  if (!normalizedLabel || !normalizedCandidate) {
    return 0;
  }

  if (normalizedLabel === normalizedCandidate) {
    return 1;
  }

  if (
    normalizedCandidate.startsWith(normalizedLabel)
    || normalizedCandidate.includes(` ${normalizedLabel} `)
    || normalizedCandidate.endsWith(` ${normalizedLabel}`)
    || normalizedCandidate.includes(normalizedLabel)
  ) {
    const ratio = normalizedLabel.length / normalizedCandidate.length;
    return Math.max(0.84, Math.min(0.97, 0.82 + ratio * 0.18));
  }

  const labelTokens = tokenize(normalizedLabel);
  const candidateTokens = tokenize(normalizedCandidate);
  if (labelTokens.length === 0 || candidateTokens.length === 0) {
    return 0;
  }

  const labelSet = new Set(labelTokens);
  const candidateSet = new Set(candidateTokens);
  let overlapCount = 0;
  labelSet.forEach((token) => {
    if (candidateSet.has(token)) {
      overlapCount += 1;
    }
  });

  if (overlapCount === 0) {
    return 0;
  }

  const coverage = overlapCount / labelSet.size;
  const overlap = overlapCount / Math.max(labelSet.size, candidateSet.size);
  const exactTokenCoverage = coverage === 1 ? 0.12 : 0;
  return Math.min(0.95, overlap * 0.58 + coverage * 0.3 + exactTokenCoverage);
}

function scoreCandidate(label: string, candidate: string) {
  const labelVariants = buildSemanticVariants(label);
  const candidateVariants = buildSemanticVariants(candidate);
  let bestScore = 0;

  labelVariants.forEach((normalizedLabel) => {
    candidateVariants.forEach((normalizedCandidate) => {
      bestScore = Math.max(bestScore, scoreNormalizedCandidate(normalizedLabel, normalizedCandidate));
    });
  });

  return bestScore;
}

function buildCandidateTexts(question: PortalAssistCatalogQuestion) {
  return [
    question.prompt,
    trimPromptLead(question.prompt),
    humanizeCanonicalPath(question.canonicalPath),
    question.canonicalPath.replace(/[._]/g, " "),
  ].filter((entry, index, values) => entry.length > 0 && values.indexOf(entry) === index);
}

function splitLegacyFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return {
      familyName: "",
      givenNames: "",
    };
  }

  if (parts.length === 1) {
    return {
      familyName: parts[0] ?? "",
      givenNames: "",
    };
  }

  return {
    familyName: parts[parts.length - 1] ?? "",
    givenNames: parts.slice(0, -1).join(" "),
  };
}

function readFallbackValue(args: {
  flattenedProfile: Map<string, unknown>;
  canonicalPath: string;
}) {
  const fallbackPaths = LEGACY_PATH_FALLBACKS[args.canonicalPath] ?? [];
  for (const path of fallbackPaths) {
    const value = args.flattenedProfile.get(path);
    if (!hasMeaningfulValue(value)) {
      continue;
    }

    if (path.endsWith(".full_name") && typeof value === "string") {
      const split = splitLegacyFullName(value);
      if (args.canonicalPath.endsWith(".family_name")) {
        return {
          value: split.familyName,
          resolvedPath: path,
          warning: "Derived from legacy full_name field. Please verify.",
        };
      }

      if (args.canonicalPath.endsWith(".given_names")) {
        return {
          value: split.givenNames,
          resolvedPath: path,
          warning: "Derived from legacy full_name field. Please verify.",
        };
      }
    }

    return {
      value,
      resolvedPath: path,
      warning: `Derived from legacy ${humanizeCanonicalPath(path)} field. Please verify.`,
    };
  }

  return null;
}

function readNestedValue(value: unknown, valuePath: string | null) {
  if (!valuePath) {
    return value;
  }

  const segments = valuePath.split(".").filter(Boolean);
  let current: unknown = value;
  for (const segment of segments) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = asRecord(current)[segment];
  }
  return current;
}

export function normalizePortalAssistText(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function chooseBestPortalAssistCatalogMatch(args: {
  field: Pick<ImmigrationPortalAssistFieldInput, "label">;
  questions: readonly PortalAssistCatalogQuestion[];
}) : PortalAssistCatalogMatch | null {
  let bestMatch: PortalAssistCatalogMatch | null = null;

  for (const question of args.questions) {
    for (const candidateText of buildCandidateTexts(question)) {
      const score = scoreCandidate(args.field.label, candidateText);
      if (!bestMatch || score > bestMatch.confidence) {
        bestMatch = {
          canonicalPath: question.canonicalPath,
          confidence: score,
          matchedText: candidateText,
          question,
        };
      }
    }
  }

  if (!bestMatch || bestMatch.confidence < 0.58) {
    return null;
  }

  return bestMatch;
}

export function choosePortalAssistLabelMapping(args: {
  mappings: readonly PortalAssistLabelMappingCandidate[];
  pageSignature: string;
}) {
  if (args.mappings.length === 0) {
    return null;
  }

  return [...args.mappings].sort((left, right) => {
    const leftSpecific = left.pageSignature === args.pageSignature ? 1 : 0;
    const rightSpecific = right.pageSignature === args.pageSignature ? 1 : 0;
    return (
      rightSpecific - leftSpecific
      || right.confidence - left.confidence
      || ((right.mappingJson.acceptanceCount as number | undefined) ?? 0) - ((left.mappingJson.acceptanceCount as number | undefined) ?? 0)
    );
  })[0] ?? null;
}

export function readPortalAssistProfileValue(args: {
  profile: JsonRecord;
  canonicalPath: string;
  mappingJson?: JsonRecord | null;
}) {
  const flattenedProfile = flattenProfile(args.profile);
  const directValue = flattenedProfile.get(args.canonicalPath);
  const mappingValuePath = readString(asRecord(args.mappingJson).valuePath);

  if (hasMeaningfulValue(directValue)) {
    return {
      value: readNestedValue(directValue, mappingValuePath),
      resolvedPath: args.canonicalPath,
      warning: null,
    };
  }

  const fallback = readFallbackValue({
    flattenedProfile,
    canonicalPath: args.canonicalPath,
  });
  if (fallback) {
    return {
      value: readNestedValue(fallback.value, mappingValuePath),
      resolvedPath: fallback.resolvedPath,
      warning: fallback.warning,
    };
  }

  return null;
}

export function formatPortalAssistResolvedValue(args: {
  field: ImmigrationPortalAssistFieldInput;
  rawValue: unknown;
  inputType?: string | null;
  mappingJson?: JsonRecord | null;
}) {
  const mappingJson = asRecord(args.mappingJson);
  const formatterKey = readString(mappingJson.formatterKey) ?? readString(mappingJson.formatter_key);
  if (!hasMeaningfulValue(args.rawValue)) {
    return null;
  }

  const scalarValue = (() => {
    if ((args.field.type === "date" || args.inputType === "date" || formatterKey?.toLowerCase().includes("date")) && typeof args.rawValue === "string") {
      return args.rawValue.slice(0, 10);
    }

    if (Array.isArray(args.rawValue) || (args.rawValue && typeof args.rawValue === "object")) {
      return formatStructuredValue(args.rawValue);
    }

    if (typeof args.rawValue === "boolean") {
      return args.rawValue ? "Yes" : "No";
    }

    return String(args.rawValue).trim();
  })();

  if (!scalarValue) {
    return null;
  }

  if (args.field.maxLength && scalarValue.length > args.field.maxLength) {
    return null;
  }

  if (args.field.type === "select" && args.field.options && args.field.options.length > 0) {
    const normalizedScalar = normalizePortalAssistText(scalarValue);
    const option = args.field.options.find((entry) => (
      normalizePortalAssistText(entry.value) === normalizedScalar
      || normalizePortalAssistText(entry.text) === normalizedScalar
    ));
    if (!option) {
      return null;
    }

    return {
      value: option.value,
      displayValue: option.text,
    };
  }

  return {
    value: scalarValue,
    displayValue: scalarValue,
  };
}
