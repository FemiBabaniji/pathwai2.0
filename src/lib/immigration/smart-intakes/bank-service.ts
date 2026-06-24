import type { SupabaseClient } from "@supabase/supabase-js";
import { recordSmartIntakeAuditEvent } from "./audit";
import { buildSmartIntakeBankFormCoverageItem } from "./catalog-readiness";
import { throwSmartIntakeSchemaAwareError } from "./schema-setup";
import type {
  JsonRecord,
  SmartIntakeBankFormCoverageItem,
  SmartIntakeBankFormFieldMappingResolved,
  SmartIntakeBankFormRequirementResolved,
  SmartIntakeBankInputType,
  SmartIntakeBankPublishedQuestion,
  SmartIntakeBankQuestionDetail,
  SmartIntakeBankQuestionOption,
  SmartIntakeBankQuestionSummary,
  SmartIntakeBankQuestionVersion,
  SmartIntakeBankWorkspaceData,
  SmartIntakeFormXfaPath,
  SmartIntakeFormTemplateVersion,
  SmartIntakeProfileUpdateProposal,
} from "./types";

type SmartIntakeBankDb = Pick<SupabaseClient, "from">;

type BankQuestionRow = {
  id: string;
  tenant_id: string;
  canonical_identifier: string;
  domain_key?: string | null;
  metadata_json?: unknown;
};

type BankQuestionVersionRow = {
  id: string;
  tenant_id: string;
  question_id: string;
  version_number: number;
  status: "draft" | "proposed" | "published" | "archived";
  prompt: string;
  help_text?: string | null;
  input_type: string;
  validation_json?: unknown;
  options_json?: unknown;
  visibility_rule_json?: unknown;
  requirement_rule_json?: unknown;
  ai_provenance_json?: unknown;
  change_summary?: string | null;
  published_at?: string | null;
};

type BankRequirementRow = {
  id: string;
  form_template_version_id: string;
  question_id: string;
  sort_order?: number | null;
  metadata_json?: unknown;
};

type BankMappingRow = {
  id: string;
  form_template_version_id: string;
  question_id: string;
  formatter_key?: string | null;
  mapping_json?: unknown;
  metadata_json?: unknown;
};

type FormTemplateRow = {
  id: string;
  slug: string;
  official_form_code: string;
  title: string;
  jurisdiction?: string | null;
  description?: string | null;
  metadata?: unknown;
};

type FormTemplateVersionRow = {
  id: string;
  form_template_id: string;
  version_label: string;
  locale: string;
  activation_status: string;
  asset_storage_path?: string | null;
  asset_file_name?: string | null;
  asset_checksum?: string | null;
  field_mapping_json?: unknown;
  formatter_bindings_json?: unknown;
  rule_json?: unknown;
  sample_payload_json?: unknown;
};

type FormXfaPathRow = {
  id: string;
  form_template_version_id: string;
  xfa_path_template: string;
  xfa_dataset_path?: string | null;
  field_type: string;
  repeat_mode: string;
  is_required: boolean;
  ircc_validation_json?: unknown;
  verification_status: string;
};

type ProfileUpdateProposalRow = {
  id: string;
  matter_id: string;
  request_id?: string | null;
  source_submission_id?: string | null;
  proposal_status: "draft" | "proposed" | "approved" | "rejected" | "committed";
  proposed_patch_json?: unknown;
  proposed_field_meta_json?: unknown;
  rationale?: string | null;
  ai_provenance_json?: unknown;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  approved_profile_version_id?: string | null;
  created_at: string;
};

