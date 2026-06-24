import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { normalizeFounderBackgroundEntries } from "@/lib/accelerator/founder-background";
import type { PortfolioLink } from "./schema";

type JsonRecord = Record<string, unknown>;

export type DraftKey = keyof FounderProfileDraft;

const LIST_DRAFT_KEYS = new Set<DraftKey>([
  "startupIndustries",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
]);

const STRUCTURED_DRAFT_KEYS = new Set<DraftKey>([
  "founderExperience",
  "founderEducation",
]);

export const FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS: Record<DraftKey, readonly string[]> = {
  founderName: ["identity.name"],
  founderRole: ["identity.role"],
  founderImageUrl: ["identity.image"],
  founderIdentityGradientKey: ["identity.gradientKey"],
  founderLocation: ["identity.location"],
  founderPhone: ["contact.phone"],
  founderLink: ["identity.primaryLink"],
  founderEmail: ["contact.email"],
  founderBio: ["snapshot.bio"],
  founderExperience: ["snapshot.experience"],
  founderEducation: ["snapshot.education"],
  startupName: ["venture.startupName"],
  startupLogoUrl: ["venture.logoUrl"],
  startupStage: ["venture.stage"],
  revenueStatus: ["venture.revenueStatus"],
  startupOneLiner: ["venture.oneLiner"],
  startupWebsite: ["contact.website"],
  startupBusinessModel: ["venture.businessModel"],
  startupIndustries: ["venture.industries"],
  startupLinkedin: ["identity.socials"],
  startupInstagram: ["identity.socials"],
  startupTwitter: ["identity.socials"],
  pitchSummary: ["identity.summary"],
  strengths: ["snapshot.strengths"],
  growthAreas: ["snapshot.growthAreas"],
  openToSelections: ["networkIntent.openTo"],
  supportAreas: ["networkIntent.supportAreas"],
  supportQuestions: ["networkIntent.supportQuestions"],
  mentorExpertise: ["networkIntent.mentorExpertise"],
  qualitiesSought: ["networkIntent.qualitiesSought"],
  qualitiesContext: ["networkIntent.qualitiesContext"],
  personalDevelopmentGoals: ["networkIntent.personalDevelopmentGoals"],
  programGoals: ["program.goals"],
  programMilestones: ["program.milestones"],
  scheduleUrl: ["contact.scheduleUrl"],
};

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function toStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return compact(value.map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const record = item as JsonRecord;
        return readString(record.label) || readString(record.title) || readString(record.value);
      }
      return "";
    }));
  }

  const single = readString(value);
  if (!single) return [];

  return single
    .split(/\r?\n|[,;]+/g)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function joinDraftList(value: unknown) {
  return toStringArray(value).join("\n");
}

function normalizeDraftValue<K extends DraftKey>(
  key: K,
  value: unknown,
): FounderProfileDraft[K] {
  if (STRUCTURED_DRAFT_KEYS.has(key)) {
    return normalizeFounderBackgroundEntries(value) as FounderProfileDraft[K];
  }

  if (LIST_DRAFT_KEYS.has(key)) {
    return joinDraftList(value) as FounderProfileDraft[K];
  }

  return readString(value) as FounderProfileDraft[K];
}

function pickSocialKind(href: string): PortfolioLink["kind"] {
  const normalized = href.toLowerCase();
  if (normalized.includes("linkedin")) return "linkedin";
  if (normalized.includes("instagram")) return "instagram";
  if (normalized.includes("twitter") || normalized.includes("x.com")) return "twitter";
  return "link";
}

