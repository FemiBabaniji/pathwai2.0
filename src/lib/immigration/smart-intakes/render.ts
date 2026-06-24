import type {
  SmartIntakeFormTemplateVersion,
  SmartIntakeGenerationFieldWrite,
  SmartIntakeGenerationValidationResult,
  SmartIntakeGenerationWarning,
  SmartIntakeRenderArtifact,
} from "./types";
import { readSmartIntakePdfGenerationCapabilities } from "./pdf-capabilities";

type JsonRecord = Record<string, unknown>;

type MappingConfig = {
  xfaPathTemplate: string | null;
  datasetPath: string | null;
  repeatIndexStrategy: string | null;
  formatter: string | null;
  validationRuleRef: string | null;
  valuePath: string | null;
  sourceIndex: number | null;
  legacyTargets: string[];
};

type MappingEntry = {
  canonicalPath: string;
  formatterName: string | null;
  target: unknown;
  questionId: string;
  metadata?: JsonRecord | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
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
  return true;
}

function hasMeaningfulValueForMapping(value: unknown, configs: readonly MappingConfig[]) {
  if (hasMeaningfulValue(value)) {
    return true;
  }

  return Array.isArray(value) && configs.some((config) => config.formatter === "travel_history_did_not_travel");
}

function normalizeTravelHistoryEntries(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
    : [];
}

function formatTravelHistoryDuration(value: unknown) {
  const record = asRecord(value);
  const explicit = readString(record.duration) ?? readString(record.length);
  if (explicit) {
    return explicit;
  }

  const fromDate = readString(record.from_date) ?? readString(record.fromDate);
  const toDate = readString(record.to_date) ?? readString(record.toDate);
  if (!fromDate || !toDate) {
    return "";
  }

  const fromTime = Date.parse(fromDate);
  const toTime = Date.parse(toDate);
  if (!Number.isFinite(fromTime) || !Number.isFinite(toTime) || toTime < fromTime) {
    return "";
  }

  const dayCount = Math.max(1, Math.round((toTime - fromTime) / 86_400_000) + 1);
  return `${dayCount} day${dayCount === 1 ? "" : "s"}`;
}

function formatTravelHistoryDestination(value: unknown) {
  const record = asRecord(value);
  return readString(record.destination)
    ?? readString(record.country)
    ?? readString(record.city)
    ?? "";
}

function formatTravelHistoryPurpose(value: unknown) {
  const record = asRecord(value);
  return readString(record.purpose)
    ?? readString(record.reason)
    ?? "";
}

function formatTravelHistoryDetails(value: unknown) {
  const record = asRecord(value);
  return readString(record.details)
    ?? readString(record.notes)
    ?? readString(record.description)
    ?? "";
}

function splitDisplayName(value: unknown) {
  const text = readString(value);
  if (!text) {
    return {
      familyName: "",
      givenNames: "",
    };
  }

  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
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

function formatIrccDatePart(value: unknown, part: "year" | "month" | "day") {
  const text = readString(value);
  if (!text) {
    return "";
  }

  const normalized = text.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return "";
  }

  switch (part) {
    case "year":
      return normalized.slice(0, 4);
    case "month":
      return normalized.slice(5, 7);
    case "day":
      return normalized.slice(8, 10);
    default:
      return "";
  }
}

function formatIrccMaritalStatus(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "single":
      return "Single";
    case "married":
      return "Married";
    case "common_law":
    case "commonlaw":
      return "Common-law";
    case "separated":
      return "Separated";
    case "divorced":
      return "Divorced";
    case "widowed":
      return "Widowed";
    case "annulled":
      return "Annulled";
    default:
      return readString(value) ?? "";
  }
}