const SMART_INTAKE_BANK_CATALOG_VERSION = "tenant-sql";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readArray<T>(value: unknown, guard: (entry: unknown) => entry is T) {
  return Array.isArray(value) ? value.filter(guard) : [];
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function isQuestionOption(value: unknown): value is SmartIntakeBankQuestionOption {
  return Boolean(
    value
    && typeof value === "object"
    && !Array.isArray(value)
    && typeof (value as SmartIntakeBankQuestionOption).id === "string"
    && typeof (value as SmartIntakeBankQuestionOption).label === "string",
  );
}

function normalizeInputType(value: unknown): SmartIntakeBankInputType {
  switch (value) {
    case "boolean":
    case "date":
    case "file":
    case "longtext":
    case "multi_select":
    case "number":
    case "repeating":
    case "select":
    case "structured":
      return value;
    default:
      return "text";
  }
}

function isSeedMetadata(value: unknown) {
  const record = readRecord(value);
  return readBoolean(record.seeded) === true || readString(record.source) === "seed";
}

function isSeedQuestionVersion(row: BankQuestionVersionRow) {
  return readString(readRecord(row.ai_provenance_json).source) === "seed";
}

function mergeJsonRecords(base: JsonRecord, patch: JsonRecord): JsonRecord {
  const merged: JsonRecord = { ...base };
  Object.entries(patch).forEach(([key, patchValue]) => {
    const baseValue = merged[key];
    if (
      patchValue
      && typeof patchValue === "object"
      && !Array.isArray(patchValue)
      && baseValue
      && typeof baseValue === "object"
      && !Array.isArray(baseValue)
    ) {
      merged[key] = mergeJsonRecords(baseValue as JsonRecord, patchValue as JsonRecord);
      return;
    }

    merged[key] = patchValue;
  });
  return merged;
}

function inferDomainKey(canonicalIdentifier: string) {
  const prefix = canonicalIdentifier.split(".")[0] ?? canonicalIdentifier;
  switch (prefix) {
    case "client":
    case "spouse":
    case "child":
    case "sponsor":
    case "employer":
      return prefix;
    default:
      return "general";
  }
}

function normalizePublishedQuestion(args: {
  question: BankQuestionRow;
  version: BankQuestionVersionRow;
}): SmartIntakeBankPublishedQuestion {
  return {
    id: args.question.id,
    tenantId: args.question.tenant_id,
    canonicalIdentifier: args.question.canonical_identifier,
    domainKey: readString(args.question.domain_key),
    metadata: readRecord(args.question.metadata_json),
    publishedVersion: {
      id: args.version.id,
      tenantId: args.version.tenant_id,
      questionId: args.version.question_id,
      versionNumber: args.version.version_number,
      status: args.version.status,
      prompt: args.version.prompt,
      helpText: readString(args.version.help_text),
      inputType: normalizeInputType(args.version.input_type),
      validationJson: readRecord(args.version.validation_json),
      options: readArray(args.version.options_json, isQuestionOption),
      visibilityRuleJson: readRecord(args.version.visibility_rule_json),
      requirementRuleJson: readRecord(args.version.requirement_rule_json),
      aiProvenanceJson: readRecord(args.version.ai_provenance_json),
      changeSummary: readString(args.version.change_summary),
      publishedAt: readString(args.version.published_at),
    },
  };
}

function normalizeQuestionVersion(version: BankQuestionVersionRow): SmartIntakeBankQuestionVersion {
  return {
    id: version.id,
    tenantId: version.tenant_id,
    questionId: version.question_id,
    versionNumber: version.version_number,
    status: version.status,
    prompt: version.prompt,
    helpText: readString(version.help_text),
    inputType: normalizeInputType(version.input_type),
    validationJson: readRecord(version.validation_json),
    options: readArray(version.options_json, isQuestionOption),
    visibilityRuleJson: readRecord(version.visibility_rule_json),
    requirementRuleJson: readRecord(version.requirement_rule_json),
    aiProvenanceJson: readRecord(version.ai_provenance_json),
    changeSummary: readString(version.change_summary),
    publishedAt: readString(version.published_at),
  };
}

function normalizeRequirement(args: {
  requirement: BankRequirementRow;
  question: SmartIntakeBankPublishedQuestion;
}): SmartIntakeBankFormRequirementResolved {
  return {
    id: args.requirement.id,
    formTemplateVersionId: args.requirement.form_template_version_id,
    questionId: args.question.id,
    questionVersionId: args.question.publishedVersion.id,
    canonicalIdentifier: args.question.canonicalIdentifier,
    prompt: args.question.publishedVersion.prompt,
    helpText: args.question.publishedVersion.helpText,
    inputType: args.question.publishedVersion.inputType,
    validationJson: args.question.publishedVersion.validationJson,
    options: args.question.publishedVersion.options,
    visibilityRuleJson: args.question.publishedVersion.visibilityRuleJson,
    requirementRuleJson: args.question.publishedVersion.requirementRuleJson,
    sortOrder: readNumber(args.requirement.sort_order) ?? 1000,
    metadata: readRecord(args.requirement.metadata_json),
  };
}

function normalizeFieldMapping(args: {
  mapping: BankMappingRow;
  question: SmartIntakeBankPublishedQuestion;
}): SmartIntakeBankFormFieldMappingResolved {
  return {
    id: args.mapping.id,
    formTemplateVersionId: args.mapping.form_template_version_id,
    questionId: args.question.id,
    canonicalIdentifier: args.question.canonicalIdentifier,
    formatterKey: readString(args.mapping.formatter_key),
    mappingJson: readRecord(args.mapping.mapping_json),
    metadata: readRecord(args.mapping.metadata_json),
  };
}

function normalizeFormXfaPath(row: FormXfaPathRow): SmartIntakeFormXfaPath {
  return {
    id: row.id,
    formTemplateVersionId: row.form_template_version_id,
    xfaPathTemplate: row.xfa_path_template,
    xfaDatasetPath: readString(row.xfa_dataset_path),
    fieldType: row.field_type,
    repeatMode: row.repeat_mode,
    isRequired: Boolean(row.is_required),
    irccValidationJson: readRecord(row.ircc_validation_json),
    verificationStatus: row.verification_status,
  };
}

async function loadLatestProfileVersion(args: {
  db: SmartIntakeBankDb;
  matterId: string;
}) {
  const { data, error } = await args.db
    .from("immigration_profile_versions")
    .select("id, profile_json, field_meta_json")
    .eq("matter_id", args.matterId)
    .order("committed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load latest immigration profile version.");
  }

  return data ?? null;
}