export function buildVisibleFieldDraftUpdates(path: string, value: unknown): Partial<FounderProfileDraft> {
  const normalized = path.replace(/^visible\./, "");

  switch (normalized) {
    case "founder.name":
      return { founderName: normalizeDraftValue("founderName", value) };
    case "founder.image":
      return { founderImageUrl: normalizeDraftValue("founderImageUrl", value) };
    case "founder.identityGradientKey":
      return { founderIdentityGradientKey: normalizeDraftValue("founderIdentityGradientKey", value) };
    case "founder.location":
      return { founderLocation: normalizeDraftValue("founderLocation", value) };
    case "founder.summary":
      return { pitchSummary: normalizeDraftValue("pitchSummary", value) };
    case "snapshot.bio":
      return { founderBio: normalizeDraftValue("founderBio", value) };
    case "snapshot.experience":
      return { founderExperience: normalizeDraftValue("founderExperience", value) };
    case "snapshot.education":
      return { founderEducation: normalizeDraftValue("founderEducation", value) };
    case "snapshot.strengths":
      return { strengths: normalizeDraftValue("strengths", value) };
    case "snapshot.growingAreas":
      return { growthAreas: normalizeDraftValue("growthAreas", value) };
    case "venture.name":
      return { startupName: normalizeDraftValue("startupName", value) };
    case "venture.logo":
    case "venture.logoUrl":
      return { startupLogoUrl: normalizeDraftValue("startupLogoUrl", value) };
    case "venture.pitch":
      return { startupOneLiner: normalizeDraftValue("startupOneLiner", value) };
    case "venture.industry":
      return { startupIndustries: normalizeDraftValue("startupIndustries", value) };
    case "venture.businessModel":
      return { startupBusinessModel: normalizeDraftValue("startupBusinessModel", value) };
    case "goals": {
      const values = Array.isArray(value)
        ? value
        : toStringArray(value);
      const labels = values.map((item) => (
        typeof item === "string"
          ? item
          : readString(asRecord(item).label)
      )).filter(Boolean);
      const targets = values.map((item) => (
        typeof item === "string"
          ? ""
          : readString(asRecord(item).target)
      )).filter(Boolean);
      return {
        programGoals: labels.join("\n"),
        ...(targets.length > 0 ? { programMilestones: targets.join("\n") } : {}),
      };
    }
    case "openTo": {
      if (Array.isArray(value) && value.some((item) => item && typeof item === "object" && !Array.isArray(item))) {
        const records = value.map((item) => asRecord(item));
        return {
          openToSelections: compact(records.map((item) => readString(item.title) || readString(item.label))).join("\n"),
          supportQuestions: compact(records.map((item) => readString(item.body) || readString(item.value))).join("\n"),
        };
      }

      return {
        openToSelections: normalizeDraftValue("openToSelections", value),
      };
    }
    case "contact": {
      if (Array.isArray(value)) {
        const records = value.map((item) => asRecord(item));
        return {
          founderEmail: compact(records.filter((item) => item.kind === "email").map((item) => readString(item.value))).join("\n"),
          founderPhone: compact(records.filter((item) => item.kind === "phone").map((item) => readString(item.value))).join("\n"),
          startupWebsite: compact(records.filter((item) => item.kind === "website").map((item) => readString(item.href) || readString(item.value))).find(Boolean) ?? "",
          scheduleUrl: compact(records.filter((item) => item.kind === "schedule").map((item) => readString(item.href) || readString(item.value))).find(Boolean) ?? "",
        };
      }

      const record = asRecord(value);
      return {
        founderEmail: normalizeDraftValue("founderEmail", record.email),
        founderPhone: normalizeDraftValue("founderPhone", record.phone),
        startupWebsite: normalizeDraftValue("startupWebsite", record.website),
        scheduleUrl: normalizeDraftValue("scheduleUrl", record.scheduleUrl),
      };
    }
    case "metrics": {
      if (Array.isArray(value)) {
        const records = value.map((item) => asRecord(item));
        const stage = records.find((item) => readString(item.label).toLowerCase() === "stage");
        const revenue = records.find((item) => readString(item.label).toLowerCase() === "revenue");
        return {
          startupStage: normalizeDraftValue("startupStage", stage?.value),
          revenueStatus: normalizeDraftValue("revenueStatus", revenue?.value),
        };
      }

      const record = asRecord(value);
      return {
        startupStage: normalizeDraftValue("startupStage", record.stage ?? record.startupStage),
        revenueStatus: normalizeDraftValue("revenueStatus", record.revenueStatus),
      };
    }
    case "identity.socials": {
      const entries = Array.isArray(value)
        ? value.map((item) => asRecord(item))
        : [];
      const byKind = new Map(entries.map((entry) => [pickSocialKind(readString(entry.href)), readString(entry.href)]));
      return {
        startupLinkedin: byKind.get("linkedin") ?? "",
        startupInstagram: byKind.get("instagram") ?? "",
        startupTwitter: byKind.get("twitter") ?? "",
      };
    }
    default:
      return {};
  }
}

export function buildChangedDraftKeys(
  currentDraft: FounderProfileDraft,
  updates: Partial<FounderProfileDraft>,
) {
  return (Object.keys(updates) as DraftKey[]).filter((key) => updates[key] !== undefined && updates[key] !== currentDraft[key]);
}
