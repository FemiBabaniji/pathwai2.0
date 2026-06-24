import {
  FOUNDER_INTAKE_REQUIRED_KEYS,
  isFilledIntakeValue,
  listLowSignalFounderIntakeFields,
  mapAcceleratorIntakePayloadToPatch,
  type AcceleratorIntakePayload,
  type FounderIntakeRequiredKey,
} from "@/lib/accelerator/intake/mapping";
import type { AcceleratorIntakeMappingProfile } from "./schema";

const BFN_STEP_BLURBS = {
  founder: "The basics BFN needs for communications, cohort context, and your founder snapshot.",
  startup: "The company story, positioning, and operating context that should shape the portfolio.",
  goals: "What success looks like by October and what progress should look like along the way.",
  support: "Where BFN should focus mentorship, resources, and hands-on support right now.",
  peer: "What you can offer to the network, what kind of collaborators you need, and how you like to work.",
  logistics: "Program expectations, availability, accessibility, and the remaining operating details.",
} as const;

const GENERIC_STEP_BLURBS = {
  founder: "The basics your program needs for communications, cohort context, and your founder snapshot.",
  startup: "The company story, positioning, and operating context that should shape your networking profile.",
  goals: "What success looks like during the program and which milestones matter most right now.",
  support: "Where mentors, operators, and peers can help you most effectively.",
  peer: "What you can offer the community, what introductions you need, and how you like to collaborate.",
  logistics: "Availability, accessibility, and the operating details that help the program support you well.",
} as const;

const GENERIC_REQUIRED_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "contactPhoneNumber",
  "mailingAddress",
  "cohortAcceptedInto",
  "founderBio",
  "founderStrengths",
  "founderGrowthAreas",
  "startupName",
  "industryAffiliation",
  "companyBioElevatorPitch",
  "businessModel",
  "startupStage",
  "revenueStatus",
  "topGoals",
  "milestones",
  "challenges",
  "supportRanking",
  "supportQuestions",
  "mentorExpertiseNeeded",
  "openToSelections",
  "founderQualitiesSought",
  "founderQualitiesDetails",
  "workingStyle",
  "personalDevelopmentGoals",
  "successfulProgramExperience",
  "programExpectations",
] as const satisfies readonly FounderIntakeRequiredKey[];

export const ACCELERATOR_INTAKE_MAPPING_PROFILES = {
  bfn_founder_intake_v1: {
    key: "bfn_founder_intake_v1",
    name: "BFN Founder Intake V1",
    sourceFields: FOUNDER_INTAKE_REQUIRED_KEYS,
    requiredFields: FOUNDER_INTAKE_REQUIRED_KEYS,
    fieldAliases: [
      { canonicalField: "startupName", aliases: ["companyName"] },
      { canonicalField: "website", aliases: ["companyWebsite"] },
      { canonicalField: "openToSelections", aliases: ["openTo"] },
      { canonicalField: "founderLink", aliases: ["personalSocialMediaHandles"] },
      { canonicalField: "startupStage", aliases: ["stage"] },
      { canonicalField: "founderQualitiesDetails", aliases: ["qualitiesContext"] },
    ],
    droppedFieldPolicy: "store_hidden",
    intakePageCopy: {
      introLine: "This intake will turn into your founder networking portal, so the strongest answers are the ones you would be comfortable sharing with mentors, operators, and peers.",
      stepBlurbs: BFN_STEP_BLURBS,
    },
  },
  generic_founder_networking_v1: {
    key: "generic_founder_networking_v1",
    name: "Generic Founder Networking Intake V1",
    sourceFields: FOUNDER_INTAKE_REQUIRED_KEYS,
    requiredFields: GENERIC_REQUIRED_FIELDS,
    fieldAliases: [
      { canonicalField: "startupName", aliases: ["companyName"] },
      { canonicalField: "website", aliases: ["companyWebsite"] },
      { canonicalField: "openToSelections", aliases: ["openTo"] },
      { canonicalField: "startupStage", aliases: ["stage"] },
      { canonicalField: "founderLink", aliases: ["personalSocialMediaHandles"] },
    ],
    droppedFieldPolicy: "operator_only",
    intakePageCopy: {
      introLine: "This intake becomes your networking profile, so focus on the founder, startup, support, and collaboration details that help the right people find and help you.",
      stepBlurbs: GENERIC_STEP_BLURBS,
    },
  },
} as const satisfies Record<string, AcceleratorIntakeMappingProfile>;

function clonePayload(payload: AcceleratorIntakePayload & Record<string, unknown>) {
  return { ...payload } as AcceleratorIntakePayload & Record<string, unknown>;
}

export function getAcceleratorIntakeMappingProfile(key: string | null | undefined) {
  if (!key) return null;
  return ACCELERATOR_INTAKE_MAPPING_PROFILES[key as keyof typeof ACCELERATOR_INTAKE_MAPPING_PROFILES] ?? null;
}

export function getFounderIntakeRequiredKeysForProfile(
  profile: AcceleratorIntakeMappingProfile,
): readonly FounderIntakeRequiredKey[] {
  return profile.requiredFields as readonly FounderIntakeRequiredKey[];
}

export function normalizeAcceleratorIntakePayloadForProfile(
  payload: AcceleratorIntakePayload & Record<string, unknown>,
  profile: AcceleratorIntakeMappingProfile,
) {
  const normalized = clonePayload(payload);

  for (const alias of profile.fieldAliases) {
    if (isFilledIntakeValue(normalized[alias.canonicalField])) {
      continue;
    }

    const nextValue = alias.aliases.find((field) => isFilledIntakeValue(normalized[field]));
    if (nextValue) {
      normalized[alias.canonicalField] = normalized[nextValue];
    }
  }

  return normalized;
}

export function listMissingFounderIntakeFieldsForProfile(
  payload: AcceleratorIntakePayload & Record<string, unknown>,
  profile: AcceleratorIntakeMappingProfile,
) {
  const normalized = normalizeAcceleratorIntakePayloadForProfile(payload, profile);
  return getFounderIntakeRequiredKeysForProfile(profile).filter((key) => !isFilledIntakeValue(normalized[key]));
}

export function listLowSignalFounderIntakeFieldsForProfile(
  payload: AcceleratorIntakePayload & Record<string, unknown>,
  profile: AcceleratorIntakeMappingProfile,
) {
  const normalized = normalizeAcceleratorIntakePayloadForProfile(payload, profile);
  const lowSignal = new Set(listLowSignalFounderIntakeFields(normalized));
  return getFounderIntakeRequiredKeysForProfile(profile).filter((key) => lowSignal.has(key));
}

export function mapAcceleratorIntakePayloadToPatchForProfile(
  payload: AcceleratorIntakePayload & Record<string, unknown>,
  profile: AcceleratorIntakeMappingProfile,
) {
  const normalized = normalizeAcceleratorIntakePayloadForProfile(payload, profile);
  return mapAcceleratorIntakePayloadToPatch(normalized);
}
