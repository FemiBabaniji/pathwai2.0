import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CANONICAL_BANK_QUESTION_SUPPLEMENTS,
} from "./canonical-bank-supplements";
import { getSmartIntakeCatalogEntry } from "./catalog-registry";
import { buildSmartIntakePdfGenerationRuleJson } from "./pdf-capabilities";
import type {
  JsonRecord,
  SmartIntakeBankInputType,
  SmartIntakeBankQuestionOption,
} from "./types";

type ImportDb = Pick<SupabaseClient, "from">;

type ParsedCanonicalForm = {
  slug: string;
  officialFormCode: string;
  title: string;
  aliases: string[];
  workflowClass: "current_pdf_target" | "normalized_target" | "manual_supporting" | "exception_only";
  normalizedFrom: string[];
  normalizedTo: string[];
  legacyAliases: string[];
  currentIrccTitle: string | null;
  currentIrccUrl: string | null;
  deliveryModeLabel: string | null;
  answerScopeStrategy: "selected_person" | "matter_family" | null;
  workflowKind: string | null;
  readinessReasons: string[];
};

type ParsedCanonicalQuestion = {
  canonicalIdentifier: string;
  domainKey: string;
  prompt: string;
  helpText: string | null;
  inputType: SmartIntakeBankInputType;
  inputTypeRaw: string | null;
  options: SmartIntakeBankQuestionOption[];
  validationJson: JsonRecord;
  visibilityRuleJson: JsonRecord;
  requirementRuleJson: JsonRecord;
  formCodes: string[];
  displayOrder: number;
  sourceSectionKey: string;
  sourceHeading: string;
  sourceDescriptor: string | null;
};

type FormTemplateRow = {
  id: string;
  slug: string;
  official_form_code: string;
  title: string;
  metadata?: unknown;
};

type FormTemplateVersionRow = {
  id: string;
  form_template_id: string;
  version_label: string;
};

type LogicalQuestionRow = {
  id: string;
  canonical_identifier: string;
};

type QuestionVersionRow = {
  id: string;
  question_id: string;
  version_number: number;
  status: string;
  prompt: string;
  help_text?: string | null;
  input_type: string;
  validation_json?: unknown;
  options_json?: unknown;
  visibility_rule_json?: unknown;
  requirement_rule_json?: unknown;
};

type CanonicalBankImportSummary = {
  documentHash: string;
  documentVersionLabel: string;
  formCount: number;
  questionCount: number;
  questionVersionCount: number;
  requirementCount: number;
  mappingCount: number;
};

const DOCS_RELATIVE_PATH = path.join("docs", "IMMIGRATION BANK.md");
const DEFAULT_IMPORT_VERSION_PREFIX = "canonical-bank";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readQuestionOptions(value: unknown): SmartIntakeBankQuestionOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return [];
    }

    const id = readString((entry as SmartIntakeBankQuestionOption).id) ?? `option_${index + 1}`;
    const label = readString((entry as SmartIntakeBankQuestionOption).label);
    if (!label) {
      return [];
    }

    return [{ id, label }];
  });
}

