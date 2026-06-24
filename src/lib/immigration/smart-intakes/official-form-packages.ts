import type {
  JsonRecord,
  SmartIntakeBankInputType,
  SmartIntakeBankQuestionOption,
} from "./types";
import type { SmartIntakePdfGenerationCapabilities } from "./pdf-capabilities";
import {
  IMM_1344_OFFICIAL_PACKAGE,
  IMM_5406_OFFICIAL_PACKAGE,
  IMM_5707_OFFICIAL_PACKAGE,
} from "./official-package-pilots";

export type OfficialFormPackageRequirement = {
  canonicalPath: string;
  prompt: string;
  helpText?: string | null;
  inputType: SmartIntakeBankInputType;
  validationJson: JsonRecord;
  options?: readonly SmartIntakeBankQuestionOption[];
  sortOrder: number;
  formatterKey?: string | null;
  mappingJson: JsonRecord;
  metadata?: JsonRecord;
};

export type OfficialFormPackageXfaPath = {
  xfaPathTemplate: string;
  xfaDatasetPath: string | null;
  fieldType: string;
  repeatMode: string;
  isRequired: boolean;
  irccValidationJson?: JsonRecord;
  verificationStatus?: string;
};

export type OfficialImmigrationFormPackage = {
  key: string;
  slug: string;
  officialFormCode: string;
  title: string;
  versionLabel: string;
  effectiveDate: string;
  sourceUrl: string;
  answerScopeStrategy: "selected_person" | "matter_family";
  preferredPdfAdapter?: "pdf-lib-xfa" | "python-pikepdf-xfa";
  verificationStage?: "verified" | "pilot";
  generationCapabilities: SmartIntakePdfGenerationCapabilities;
  assetFileName: string;
  assetStoragePath: string;
  requirements: readonly OfficialFormPackageRequirement[];
  xfaPaths: readonly OfficialFormPackageXfaPath[];
  samplePayloadJson: JsonRecord;
};

function buildTravelHistoryBindings(args: {
  itemPath: string;
  listPath: string;
  canonicalPath: string;
}) {
  return {
    bindings: [
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Header.CheckBox1`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Header/CheckBox1`,
        transformKey: "travel_history_did_not_travel",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].fromDate`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/fromDate`,
        repeatIndexStrategy: "canonical_index",
        valuePath: "from_date",
        transformKey: "ircc_date",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].toDate`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/toDate`,
        repeatIndexStrategy: "canonical_index",
        valuePath: "to_date",
        transformKey: "ircc_date",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Duration`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Duration`,
        repeatIndexStrategy: "canonical_index",
        transformKey: "travel_history_duration",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Destination`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Destination`,
        repeatIndexStrategy: "canonical_index",
        transformKey: "travel_history_destination",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].PurposeofTravel`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/PurposeofTravel`,
        repeatIndexStrategy: "canonical_index",
        transformKey: "travel_history_purpose",
      },
      {
        xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Details`,
        xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Details`,
        repeatIndexStrategy: "canonical_index",
        transformKey: "travel_history_details",
      },
    ],
    canonicalPath: args.canonicalPath,
  } satisfies JsonRecord;
}

function buildTravelHistoryXfaPaths(args: {
  itemPath: string;
  listPath: string;
  required: boolean;
}) {
  return [
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Header.CheckBox1`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Header/CheckBox1`,
      fieldType: "checkbox",
      repeatMode: "single",
      isRequired: args.required,
      irccValidationJson: {
        allowedValues: ["0", "1", "2"],
      },
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].fromDate`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/fromDate`,
      fieldType: "date",
      repeatMode: "repeat_group",
      isRequired: args.required,
      irccValidationJson: {
        pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      },
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].toDate`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/toDate`,
      fieldType: "date",
      repeatMode: "repeat_group",
      isRequired: args.required,
      irccValidationJson: {
        pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      },
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Duration`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Duration`,
      fieldType: "text",
      repeatMode: "repeat_group",
      isRequired: args.required,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Destination`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Destination`,
      fieldType: "text",
      repeatMode: "repeat_group",
      isRequired: args.required,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].PurposeofTravel`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/PurposeofTravel`,
      fieldType: "text",
      repeatMode: "repeat_group",
      isRequired: args.required,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: `IMM_5562.Page1.${args.itemPath}.Padded${args.listPath}.${args.listPath}[*].Details`,
      xfaDatasetPath: `$record/IMM_5562/Page1/${args.itemPath}/Padded${args.listPath}/${args.listPath}[*]/Details`,
      fieldType: "text",
      repeatMode: "repeat_group",
      isRequired: false,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
  ] satisfies OfficialFormPackageXfaPath[];
}