async function loadPublishedBankState(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
}) {
  const [
    questionResult,
    versionResult,
    requirementResult,
    mappingResult,
    xfaPathResult,
  ] = await Promise.all([
    args.db
      .from("immigration_bank_questions")
      .select("id, tenant_id, canonical_identifier, domain_key, metadata_json")
      .eq("tenant_id", args.tenantId),
    args.db
      .from("immigration_bank_question_versions")
      .select("id, tenant_id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json, ai_provenance_json, change_summary, published_at")
      .eq("tenant_id", args.tenantId)
      .eq("status", "published"),
    args.db
      .from("immigration_bank_form_requirements")
      .select("id, form_template_version_id, question_id, sort_order, metadata_json")
      .eq("tenant_id", args.tenantId),
    args.db
      .from("immigration_bank_form_field_mappings")
      .select("id, form_template_version_id, question_id, formatter_key, mapping_json, metadata_json")
      .eq("tenant_id", args.tenantId),
    args.db
      .from("immigration_form_xfa_paths")
      .select("id, form_template_version_id, xfa_path_template, xfa_dataset_path, field_type, repeat_mode, is_required, ircc_validation_json, verification_status")
      .eq("tenant_id", args.tenantId),
  ]);

  if (questionResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: questionResult.error,
      fallbackMessage: "Failed to load Smart Intake bank questions.",
      table: "immigration_bank_questions",
    });
  }
  if (versionResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: versionResult.error,
      fallbackMessage: "Failed to load Smart Intake bank question versions.",
      table: "immigration_bank_question_versions",
    });
  }
  if (requirementResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: requirementResult.error,
      fallbackMessage: "Failed to load Smart Intake bank form requirements.",
      table: "immigration_bank_form_requirements",
    });
  }
  if (mappingResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: mappingResult.error,
      fallbackMessage: "Failed to load Smart Intake bank field mappings.",
      table: "immigration_bank_form_field_mappings",
    });
  }
  if (xfaPathResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: xfaPathResult.error,
      fallbackMessage: "Failed to load Smart Intake XFA path catalog.",
      table: "immigration_form_xfa_paths",
    });
  }

  const questionRows = (questionResult.data ?? []) as BankQuestionRow[];
  const publishedVersionRows = ((versionResult.data ?? []) as BankQuestionVersionRow[])
    .filter((row) => !isSeedQuestionVersion(row));
  const requirementRows = ((requirementResult.data ?? []) as BankRequirementRow[])
    .filter((row) => !isSeedMetadata(row.metadata_json));
  const mappingRows = ((mappingResult.data ?? []) as BankMappingRow[])
    .filter((row) => !isSeedMetadata(row.metadata_json));
  const xfaPathRows = (xfaPathResult.data ?? []) as FormXfaPathRow[];

  const questionsById = new Map(questionRows.map((row) => [row.id, row]));
  const publishedQuestionsById = new Map<string, SmartIntakeBankPublishedQuestion>();
  publishedVersionRows.forEach((versionRow) => {
    const questionRow = questionsById.get(versionRow.question_id);
    if (!questionRow) {
      return;
    }

    publishedQuestionsById.set(
      questionRow.id,
      normalizePublishedQuestion({
        question: questionRow,
        version: versionRow,
      }),
    );
  });

  const formVersionIds = [...new Set([
    ...requirementRows.map((row) => row.form_template_version_id),
    ...mappingRows.map((row) => row.form_template_version_id),
  ])];

  const { data: formVersionRows, error: formVersionRowsError } = await args.db
    .from("immigration_form_template_versions")
    .select("id, form_template_id, version_label, locale, activation_status, asset_storage_path, asset_file_name, asset_checksum, field_mapping_json, formatter_bindings_json, rule_json, sample_payload_json")
    .eq("tenant_id", args.tenantId)
    .in("id", formVersionIds.length ? formVersionIds : ["00000000-0000-0000-0000-000000000000"]);

  if (formVersionRowsError) {
    throwSmartIntakeSchemaAwareError({
      error: formVersionRowsError,
      fallbackMessage: "Failed to load Smart Intake form versions.",
      table: "immigration_form_template_versions",
    });
  }

  const templateIds = [...new Set(((formVersionRows ?? []) as FormTemplateVersionRow[]).map((row) => row.form_template_id))];
  const { data: templateRows, error: templateRowsError } = await args.db
    .from("immigration_form_templates")
    .select("id, slug, official_form_code, title, jurisdiction, description, metadata")
    .eq("tenant_id", args.tenantId)
    .in("id", templateIds.length ? templateIds : ["00000000-0000-0000-0000-000000000000"]);

  if (templateRowsError) {
    throw new Error(templateRowsError.message || "Failed to load Smart Intake form templates.");
  }

  const templateById = new Map(((templateRows ?? []) as FormTemplateRow[]).map((row) => [row.id, row]));

  const requirementRowsByFormVersionId = new Map<string, SmartIntakeBankFormRequirementResolved[]>();
  requirementRows.forEach((row) => {
    const question = publishedQuestionsById.get(row.question_id);
    if (!question) {
      return;
    }

    const requirement = normalizeRequirement({
      requirement: row,
      question,
    });
    const entries = requirementRowsByFormVersionId.get(row.form_template_version_id) ?? [];
    entries.push(requirement);
    requirementRowsByFormVersionId.set(row.form_template_version_id, entries);
  });

  const mappingRowsByFormVersionId = new Map<string, SmartIntakeBankFormFieldMappingResolved[]>();
  mappingRows.forEach((row) => {
    const question = publishedQuestionsById.get(row.question_id);
    if (!question) {
      return;
    }

    const mapping = normalizeFieldMapping({
      mapping: row,
      question,
    });
    const entries = mappingRowsByFormVersionId.get(row.form_template_version_id) ?? [];
    entries.push(mapping);
    mappingRowsByFormVersionId.set(row.form_template_version_id, entries);
  });

  const xfaPathsByFormVersionId = new Map<string, SmartIntakeFormXfaPath[]>();
  xfaPathRows.forEach((row) => {
    const entries = xfaPathsByFormVersionId.get(row.form_template_version_id) ?? [];
    entries.push(normalizeFormXfaPath(row));
    xfaPathsByFormVersionId.set(row.form_template_version_id, entries);
  });

  const formVersionsUnfiltered: Array<SmartIntakeFormTemplateVersion | null> = ((formVersionRows ?? []) as FormTemplateVersionRow[])
    .map((row) => {
      const template = templateById.get(row.form_template_id);
      if (!template) {
        return null;
      }
      const templateMetadata = readRecord(template.metadata);

      return {
        id: row.id,
        formTemplateId: row.form_template_id,
        slug: template.slug,
        title: template.title,
        officialFormCode: template.official_form_code,
        jurisdiction: readString(template.jurisdiction),
        description: readString(template.description),
        scopeLabel: readString(templateMetadata.scopeLabel),
        metadata: templateMetadata,
        workflowClass: readString(templateMetadata.workflowClass) as SmartIntakeFormTemplateVersion["workflowClass"],
        normalizedFrom: readStringArray(templateMetadata.normalizedFrom),
        normalizedTo: readStringArray(templateMetadata.normalizedTo),
        legacyAliases: readStringArray(templateMetadata.legacyAliases),
        currentIrccUrl: readString(templateMetadata.currentIrccUrl),
        versionLabel: row.version_label,
        locale: row.locale,
        activationStatus: row.activation_status,
        assetStoragePath: readString(row.asset_storage_path),
        assetFileName: readString(row.asset_file_name),
        assetChecksum: readString(row.asset_checksum),
        fieldMappingJson: readRecord(row.field_mapping_json),
        formatterBindingsJson: readRecord(row.formatter_bindings_json),
        ruleJson: readRecord(row.rule_json),
        samplePayloadJson: readRecord(row.sample_payload_json),
        bankRequirements: (requirementRowsByFormVersionId.get(row.id) ?? []).sort((left, right) => (
          left.sortOrder - right.sortOrder || left.canonicalIdentifier.localeCompare(right.canonicalIdentifier)
        )),
        bankFieldMappings: mappingRowsByFormVersionId.get(row.id) ?? [],
        xfaPaths: (xfaPathsByFormVersionId.get(row.id) ?? []).sort((left, right) => (
          left.xfaPathTemplate.localeCompare(right.xfaPathTemplate)
        )),
      } satisfies SmartIntakeFormTemplateVersion;
    });
  const formVersions = formVersionsUnfiltered
    .filter((entry): entry is SmartIntakeFormTemplateVersion => entry !== null);

  return {
    formVersions,
    publishedQuestionsById,
  };
}

