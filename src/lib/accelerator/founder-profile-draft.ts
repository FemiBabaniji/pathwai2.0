import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/normalize-data-pack";
import { readMeaningfulString, readMeaningfulStringArray } from "@/lib/accelerator/intake/quality";
import { PORTFOLIO_WIDGET_DEFINITIONS } from "@/lib/accelerator/portfolio/widget-definitions";
import type { FounderBackgroundEntry } from "@/lib/accelerator/founder-background";

function readString(value: unknown) {
  return readMeaningfulString(value) ?? "";
}

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function splitList(value: string) {
  return readMeaningfulStringArray(value);
}

function joinList(values: string[]) {
  return values.join("\n");
}

function matchHandle(handles: string[], pattern: string) {
  return handles.find((handle) => handle.toLowerCase().includes(pattern)) ?? "";
}

export type FounderProfileDraft = {
  founderName: string;
  founderRole: string;
  founderLocation: string;
  founderImageUrl: string;
  founderIdentityGradientKey: string;
  founderPhone: string;
  founderLink: string;
  founderEmail: string;
  founderBio: string;
  founderExperience: FounderBackgroundEntry[];
  founderEducation: FounderBackgroundEntry[];
  startupName: string;
  startupLogoUrl: string;
  startupStage: string;
  revenueStatus: string;
  startupOneLiner: string;
  startupWebsite: string;
  startupBusinessModel: string;
  startupIndustries: string;
  startupLinkedin: string;
  startupInstagram: string;
  startupTwitter: string;
  pitchSummary: string;
  strengths: string;
  growthAreas: string;
  openToSelections: string;
  supportAreas: string;
  supportQuestions: string;
  mentorExpertise: string;
  qualitiesSought: string;
  qualitiesContext: string;
  personalDevelopmentGoals: string;
  programGoals: string;
  programMilestones: string;
  scheduleUrl: string;
};

export type FounderEditableWidgetId =
  | "founder_identity"
  | "metric_strip"
  | "founder_snapshot"
  | "venture_summary"
  | "program_goals"
  | "open_to"
  | "contact";

const FOUNDER_EDITABLE_WIDGET_IDS: readonly FounderEditableWidgetId[] = [
  "founder_identity",
  "metric_strip",
  "founder_snapshot",
  "venture_summary",
  "program_goals",
  "open_to",
  "contact",
];

export const FOUNDER_WIDGET_DRAFT_KEYS = FOUNDER_EDITABLE_WIDGET_IDS.reduce<Record<FounderEditableWidgetId, Array<keyof FounderProfileDraft>>>((accumulator, widgetId) => {
  accumulator[widgetId] = [...PORTFOLIO_WIDGET_DEFINITIONS[widgetId].draftKeys] as Array<keyof FounderProfileDraft>;
  return accumulator;
}, {} as Record<FounderEditableWidgetId, Array<keyof FounderProfileDraft>>);

export function getFounderWidgetDraftSubset(
  draft: FounderProfileDraft,
  widgetId: FounderEditableWidgetId,
) {
  return FOUNDER_WIDGET_DRAFT_KEYS[widgetId].reduce<Partial<FounderProfileDraft>>((accumulator, key) => {
    Object.assign(accumulator, { [key]: draft[key] });
    return accumulator;
  }, {});
}

export function mergeFounderProfileDraft(
  draft: FounderProfileDraft,
  updates: Partial<FounderProfileDraft>,
): FounderProfileDraft {
  return {
    ...draft,
    ...updates,
  };
}

export function summarizeFounderWidgetLabel(widgetId: FounderEditableWidgetId) {
  switch (widgetId) {
    case "founder_identity":
      return "Founder identity";
    case "metric_strip":
      return "Portfolio metrics";
    case "founder_snapshot":
      return "Founder snapshot";
    case "venture_summary":
      return "Venture summary";
    case "program_goals":
      return "Program goals";
    case "open_to":
      return "Open To";
    case "contact":
      return "Contact details";
    default:
      return "Founder profile";
  }
}