function inferDomainKey(canonicalIdentifier: string) {
  return canonicalIdentifier.split(".")[0]?.trim() || "general";
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeFormCode(value: string) {
  return normalizeWhitespace(
    value
      .replace(/\(\d+\)\s*$/, "")
      .replace(/\s+/g, " ")
      .toUpperCase(),
  );
}

function slugifyFormCode(formCode: string) {
  const normalized = normalizeFormCode(formCode);
  const immMatch = normalized.match(/^([A-Z]+)\s+(\d+)(?:\s+([A-Z0-9]+))?$/);
  if (immMatch) {
    const prefix = immMatch[1]?.toLowerCase() ?? "form";
    const digits = immMatch[2] ?? "";
    const suffix = immMatch[3]?.toLowerCase();
    return suffix ? `${prefix}${digits}-${suffix}` : `${prefix}${digits}`;
  }

  return normalized
    .replace(/[()]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function inferApplicantRole(canonicalIdentifier: string) {
  const namespace = canonicalIdentifier.split(".")[0] ?? "general";
  switch (namespace) {
    case "client":
    case "spouse":
    case "child":
    case "sponsor":
    case "employer":
    case "representative":
    case "relationship":
    case "additional_dependants":
      return namespace;
    default:
      return "general";
  }
}

function inferRepeatableScope(args: {
  canonicalIdentifier: string;
  inputType: SmartIntakeBankInputType;
}) {
  if (args.inputType === "repeating") {
    return "collection";
  }
  if (args.inputType === "structured" && args.canonicalIdentifier.endsWith(".entries")) {
    return "collection";
  }
  if (
    args.canonicalIdentifier.includes("_history")
    || args.canonicalIdentifier.includes(".history")
  ) {
    return "history";
  }
  return "single";
}

function inferInputType(typeRaw: string | null, canonicalIdentifier: string): SmartIntakeBankInputType {
  const normalized = normalizeWhitespace(typeRaw ?? "").toLowerCase();
  if (normalized.startsWith("longtext")) return "longtext";
  if (normalized.startsWith("date")) return "date";
  if (normalized.startsWith("multi_select")) return "multi_select";
  if (normalized.startsWith("select")) return "select";
  if (normalized.startsWith("repeating")) return "repeating";
  if (normalized.startsWith("structured")) return "structured";
  if (normalized.startsWith("file")) return "file";
  if (normalized.startsWith("number")) return "number";
  if (normalized.startsWith("boolean")) {
    if (normalized.includes("+ repeating") || normalized.includes("+ file") || normalized.includes("+ longtext")) {
      return "structured";
    }
    return "boolean";
  }
  if (normalized.startsWith("text +")) return "structured";
  if (normalized.startsWith("email") || normalized.startsWith("phone")) return "text";
  if (normalized.startsWith("text")) return "text";

  const suffix = canonicalIdentifier.split(".").pop() ?? canonicalIdentifier;
  if (suffix.endsWith("_date") || suffix === "dob") return "date";
  if (suffix.includes("email")) return "text";
  if (suffix.includes("phone")) return "text";
  if (
    suffix.includes("count")
    || suffix.includes("amount")
    || suffix.includes("income")
    || suffix.includes("salary")
    || suffix.includes("days")
    || suffix.includes("years")
  ) {
    return "number";
  }
  if (suffix.includes("history") || suffix.includes("accounts") || suffix.includes("children") || suffix.includes("parents") || suffix.includes("siblings")) {
    return "repeating";
  }

  return "text";
}

function inferRequired(validationRaw: string | null) {
  const normalized = normalizeWhitespace(validationRaw ?? "").toLowerCase();
  if (!normalized) return null;
  if (normalized.includes("optional")) return false;
  if (normalized.includes("required")) return true;
  return null;
}

function parseOptionsFromInlineList(raw: string | null) {
  if (!raw) return [];
  const match = raw.match(/\[([^\]]+)\]/);
  if (!match) return [];

  return match[1]
    .split(",")
    .map((entry) => normalizeWhitespace(entry))
    .filter(Boolean)
    .map((label, index) => ({
      id: label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        || `option_${index + 1}`,
      label,
    }));
}

function buildValidationJson(args: {
  validationRaw: string | null;
  inputTypeRaw: string | null;
  descriptor: string | null;
}) {
  const validationJson: JsonRecord = {};
  const required = inferRequired(args.validationRaw);
  if (required !== null) {
    validationJson.required = required;
  }

  if (args.validationRaw) {
    validationJson.raw = args.validationRaw;
  }
  if (args.inputTypeRaw) {
    validationJson.inputTypeRaw = args.inputTypeRaw;
  }
  if (args.descriptor) {
    validationJson.descriptor = args.descriptor;
  }

  const regexMatch = args.validationRaw?.match(/regex `([^`]+)`/i);
  if (regexMatch?.[1]) {
    validationJson.pattern = regexMatch[1];
  }

  const maxCharsMatch = args.validationRaw?.match(/max\s+(\d+)\s+chars?/i);
  if (maxCharsMatch?.[1]) {
    validationJson.maxLength = Number(maxCharsMatch[1]);
  }

  const rangeMatch = args.validationRaw?.match(/range\s+(\d+)-(\d+)/i);
  if (rangeMatch?.[1] && rangeMatch[2]) {
    validationJson.minimum = Number(rangeMatch[1]);
    validationJson.maximum = Number(rangeMatch[2]);
  }

  if (args.validationRaw?.toLowerCase().includes("conditional")) {
    validationJson.conditional = true;
  }

  return validationJson;
}

function makeSubjectLabel(namespace: string) {
  switch (namespace) {
    case "spouse":
      return "your spouse";
    case "child":
      return "your child";
    case "sponsor":
      return "your sponsor";
    case "employer":
      return "the employer";
    case "representative":
      return "your representative";
    case "relationship":
      return "your relationship";
    case "job_offer":
      return "the job offer";
    default:
      return "you";
  }
}

function makeFieldLabel(suffix: string) {
  return suffix
    .replace(/_/g, " ")
    .replace(/\buci\b/gi, "UCI")
    .replace(/\bdli\b/gi, "DLI")
    .replace(/\bcra\b/gi, "CRA")
    .replace(/\bpr\b/gi, "PR")
    .replace(/\bcanada\b/gi, "Canada")
    .replace(/\blmia\b/gi, "LMIA")
    .replace(/\bnoc\b/gi, "NOC")
    .replace(/\bgic\b/gi, "GIC");
}

function buildGeneratedPrompt(canonicalIdentifier: string) {
  const [namespace, ...rest] = canonicalIdentifier.split(".");
  const suffix = rest.join(".");
  const subject = makeSubjectLabel(namespace ?? "client");
  const label = makeFieldLabel(suffix || canonicalIdentifier);

  if (namespace === "job_offer") {
    return `What is the ${label}?`;
  }
  if (namespace === "employer") {
    return `What is ${subject}'s ${label}?`;
  }
  if (namespace === "relationship") {
    return `What is ${subject}'s ${label}?`;
  }
  if (subject === "you") {
    return `What is your ${label}?`;
  }

  return `What is ${subject}'s ${label}?`;
}