export async function loadSmartIntakeFormTemplateVersionsWithBank(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  formTemplateVersionIds: readonly string[];
}) {
  const state = await loadPublishedBankState(args);
  const requestedIds = new Set(args.formTemplateVersionIds);
  return state.formVersions.filter((version) => requestedIds.has(version.id));
}

export async function loadSmartIntakeBankWorkspace(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
}): Promise<SmartIntakeBankWorkspaceData> {
  const state = await loadPublishedBankState(args);

  const forms = state.formVersions
    .map((version) => buildSmartIntakeBankFormCoverageItem(version))
    .sort((left, right) => (
      left.officialFormCode.localeCompare(right.officialFormCode)
      || left.title.localeCompare(right.title)
    )) satisfies SmartIntakeBankFormCoverageItem[];

  const questions = [...state.publishedQuestionsById.values()]
    .map((question) => {
      const coveringForms = state.formVersions.filter((version) => (
        version.bankRequirements?.some((requirement) => requirement.questionId === question.id)
      ));
      const sortOrder = Math.min(
        ...coveringForms.flatMap((version) => (
          (version.bankRequirements ?? [])
            .filter((requirement) => requirement.questionId === question.id)
            .map((requirement) => requirement.sortOrder)
        )),
      );

      return {
        canonicalIdentifier: question.canonicalIdentifier,
        formIds: coveringForms.map((version) => version.formTemplateId),
        formVersionIds: coveringForms.map((version) => version.id),
        helpText: question.publishedVersion.helpText,
        id: question.id,
        inputType: question.publishedVersion.inputType,
        neededBy: coveringForms.length,
        options: question.publishedVersion.options,
        prompt: question.publishedVersion.prompt,
        questionVersionId: question.publishedVersion.id,
        validationJson: question.publishedVersion.validationJson,
        sortOrder,
      };
    })
    .sort((left, right) => left.sortOrder - right.sortOrder || left.prompt.localeCompare(right.prompt))
    .map((question) => {
      const normalizedQuestion = { ...question } as SmartIntakeBankQuestionSummary & { sortOrder?: number };
      delete normalizedQuestion.sortOrder;
      return normalizedQuestion;
    });

  return {
    bankVersionLabel: SMART_INTAKE_BANK_CATALOG_VERSION,
    forms,
    questions,
  };
}

