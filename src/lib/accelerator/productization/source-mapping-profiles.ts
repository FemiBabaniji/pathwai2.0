import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import type {
  AcceleratorSourceMappingField,
  AcceleratorSourceMappingProfile,
} from "./schema";
import {
  BASE_AIRTABLE_FOUNDER_FIELD_MAPPINGS,
  GENERIC_AIRTABLE_FIELD_ADDITIONS,
} from "./source-mapping-profile-data";

function collectSourceFields(fieldMappings: readonly AcceleratorSourceMappingField[]) {
  const sourceFields = new Set<string>();
  for (const mapping of fieldMappings) {
    for (const sourceField of mapping.sourceFields) {
      sourceFields.add(sourceField);
    }
  }
  return [...sourceFields];
}

function buildProfile(args: {
  fieldMappings: readonly AcceleratorSourceMappingField[];
  key: AcceleratorSourceMappingProfile["key"];
  name: string;
}): AcceleratorSourceMappingProfile {
  return {
    key: args.key,
    name: args.name,
    fieldMappings: args.fieldMappings,
    sourceFields: collectSourceFields(args.fieldMappings),
  };
}

function extendFieldMappings(
  base: readonly AcceleratorSourceMappingField[],
  additions: Readonly<Record<string, readonly string[]>>,
) {
  return base.map((mapping) => ({
    ...mapping,
    sourceFields: [
      ...mapping.sourceFields,
      ...(additions[mapping.canonicalField] ?? []),
    ],
  })) satisfies AcceleratorSourceMappingField[];
}

export const ACCELERATOR_SOURCE_MAPPING_PROFILES = {
  bfn_airtable_founder_intake_v1: buildProfile({
    key: "bfn_airtable_founder_intake_v1",
    name: "BFN Airtable Founder Intake V1",
    fieldMappings: BASE_AIRTABLE_FOUNDER_FIELD_MAPPINGS,
  }),
  generic_airtable_founder_intake_v1: buildProfile({
    key: "generic_airtable_founder_intake_v1",
    name: "Generic Airtable Founder Intake V1",
    fieldMappings: extendFieldMappings(
      BASE_AIRTABLE_FOUNDER_FIELD_MAPPINGS,
      GENERIC_AIRTABLE_FIELD_ADDITIONS,
    ),
  }),
} as const satisfies Record<string, AcceleratorSourceMappingProfile>;

export function getAcceleratorSourceMappingProfile(key: string | null | undefined) {
  if (!key) return null;
  return ACCELERATOR_SOURCE_MAPPING_PROFILES[key as keyof typeof ACCELERATOR_SOURCE_MAPPING_PROFILES] ?? null;
}

export function mapSourceRecordToAcceleratorIntakePayloadForProfile(
  fields: Record<string, unknown>,
  profile: AcceleratorSourceMappingProfile,
): AcceleratorIntakePayload {
  const record = asRecord(fields);
  const payload = {} as AcceleratorIntakePayload & Record<string, unknown>;

  for (const mapping of profile.fieldMappings) {
    const nextValue = firstDefinedField(record, mapping.sourceFields);
    if (nextValue !== undefined) {
      payload[mapping.canonicalField] = nextValue;
    }
  }

  const combinedStrengths = readString(payload.founderStrengthsAndGaps);
  if (combinedStrengths && (!payload.founderStrengths || !payload.founderGrowthAreas)) {
    const split = splitCombinedStrengthsAndGaps(combinedStrengths);
    if (!payload.founderStrengths && split.strengths) {
      payload.founderStrengths = split.strengths;
    }
    if (!payload.founderGrowthAreas && split.growthAreas) {
      payload.founderGrowthAreas = split.growthAreas;
    }
  }

  return payload;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function firstDefinedField(record: Record<string, unknown>, fields: readonly string[]) {
  for (const field of fields) {
    if (record[field] !== undefined && record[field] !== null && record[field] !== "") {
      return record[field];
    }
  }
  return undefined;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function splitCombinedStrengthsAndGaps(value: string) {
  const [strengths, growthAreas] = value.split(/\b(?:gaps?|growth areas?|areas to improve)\b/i, 2);
  return {
    strengths: readString(strengths),
    growthAreas: readString(growthAreas),
  };
}
