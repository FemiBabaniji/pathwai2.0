import type { AcceleratorResourceCard, AcceleratorTeamCard } from "@/lib/accelerator/sections/types";
import {
  buildAcceleratorContextLedger,
  DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
} from "@/lib/accelerator/context-ledger";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type {
  AcceleratorConflictMarker,
  AcceleratorBrandingContext,
  AcceleratorContextLedgerEntry,
  AcceleratorDataPack,
  AcceleratorDocumentsProfile,
  AcceleratorFleetContext,
  AcceleratorFounderProfile,
  AcceleratorNetworkingProfile,
  AcceleratorPitchProfile,
  AcceleratorProgramProfile,
  AcceleratorStartupProfile,
  AcceleratorTractionProfile,
} from "./types";
import {
  filterPortfolioStoredStateForViewer,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import { buildPortfolioConflictMarkers } from "@/lib/accelerator/portfolio/conflicts";
import {
  applyAcceleratorPacketOwnership,
  type AcceleratorPacketOwnershipContext,
} from "./ownership";
import {
  readMeaningfulString,
  readMeaningfulStringArray,
} from "@/lib/accelerator/intake/quality";
import { normalizeFounderBackgroundEntries } from "@/lib/accelerator/founder-background";
import {
  readAcceleratorDocumentContentOrigin,
  readAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import {
  normalizeFounderQuestionnaireDrafts,
  normalizeFounderQuestionnaireResponses,
} from "@/lib/accelerator/questionnaires";
import {
  normalizePublicRuntimeDocumentPolicyState,
  serializePublicRuntimeDocumentPolicyState,
} from "@/lib/public-runtime/contracts/document-policy-state";

type JsonObject = Record<string, unknown>;

function asRecord(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : {};
}

function readString(value: unknown): string | null {
  return readMeaningfulString(value);
}

function readStringArray(value: unknown) {
  return readMeaningfulStringArray(value);
}

function normalizeTeamCards(value: unknown): AcceleratorTeamCard[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => asRecord(entry))
    .map((entry) => ({
      name: readString(entry.name) ?? "",
      role: readString(entry.role) ?? "Team member",
      bio: readString(entry.bio),
      location: readString(entry.location),
      link: readString(entry.link) ?? readString(entry.linkedin) ?? readString(entry.website),
    }))
    .filter((entry) => entry.name.length > 0);
}

function normalizeResourceCard(value: unknown, fallbackKind: AcceleratorResourceCard["kind"]): AcceleratorResourceCard | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(record.title) ?? readString(record.name);
  if (!label) return null;

  const kind = record.kind === "deck" || record.kind === "document" || record.kind === "resource" || record.kind === "link"
    ? record.kind
    : fallbackKind;
  const href = readString(record.href) ?? readString(record.url);
  if (kind === "link" && !href) {
    return null;
  }
  const documentClassification = readFounderDocumentClassification(record.documentClassification);
  const portalGroup = readAcceleratorDocumentPortalGroup(record.portalGroup ?? record.portal_group);
  const contentOrigin = readAcceleratorDocumentContentOrigin(record.contentOrigin ?? record.content_origin);
  const uploadedAt = readString(record.uploadedAt) ?? readString(record.uploaded_at) ?? readString(record.updatedAt);
  const actorType = readString(record.actorType) ?? readString(record.actor_type);
  const contentType = readString(record.contentType) ?? readString(record.content_type);
  const thumbnailUrl = readString(record.thumbnailUrl) ?? readString(record.thumbnail_url);
  const storagePath = readString(record.storagePath) ?? readString(record.storage_path);
  const thumbnailStoragePath = readString(record.thumbnailStoragePath) ?? readString(record.thumbnail_storage_path);
  const serializedPolicy = serializePublicRuntimeDocumentPolicyState(
    normalizePublicRuntimeDocumentPolicyState(record),
  );

  return {
    label,
    description: readString(record.description) ?? readString(record.summary),
    href,
    ...(thumbnailUrl ? { thumbnailUrl } : {}),
    ...(storagePath ? { storagePath } : {}),
    ...(thumbnailStoragePath ? { thumbnailStoragePath } : {}),
    kind,
    ...(documentClassification
      ? {
          documentClassification,
        }
      : {}),
    ...(portalGroup ? { portalGroup } : {}),
    ...(contentOrigin ? { contentOrigin } : {}),
    ...(uploadedAt ? { uploadedAt } : {}),
    ...(actorType ? { actorType } : {}),
    ...(contentType ? { contentType } : {}),
    ...(serializedPolicy.sensitivity ? { sensitivity: serializedPolicy.sensitivity } : {}),
    ...(serializedPolicy.scanStatus ? { scanStatus: serializedPolicy.scanStatus } : {}),
    ...(serializedPolicy.retentionPolicy ? { retentionPolicy: serializedPolicy.retentionPolicy } : {}),
    ...(serializedPolicy.retentionExpiresAt ? { retentionExpiresAt: serializedPolicy.retentionExpiresAt } : {}),
    ...(serializedPolicy.quarantinedAt ? { quarantinedAt: serializedPolicy.quarantinedAt } : {}),
    ...(serializedPolicy.accessPolicy ? { accessPolicy: serializedPolicy.accessPolicy } : {}),
  };
}