export async function loadSmartIntakeBankQuestionDetail(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  questionId: string;
}): Promise<SmartIntakeBankQuestionDetail | null> {
  const state = await loadPublishedBankState(args);
  const question = state.publishedQuestionsById.get(args.questionId);
  if (!question) {
    return null;
  }

  const usedInForms = state.formVersions
    .filter((version) => version.bankRequirements?.some((requirement) => requirement.questionId === question.id))
    .map((version) => buildSmartIntakeBankFormCoverageItem(version)) satisfies SmartIntakeBankFormCoverageItem[];

  const mappings = usedInForms.flatMap((form) => {
    const formVersion = state.formVersions.find((entry) => entry.id === form.formTemplateVersionId);
    return (formVersion?.bankFieldMappings ?? [])
      .filter((mapping) => mapping.questionId === question.id)
      .map((mapping) => ({
        formTemplateVersionId: mapping.formTemplateVersionId,
        formatterKey: mapping.formatterKey,
        mappingJson: mapping.mappingJson,
      }));
  });

  return {
    canonicalIdentifier: question.canonicalIdentifier,
    formIds: usedInForms.map((form) => form.formTemplateId),
    formVersionIds: usedInForms.map((form) => form.formTemplateVersionId),
    helpText: question.publishedVersion.helpText,
    id: question.id,
    inputType: question.publishedVersion.inputType,
    mappings,
    neededBy: usedInForms.length,
    options: question.publishedVersion.options,
    prompt: question.publishedVersion.prompt,
    questionVersionId: question.publishedVersion.id,
    usedInForms,
    validationJson: question.publishedVersion.validationJson,
  };
}