function formatIrccMaritalStatus5406(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "common_law":
    case "commonlaw":
      return "1";
    case "single":
      return "2";
    case "divorced":
      return "3";
    case "annulled":
    case "annulled_marriage":
      return "4";
    case "married":
      return "5";
    case "separated":
    case "legally_separated":
      return "7";
    case "widowed":
      return "8";
    case "conjugal":
      return "10";
    case "unknown":
      return "9";
    default:
      return "";
  }
}

function formatIrccMaritalStatus5707(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "common_law":
    case "commonlaw":
      return "1";
    case "single":
      return "2";
    case "divorced":
      return "3";
    case "annulled":
    case "annulled_marriage":
      return "4";
    case "married":
      return "5";
    case "separated":
    case "legally_separated":
      return "6";
    case "widowed":
      return "7";
    case "unknown":
      return "8";
    case "conjugal":
      return "9";
    default:
      return "";
  }
}

function formatIrccLanguagePreference(value: unknown) {
  const text = readString(value)?.toLowerCase();
  if (text === "en" || text === "english") {
    return "English";
  }
  if (text === "fr" || text === "french") {
    return "French";
  }
  return readString(value) ?? "";
}

function formatIrccLanguagePreferenceCode(value: unknown) {
  const text = readString(value)?.toLowerCase();
  if (text === "en" || text === "english") {
    return "01";
  }
  if (text === "fr" || text === "french") {
    return "02";
  }
  return "";
}

function formatIrccStatusInCanada(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "citizen":
    case "canadian_citizen":
      return "Citizen";
    case "permanent_resident":
    case "pr":
      return "Permanent Resident";
    case "registered_indian":
      return "Registered Indian";
    default:
      return readString(value) ?? "";
  }
}

function formatIrccStatusInCanada1344(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "citizen_by_birth":
      return "1";
    case "citizen_by_descent":
      return "2";
    case "naturalized_citizen":
    case "citizen":
    case "canadian_citizen":
      return "3";
    case "permanent_resident":
    case "pr":
      return "4";
    case "registered_indian":
    case "status_indian":
      return "5";
    default:
      return "";
  }
}

function formatIrccSponsorRelationship1344(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "spouse_outside_canada":
      return "11";
    case "spouse_in_canada":
      return "12";
    case "spouse_in_canada_family_class":
      return "88";
    case "common_law_outside_canada":
      return "13";
    case "common_law_in_canada":
      return "19";
    case "conjugal_partner_outside_canada":
      return "14";
    case "child":
      return "02";
    case "parent":
      return "05";
    case "adoptive_parent":
      return "37";
    case "adoptive_child":
      return "15";
    case "grandparent":
      return "17";
    case "orphaned_relative":
      return "16";
    case "other_relative":
      return "18";
    case "guardian":
      return "86";
    case "agent":
      return "87";
    default:
      return "";
  }
}

function formatIrccCoSignerRelationship1344(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "spouse":
      return "10";
    case "common_law_partner":
    case "common_law":
      return "01";
    case "other":
      return "85";
    default:
      return "";
  }
}

function formatIrccSexMarker1344(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (text) {
    case "male":
    case "m":
      return "Male";
    case "female":
    case "f":
      return "Female";
    case "unknown":
      return "Unknown";
    case "unspecified":
    case "another_gender":
    case "other":
    case "non_binary":
    case "x":
      return "Unspecified";
    default:
      return readString(value) ?? "";
  }
}

function formatSingleLineAddress(value: unknown) {
  if (typeof value === "string") {
    return value.trim();
  }

  const record = asRecord(value);
  const line1 = [
    readString(record.unit),
    readString(record.street_number),
    readString(record.street_name),
  ].filter(Boolean).join(" ");
  const line2 = [
    readString(record.city),
    readString(record.province_state),
    readString(record.postal_code),
    readString(record.country),
  ].filter(Boolean).join(", ");

  return [line1, line2].filter(Boolean).join(", ");
}