export function buildFounderProfileDraft(dataPack: AcceleratorDataPack): FounderProfileDraft {
  const safeDataPack = normalizeAcceleratorDataPack(dataPack);

  return {
    founderName: readString(safeDataPack.founder.name),
    founderRole: readString(safeDataPack.founder.role),
    founderLocation: readString(safeDataPack.founder.location ?? safeDataPack.startup.location),
    founderImageUrl: readString(safeDataPack.founder.imageUrl),
    founderIdentityGradientKey: readString(safeDataPack.founder.identityGradientKey),
    founderPhone: readString(safeDataPack.founder.phone),
    founderLink: readString(safeDataPack.founder.link),
    founderEmail: readString(safeDataPack.founder.email),
    founderBio: readString(safeDataPack.founder.bio),
    founderExperience: [...safeDataPack.founder.experience],
    founderEducation: [...safeDataPack.founder.education],
    startupName: readString(safeDataPack.startup.name),
    startupLogoUrl: readString(safeDataPack.startup.logoUrl),
    startupStage: readString(safeDataPack.startup.stage),
    revenueStatus: readString(safeDataPack.traction.revenueStatus),
    startupOneLiner: readString(safeDataPack.startup.oneLiner ?? safeDataPack.startup.overview),
    startupWebsite: readString(safeDataPack.startup.website),
    startupBusinessModel: readString(safeDataPack.startup.businessModel),
    startupIndustries: joinList(safeDataPack.startup.industries),
    startupLinkedin: matchHandle(safeDataPack.startup.socialHandles, "linkedin"),
    startupInstagram: matchHandle(safeDataPack.startup.socialHandles, "instagram"),
    startupTwitter: matchHandle(safeDataPack.startup.socialHandles, "twitter") || matchHandle(safeDataPack.startup.socialHandles, "x.com"),
    pitchSummary: readString(safeDataPack.pitch.summary),
    strengths: joinList(safeDataPack.networking.strengths),
    growthAreas: joinList(safeDataPack.networking.growthAreas),
    openToSelections: joinList(safeDataPack.networking.openTo),
    supportAreas: joinList(safeDataPack.networking.supportAreas),
    supportQuestions: joinList(safeDataPack.networking.supportQuestions),
    mentorExpertise: joinList(safeDataPack.networking.mentorExpertise),
    qualitiesSought: joinList(safeDataPack.networking.qualitiesSought),
    qualitiesContext: readString(safeDataPack.networking.qualitiesContext),
    personalDevelopmentGoals: joinList(safeDataPack.networking.personalDevelopmentGoals),
    programGoals: joinList(safeDataPack.program.goals),
    programMilestones: joinList(safeDataPack.program.milestones),
    scheduleUrl: readString(safeDataPack.startup.demoUrl),
  };
}

export function buildFounderPortalPatchFromDraft(draft: FounderProfileDraft) {
  const founderName = readString(draft.founderName);
  const startupName = readString(draft.startupName);

  return {
    founder: {
      name: founderName || null,
      role: readString(draft.founderRole) || null,
      phone: readString(draft.founderPhone) || null,
      bio: readString(draft.founderBio) || null,
      experience: draft.founderExperience,
      education: draft.founderEducation,
      location: readString(draft.founderLocation) || null,
      link: readString(draft.founderLink) || null,
      imageUrl: readString(draft.founderImageUrl) || null,
      identityGradientKey: readString(draft.founderIdentityGradientKey) || null,
    },
    startup: {
      name: startupName || "Startup",
      logoUrl: readString(draft.startupLogoUrl) || null,
      oneLiner: readString(draft.startupOneLiner) || null,
      stage: readString(draft.startupStage) || null,
      website: readString(draft.startupWebsite) || null,
      demoUrl: readString(draft.scheduleUrl) || null,
      businessModel: readString(draft.startupBusinessModel) || null,
      location: readString(draft.founderLocation) || null,
      industries: splitList(draft.startupIndustries),
      socialHandles: compact([
        readString(draft.startupLinkedin) || null,
        readString(draft.startupInstagram) || null,
        readString(draft.startupTwitter) || null,
      ]),
    },
    pitch: {
      summary: readString(draft.pitchSummary) || null,
    },
    traction: {
      revenueStatus: readString(draft.revenueStatus) || null,
    },
    networking: {
      openTo: splitList(draft.openToSelections),
      strengths: splitList(draft.strengths),
      growthAreas: splitList(draft.growthAreas),
      supportAreas: splitList(draft.supportAreas),
      supportQuestions: splitList(draft.supportQuestions),
      mentorExpertise: splitList(draft.mentorExpertise),
      qualitiesSought: splitList(draft.qualitiesSought),
      qualitiesContext: readString(draft.qualitiesContext) || null,
      personalDevelopmentGoals: splitList(draft.personalDevelopmentGoals),
    },
    program: {
      goals: splitList(draft.programGoals),
      milestones: splitList(draft.programMilestones),
    },
  };
}