export async function createImmigrationBankQuestionDraft(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  canonicalIdentifier: string;
  prompt?: string | null;
  helpText?: string | null;
  inputType?: SmartIntakeBankInputType | null;
  validationJson?: JsonRecord | null;
  options?: readonly SmartIntakeBankQuestionOption[] | null;
  visibilityRuleJson?: JsonRecord | null;
  requirementRuleJson?: JsonRecord | null;
  sourceVersionId?: string | null;
}) {
  const logicalQuestion = await args.db
    .from("immigration_bank_questions")
    .select("id, tenant_id, canonical_identifier, domain_key, metadata_json")
    .eq("tenant_id", args.tenantId)
    .eq("canonical_identifier", args.canonicalIdentifier)
    .maybeSingle();

  if (logicalQuestion.error) {
    throw new Error(logicalQuestion.error.message || "Failed to load Smart Intake bank question.");
  }

  let logicalQuestionData = logicalQuestion.data as BankQuestionRow | null;
  if (!logicalQuestionData?.id) {
    const insertLogical = await args.db
      .from("immigration_bank_questions")
      .insert({
        tenant_id: args.tenantId,
        canonical_identifier: args.canonicalIdentifier,
        domain_key: inferDomainKey(args.canonicalIdentifier),
        metadata_json: {},
        created_by: args.actorUserId,
      })
      .select("id, tenant_id, canonical_identifier, domain_key, metadata_json")
      .single();

    if (insertLogical.error || !insertLogical.data?.id) {
      throw new Error(insertLogical.error?.message || "Failed to create Smart Intake bank question.");
    }

    logicalQuestionData = insertLogical.data as BankQuestionRow;
  }

  const versionQuery = await args.db
    .from("immigration_bank_question_versions")
    .select("id, version_number, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json")
    .eq("question_id", logicalQuestionData.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (versionQuery.error) {
    throw new Error(versionQuery.error.message || "Failed to load Smart Intake question versions.");
  }

  let sourceVersion: Record<string, unknown> | null = null;
  if (args.sourceVersionId) {
    const sourceQuery = await args.db
      .from("immigration_bank_question_versions")
      .select("id, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json")
      .eq("tenant_id", args.tenantId)
      .eq("id", args.sourceVersionId)
      .maybeSingle();

    if (sourceQuery.error) {
      throw new Error(sourceQuery.error.message || "Failed to load source question version.");
    }

    sourceVersion = sourceQuery.data as Record<string, unknown> | null;
  }

  const nextVersionNumber = (readNumber(versionQuery.data?.version_number) ?? 0) + 1;
  const prompt = readString(args.prompt) ?? readString(sourceVersion?.prompt) ?? "New Smart Intake question";
  const helpText = readString(args.helpText) ?? readString(sourceVersion?.help_text);
  const inputType = args.inputType ?? normalizeInputType(sourceVersion?.input_type);
  const validationJson = args.validationJson ?? readRecord(sourceVersion?.validation_json);
  const options = args.options ?? readArray(sourceVersion?.options_json, isQuestionOption);
  const visibilityRuleJson = args.visibilityRuleJson ?? readRecord(sourceVersion?.visibility_rule_json);
  const requirementRuleJson = args.requirementRuleJson ?? readRecord(sourceVersion?.requirement_rule_json);

  const insertVersion = await args.db
    .from("immigration_bank_question_versions")
    .insert({
      tenant_id: args.tenantId,
      question_id: logicalQuestionData.id,
      version_number: nextVersionNumber,
      status: "draft",
      prompt,
      help_text: helpText,
      input_type: inputType,
      validation_json: validationJson,
      options_json: options,
      visibility_rule_json: visibilityRuleJson,
      requirement_rule_json: requirementRuleJson,
      ai_provenance_json: {},
      created_by: args.actorUserId,
    })
    .select("id, tenant_id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json, ai_provenance_json, change_summary, published_at")
    .single();

  if (insertVersion.error || !insertVersion.data?.id) {
    throw new Error(insertVersion.error?.message || "Failed to create Smart Intake question draft.");
  }

  return normalizePublishedQuestion({
    question: logicalQuestionData,
    version: {
      ...(insertVersion.data as BankQuestionVersionRow),
      status: "draft",
    },
  });
}

export async function updateImmigrationBankQuestionDraft(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  versionId: string;
  prompt?: string | null;
  helpText?: string | null;
  inputType?: SmartIntakeBankInputType | null;
  validationJson?: JsonRecord | null;
  options?: readonly SmartIntakeBankQuestionOption[] | null;
  visibilityRuleJson?: JsonRecord | null;
  requirementRuleJson?: JsonRecord | null;
  status?: "draft" | "proposed" | null;
  changeSummary?: string | null;
}) {
  const current = await args.db
    .from("immigration_bank_question_versions")
    .select("id, status")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.versionId)
    .maybeSingle();

  if (current.error) {
    throw new Error(current.error.message || "Failed to load Smart Intake question draft.");
  }

  if (!current.data?.id) {
    throw new Error("Smart Intake question draft not found.");
  }

  if (current.data.status !== "draft" && current.data.status !== "proposed") {
    throw new Error("Only draft or proposed versions can be edited.");
  }

  const patch: Record<string, unknown> = {};
  if (args.prompt !== undefined) patch.prompt = args.prompt;
  if (args.helpText !== undefined) patch.help_text = args.helpText;
  if (args.inputType !== undefined && args.inputType !== null) patch.input_type = args.inputType;
  if (args.validationJson !== undefined && args.validationJson !== null) patch.validation_json = args.validationJson;
  if (args.options !== undefined && args.options !== null) patch.options_json = args.options;
  if (args.visibilityRuleJson !== undefined && args.visibilityRuleJson !== null) patch.visibility_rule_json = args.visibilityRuleJson;
  if (args.requirementRuleJson !== undefined && args.requirementRuleJson !== null) patch.requirement_rule_json = args.requirementRuleJson;
  if (args.status) patch.status = args.status;
  if (args.changeSummary !== undefined) patch.change_summary = args.changeSummary;

  const updateResult = await args.db
    .from("immigration_bank_question_versions")
    .update(patch)
    .eq("tenant_id", args.tenantId)
    .eq("id", args.versionId)
    .select("id, tenant_id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json, ai_provenance_json, change_summary, published_at")
    .single();

  if (updateResult.error || !updateResult.data?.id) {
    throw new Error(updateResult.error?.message || "Failed to update Smart Intake question draft.");
  }

  return normalizeQuestionVersion(updateResult.data as BankQuestionVersionRow);
}