function adaptPromptForSubject(basePrompt: string, namespace: string) {
  const subject = makeSubjectLabel(namespace);
  const possessive = subject === "you" ? "your" : `${subject}'s`;

  const replacements: Array<[RegExp, string]> = [
    [/^What is your /i, `What is ${possessive} `],
    [/^What are your /i, `What are ${possessive} `],
    [/^Do you /i, `Does ${subject} `],
    [/^Have you /i, `Has ${subject} `],
    [/^List your /i, `List ${possessive} `],
    [/^In which country were you born\?/i, `In which country was ${subject} born?`],
    [/^In which city or town were you born\?/i, `In which city or town was ${subject} born?`],
  ];

  for (const [pattern, replacement] of replacements) {
    if (pattern.test(basePrompt)) {
      return basePrompt.replace(pattern, replacement);
    }
  }

  return basePrompt;
}

function buildMirrorSourceIdentifier(canonicalIdentifier: string) {
  const [namespace, ...rest] = canonicalIdentifier.split(".");
  const suffix = rest.join(".");
  if (namespace === "spouse" || namespace === "child") {
    return `client.${suffix}`;
  }

  if (namespace === "sponsor") {
    if (suffix === "dob") return "client.dob";
    if (suffix === "uci") return "client.uci";
    if (suffix === "address") return "client.current_address";
    if (suffix === "email") return "client.email";
    if (suffix === "phone") return "client.phone_primary";
  }

  if (namespace === "employer") {
    if (suffix === "phone") return "client.phone_primary";
    if (suffix === "email") return "client.email";
  }

  return null;
}

function splitMarkdownSections(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const sections: Array<{
    heading: string;
    key: string;
    lines: string[];
  }> = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (!line.startsWith("### ")) {
      continue;
    }

    const keyMatch = line.match(/^###\s+([0-9.]+)/);
    const key = keyMatch?.[1] ?? `section_${sections.length + 1}`;
    let nextIndex = index + 1;
    while (nextIndex < lines.length && !lines[nextIndex]?.startsWith("### ")) {
      nextIndex += 1;
    }

    sections.push({
      heading: line,
      key,
      lines: lines.slice(index + 1, nextIndex),
    });

    index = nextIndex - 1;
  }

  return sections;
}

function parseFormCatalog(markdown: string) {
  const headingMatch = markdown.match(/^## The .+covered$/m);
  const start = headingMatch ? markdown.indexOf(headingMatch[0]) : -1;
  const end = markdown.indexOf("## DOMAIN 1");
  if (start < 0 || end < 0 || end <= start) {
    throw new Error("Could not locate the IRCC forms catalog section in IMMIGRATION BANK.md.");
  }

  const section = markdown.slice(start, end);
  const seen = new Set<string>();
  const forms: ParsedCanonicalForm[] = [];

  for (const rawLine of section.split(/\r?\n/)) {
    const match = rawLine.match(/^- (.+?) - (.+)$/);
    if (!match?.[1] || !match[2]) {
      continue;
    }

    const officialFormCode = normalizeWhitespace(match[1]);
    if (seen.has(officialFormCode)) {
      continue;
    }
    seen.add(officialFormCode);

    const title = normalizeWhitespace(match[2]);
    const catalogEntry = getSmartIntakeCatalogEntry(officialFormCode);
    const aliases = [
      officialFormCode,
      officialFormCode.replace(/\s*\([^)]*\)\s*$/, "").trim(),
      ...(catalogEntry?.legacyAliases ?? []),
      ...(catalogEntry?.normalizedFrom ?? []),
      ...(catalogEntry?.normalizedTo ?? []),
    ]
      .map((entry) => normalizeFormCode(entry))
      .filter(Boolean);

    forms.push({
      slug: slugifyFormCode(officialFormCode),
      officialFormCode,
      title: catalogEntry?.title ?? title,
      aliases: [...new Set(aliases)],
      workflowClass: catalogEntry?.workflowClass ?? "current_pdf_target",
      normalizedFrom: [...(catalogEntry?.normalizedFrom ?? [])],
      normalizedTo: [...(catalogEntry?.normalizedTo ?? [])],
      legacyAliases: [...(catalogEntry?.legacyAliases ?? [])],
      currentIrccTitle: catalogEntry?.currentIrccTitle ?? null,
      currentIrccUrl: catalogEntry?.currentIrccUrl ?? null,
      deliveryModeLabel: catalogEntry?.deliveryModeLabel ?? null,
      answerScopeStrategy: catalogEntry?.answerScopeStrategy ?? null,
      workflowKind: catalogEntry?.workflowKind ?? null,
      readinessReasons: [...(catalogEntry?.readinessReasons ?? [])],
    });
  }

  return forms;
}

function buildFormAliasMap(forms: readonly ParsedCanonicalForm[]) {
  const aliasMap = new Map<string, string>();
  forms.forEach((form) => {
    form.aliases.forEach((alias) => {
      aliasMap.set(alias, form.officialFormCode);
    });
  });
  return aliasMap;
}