function normalizeResourceCards(value: unknown): AcceleratorResourceCard[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => normalizeResourceCard(entry, "resource"))
    .filter((entry): entry is AcceleratorResourceCard => Boolean(entry));
}

function normalizeFounder(value: unknown): AcceleratorFounderProfile {
  const record = asRecord(value);
  return {
    name: readString(record.name),
    role: readString(record.role),
    email: readString(record.email),
    phone: readString(record.phone),
    bio: readString(record.bio),
    experience: normalizeFounderBackgroundEntries(record.experience),
    education: normalizeFounderBackgroundEntries(record.education),
    location: readString(record.location),
    link: readString(record.link) ?? readString(record.linkedin) ?? readString(record.website),
    imageUrl: readString(record.imageUrl) ?? readString(record.image_url),
    identityGradientKey: readString(record.identityGradientKey) ?? readString(record.identity_gradient_key),
  };
}

function normalizeStartup(value: unknown, fallbackName: string): AcceleratorStartupProfile {
  const record = asRecord(value);
  return {
    name: readString(record.name) ?? fallbackName,
    companyName: readString(record.companyName) ?? readString(record.company_name),
    oneLiner: readString(record.oneLiner) ?? readString(record.one_liner),
    overview: readString(record.overview) ?? readString(record.description),
    problem: readString(record.problem),
    solution: readString(record.solution),
    market: readString(record.market),
    stage: readString(record.stage),
    location: readString(record.location),
    founded: readString(record.founded),
    teamSize: readString(record.teamSize) ?? readString(record.team_size),
    website: readString(record.website),
    demoUrl: readString(record.demoUrl) ?? readString(record.demo_url),
    logoUrl: readString(record.logoUrl) ?? readString(record.logo_url),
    vision: readString(record.vision) ?? readString(record.mission),
    businessModel: readString(record.businessModel) ?? readString(record.business_model),
    industries: readStringArray(record.industries),
    socialHandles: readStringArray(record.socialHandles ?? record.social_handles),
    incorporated: readString(record.incorporated),
    externalFunding: readString(record.externalFunding) ?? readString(record.external_funding),
  };
}

function normalizePitch(value: unknown): AcceleratorPitchProfile {
  const record = asRecord(value);
  return {
    summary: readString(record.summary),
    ask: readString(record.ask),
    deckSummary: readString(record.deckSummary) ?? readString(record.deck_summary),
  };
}