export async function publishImmigrationBankQuestionVersion(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  versionId: string;
}) {
  const versionResult = await args.db
    .from("immigration_bank_question_versions")
    .select("id, question_id, status")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.versionId)
    .maybeSingle();

  if (versionResult.error) {
    throw new Error(versionResult.error.message || "Failed to load Smart Intake question version.");
  }
  if (!versionResult.data?.id) {
    throw new Error("Smart Intake question version not found.");
  }

  const questionId = String(versionResult.data.question_id);
  const now = new Date().toISOString();

  const archivePublished = await args.db
    .from("immigration_bank_question_versions")
    .update({ status: "archived" })
    .eq("tenant_id", args.tenantId)
    .eq("question_id", questionId)
    .eq("status", "published");

  if (archivePublished.error) {
    throw new Error(archivePublished.error.message || "Failed to archive the prior published question version.");
  }

  const publishResult = await args.db
    .from("immigration_bank_question_versions")
    .update({
      status: "published",
      published_at: now,
      published_by: args.actorUserId,
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.versionId)
    .select("id, tenant_id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json, ai_provenance_json, change_summary, published_at")
    .single();

  if (publishResult.error || !publishResult.data?.id) {
    throw new Error(publishResult.error?.message || "Failed to publish Smart Intake question version.");
  }

  return normalizeQuestionVersion(publishResult.data as BankQuestionVersionRow);
}

export async function archiveImmigrationBankQuestionVersion(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  versionId: string;
}) {
  const archiveResult = await args.db
    .from("immigration_bank_question_versions")
    .update({ status: "archived" })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.versionId)
    .select("id, tenant_id, question_id, version_number, status, prompt, help_text, input_type, validation_json, options_json, visibility_rule_json, requirement_rule_json, ai_provenance_json, change_summary, published_at")
    .single();

  if (archiveResult.error || !archiveResult.data?.id) {
    throw new Error(archiveResult.error?.message || "Failed to archive Smart Intake question version.");
  }

  return normalizeQuestionVersion(archiveResult.data as BankQuestionVersionRow);
}

export async function upsertImmigrationBankFormRequirement(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  formTemplateVersionId: string;
  questionId: string;
  sortOrder?: number | null;
  metadata?: JsonRecord | null;
}) {
  const upsertResult = await args.db
    .from("immigration_bank_form_requirements")
    .upsert({
      tenant_id: args.tenantId,
      form_template_version_id: args.formTemplateVersionId,
      question_id: args.questionId,
      sort_order: args.sortOrder ?? 1000,
      metadata_json: args.metadata ?? {},
      created_by: args.actorUserId,
    }, {
      onConflict: "form_template_version_id,question_id",
      ignoreDuplicates: false,
    })
    .select("id, form_template_version_id, question_id, sort_order, metadata_json")
    .single();

  if (upsertResult.error || !upsertResult.data?.id) {
    throw new Error(upsertResult.error?.message || "Failed to upsert Smart Intake form requirement.");
  }

  return upsertResult.data as BankRequirementRow;
}

export async function upsertImmigrationBankFormFieldMapping(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  formTemplateVersionId: string;
  questionId: string;
  formatterKey?: string | null;
  mappingJson: JsonRecord;
  metadata?: JsonRecord | null;
}) {
  const upsertResult = await args.db
    .from("immigration_bank_form_field_mappings")
    .upsert({
      tenant_id: args.tenantId,
      form_template_version_id: args.formTemplateVersionId,
      question_id: args.questionId,
      formatter_key: args.formatterKey ?? null,
      mapping_json: args.mappingJson,
      metadata_json: args.metadata ?? {},
      created_by: args.actorUserId,
    }, {
      onConflict: "form_template_version_id,question_id",
      ignoreDuplicates: false,
    })
    .select("id, form_template_version_id, question_id, formatter_key, mapping_json, metadata_json")
    .single();

  if (upsertResult.error || !upsertResult.data?.id) {
    throw new Error(upsertResult.error?.message || "Failed to upsert Smart Intake form field mapping.");
  }

  return upsertResult.data as BankMappingRow;
}

export async function createImmigrationProfileUpdateProposal(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  matterId: string;
  actorUserId: string;
  requestId?: string | null;
  sourceSubmissionId?: string | null;
  proposalStatus?: "draft" | "proposed";
  proposedPatchJson: JsonRecord;
  proposedFieldMetaJson?: JsonRecord | null;
  rationale?: string | null;
  aiProvenanceJson?: JsonRecord | null;
}) {
  const insertResult = await args.db
    .from("immigration_profile_update_proposals")
    .insert({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      request_id: args.requestId ?? null,
      source_submission_id: args.sourceSubmissionId ?? null,
      proposal_status: args.proposalStatus ?? "proposed",
      proposed_patch_json: args.proposedPatchJson,
      proposed_field_meta_json: args.proposedFieldMetaJson ?? {},
      rationale: args.rationale ?? null,
      ai_provenance_json: args.aiProvenanceJson ?? {},
      created_by: args.actorUserId,
    })
    .select("id, matter_id, request_id, source_submission_id, proposal_status, proposed_patch_json, proposed_field_meta_json, rationale, ai_provenance_json, reviewed_by, reviewed_at, approved_profile_version_id, created_at")
    .single();

  if (insertResult.error || !insertResult.data?.id) {
    throw new Error(insertResult.error?.message || "Failed to create profile update proposal.");
  }

  return normalizeProfileUpdateProposal(insertResult.data as ProfileUpdateProposalRow);
}