function resolveFormCodesFromReference(args: {
  reference: string | null;
  allForms: readonly ParsedCanonicalForm[];
  aliasMap: Map<string, string>;
  previousFormsBySectionKey: Map<string, string[]>;
}) {
  const allCodes = args.allForms.map((form) => form.officialFormCode);
  const reference = normalizeWhitespace(args.reference ?? "");
  if (!reference) {
    return [];
  }

  const sameAsMatch = reference.match(/^Same as\s+([0-9.]+)/i);
  if (sameAsMatch?.[1]) {
    return args.previousFormsBySectionKey.get(sameAsMatch[1]) ?? [];
  }

  if (/^All\b/i.test(reference) || /^All applications\b/i.test(reference)) {
    const exceptMatch = reference.match(/except\s+(.+)$/i);
    if (!exceptMatch?.[1]) {
      return allCodes;
    }

    const exceptCodes = exceptMatch[1]
      .split(",")
      .map((entry) => normalizeFormCode(entry))
      .map((entry) => args.aliasMap.get(entry) ?? null)
      .filter((entry): entry is string => Boolean(entry));

    return allCodes.filter((code) => !exceptCodes.includes(code));
  }

  return reference
    .split(",")
    .map((entry) => normalizeFormCode(entry))
    .map((entry) => args.aliasMap.get(entry) ?? null)
    .filter((entry): entry is string => Boolean(entry));
}

