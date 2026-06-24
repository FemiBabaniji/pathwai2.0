import type { AcceleratorIntakeMappingProfile } from "@/lib/accelerator/productization";
import {
  resolveAcceleratorIntakeMappingProfileFromConfig,
  resolveAcceleratorSourceMappingProfileFromConfig,
  type ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";
import type { OperatorWorkspaceAirtableFounderIntakeSummary } from "@/lib/accelerator/operator-workspace";

const PRIORITY_SAMPLE_FIELDS = [
  "cohortAcceptedInto",
  "startupName",
  "companyBioElevatorPitch",
  "mentorExpertiseNeeded",
  "openToSelections",
  "contactPhoneNumber",
] as const;

export type AcceleratorAirtableSettingsSampleMapping = {
  canonicalField: string;
  fieldLabel: string;
  required: boolean;
  sourceField: string;
};

export type AcceleratorAirtableSettingsSummary = {
  brandName: string | null;
  connection: OperatorWorkspaceAirtableFounderIntakeSummary;
  fieldMapping: {
    coveredRequiredFieldCount: number;
    intakeProfileName: string;
    mappedCanonicalFieldCount: number;
    requiredFieldCount: number;
    requiredCoveragePercent: number;
    sampleMappings: readonly AcceleratorAirtableSettingsSampleMapping[];
    sourceFieldCount: number;
    sourceProfileName: string;
    uncoveredRequiredFieldLabels: readonly string[];
  } | null;
  operations: {
    founderCount: number;
    recordsNeedingAttention: number;
    reviewTaskCount: number;
  };
};

function humanizeCanonicalField(value: string) {
  const withSpaces = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ");

  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

function buildRequiredCoverage(args: {
  intakeProfile: AcceleratorIntakeMappingProfile;
  sourceCanonicalFields: ReadonlySet<string>;
}) {
  const aliasMap = new Map(
    args.intakeProfile.fieldAliases.map((alias) => [alias.canonicalField, alias.aliases] as const),
  );

  const requiredFields = [...args.intakeProfile.requiredFields];
  const coveredRequiredFields = requiredFields.filter((field) => {
    if (args.sourceCanonicalFields.has(field)) {
      return true;
    }

    const aliases = aliasMap.get(field) ?? [];
    return aliases.some((alias) => args.sourceCanonicalFields.has(alias));
  });

  const uncoveredRequiredFieldLabels = requiredFields
    .filter((field) => !coveredRequiredFields.includes(field))
    .map(humanizeCanonicalField);

  return {
    coveredRequiredFieldCount: coveredRequiredFields.length,
    requiredFieldCount: requiredFields.length,
    requiredCoveragePercent: requiredFields.length === 0
      ? 100
      : Math.round((coveredRequiredFields.length / requiredFields.length) * 100),
    uncoveredRequiredFieldLabels,
  };
}

function buildSampleMappings(args: {
  intakeProfile: AcceleratorIntakeMappingProfile;
  sourceMappings: ReadonlyMap<string, string>;
}) {
  const requiredFields = new Set(args.intakeProfile.requiredFields);
  const priority = PRIORITY_SAMPLE_FIELDS
    .filter((field) => args.sourceMappings.has(field))
    .map((field) => ({
      canonicalField: field,
      fieldLabel: humanizeCanonicalField(field),
      required: requiredFields.has(field),
      sourceField: args.sourceMappings.get(field)!,
    }));

  if (priority.length > 0) {
    return priority;
  }

  return [...args.sourceMappings.entries()]
    .slice(0, 6)
    .map(([canonicalField, sourceField]) => ({
      canonicalField,
      fieldLabel: humanizeCanonicalField(canonicalField),
      required: requiredFields.has(canonicalField),
      sourceField,
    }));
}

export function buildAcceleratorAirtableSettingsSummary(args: {
  connection: OperatorWorkspaceAirtableFounderIntakeSummary | null | undefined;
  founderCount: number;
  productConfig: ResolvedAcceleratorTenantProductConfig | null;
  recordsNeedingAttention: number;
  reviewTaskCount: number;
}) {
  if (!args.connection) {
    return null;
  }

  const operations = {
    founderCount: args.founderCount,
    recordsNeedingAttention: args.recordsNeedingAttention,
    reviewTaskCount: args.reviewTaskCount,
  };

  if (!args.productConfig) {
    return {
      brandName: null,
      connection: args.connection,
      fieldMapping: null,
      operations,
    } satisfies AcceleratorAirtableSettingsSummary;
  }

  const intakeProfile = resolveAcceleratorIntakeMappingProfileFromConfig(args.productConfig);
  const sourceProfile = resolveAcceleratorSourceMappingProfileFromConfig(args.productConfig);
  const sourceMappings = new Map(
    sourceProfile.fieldMappings.map((mapping) => [mapping.canonicalField, mapping.sourceFields[0] ?? mapping.canonicalField] as const),
  );
  const sourceCanonicalFields = new Set(sourceMappings.keys());
  const coverage = buildRequiredCoverage({
    intakeProfile,
    sourceCanonicalFields,
  });

  return {
    brandName: args.productConfig.brandName,
    connection: args.connection,
    fieldMapping: {
      sourceProfileName: sourceProfile.name,
      intakeProfileName: intakeProfile.name,
      sourceFieldCount: sourceProfile.sourceFields.length,
      mappedCanonicalFieldCount: sourceProfile.fieldMappings.length,
      sampleMappings: buildSampleMappings({
        intakeProfile,
        sourceMappings,
      }),
      ...coverage,
    },
    operations,
  } satisfies AcceleratorAirtableSettingsSummary;
}