function normalizeTraction(value: unknown): AcceleratorTractionProfile {
  const record = asRecord(value);
  const metrics = Array.isArray(record.metrics)
    ? record.metrics
        .map((entry) => asRecord(entry))
        .map((entry) => ({
          label: readString(entry.label) ?? "",
          value: readString(entry.value) ?? "",
          context: readString(entry.context),
        }))
        .filter((entry) => entry.label.length > 0 && entry.value.length > 0)
    : [];

  return {
    summary: readString(record.summary) ?? readString(record.traction) ?? readString(record.traction_summary),
    revenueStatus: readString(record.revenueStatus) ?? readString(record.revenue_status),
    metrics,
  };
}

function normalizeDocuments(value: unknown): AcceleratorDocumentsProfile {
  const record = asRecord(value);
  return {
    deck: normalizeResourceCard(record.deck, "deck"),
    resources: normalizeResourceCards(record.resources ?? record.documents),
  };
}

function normalizeProgram(value: unknown): AcceleratorProgramProfile {
  const record = asRecord(value);
  return {
    cohort: readString(record.cohort),
    goals: readStringArray(record.goals),
    milestones: readStringArray(record.milestones),
    challenges: readString(record.challenges),
    successDefinition: readString(record.successDefinition) ?? readString(record.success_definition),
    expectations: readString(record.expectations),
  };
}

function normalizeNetworking(value: unknown): AcceleratorNetworkingProfile {
  const record = asRecord(value);
  return {
    openTo: readStringArray(record.openTo ?? record.open_to),
    supportAreas: readStringArray(record.supportAreas ?? record.support_areas),
    supportQuestions: readStringArray(record.supportQuestions ?? record.support_questions),
    biggestHurdle: readString(record.biggestHurdle) ?? readString(record.biggest_hurdle),
    mentorExpertise: readStringArray(record.mentorExpertise ?? record.mentor_expertise),
    learningPreference: readString(record.learningPreference) ?? readString(record.learning_preference),
    resourceGaps: readString(record.resourceGaps) ?? readString(record.resource_gaps),
    strengths: readStringArray(record.strengths),
    growthAreas: readStringArray(record.growthAreas ?? record.growth_areas),
    expertiseOffered: readStringArray(record.expertiseOffered ?? record.expertise_offered),
    peerTopics: readStringArray(record.peerTopics ?? record.peer_topics),
    giveHelpStyle: readString(record.giveHelpStyle) ?? readString(record.give_help_style),
    qualitiesSought: readStringArray(record.qualitiesSought ?? record.qualities_sought),
    qualitiesContext: readString(record.qualitiesContext) ?? readString(record.qualities_context),
    workingStyle: readString(record.workingStyle) ?? readString(record.working_style),
    personalDevelopmentGoals: readStringArray(record.personalDevelopmentGoals ?? record.personal_development_goals),
    feedbackApproach: readString(record.feedbackApproach) ?? readString(record.feedback_approach),
    currentTools: readStringArray(record.currentTools ?? record.current_tools),
  };
}

function normalizeFleet(value: unknown): AcceleratorFleetContext {
  const record = asRecord(value);
  return {
    id: readString(record.id),
    slug: readString(record.slug),
    name: readString(record.name),
    cohort: readString(record.cohort),
    program: readString(record.program),
  };
}

function normalizeBranding(value: unknown): AcceleratorBrandingContext {
  const record = asRecord(value);
  return {
    tenantName: readString(record.tenantName) ?? readString(record.tenant_name),
    accentColor: readString(record.accentColor) ?? readString(record.accent_color),
    logoUrl: readString(record.logoUrl) ?? readString(record.logo_url),
  };
}

function normalizeQuestionnaires(value: unknown) {
  const record = asRecord(value);
  return {
    drafts: normalizeFounderQuestionnaireDrafts(record.drafts),
    responses: normalizeFounderQuestionnaireResponses(record.responses),
  };
}