function formatIrccAddressOrCountry(value: unknown) {
  if (typeof value === "string") {
    return value.trim();
  }

  const record = asRecord(value);
  const currentAddress = record.current_address ?? record.address;
  const addressText = formatSingleLineAddress(currentAddress);
  if (addressText) {
    return addressText;
  }

  const fallback = readString(record.current_country)
    ?? readString(record.country)
    ?? readString(record.city)
    ?? readString(record.country_of_birth);
  if (!fallback) {
    return "";
  }

  const deceasedDate = readString(record.deceased_date);
  if (record.deceased === true && deceasedDate) {
    return `${fallback} (deceased ${deceasedDate.slice(0, 10)})`;
  }

  if (record.deceased === true) {
    return `${fallback} (deceased)`;
  }

  return fallback;
}

function formatIrccOccupationOrDeceased(value: unknown) {
  if (typeof value === "string") {
    return value.trim();
  }

  const record = asRecord(value);
  if (record.deceased === true) {
    return "Deceased";
  }

  return readString(record.current_occupation)
    ?? readString(record.occupation)
    ?? "";
}

function formatIrccYesNoNumeric(value: unknown) {
  const text = readString(value)?.toLowerCase().replace(/[\s_-]+/g, "_");
  if (
    value === true
    || text === "yes"
    || text === "true"
    || text === "1"
    || text === "accompanying"
    || text === "yes_accompanying"
  ) {
    return "1";
  }

  if (
    value === false
    || text === "no"
    || text === "false"
    || text === "0"
    || text === "non_accompanying"
    || text === "no_non_accompanying"
    || text === "already_in_canada"
  ) {
    return "2";
  }

  return "";
}

function formatIrccYesNoYn(value: unknown) {
  const numeric = formatIrccYesNoNumeric(value);
  if (numeric === "1") {
    return "Y";
  }
  if (numeric === "2") {
    return "N";
  }
  return "";
}

function formatIrccLivesInQuebec(value: unknown) {
  const record = asRecord(value);
  const province = readString(record.province_state)?.toLowerCase().replace(/[.\s-]+/g, "");
  if (province === "qc" || province === "quebec") {
    return "Y";
  }
  if (province) {
    return "N";
  }
  return "";
}

function formatIrccLivesOutsideCanada(value: unknown) {
  const record = asRecord(value);
  const country = readString(record.country)?.toLowerCase();
  if (!country) {
    return "";
  }
  return country === "canada" ? "N" : "Y";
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
      entries.set(nextKey, child);
      const nested = flattenProfile(child, nextKey);
      nested.forEach((nestedValue, nestedKey) => entries.set(nestedKey, nestedValue));
      return;
    }

    entries.set(nextKey, child);
  });

  return entries;
}