function parseCanonicalQuestions(markdown: string, forms: readonly ParsedCanonicalForm[]) {
  const sections = splitMarkdownSections(markdown);
  const aliasMap = buildFormAliasMap(forms);
  const previousFormsBySectionKey = new Map<string, string[]>();
  const questionsByIdentifier = new Map<string, ParsedCanonicalQuestion>();
  const parsedQuestions: ParsedCanonicalQuestion[] = [];
  let displayOrder = 0;

  for (const section of sections) {
    const ids = [...section.heading.matchAll(/`([^`]+)`/g)]
      .map((match) => normalizeWhitespace(match[1] ?? ""))
      .filter(Boolean);
    if (ids.length === 0) {
      continue;
    }

    const fieldMap = new Map<string, string>();
    const descriptorLines: string[] = [];

    section.lines.forEach((rawLine) => {
      const line = rawLine.trim();
      const fieldMatch = line.match(/^- \*\*([^*]+):\*\*\s*(.+)$/);
      if (fieldMatch?.[1] && fieldMatch[2]) {
        fieldMap.set(normalizeWhitespace(fieldMatch[1]), normalizeWhitespace(fieldMatch[2]));
        return;
      }

      if (line.startsWith("- ")) {
        descriptorLines.push(normalizeWhitespace(line.slice(2)));
      }
    });

    const promptRaw = fieldMap.get("Prompt") ?? null;
    const helpRaw = fieldMap.get("Help") ?? null;
    const typeRaw = fieldMap.get("Type") ?? null;
    const validationRaw = fieldMap.get("Validation") ?? null;
    const formsRaw = fieldMap.get("Forms") ?? null;
    const optionsRaw = fieldMap.get("Options") ?? null;
    const descriptor = descriptorLines[0] ?? null;
    const formCodes = resolveFormCodesFromReference({
      reference: formsRaw,
      allForms: forms,
      aliasMap,
      previousFormsBySectionKey,
    });

    previousFormsBySectionKey.set(section.key, formCodes);

    for (const canonicalIdentifier of ids) {
      displayOrder += 1;
      const namespace = canonicalIdentifier.split(".")[0] ?? "general";
      const sourceIdentifier = buildMirrorSourceIdentifier(canonicalIdentifier);
      const sourceQuestion = sourceIdentifier ? questionsByIdentifier.get(sourceIdentifier) ?? null : null;
      const prompt = promptRaw
        ? (ids.length === 1
            ? promptRaw
            : buildGeneratedPrompt(canonicalIdentifier))
        : (sourceQuestion?.prompt
            ? adaptPromptForSubject(sourceQuestion.prompt, namespace)
            : buildGeneratedPrompt(canonicalIdentifier));
      const helpText = helpRaw
        ?? sourceQuestion?.helpText
        ?? descriptor
        ?? null;
      const inputTypeRaw = typeRaw ?? readString(sourceQuestion?.validationJson.inputTypeRaw) ?? null;
      const inputType = inferInputType(inputTypeRaw, canonicalIdentifier);
      const options = optionsRaw
        ? parseOptionsFromInlineList(optionsRaw)
        : typeRaw
          ? parseOptionsFromInlineList(typeRaw)
          : sourceQuestion?.options ?? [];
      const validationJson = Object.keys(buildValidationJson({
        validationRaw: validationRaw ?? readString(sourceQuestion?.validationJson.raw),
        inputTypeRaw,
        descriptor,
      })).length > 0
        ? buildValidationJson({
            validationRaw: validationRaw ?? readString(sourceQuestion?.validationJson.raw),
            inputTypeRaw,
            descriptor,
          })
        : { ...(sourceQuestion?.validationJson ?? {}) };

      const question: ParsedCanonicalQuestion = {
        canonicalIdentifier,
        domainKey: inferDomainKey(canonicalIdentifier),
        prompt,
        helpText,
        inputType,
        inputTypeRaw,
        options,
        validationJson: {
          ...validationJson,
          sourceSectionKey: section.key,
          sourceHeading: section.heading,
        },
        visibilityRuleJson: sourceQuestion?.visibilityRuleJson ?? {},
        requirementRuleJson: sourceQuestion?.requirementRuleJson ?? {},
        formCodes,
        displayOrder,
        sourceSectionKey: section.key,
        sourceHeading: section.heading,
        sourceDescriptor: descriptor,
      };

      parsedQuestions.push(question);
      questionsByIdentifier.set(canonicalIdentifier, question);
    }
  }

  return parsedQuestions;
}

function applyCanonicalQuestionSupplements(args: {
  forms: readonly ParsedCanonicalForm[];
  questions: readonly ParsedCanonicalQuestion[];
}) {
  const knownForms = new Set(args.forms.map((form) => form.officialFormCode));
  const questionMap = new Map<string, ParsedCanonicalQuestion>(
    args.questions.map((question) => [question.canonicalIdentifier, {
      ...question,
      formCodes: [...question.formCodes],
    }]),
  );
  let displayOrder = args.questions.reduce((max, question) => Math.max(max, question.displayOrder), 0);

  CANONICAL_BANK_QUESTION_SUPPLEMENTS.forEach((supplement) => {
    const formCodes = [...new Set(supplement.formCodes.filter((formCode) => knownForms.has(formCode)))];
    if (formCodes.length === 0) {
      return;
    }

    const existing = questionMap.get(supplement.canonicalIdentifier) ?? null;
    if (existing) {
      existing.formCodes = [...new Set([...existing.formCodes, ...formCodes])];
      return;
    }

    if (!supplement.prompt || !supplement.inputType) {
      throw new Error(`Supplemental question ${supplement.canonicalIdentifier} is missing a prompt or input type.`);
    }

    displayOrder += 1;
    questionMap.set(supplement.canonicalIdentifier, {
      canonicalIdentifier: supplement.canonicalIdentifier,
      domainKey: inferDomainKey(supplement.canonicalIdentifier),
      prompt: supplement.prompt,
      helpText: supplement.helpText ?? supplement.descriptor,
      inputType: supplement.inputType,
      inputTypeRaw: supplement.inputType,
      options: supplement.options ? [...supplement.options] : [],
      validationJson: {
        ...(supplement.validationJson ?? {}),
        sourceSectionKey: supplement.sectionKey,
        sourceHeading: supplement.heading,
      },
      visibilityRuleJson: supplement.visibilityRuleJson ?? {},
      requirementRuleJson: supplement.requirementRuleJson ?? {},
      formCodes,
      displayOrder,
      sourceSectionKey: supplement.sectionKey,
      sourceHeading: supplement.heading,
      sourceDescriptor: supplement.descriptor,
    });
  });

  return [...questionMap.values()].sort((left, right) => (
    left.displayOrder - right.displayOrder || left.canonicalIdentifier.localeCompare(right.canonicalIdentifier)
  ));
}

function applyNormalizedTargetCoverage(args: {
  forms: readonly ParsedCanonicalForm[];
  questions: readonly ParsedCanonicalQuestion[];
}) {
  const knownForms = new Set(args.forms.map((form) => form.officialFormCode));
  const normalizedTargetsByCode = new Map(
    args.forms.map((form) => [
      form.officialFormCode,
      form.normalizedTo.filter((target) => knownForms.has(target)),
    ]),
  );

  return args.questions.map((question) => {
    const extraFormCodes = question.formCodes.flatMap((formCode) => normalizedTargetsByCode.get(formCode) ?? []);
    return {
      ...question,
      formCodes: [...new Set([...question.formCodes, ...extraFormCodes])],
    };
  });
}

function findQuestionSupplement(canonicalIdentifier: string, formCode: string) {
  return CANONICAL_BANK_QUESTION_SUPPLEMENTS.find((supplement) => (
    supplement.canonicalIdentifier === canonicalIdentifier
    && supplement.formCodes.includes(formCode)
  )) ?? null;
}

function buildRequirementMetadata(args: {
  question: ParsedCanonicalQuestion;
  formCode: string;
}) {
  const supplement = findQuestionSupplement(args.question.canonicalIdentifier, args.formCode);
  const sectionKey = supplement?.sectionKey ?? args.question.sourceSectionKey;
  const sourceHeading = supplement?.heading ?? args.question.sourceHeading;
  const sourceDescriptor = supplement?.descriptor ?? args.question.sourceDescriptor;
  const applicantRole = supplement?.applicantRole ?? inferApplicantRole(args.question.canonicalIdentifier);
  const repeatableScope = supplement?.repeatableScope ?? inferRepeatableScope({
    canonicalIdentifier: args.question.canonicalIdentifier,
    inputType: args.question.inputType,
  });

  return {
    source: "canonical_bank_import",
    sectionKey,
    sourceHeading,
    sourceDescriptor,
    applicantRole,
    repeatableScope,
    sourceFormCodes: [args.formCode],
    derivedValue: supplement?.derivedValue ?? null,
    manualIfUnanswered: supplement?.manualIfUnanswered ?? null,
  } satisfies JsonRecord;
}

export async function loadCanonicalImmigrationBankDocument() {
  const absolutePath = path.join(process.cwd(), DOCS_RELATIVE_PATH);
  const markdown = await fs.readFile(absolutePath, "utf8");
  const forms = parseFormCatalog(markdown);
  const questions = applyNormalizedTargetCoverage({
    forms,
    questions: applyCanonicalQuestionSupplements({
      forms,
      questions: parseCanonicalQuestions(markdown, forms),
    }),
  });
  const documentHash = crypto.createHash("sha256")
    .update(JSON.stringify({
      markdown,
      forms,
      supplementCount: CANONICAL_BANK_QUESTION_SUPPLEMENTS.length,
      supplementKeys: CANONICAL_BANK_QUESTION_SUPPLEMENTS.map((entry) => ({
        canonicalIdentifier: entry.canonicalIdentifier,
        formCodes: entry.formCodes,
        sectionKey: entry.sectionKey,
      })),
    }))
    .digest("hex");

  return {
    absolutePath,
    documentHash,
    documentVersionLabel: `${DEFAULT_IMPORT_VERSION_PREFIX}-${documentHash.slice(0, 8)}`,
    forms,
    questions,
  };
}

function questionVersionMatchesImport(args: {
  existing: QuestionVersionRow;
  incoming: ParsedCanonicalQuestion;
}) {
  return args.existing.prompt === args.incoming.prompt
    && readString(args.existing.help_text) === args.incoming.helpText
    && args.existing.input_type === args.incoming.inputType
    && JSON.stringify(readRecord(args.existing.validation_json)) === JSON.stringify(args.incoming.validationJson)
    && JSON.stringify(readQuestionOptions(args.existing.options_json)) === JSON.stringify(args.incoming.options)
    && JSON.stringify(readRecord(args.existing.visibility_rule_json)) === JSON.stringify(args.incoming.visibilityRuleJson)
    && JSON.stringify(readRecord(args.existing.requirement_rule_json)) === JSON.stringify(args.incoming.requirementRuleJson);
}

export async function importCanonicalImmigrationBankForTenant(args: {
  db: ImportDb;
  tenantId: string;
  actorUserId: string;
}) : Promise<CanonicalBankImportSummary> {
  const document = await loadCanonicalImmigrationBankDocument();

  const formQuestionCounts = new Map<string, number>();
  document.questions.forEach((question) => {
    question.formCodes.forEach((formCode) => {
      formQuestionCounts.set(formCode, (formQuestionCounts.get(formCode) ?? 0) + 1);
    });
  });

  const formTemplateUpserts = document.forms.map((form) => ({
    tenant_id: args.tenantId,
    slug: form.slug,
    official_form_code: form.officialFormCode,
    title: form.title,
    jurisdiction: "IRCC",
    category: "immigration",
    description: form.title,
    metadata: {
      source: "canonical_bank_import",
      documentHash: document.documentHash,
      rawFieldCount: formQuestionCounts.get(form.officialFormCode) ?? 0,
      workflowClass: form.workflowClass,
      normalizedFrom: form.normalizedFrom,
      normalizedTo: form.normalizedTo,
      legacyAliases: form.legacyAliases,
      currentIrccTitle: form.currentIrccTitle,
      currentIrccUrl: form.currentIrccUrl,
      deliveryModeLabel: form.deliveryModeLabel,
    },
  }));

  const formTemplateResult = await args.db
    .from("immigration_form_templates")
    .upsert(formTemplateUpserts, {
      onConflict: "tenant_id,slug",
      ignoreDuplicates: false,
    });

  if (formTemplateResult.error) {
    throw new Error(formTemplateResult.error.message || "Failed to import canonical form templates.");
  }

  const { data: formTemplateRows, error: formTemplateRowsError } = await args.db
    .from("immigration_form_templates")
    .select("id, slug, official_form_code, title, metadata")
    .eq("tenant_id", args.tenantId)
    .in("slug", document.forms.map((form) => form.slug));

  if (formTemplateRowsError) {
    throw new Error(formTemplateRowsError.message || "Failed to load imported form templates.");
  }

  const formTemplateBySlug = new Map(
    ((formTemplateRows ?? []) as FormTemplateRow[]).map((row) => [row.slug, row]),
  );

  const formVersionUpserts = document.forms.flatMap((form) => {
    const template = formTemplateBySlug.get(form.slug);
    if (!template) {
      return [];
    }

    return [{
      tenant_id: args.tenantId,
      form_template_id: template.id,
      version_label: document.documentVersionLabel,
      locale: "en",
      activation_status: "active",
      field_mapping_json: {},
      formatter_bindings_json: {},
      rule_json: buildSmartIntakePdfGenerationRuleJson({
        base: {
          source: "canonical_bank_import",
          documentHash: document.documentHash,
        },
        capabilities: {
          workflowKind: form.workflowClass === "manual_supporting"
            ? "manual_supporting_artifact"
            : form.workflowClass === "exception_only"
              ? "external_portal_exception"
              : form.workflowClass === "normalized_target"
                ? "manual_supporting_artifact"
                : ((form.workflowKind as "xfa_dataset_pdf" | "acroform_pdf" | "validated_xfa_pdf" | "validated_barcode_pdf" | null) ?? "xfa_dataset_pdf"),
          supportsAutomatedPdfGeneration: form.workflowClass === "current_pdf_target",
          requiresValidationWorkflow: form.workflowKind === "validated_xfa_pdf" || form.workflowKind === "validated_barcode_pdf",
          requires2dBarcode: form.workflowKind === "validated_barcode_pdf",
          requiresManualSignature: ["IMM 5476", "IMM 1344", "IMM 5532", "IMM 5409", "IMM 5444", "CIT 0002", "CIT 0003"].includes(form.officialFormCode),
          requiresPortalSubmission: form.workflowClass === "exception_only",
          notes: form.readinessReasons,
        },
      }),
      sample_payload_json: {
        source: "canonical_bank_import",
        questionCount: formQuestionCounts.get(form.officialFormCode) ?? 0,
      },
      created_by: args.actorUserId,
    }];
  });

  const formVersionResult = await args.db
    .from("immigration_form_template_versions")
    .upsert(formVersionUpserts, {
      onConflict: "form_template_id,version_label",
      ignoreDuplicates: false,
    });

  if (formVersionResult.error) {
    throw new Error(formVersionResult.error.message || "Failed to import canonical form template versions.");
  }

  const { data: formVersionRows, error: formVersionRowsError } = await args.db
    .from("immigration_form_template_versions")
    .select("id, form_template_id, version_label")
    .eq("tenant_id", args.tenantId)
    .eq("version_label", document.documentVersionLabel);

  if (formVersionRowsError) {
    throw new Error(formVersionRowsError.message || "Failed to load imported form template versions.");
  }

  const formVersionByTemplateId = new Map(
    ((formVersionRows ?? []) as FormTemplateVersionRow[]).map((row) => [row.form_template_id, row]),
  );

  await Promise.all(
    document.forms.map(async (form) => {
      const template = formTemplateBySlug.get(form.slug);
      const version = template ? formVersionByTemplateId.get(template.id) : null;
      if (!template?.id || !version?.id) {
        return;
      }

      const { error } = await args.db
        .from("immigration_form_templates")
        .update({
          current_version_id: version.id,
          metadata: {
            ...readRecord(template.metadata),
            source: "canonical_bank_import",
            documentHash: document.documentHash,
            rawFieldCount: formQuestionCounts.get(form.officialFormCode) ?? 0,
            workflowClass: form.workflowClass,
            normalizedFrom: form.normalizedFrom,
            normalizedTo: form.normalizedTo,
            legacyAliases: form.legacyAliases,
            currentIrccTitle: form.currentIrccTitle,
            currentIrccUrl: form.currentIrccUrl,
            deliveryModeLabel: form.deliveryModeLabel,
          },
        })
        .eq("id", template.id);

      if (error) {
        throw new Error(error.message || `Failed to set current form version for ${form.officialFormCode}.`);
      }
    }),
  );

  const logicalQuestionUpserts = document.questions.map((question) => ({
    tenant_id: args.tenantId,
    canonical_identifier: question.canonicalIdentifier,
    domain_key: question.domainKey,
    metadata_json: {
      source: "canonical_bank_import",
      documentHash: document.documentHash,
      sectionKey: question.sourceSectionKey,
      sourceHeading: question.sourceHeading,
      sourceDescriptor: question.sourceDescriptor,
      applicantRole: inferApplicantRole(question.canonicalIdentifier),
      repeatableScope: inferRepeatableScope({
        canonicalIdentifier: question.canonicalIdentifier,
        inputType: question.inputType,
      }),
      sourceFormCodes: question.formCodes,
      displayOrder: question.displayOrder,
    },
    created_by: args.actorUserId,
  }));

  const logicalQuestionResult = await args.db
    .from("immigration_bank_questions")
    .upsert(logicalQuestionUpserts, {
      onConflict: "tenant_id,canonical_identifier",
      ignoreDuplicates: false,
    });

  if (logicalQuestionResult.error) {
    throw new Error(logicalQuestionResult.error.message || "Failed to import canonical bank questions.");
  }

  const { data: logicalQuestionRows, error: logicalQuestionRowsError } = await args.db
    .from("immigration_bank_questions")
    .select("id, canonical_identifier")
    .eq("tenant_id", args.tenantId)
    .in("canonical_identifier", document.questions.map((question) => question.canonicalIdentifier));

  if (logicalQuestionRowsError) {
    throw new Error(logicalQuestionRowsError.message || "Failed to load imported logical bank questions.");
  }

  const logicalQuestionByIdentifier = new Map(
    ((logicalQuestionRows ?? []) as LogicalQuestionRow[]).map((row) => [row.canonical_identifier, row]),
  );

  const questionIds = [...logicalQuestionByIdentifier.values()].map((row) => row.id);
  const { data: allQuestionVersionRows, error: allQuestionVersionRowsError } = await args.db
    .from("immigration_bank_question_versions")
    .select("id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json")
    .eq("tenant_id", args.tenantId)
    .in("question_id", questionIds.length > 0 ? questionIds : ["00000000-0000-0000-0000-000000000000"]);

  if (allQuestionVersionRowsError) {
    throw new Error(allQuestionVersionRowsError.message || "Failed to load existing bank question versions.");
  }

  const versionsByQuestionId = new Map<string, QuestionVersionRow[]>();
  ((allQuestionVersionRows ?? []) as QuestionVersionRow[]).forEach((row) => {
    const entries = versionsByQuestionId.get(row.question_id) ?? [];
    entries.push(row);
    versionsByQuestionId.set(row.question_id, entries);
  });

  const newPublishedVersions: Array<Record<string, unknown>> = [];
  const questionVersionIdByQuestionId = new Map<string, string>();

  for (const question of document.questions) {
    const logicalQuestion = logicalQuestionByIdentifier.get(question.canonicalIdentifier);
    if (!logicalQuestion?.id) {
      continue;
    }

    const existingVersions = versionsByQuestionId.get(logicalQuestion.id) ?? [];
    const publishedVersion = existingVersions.find((row) => row.status === "published") ?? null;
    if (publishedVersion && questionVersionMatchesImport({
      existing: publishedVersion,
      incoming: question,
    })) {
      questionVersionIdByQuestionId.set(logicalQuestion.id, publishedVersion.id);
      continue;
    }

    if (publishedVersion?.id) {
      const { error } = await args.db
        .from("immigration_bank_question_versions")
        .update({ status: "archived" })
        .eq("tenant_id", args.tenantId)
        .eq("question_id", logicalQuestion.id)
        .eq("status", "published");

      if (error) {
        throw new Error(error.message || `Failed to archive published version for ${question.canonicalIdentifier}.`);
      }
    }

    const nextVersionNumber = existingVersions.reduce((max, row) => Math.max(max, row.version_number), 0) + 1;
    newPublishedVersions.push({
      tenant_id: args.tenantId,
      question_id: logicalQuestion.id,
      version_number: nextVersionNumber,
      status: "published",
      prompt: question.prompt,
      help_text: question.helpText,
      input_type: question.inputType,
      validation_json: question.validationJson,
      options_json: question.options,
      visibility_rule_json: question.visibilityRuleJson,
      requirement_rule_json: question.requirementRuleJson,
      ai_provenance_json: {
        source: "canonical_bank_import",
        documentHash: document.documentHash,
        sourcePath: DOCS_RELATIVE_PATH,
      },
      change_summary: `Imported from ${DOCS_RELATIVE_PATH} with current IRCC supplemental coverage.`,
      published_at: new Date().toISOString(),
      published_by: args.actorUserId,
      supersedes_version_id: publishedVersion?.id ?? null,
      created_by: args.actorUserId,
    });
  }

  if (newPublishedVersions.length > 0) {
    const insertResult = await args.db
      .from("immigration_bank_question_versions")
      .insert(newPublishedVersions)
      .select("id, question_id")
      .returns<Array<{ id: string; question_id: string }>>();

    if (insertResult.error) {
      throw new Error(insertResult.error.message || "Failed to insert imported bank question versions.");
    }

    for (const row of insertResult.data ?? []) {
      if (row.id && row.question_id) {
        questionVersionIdByQuestionId.set(row.question_id, row.id);
      }
    }
  }

  const requirementUpserts: Array<Record<string, unknown>> = [];
  document.questions.forEach((question) => {
    const logicalQuestion = logicalQuestionByIdentifier.get(question.canonicalIdentifier);
    if (!logicalQuestion?.id) {
      return;
    }

    question.formCodes.forEach((formCode) => {
      const form = document.forms.find((entry) => entry.officialFormCode === formCode);
      const template = form ? formTemplateBySlug.get(form.slug) : null;
      const version = template ? formVersionByTemplateId.get(template.id) : null;
      if (!version?.id) {
        return;
      }

      requirementUpserts.push({
        tenant_id: args.tenantId,
        form_template_version_id: version.id,
        question_id: logicalQuestion.id,
        sort_order: question.displayOrder,
        metadata_json: {
          documentHash: document.documentHash,
          ...buildRequirementMetadata({
            question,
            formCode,
          }),
        },
        created_by: args.actorUserId,
      });
    });
  });

  if (requirementUpserts.length > 0) {
    const requirementResult = await args.db
      .from("immigration_bank_form_requirements")
      .upsert(requirementUpserts, {
        onConflict: "form_template_version_id,question_id",
        ignoreDuplicates: false,
      });

    if (requirementResult.error) {
      throw new Error(requirementResult.error.message || "Failed to import bank form requirements.");
    }
  }

  return {
    documentHash: document.documentHash,
    documentVersionLabel: document.documentVersionLabel,
    formCount: document.forms.length,
    questionCount: document.questions.length,
    questionVersionCount: document.questions.length,
    requirementCount: requirementUpserts.length,
    mappingCount: 0,
  };
}

export type { CanonicalBankImportSummary };