function normalizeContextLedgerEntry(value: unknown): AcceleratorContextLedgerEntry | null {
  const record = asRecord(value);
  if (
    typeof record.submissionId !== "string"
    || typeof record.createdAt !== "string"
    || (record.proposalId !== null && typeof record.proposalId !== "string" && record.proposalId !== undefined)
  ) {
    return null;
  }

  return {
    submissionId: record.submissionId,
    proposalId: typeof record.proposalId === "string" ? record.proposalId : null,
    createdAt: record.createdAt,
    kind: record.kind === "document" || record.kind === "context" || record.kind === "update" || record.kind === "summary"
      ? record.kind
      : "text",
    visibilityScope: record.visibilityScope === "private_to_pathwai" || record.visibilityScope === "ai_only"
      ? record.visibilityScope
      : "publishable_to_portal",
    proposalStatus: record.proposalStatus === "proposed"
      || record.proposalStatus === "edited"
      || record.proposalStatus === "confirmed"
      || record.proposalStatus === "rejected"
      || record.proposalStatus === "reverted"
      ? record.proposalStatus
      : null,
    widgetLabel: readString(record.widgetLabel),
    note: readString(record.note),
    fileRef: readString(record.fileRef),
    proposalSummary: readString(record.proposalSummary),
    proposedFields: readStringArray(record.proposedFields),
  };
}

function normalizeContextLedger(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeContextLedgerEntry(entry))
    .filter((entry): entry is AcceleratorContextLedgerEntry => Boolean(entry));
}

function normalizeConflictMarker(value: unknown): AcceleratorConflictMarker | null {
  const record = asRecord(value);
  if (
    record.kind !== "operator_override"
    || typeof record.canonicalPath !== "string"
    || typeof record.fieldLabel !== "string"
    || typeof record.currentSourceLabel !== "string"
  ) {
    return null;
  }

  return {
    kind: "operator_override",
    canonicalPath: record.canonicalPath,
    fieldLabel: record.fieldLabel,
    widgetLabel: readString(record.widgetLabel),
    currentSourceLabel: record.currentSourceLabel,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : null,
  };
}

function normalizeConflictMarkers(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeConflictMarker(entry))
    .filter((entry): entry is AcceleratorConflictMarker => Boolean(entry));
}