function formatValue(value: unknown, formatterName: string | null) {
  switch (formatterName) {
    case "travel_history_did_not_travel":
      return normalizeTravelHistoryEntries(value).length === 0 ? "1" : "0";
    case "travel_history_duration":
      return formatTravelHistoryDuration(value);
    case "travel_history_destination":
      return formatTravelHistoryDestination(value);
    case "travel_history_purpose":
      return formatTravelHistoryPurpose(value);
    case "travel_history_details":
      return formatTravelHistoryDetails(value);
    case "split_full_name_family":
      return splitDisplayName(value).familyName;
    case "split_full_name_given":
      return splitDisplayName(value).givenNames;
    case "ircc_date_year":
      return formatIrccDatePart(value, "year");
    case "ircc_date_month":
      return formatIrccDatePart(value, "month");
    case "ircc_date_day":
      return formatIrccDatePart(value, "day");
    case "ircc_marital_status":
      return formatIrccMaritalStatus(value);
    case "ircc_marital_status_5406":
      return formatIrccMaritalStatus5406(value);
    case "ircc_marital_status_5707":
      return formatIrccMaritalStatus5707(value);
    case "ircc_language_preference":
      return formatIrccLanguagePreference(value);
    case "ircc_language_preference_code":
      return formatIrccLanguagePreferenceCode(value);
    case "ircc_status_in_canada":
      return formatIrccStatusInCanada(value);
    case "ircc_status_in_canada_1344":
      return formatIrccStatusInCanada1344(value);
    case "ircc_sponsor_relationship_1344":
      return formatIrccSponsorRelationship1344(value);
    case "ircc_cosigner_relationship_1344":
      return formatIrccCoSignerRelationship1344(value);
    case "ircc_sex_marker_1344":
      return formatIrccSexMarker1344(value);
    case "ircc_single_line_address":
      return formatSingleLineAddress(value);
    case "ircc_address_or_country":
      return formatIrccAddressOrCountry(value);
    case "ircc_occupation_or_deceased":
      return formatIrccOccupationOrDeceased(value);
    case "ircc_yes_no_numeric":
      return formatIrccYesNoNumeric(value);
    case "ircc_yes_no_yn":
      return formatIrccYesNoYn(value);
    case "ircc_lives_in_quebec":
      return formatIrccLivesInQuebec(value);
    case "ircc_lives_outside_canada":
      return formatIrccLivesOutsideCanada(value);
    default:
      break;
  }

  if (value === null || value === undefined) {
    return "";
  }

  if (Array.isArray(value)) {
    return value.map((entry) => (
      typeof entry === "string" ? entry : JSON.stringify(entry)
    )).join("\n");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  if ((formatterName === "formatIsoDate" || formatterName === "ircc_date") && typeof value === "string") {
    return value.slice(0, 10);
  }

  return String(value);
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function normalizeTargetFields(value: unknown) {
  if (typeof value === "string") {
    return [value];
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as JsonRecord;
    if (Array.isArray(record.targets)) {
      return readStringArray(record.targets);
    }
  }

  if (Array.isArray(value)) {
    return readStringArray(value);
  }

  return [] as string[];
}

function resolveMappingConfig(args: {
  target: unknown;
  formatterName: string | null;
}) : MappingConfig {
  const record = asRecord(args.target);
  const legacyTargets = normalizeTargetFields(args.target);
  return {
    xfaPathTemplate: readString(record.xfaPathTemplate) ?? readString(record.xfa_path_template),
    datasetPath: readString(record.xfaDatasetPath) ?? readString(record.xfa_dataset_path),
    repeatIndexStrategy: readString(record.repeatIndexStrategy) ?? readString(record.repeat_index_strategy),
    formatter: readString(record.transformKey) ?? readString(record.transform_key) ?? args.formatterName,
    validationRuleRef: readString(record.validationRuleRef) ?? readString(record.validation_rule_ref),
    valuePath: readString(record.valuePath) ?? readString(record.value_path),
    sourceIndex: readNumber(record.sourceIndex) ?? readNumber(record.source_index),
    legacyTargets,
  };
}

function resolveMappingConfigs(args: {
  target: unknown;
  formatterName: string | null;
}) {
  const record = asRecord(args.target);
  const bindings = Array.isArray(record.bindings)
    ? record.bindings
        .map((entry) => resolveMappingConfig({
          target: entry,
          formatterName: args.formatterName,
        }))
        .filter((entry) => (
          Boolean(entry.xfaPathTemplate)
          || Boolean(entry.datasetPath)
          || entry.legacyTargets.length > 0
        ))
    : [];

  if (bindings.length > 0) {
    return bindings;
  }

  return [resolveMappingConfig(args)];
}

function substituteRepeatIndex(template: string, index: number) {
  return template.replace(/\[\*\]/g, `[${index}]`);
}

function readNestedValue(value: unknown, path: string | null) {
  if (!path) {
    return value;
  }

  const segments = path.split(".").filter(Boolean);
  let current: unknown = value;
  for (const segment of segments) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as JsonRecord)[segment];
  }
  return current;
}