function normalizeProfileUpdateProposal(row: ProfileUpdateProposalRow): SmartIntakeProfileUpdateProposal {
  return {
    id: row.id,
    matterId: row.matter_id,
    proposalStatus: row.proposal_status,
    proposedPatchJson: readRecord(row.proposed_patch_json),
    proposedFieldMetaJson: readRecord(row.proposed_field_meta_json),
    rationale: readString(row.rationale),
    aiProvenanceJson: readRecord(row.ai_provenance_json),
    requestId: readString(row.request_id),
    sourceSubmissionId: readString(row.source_submission_id),
    reviewedAt: readString(row.reviewed_at),
    reviewedBy: readString(row.reviewed_by),
    approvedProfileVersionId: readString(row.approved_profile_version_id),
    createdAt: row.created_at,
  };
}

export async function reviewImmigrationProfileUpdateProposal(args: {
  db: SmartIntakeBankDb;
  tenantId: string;
  actorUserId: string;
  proposalId: string;
  decision: "approve" | "reject";
}) {
  const proposalResult = await args.db
    .from("immigration_profile_update_proposals")
    .select("id, matter_id, request_id, source_submission_id, proposal_status, proposed_patch_json, proposed_field_meta_json, rationale, ai_provenance_json, reviewed_by, reviewed_at, approved_profile_version_id, created_at")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.proposalId)
    .maybeSingle();

  if (proposalResult.error) {
    throw new Error(proposalResult.error.message || "Failed to load profile update proposal.");
  }
  if (!proposalResult.data?.id) {
    throw new Error("Profile update proposal not found.");
  }

  const proposal = proposalResult.data as ProfileUpdateProposalRow;
  const now = new Date().toISOString();

  if (args.decision === "reject") {
    const rejectResult = await args.db
      .from("immigration_profile_update_proposals")
      .update({
        proposal_status: "rejected",
        reviewed_by: args.actorUserId,
        reviewed_at: now,
      })
      .eq("id", args.proposalId)
      .select("id, matter_id, request_id, source_submission_id, proposal_status, proposed_patch_json, proposed_field_meta_json, rationale, ai_provenance_json, reviewed_by, reviewed_at, approved_profile_version_id, created_at")
      .single();

    if (rejectResult.error || !rejectResult.data?.id) {
      throw new Error(rejectResult.error?.message || "Failed to reject profile update proposal.");
    }

    return normalizeProfileUpdateProposal(rejectResult.data as ProfileUpdateProposalRow);
  }

  const latestProfileVersion = await loadLatestProfileVersion({
    db: args.db,
    matterId: proposal.matter_id,
  });

  const baseProfileJson = readRecord(latestProfileVersion?.profile_json);
  const baseFieldMetaJson = readRecord(latestProfileVersion?.field_meta_json);
  const profileJson = mergeJsonRecords(baseProfileJson, readRecord(proposal.proposed_patch_json));
  const fieldMetaJson = mergeJsonRecords(baseFieldMetaJson, readRecord(proposal.proposed_field_meta_json));

  const insertProfileVersion = await args.db
    .from("immigration_profile_versions")
    .insert({
      tenant_id: args.tenantId,
      matter_id: proposal.matter_id,
      source_submission_id: readString(proposal.source_submission_id),
      base_version_id: readString(latestProfileVersion?.id),
      profile_json: profileJson,
      field_meta_json: fieldMetaJson,
      commit_summary: "Committed approved Smart Intake profile update proposal.",
      committed_by: args.actorUserId,
      committed_at: now,
    })
    .select("id")
    .single();

  if (insertProfileVersion.error || !insertProfileVersion.data?.id) {
    throw new Error(insertProfileVersion.error?.message || "Failed to create profile version from proposal.");
  }

  const proposalUpdate = await args.db
    .from("immigration_profile_update_proposals")
    .update({
      proposal_status: "committed",
      reviewed_by: args.actorUserId,
      reviewed_at: now,
      approved_profile_version_id: String(insertProfileVersion.data.id),
    })
    .eq("id", args.proposalId)
    .select("id, matter_id, request_id, source_submission_id, proposal_status, proposed_patch_json, proposed_field_meta_json, rationale, ai_provenance_json, reviewed_by, reviewed_at, approved_profile_version_id, created_at")
    .single();

  if (proposalUpdate.error || !proposalUpdate.data?.id) {
    throw new Error(proposalUpdate.error?.message || "Failed to update proposal review state.");
  }

  await recordSmartIntakeAuditEvent({
    db: args.db as SupabaseClient,
    tenantId: args.tenantId,
    matterId: proposal.matter_id,
    requestId: readString(proposal.request_id),
    requestGroupId: null,
    submissionId: readString(proposal.source_submission_id),
    eventKind: "smart_intake_profile_proposal_committed",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: "Committed a profile update proposal into the canonical immigration profile.",
    payload: {
      profileVersionId: String(insertProfileVersion.data.id),
      proposalId: args.proposalId,
    },
  });

  return normalizeProfileUpdateProposal(proposalUpdate.data as ProfileUpdateProposalRow);
}

export { SMART_INTAKE_BANK_CATALOG_VERSION };