function dedupeResources(resources: AcceleratorResourceCard[]) {
  const seen = new Set<string>();
  return resources.filter((resource) => {
    const key = `${resource.kind}:${resource.label}:${resource.href ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function normalizeAcceleratorDataPack(value: unknown, fallbackName = "Startup"): AcceleratorDataPack {
  const record = asRecord(value);
  const conflictMarkers = normalizeConflictMarkers(record.conflictMarkers);
  return {
    founder: normalizeFounder(record.founder),
    startup: normalizeStartup(record.startup, fallbackName),
    pitch: normalizePitch(record.pitch),
    traction: normalizeTraction(record.traction),
    program: normalizeProgram(record.program),
    networking: normalizeNetworking(record.networking),
    team: {
      founders: normalizeTeamCards(asRecord(record.team).founders),
      members: normalizeTeamCards(asRecord(record.team).members ?? asRecord(record.team).team),
      advisors: normalizeTeamCards(asRecord(record.team).advisors),
    },
    documents: normalizeDocuments(record.documents),
    fleet: normalizeFleet(record.fleet),
    branding: normalizeBranding(record.branding),
    questionnaires: normalizeQuestionnaires(record.questionnaires),
    contextLedger: normalizeContextLedger(record.contextLedger),
    ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
  };
}

export function mergeAcceleratorDataPack(
  base: unknown,
  patch: unknown,
  fallbackName = "Startup",
  options?: {
    ownership?: AcceleratorPacketOwnershipContext | null;
  },
): AcceleratorDataPack {
  const normalizedBase = normalizeAcceleratorDataPack(base, fallbackName);
  const patchRecord = asRecord(options?.ownership
    ? applyAcceleratorPacketOwnership({
        patch,
        ownership: options.ownership,
      })
    : patch);

  const nextDocuments = normalizeDocuments({
    ...normalizedBase.documents,
    ...(asRecord(patchRecord.documents)),
  });
  const conflictMarkers = Array.isArray(patchRecord.conflictMarkers)
    ? normalizeConflictMarkers(patchRecord.conflictMarkers)
    : normalizedBase.conflictMarkers ?? [];

  return {
    founder: normalizeFounder({
      ...normalizedBase.founder,
      ...asRecord(patchRecord.founder),
    }),
    startup: normalizeStartup({
      ...normalizedBase.startup,
      ...asRecord(patchRecord.startup),
    }, fallbackName),
    pitch: normalizePitch({
      ...normalizedBase.pitch,
      ...asRecord(patchRecord.pitch),
    }),
    traction: normalizeTraction({
      ...normalizedBase.traction,
      ...asRecord(patchRecord.traction),
      ...(Array.isArray(asRecord(patchRecord.traction).metrics)
        ? { metrics: asRecord(patchRecord.traction).metrics }
        : {}),
    }),
    program: normalizeProgram({
      ...normalizedBase.program,
      ...asRecord(patchRecord.program),
      ...(Array.isArray(asRecord(patchRecord.program).goals)
        ? { goals: asRecord(patchRecord.program).goals }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.program).milestones)
        ? { milestones: asRecord(patchRecord.program).milestones }
        : {}),
    }),
    networking: normalizeNetworking({
      ...normalizedBase.networking,
      ...asRecord(patchRecord.networking),
      ...(Array.isArray(asRecord(patchRecord.networking).openTo)
        ? { openTo: asRecord(patchRecord.networking).openTo }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).supportAreas)
        ? { supportAreas: asRecord(patchRecord.networking).supportAreas }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).supportQuestions)
        ? { supportQuestions: asRecord(patchRecord.networking).supportQuestions }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).mentorExpertise)
        ? { mentorExpertise: asRecord(patchRecord.networking).mentorExpertise }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).strengths)
        ? { strengths: asRecord(patchRecord.networking).strengths }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).growthAreas)
        ? { growthAreas: asRecord(patchRecord.networking).growthAreas }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).expertiseOffered)
        ? { expertiseOffered: asRecord(patchRecord.networking).expertiseOffered }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).peerTopics)
        ? { peerTopics: asRecord(patchRecord.networking).peerTopics }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).qualitiesSought)
        ? { qualitiesSought: asRecord(patchRecord.networking).qualitiesSought }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).personalDevelopmentGoals)
        ? { personalDevelopmentGoals: asRecord(patchRecord.networking).personalDevelopmentGoals }
        : {}),
      ...(Array.isArray(asRecord(patchRecord.networking).currentTools)
        ? { currentTools: asRecord(patchRecord.networking).currentTools }
        : {}),
    }),
    team: {
      founders: Array.isArray(asRecord(asRecord(patchRecord.team)).founders)
        ? normalizeTeamCards(asRecord(asRecord(patchRecord.team)).founders)
        : normalizedBase.team.founders,
      members: Array.isArray(asRecord(asRecord(patchRecord.team)).members)
        ? normalizeTeamCards(asRecord(asRecord(patchRecord.team)).members)
        : normalizedBase.team.members,
      advisors: Array.isArray(asRecord(asRecord(patchRecord.team)).advisors)
        ? normalizeTeamCards(asRecord(asRecord(patchRecord.team)).advisors)
        : normalizedBase.team.advisors,
    },
    documents: {
      deck: nextDocuments.deck,
      resources: dedupeResources(nextDocuments.resources),
    },
    fleet: normalizeFleet({
      ...normalizedBase.fleet,
      ...asRecord(patchRecord.fleet),
    }),
    branding: normalizeBranding({
      ...normalizedBase.branding,
      ...asRecord(patchRecord.branding),
    }),
    questionnaires: normalizeQuestionnaires({
      ...normalizedBase.questionnaires,
      ...asRecord(patchRecord.questionnaires),
      ...(Array.isArray(asRecord(patchRecord.questionnaires).drafts)
        ? { drafts: asRecord(patchRecord.questionnaires).drafts }
      : {}),
      ...(Array.isArray(asRecord(patchRecord.questionnaires).responses)
        ? { responses: asRecord(patchRecord.questionnaires).responses }
        : {}),
    }),
    contextLedger: Array.isArray(patchRecord.contextLedger)
      ? normalizeContextLedger(patchRecord.contextLedger)
      : normalizedBase.contextLedger,
    ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
  };
}

export function buildAcceleratorDataPack(args: {
  template: LoadedAcceleratorTemplate;
  engagement: {
    name: string;
    phase?: string | null;
  };
  client?: {
    name?: string | null;
    website?: string | null;
    logoUrl?: string | null;
  } | null;
  fleet?: {
    id?: string | null;
    slug?: string | null;
    name?: string | null;
    metadata?: unknown;
  } | null;
  existingDataPack?: unknown;
  patch?: unknown;
  tenantBranding?: {
    tenantName?: string | null;
    accentColor?: string | null;
    logoUrl?: string | null;
  } | null;
  additionalResources?: AcceleratorResourceCard[];
  ownership?: AcceleratorPacketOwnershipContext | null;
  portfolioState?: PortfolioStoredState | null;
}) {
  const fallbackName = args.client?.name?.trim() || args.engagement.name.trim() || args.template.name;
  const base = normalizeAcceleratorDataPack(args.existingDataPack, fallbackName);
  const seeded = mergeAcceleratorDataPack(base, {
    startup: {
      name: base.startup.name || fallbackName,
      companyName: base.startup.companyName ?? args.client?.name ?? null,
      website: base.startup.website ?? args.client?.website ?? null,
      logoUrl: base.startup.logoUrl ?? args.client?.logoUrl ?? null,
      stage: base.startup.stage ?? args.engagement.phase ?? null,
    },
    program: {
      cohort: readString(asRecord(args.fleet?.metadata).cohort),
    },
    fleet: {
      id: args.fleet?.id ?? null,
      slug: args.fleet?.slug ?? null,
      name: args.fleet?.name ?? null,
      cohort: readString(asRecord(args.fleet?.metadata).cohort),
      program: readString(asRecord(args.fleet?.metadata).program),
    },
    branding: {
      tenantName: args.tenantBranding?.tenantName ?? null,
      accentColor: args.tenantBranding?.accentColor ?? null,
      logoUrl: args.tenantBranding?.logoUrl ?? null,
    },
  }, fallbackName);
  const patched = mergeAcceleratorDataPack(seeded, args.patch, fallbackName, {
    ownership: args.ownership,
  });
  const hasPortfolioState = args.portfolioState !== undefined && args.portfolioState !== null;
  const publicPortfolioState = hasPortfolioState
    ? filterPortfolioStoredStateForViewer({
        storedState: args.portfolioState,
        viewer: { scopes: [] },
      })
    : null;
  const conflictMarkers = hasPortfolioState
    ? (publicPortfolioState
      ? buildPortfolioConflictMarkers({
          storedState: publicPortfolioState,
        })
      : [])
    : patched.conflictMarkers ?? [];

  return {
    ...patched,
    documents: {
      deck: patched.documents.deck,
      resources: dedupeResources([
        ...patched.documents.resources,
        ...(args.additionalResources ?? []),
      ]),
    },
    questionnaires: patched.questionnaires,
    contextLedger: hasPortfolioState
      ? (publicPortfolioState
        ? buildAcceleratorContextLedger({
          portfolioState: publicPortfolioState,
          limit: DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
          now: new Date().toISOString(),
        })
        : [])
      : patched.contextLedger,
    ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
  };
}