function expandWrites(args: {
  canonicalPath: string;
  config: MappingConfig;
  profileValue: unknown;
}) {
  const writes: SmartIntakeGenerationFieldWrite[] = [];

  const buildWrite = (value: unknown, index: number | null) => {
    const xfaPathTemplate = args.config.xfaPathTemplate
      ? (index === null ? args.config.xfaPathTemplate : substituteRepeatIndex(args.config.xfaPathTemplate, index))
      : args.config.legacyTargets[index ?? 0] ?? args.config.legacyTargets[0] ?? "unmapped";
    const datasetPath = args.config.datasetPath
      ? (index === null ? args.config.datasetPath : substituteRepeatIndex(args.config.datasetPath, index))
      : null;
    writes.push({
      canonicalPath: args.canonicalPath,
      xfaPathTemplate,
      datasetPath,
      formatter: args.config.formatter,
      repeatIndexStrategy: args.config.repeatIndexStrategy,
      value: formatValue(value, args.config.formatter),
      rawValueJson: value,
    });
  };

  if (Array.isArray(args.profileValue) && args.config.xfaPathTemplate?.includes("[*]")) {
    args.profileValue.forEach((entry, index) => {
      buildWrite(readNestedValue(entry, args.config.valuePath), index);
    });
    return writes;
  }

  if (Array.isArray(args.profileValue) && args.config.sourceIndex !== null) {
    const entry = args.profileValue[args.config.sourceIndex];
    buildWrite(readNestedValue(entry, args.config.valuePath), null);
    return writes;
  }

  if (Array.isArray(args.profileValue) && args.config.legacyTargets.length > 1) {
    const profileValues = args.profileValue;
    args.config.legacyTargets.forEach((target, index) => {
      writes.push({
        canonicalPath: args.canonicalPath,
        xfaPathTemplate: target,
        datasetPath: null,
        formatter: args.config.formatter,
        repeatIndexStrategy: args.config.repeatIndexStrategy,
        value: formatValue(profileValues[index], args.config.formatter),
        rawValueJson: profileValues[index],
      });
    });
    return writes;
  }

  buildWrite(readNestedValue(args.profileValue, args.config.valuePath), null);
  return writes;
}

function buildValidationResults(args: {
  formCode: string;
  formTemplateVersionId: string;
  write: SmartIntakeGenerationFieldWrite;
  validationRuleRef: string | null;
  irccValidationJson: JsonRecord;
}) {
  const results: SmartIntakeGenerationValidationResult[] = [];
  const validationJson = args.irccValidationJson;
  const value = args.write.value.trim();
  const validationRuleRef = args.validationRuleRef ?? readString(validationJson.ruleRef);

  const addResult = (status: "passed" | "failed" | "skipped", message: string) => {
    results.push({
      formTemplateVersionId: args.formTemplateVersionId,
      formCode: args.formCode,
      canonicalPath: args.write.canonicalPath,
      datasetPath: args.write.datasetPath,
      validationRuleRef,
      severity: "warning",
      status,
      message,
      value: value || null,
    });
  };

  if (!Object.keys(validationJson).length && !validationRuleRef) {
    addResult("skipped", "No mirrored IRCC validation rule was attached to this field.");
    return results;
  }

  const pattern = readString(validationJson.pattern);
  if (pattern && value) {
    try {
      const regex = new RegExp(pattern);
      addResult(
        regex.test(value) ? "passed" : "failed",
        regex.test(value)
          ? "The field value satisfies the mirrored IRCC pattern."
          : "The field value does not satisfy the mirrored IRCC pattern.",
      );
    } catch {
      addResult("skipped", "The mirrored IRCC pattern could not be evaluated.");
    }
  }

  const allowedValues = readStringArray(validationJson.allowedValues);
  if (allowedValues.length > 0 && value) {
    addResult(
      allowedValues.includes(value) ? "passed" : "failed",
      allowedValues.includes(value)
        ? "The field value is within the mirrored IRCC option set."
        : "The field value is outside the mirrored IRCC option set.",
    );
  }

  const maxLength = readNumber(validationJson.maxLength);
  if (maxLength !== null && value) {
    addResult(
      value.length <= maxLength ? "passed" : "failed",
      value.length <= maxLength
        ? "The field value stays within the mirrored IRCC length limit."
        : "The field value exceeds the mirrored IRCC length limit.",
    );
  }

  if (results.length === 0) {
    addResult("skipped", "The mirrored IRCC rule was recorded but no local evaluator exists yet.");
  }

  return results;
}