export const IMM_5562_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  key: "ircc_imm5562_2024_07_01",
  slug: "imm5562",
  officialFormCode: "IMM 5562",
  title: "Supplementary Information: Travels",
  versionLabel: "ircc-2024-07-01-xfa",
  effectiveDate: "2024-07-01",
  sourceUrl: "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5562/01-07-2024/imm5562e.pdf",
  answerScopeStrategy: "matter_family",
  preferredPdfAdapter: "python-pikepdf-xfa",
  verificationStage: "verified",
  generationCapabilities: {
    workflowKind: "xfa_dataset_pdf",
    supportsAutomatedPdfGeneration: true,
    requiresValidationWorkflow: false,
    requires2dBarcode: false,
    requiresManualSignature: false,
    requiresPortalSubmission: false,
    notes: [],
  },
  assetFileName: "imm5562e.pdf",
  assetStoragePath: "storage://immigration-form-assets/ircc/imm5562/2024-07-01/imm5562e.pdf",
  requirements: [
    {
      canonicalPath: "client.family_name",
      prompt: "What is your family name (as shown on your passport or travel document)?",
      helpText: "Matches IMM 5562 section 1 for the principal applicant.",
      inputType: "text",
      validationJson: { required: true },
      sortOrder: 1,
      formatterKey: "verbatim_text",
      mappingJson: {
        xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
        xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
      },
      metadata: {
        source: "official_ircc_package",
        packageKey: "ircc_imm5562_2024_07_01",
        mappingStatus: "mapped",
      },
    },
    {
      canonicalPath: "client.given_names",
      prompt: "What are your given names (as shown on your passport or travel document)?",
      helpText: "Matches IMM 5562 section 1 for the principal applicant.",
      inputType: "text",
      validationJson: { required: true },
      sortOrder: 2,
      formatterKey: "verbatim_text",
      mappingJson: {
        xfaPathTemplate: "IMM_5562.Page1.Name.Item1.GivenNames",
        xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/GivenNames",
      },
      metadata: {
        source: "official_ircc_package",
        packageKey: "ircc_imm5562_2024_07_01",
        mappingStatus: "mapped",
      },
    },
    {
      canonicalPath: "client.travel_history_10y",
      prompt: "List every trip you took outside your country of residence in the past 10 years.",
      helpText: "Each trip should include from date, to date, duration, destination, purpose of travel, and any supporting details.",
      inputType: "repeating",
      validationJson: { required: true },
      sortOrder: 10,
      formatterKey: null,
      mappingJson: buildTravelHistoryBindings({
        itemPath: "Item2A",
        listPath: "List2A",
        canonicalPath: "client.travel_history_10y",
      }),
      metadata: {
        source: "official_ircc_package",
        packageKey: "ircc_imm5562_2024_07_01",
        mappingStatus: "mapped",
      },
    },
    {
      canonicalPath: "spouse.full_name",
      prompt: "What is your spouse or common-law partner's full name (as shown on their passport or travel document)?",
      helpText: "Only complete this if the spouse/common-law partner is not a Canadian citizen or permanent resident of Canada.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 20,
      formatterKey: "verbatim_text",
      mappingJson: {
        xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.TextField2",
        xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/TextField2",
      },
      metadata: {
        source: "official_ircc_package",
        packageKey: "ircc_imm5562_2024_07_01",
        mappingStatus: "mapped",
      },
    },
    {
      canonicalPath: "spouse.travel_history_10y",
      prompt: "List every trip your spouse or common-law partner took outside their country of residence in the past 10 years.",
      helpText: "Only complete this if the spouse/common-law partner is not a Canadian citizen or permanent resident of Canada.",
      inputType: "repeating",
      validationJson: { required: false },
      sortOrder: 30,
      formatterKey: null,
      mappingJson: buildTravelHistoryBindings({
        itemPath: "Item2B",
        listPath: "List2B",
        canonicalPath: "spouse.travel_history_10y",
      }),
      metadata: {
        source: "official_ircc_package",
        packageKey: "ircc_imm5562_2024_07_01",
        mappingStatus: "mapped",
      },
    },
  ],
  xfaPaths: [
    {
      xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
      xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
      fieldType: "text",
      repeatMode: "single",
      isRequired: true,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    {
      xfaPathTemplate: "IMM_5562.Page1.Name.Item1.GivenNames",
      xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/GivenNames",
      fieldType: "text",
      repeatMode: "single",
      isRequired: true,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    ...buildTravelHistoryXfaPaths({
      itemPath: "Item2A",
      listPath: "List2A",
      required: true,
    }),
    {
      xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.TextField2",
      xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/TextField2",
      fieldType: "text",
      repeatMode: "single",
      isRequired: false,
      irccValidationJson: {},
      verificationStatus: "verified",
    },
    ...buildTravelHistoryXfaPaths({
      itemPath: "Item2B",
      listPath: "List2B",
      required: false,
    }),
  ],
  samplePayloadJson: {
    client: {
      family_name: "Sharma",
      given_names: "Priya",
      travel_history_10y: [
        {
          from_date: "2023-06-01",
          to_date: "2023-06-10",
          country: "Spain",
          purpose: "Tourism",
          details: "Guided tour and sightseeing",
        },
      ],
    },
    spouse: {
      full_name: "Rohan Sharma",
      travel_history_10y: [],
    },
  },
};

export const OFFICIAL_IMMIGRATION_FORM_PACKAGES = [
  IMM_5562_OFFICIAL_PACKAGE,
  IMM_1344_OFFICIAL_PACKAGE,
  IMM_5406_OFFICIAL_PACKAGE,
  IMM_5707_OFFICIAL_PACKAGE,
] as const;

export function findOfficialImmigrationFormPackageBySlug(slug: string) {
  return OFFICIAL_IMMIGRATION_FORM_PACKAGES.find((entry) => entry.slug === slug) ?? null;
}

export function findVerifiedOfficialImmigrationFormPackageBySlug(slug: string) {
  const packageEntry = findOfficialImmigrationFormPackageBySlug(slug);
  return packageEntry?.verificationStage === "verified"
    ? packageEntry
    : null;
}