function buildUnsupportedGenerationMessage(args: {
  formCode: string;
  workflowKind: ReturnType<typeof readSmartIntakePdfGenerationCapabilities>["workflowKind"];
}) {
  switch (args.workflowKind) {
    case "acroform_pdf":
      return `${args.formCode} appears to be an AcroForm PDF, but the current renderer only supports XFA dataset packages.`;
    case "manual_supporting_artifact":
      return `${args.formCode} is catalogued as a manual/supporting IRCC artifact, not an automated PDF target.`;
    case "external_portal_exception":
      return `${args.formCode} follows an external IRCC or Employer Portal workflow instead of a generated PDF path.`;
    default:
      return `${args.formCode} is not configured for automated PDF generation in the current renderer.`;
  }
}

export function buildSmartIntakeRenderPreview(args: {
  profile: JsonRecord;
  formVersions: readonly SmartIntakeFormTemplateVersion[];
}) {
  const flattenedProfile = flattenProfile(args.profile);
  const artifacts: SmartIntakeRenderArtifact[] = [];
  const warnings: SmartIntakeGenerationWarning[] = [];
  const validationResults: SmartIntakeGenerationValidationResult[] = [];

  args.formVersions.forEach((version) => {
    const generationCapabilities = readSmartIntakePdfGenerationCapabilities(version.ruleJson);
    const formatterBindings = asRecord(version.formatterBindingsJson);
    const fieldWrites: SmartIntakeGenerationFieldWrite[] = [];
    const xfaCatalogByPath = new Map(
      (version.xfaPaths ?? []).map((path) => [path.xfaPathTemplate, path]),
    );
    const hasPinnedXfaAsset = Boolean(version.assetStoragePath || version.assetFileName);
    const hasXfaCatalog = (version.xfaPaths?.length ?? 0) > 0;
    const skipAutomatedPdfTargetChecks = !generationCapabilities.supportsAutomatedPdfGeneration;

    if (version.activationStatus !== "active" && version.activationStatus !== "mapping_only") {
      warnings.push({
        code: "invalid_form_version",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: `${version.officialFormCode} is ${version.activationStatus} and cannot generate current forms.`,
      });
    }

    if (skipAutomatedPdfTargetChecks) {
      warnings.push({
        code: "unsupported_generation_target",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: buildUnsupportedGenerationMessage({
          formCode: version.officialFormCode,
          workflowKind: generationCapabilities.workflowKind,
        }),
      });
    }

    if (!skipAutomatedPdfTargetChecks && generationCapabilities.requires2dBarcode) {
      warnings.push({
        code: "missing_barcode_support",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: `${version.officialFormCode} still requires 2D barcode generation before we can produce a submission-ready IRCC PDF.`,
      });
    } else if (!skipAutomatedPdfTargetChecks && generationCapabilities.requiresValidationWorkflow) {
      warnings.push({
        code: "requires_validation_workflow",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: `${version.officialFormCode} still needs its validated-PDF workflow before we can treat generated output as submission-ready.`,
      });
    }

    if (!skipAutomatedPdfTargetChecks && !version.assetStoragePath && !version.assetFileName) {
      warnings.push({
        code: "missing_xfa_asset",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: `${version.officialFormCode} has no pinned XFA asset attached.`,
      });
    }

    if (!skipAutomatedPdfTargetChecks && (version.xfaPaths?.length ?? 0) === 0) {
      warnings.push({
        code: "missing_xfa_catalog",
        blocking: true,
        formTemplateVersionId: version.id,
        formCode: version.officialFormCode,
        message: `${version.officialFormCode} has no XFA catalog rows loaded.`,
      });
    }

    if (!skipAutomatedPdfTargetChecks) {
      const mappingEntries: MappingEntry[] = version.bankFieldMappings?.length
        ? version.bankFieldMappings.map((mapping) => ({
            canonicalPath: mapping.canonicalIdentifier,
            formatterName: mapping.formatterKey,
            target: mapping.mappingJson,
            questionId: mapping.questionId,
            metadata: mapping.metadata,
          }))
        : Object.entries(version.fieldMappingJson ?? {}).map(([canonicalPath, target]) => ({
            canonicalPath,
            formatterName: readString(formatterBindings[canonicalPath]),
            target,
            questionId: canonicalPath,
          }));

      const mappingByCanonicalPath = new Map(
        mappingEntries.map((entry) => [entry.canonicalPath, entry]),
      );
      const processedCanonicalPaths = new Set<string>();

      const appendWritesForMapping = (args: {
        canonicalPath: string;
        formatterName: string | null;
        target: unknown;
        required: boolean;
        metadata?: JsonRecord | null;
      }) => {
        const profileValue = flattenedProfile.get(args.canonicalPath);
        const configs = resolveMappingConfigs({
          target: args.target,
          formatterName: args.formatterName,
        });
        const mappingMetadata = asRecord(args.metadata);
        const isPlaceholderMapping = readString(mappingMetadata.mappingStatus) === "placeholder";
        const suppressLegacyMappingWarnings = isPlaceholderMapping && (!hasPinnedXfaAsset || !hasXfaCatalog);
        const hasMappedBinding = configs.some((config) => Boolean(config.xfaPathTemplate));
        const hasLegacyBinding = configs.some((config) => config.legacyTargets.length > 0);

        if (!hasMappedBinding && !suppressLegacyMappingWarnings) {
          warnings.push({
            code: "unmapped_field",
            blocking: true,
            formTemplateVersionId: version.id,
            formCode: version.officialFormCode,
            canonicalPath: args.canonicalPath,
            message: `${version.officialFormCode} still relies on a legacy non-XFA mapping for ${args.canonicalPath}.`,
          });
        }

        if (hasLegacyBinding && !suppressLegacyMappingWarnings) {
          warnings.push({
            code: "legacy_pdf_target",
            blocking: false,
            formTemplateVersionId: version.id,
            formCode: version.officialFormCode,
            canonicalPath: args.canonicalPath,
            message: `${version.officialFormCode} is using legacy PDF target metadata for ${args.canonicalPath}.`,
          });
        }

        if (args.required && !hasMeaningfulValueForMapping(profileValue, configs)) {
          warnings.push({
            code: "missing_required_answer",
            blocking: true,
            formTemplateVersionId: version.id,
            formCode: version.officialFormCode,
            canonicalPath: args.canonicalPath,
            datasetPath: configs[0]?.datasetPath ?? null,
            message: `${version.officialFormCode} is missing a required answer for ${args.canonicalPath}.`,
          });
        }

        configs.forEach((config) => {
          const writes = expandWrites({
            canonicalPath: args.canonicalPath,
            config,
            profileValue,
          });

          writes.forEach((write) => {
            fieldWrites.push(write);

            const xfaCatalogEntry = config.xfaPathTemplate
              ? xfaCatalogByPath.get(config.xfaPathTemplate)
              : null;
            const fieldValidationResults = buildValidationResults({
              formCode: version.officialFormCode,
              formTemplateVersionId: version.id,
              write,
              validationRuleRef: config.validationRuleRef,
              irccValidationJson: xfaCatalogEntry?.irccValidationJson ?? {},
            });
            validationResults.push(...fieldValidationResults);

            fieldValidationResults
              .filter((result) => result.status === "failed")
              .forEach((result) => {
                warnings.push({
                  code: "validation_failed",
                  blocking: false,
                  formTemplateVersionId: version.id,
                  formCode: version.officialFormCode,
                  canonicalPath: write.canonicalPath,
                  datasetPath: write.datasetPath,
                  message: result.message,
                });
              });
          });
        });
      };

      (version.bankRequirements ?? []).forEach((requirement) => {
        processedCanonicalPaths.add(requirement.canonicalIdentifier);
        const mappingEntry = mappingByCanonicalPath.get(requirement.canonicalIdentifier);
        const required = requirement.validationJson.required !== false;

        if (!mappingEntry) {
          warnings.push({
            code: "unmapped_field",
            blocking: true,
            formTemplateVersionId: version.id,
            formCode: version.officialFormCode,
            canonicalPath: requirement.canonicalIdentifier,
            message: `${version.officialFormCode} has no XFA mapping for ${requirement.canonicalIdentifier}.`,
          });
          return;
        }

        appendWritesForMapping({
          canonicalPath: requirement.canonicalIdentifier,
          formatterName: mappingEntry.formatterName,
          target: mappingEntry.target,
          required,
          metadata: mappingEntry.metadata,
        });
      });

      mappingEntries.forEach((mappingEntry) => {
        if (processedCanonicalPaths.has(mappingEntry.canonicalPath)) {
          return;
        }

        appendWritesForMapping({
          canonicalPath: mappingEntry.canonicalPath,
          formatterName: mappingEntry.formatterName,
          target: mappingEntry.target,
          required: false,
          metadata: mappingEntry.metadata,
        });
      });
    }

    artifacts.push({
      formTemplateVersionId: version.id,
      formCode: version.officialFormCode,
      title: version.title,
      outputType: "xfa_dataset_preview",
      label: `${version.officialFormCode} XFA dataset preview`,
      outputJson: {
        versionLabel: version.versionLabel,
        assetFileName: version.assetFileName ?? null,
        assetStoragePath: version.assetStoragePath ?? null,
        writeCount: fieldWrites.length,
        fieldWrites,
      },
    });

    artifacts.push({
      formTemplateVersionId: version.id,
      formCode: version.officialFormCode,
      title: version.title,
      outputType: "form_fill_manifest",
      label: `${version.officialFormCode} form fill manifest`,
      outputJson: {
        versionLabel: version.versionLabel,
        activationStatus: version.activationStatus,
        generationCapabilities,
        assetReady: Boolean(version.assetStoragePath || version.assetFileName),
        xfaCatalogCount: version.xfaPaths?.length ?? 0,
        bankRequirementCount: version.bankRequirements?.length ?? 0,
        writeCount: fieldWrites.length,
        samplePayloadJson: version.samplePayloadJson,
      },
    });

    artifacts.push({
      formTemplateVersionId: version.id,
      formCode: version.officialFormCode,
      title: version.title,
      outputType: "validation_results",
      label: `${version.officialFormCode} validation results`,
      outputJson: {
        versionLabel: version.versionLabel,
        results: validationResults.filter((result) => result.formTemplateVersionId === version.id),
      },
    });
  });

  artifacts.push({
    formTemplateVersionId: args.formVersions[0]?.id ?? "smart-intake",
    formCode: "bundle",
    title: "Smart Intake warning report",
    outputType: "warning_report",
    label: "Smart Intake warning report",
    outputJson: {
      warningCount: warnings.length,
      blockingWarningCount: warnings.filter((warning) => warning.blocking).length,
      warnings,
    },
  });

  return {
    artifacts,
    warnings,
    validationResults,
    blockingWarnings: warnings.filter((warning) => warning.blocking),
  };
}
