import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { buildPortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio";
import { buildLoadedAcceleratorTemplateFromPublishedSnapshot, parseAcceleratorPublishedSnapshot, type AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import {
  buildTenantPortfolioIndex,
  buildTenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";

const {
  getDemoAdminClientMock,
  createClientMock,
  resolveTenantBySlugMock,
  resolveTenantByHostnameMock,
  resolveTenantPrimaryUserIdMock,
  getHostnameFromRequestMock,
  createTenantPortalMock,
  buildPortalUrlMock,
  loadPublishedAcceleratorTemplateRowForTenantMock,
  loadTenantVerticalMock,
  loadAcceleratorPortalContextMock,
  loadFounderPortalEditingSessionMock,
  generateFounderContextualizationProposalMock,
  buildFounderContextualizationProposalMetadataMock,
  loadTenantRolloutEvaluationMock,
  loadTenantPortfolioIndexMock,
  loadPersistedTenantCapabilityProjectionMock,
  requestAnalyticsHealthRefreshMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  resolveTenantByHostnameMock: vi.fn(),
  resolveTenantPrimaryUserIdMock: vi.fn(),
  getHostnameFromRequestMock: vi.fn(),
  createTenantPortalMock: vi.fn(),
  buildPortalUrlMock: vi.fn(),
  loadPublishedAcceleratorTemplateRowForTenantMock: vi.fn(),
  loadTenantVerticalMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  generateFounderContextualizationProposalMock: vi.fn(),
  buildFounderContextualizationProposalMetadataMock: vi.fn((args) => ({
    widgetId: args.widgetId ?? null,
    submissionKind: args.submission.kind,
    visibilityScope: args.submission.metadata?.visibilityScope ?? "publishable_to_portal",
    evidence: null,
  })),
  loadTenantRolloutEvaluationMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  loadPersistedTenantCapabilityProjectionMock: vi.fn(),
  requestAnalyticsHealthRefreshMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  getHostnameFromRequest: getHostnameFromRequestMock,
  resolveTenantBySlug: resolveTenantBySlugMock,
  resolveTenantByHostname: resolveTenantByHostnameMock,
  resolveTenantPrimaryUserId: resolveTenantPrimaryUserIdMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  createTenantPortal: createTenantPortalMock,
  buildPortalUrl: buildPortalUrlMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadPublishedAcceleratorTemplateRowForTenant: loadPublishedAcceleratorTemplateRowForTenantMock,
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/update-packet/service")>(
    "@/lib/accelerator/update-packet/service",
  );

  return {
    ...actual,
    loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
  };
});

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/founder-ai-note", () => ({
  buildFounderContextualizationProposalMetadata: buildFounderContextualizationProposalMetadataMock,
  generateFounderContextualizationProposal: generateFounderContextualizationProposalMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

vi.mock("@/lib/accelerator/background-jobs/tenant-capability-projections", () => ({
  loadPersistedTenantCapabilityProjection: loadPersistedTenantCapabilityProjectionMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>(
    "@/lib/accelerator/tenant-controller",
  );

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

type JourneyJob = {
  id: string;
  jobType: string;
  payload: Record<string, unknown>;
  tenantId: string | null;
  idempotencyKey: string | null;
  scheduledFor: string;
  status: "pending" | "completed";
};

type JourneyEvent = {
  id: string;
  engagementId: string;
  eventType: string;
  payload: Record<string, unknown>;
};

type JourneyState = {
  tenant: {
    id: string;
    slug: string;
    name: string;
    hostname: string;
  };
  reviewerUserId: string;
  founderUser: {
    id: string;
    email: string;
  };
  sourcePortal: {
    id: string;
    slug: string;
    shareToken: string;
    name: string;
  };
  candidatePortal: {
    id: string;
    slug: string;
    name: string;
  };
  sourcePortalState: unknown;
  candidatePortalState: unknown;
  events: JourneyEvent[];
  jobs: JourneyJob[];
  projectedIndex: ReturnType<typeof buildTenantPortfolioIndex> | null;
  capabilityProjection: {
    tenantId: string;
    indexGeneratedAt: string | null;
    generatedAt: string | null;
    recordCount: number;
    matchEdges: ReturnType<typeof buildTenantFounderMatchEdges>;
    insights: [];
    recommendations: [];
    lastReason: string;
  } | null;
  nextEventNumber: number;
  nextJobNumber: number;
  nextSourceNumber: number;
  nextConsentNumber: number;
  nextObservationNumber: number;
};

function cloneSnapshot(snapshot: AcceleratorPublishedSnapshot) {
  return JSON.parse(JSON.stringify(snapshot)) as AcceleratorPublishedSnapshot;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readFilterValue(
  filters: Array<{ op: string; column?: string; value?: unknown }>,
  op: string,
  column: string,
) {
  return filters.find((filter) => filter.op === op && filter.column === column)?.value;
}

function buildIntakePayload(overrides: Record<string, unknown> = {}) {
  return {
    tenantSlug: "bfn-uoft",
    firstName: "Naomi",
    lastName: "Clarke",
    email: "naomi@example.com",
    contactPhoneNumber: "+1 416 555 0188",
    mailingAddress: "123 College St, Toronto, ON",
    cohortAcceptedInto: "BFN Cohort Spring 2026",
    uoftStudentNumberAndAffiliation: "100123456 · Rotman Commerce",
    founderBio: "Former nurse turned founder building accessible care.",
    founderStrengths: "Community building\nCustomer discovery",
    founderGrowthAreas: "Financial modelling\nCold outreach",
    startupName: "Sora Health",
    startupStage: "MVP",
    industryAffiliation: "FemTech\nHealth & Wellness",
    incorporated: "yes",
    startupMailingAddress: "Toronto, Ontario",
    companyVisionMission: "Close health equity gaps with culturally competent care.",
    companyBioElevatorPitch: "A period care subscription platform designed for Black and Brown women.",
    businessModel: "Subscription revenue from curated period care plans.",
    externalFunding: "Pre-revenue and bootstrapped",
    revenueStatus: "Pre-revenue",
    topGoals: "Launch waitlist\nFirst 50 subscribers\nSeed round prep",
    milestones: "Jun 2025\nAug 2025\nOct 2025",
    challenges: "Need stronger customer acquisition loops.",
    supportRanking: ["Marketing/Branding/PR", "Financial Planning/Fundraising", "Pitching/Storytelling"],
    biggestHurdle: "Unsure how to acquire the first 50 paying customers.",
    supportQuestions: "How should we structure early GTM?\nWhich channels are best for initial traction?",
    technicalSupportNeeded: "no",
    mentorExpertiseNeeded: "Consumer subscription\nHealthcare partnerships",
    learningPreference: "Warm introductions and tactical operator sessions.",
    resourceGaps: "Need investor-ready financial model templates.",
    legalCounselStatus: "no",
    legalSupportType: "Incorporation and commercial terms review.",
    expertiseAreas: "Brand storytelling\nCustomer interviews",
    peerAdviceTopics: "Community-led growth\nLanding page design",
    giveHelpStyle: "Happy to jump on a short peer working session.",
    openToSelections: ["Investors"],
    founderQualitiesSought: "Values-aligned investors\nExperienced operators",
    founderQualitiesDetails: "Best with people who know regulated consumer healthcare.",
    workingStyle: "Direct, collaborative, and fast-moving.",
    personalDevelopmentGoals: "Sharper executive communication\nMore confidence in fundraising",
    wellbeingSupport: "Protected deep-work time and realistic pacing.",
    feedbackApproach: "Direct feedback with clear next steps.",
    successfulProgramExperience: "A confident founder profile, pilot demand, and a sharper fundraising story.",
    programExpectations: "Mentor access, warm intros, and practical GTM support.",
    priorAcceleratorPrograms: "no",
    hoursPerWeek: "8-10",
    absences: "None expected.",
    virtualDays: "Tuesdays and Thursdays",
    virtualTimes: "Afternoons",
    virtualAccessibility: "No virtual accessibility needs at the moment.",
    inPersonDays: "Wednesdays",
    inPersonTimes: "Late afternoons",
    inPersonAccessibility: "No in-person accessibility needs at the moment.",
    currentTools: "HubSpot\nNotion\nFigma",
    shirtSize: "M",
    crewneckSize: "L",
    dietaryRestrictions: "Vegetarian",
    ...overrides,
  };
}

function buildSourceSeedSnapshot() {
  const snapshot = cloneSnapshot(buildAcceleratorPublishedSnapshot({
    startupName: "Sora Health",
    founderName: "Naomi Clarke",
    sparse: true,
  }));

  snapshot.acceleratorDataPack.founder.email = "naomi@example.com";
  snapshot.acceleratorDataPack.founder.location = "Toronto, Ontario";
  snapshot.acceleratorDataPack.startup.stage = "MVP";
  snapshot.acceleratorDataPack.startup.industries = ["FemTech"];
  snapshot.acceleratorDataPack.networking.openTo = ["Investors"];
  snapshot.acceleratorDataPack.networking.supportAreas = ["Brand Partnerships"];
  snapshot.acceleratorDataPack.networking.strengths = ["Community Building"];
  snapshot.acceleratorDataPack.networking.growthAreas = ["Fundraising"];

  return snapshot;
}

function buildCandidateSnapshot() {
  const snapshot = cloneSnapshot(buildAcceleratorPublishedSnapshot({
    startupName: "Beacon Energy",
    founderName: "Bianca Reed",
  }));

  snapshot.acceleratorDataPack.founder.email = "bianca@example.com";
  snapshot.acceleratorDataPack.founder.location = "Vancouver, British Columbia";
  snapshot.acceleratorDataPack.startup.stage = "Seed";
  snapshot.acceleratorDataPack.startup.industries = ["Climate Tech"];
  snapshot.acceleratorDataPack.networking.openTo = ["Peer Mentorship"];
  snapshot.acceleratorDataPack.networking.supportAreas = ["Grid Pilots"];
  snapshot.acceleratorDataPack.networking.expertiseOffered = ["Climate Sales"];
  snapshot.acceleratorDataPack.networking.strengths = ["Hardware Partnerships"];
  snapshot.acceleratorDataPack.networking.peerTopics = ["Utility Procurement"];
  snapshot.acceleratorDataPack.program.goals = ["Municipal pilot expansion"];

  return snapshot;
}

function buildJourneyState(): JourneyState {
  return {
    tenant: {
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      hostname: "bfn-uoft.coarray.com",
    },
    reviewerUserId: "reviewer-1",
    founderUser: {
      id: "user-1",
      email: "naomi@example.com",
    },
    sourcePortal: {
      id: "portal-1",
      slug: "sora-health",
      shareToken: "share-123",
      name: "Sora Health",
    },
    candidatePortal: {
      id: "portal-2",
      slug: "beacon-energy",
      name: "Beacon Energy",
    },
    sourcePortalState: buildSourceSeedSnapshot(),
    candidatePortalState: buildCandidateSnapshot(),
    events: [],
    jobs: [],
    projectedIndex: null,
    capabilityProjection: null,
    nextEventNumber: 1,
    nextJobNumber: 1,
    nextSourceNumber: 1,
    nextConsentNumber: 1,
    nextObservationNumber: 1,
  };
}

function buildSourcePortalContext(state: JourneyState, founderClaimed: boolean) {
  const snapshot = parseAcceleratorPublishedSnapshot(state.sourcePortalState);
  if (!snapshot) {
    throw new Error("Failed to parse source portal snapshot in founder journey smoke test.");
  }

  return {
    portal: {
      id: state.sourcePortal.id,
      tenant_id: state.tenant.id,
      name: state.sourcePortal.name,
      phase: "active",
    },
    snapshot,
    template: buildLoadedAcceleratorTemplateFromPublishedSnapshot(snapshot),
    client: null,
    fleet: null,
    claimState: {
      founderClaimed,
      claimantParticipantId: founderClaimed ? "participant-1" : null,
      claimantUserId: founderClaimed ? state.founderUser.id : null,
      claimantEmail: founderClaimed ? state.founderUser.email : null,
    },
  };
}

function enqueueJourneyJob(state: JourneyState, args: {
  jobType: string;
  payload: Record<string, unknown>;
  tenantId?: string | null;
  idempotencyKey?: string | null;
  scheduledFor?: string | null;
}) {
  if (args.idempotencyKey) {
    const duplicate = state.jobs.find((job) => job.idempotencyKey === args.idempotencyKey) ?? null;
    if (duplicate) {
      return {
        jobType: args.jobType,
        jobId: null,
        duplicate: true,
        idempotencyKey: args.idempotencyKey,
      };
    }
  }

  const job = {
    id: `job-${state.nextJobNumber++}`,
    jobType: args.jobType,
    payload: args.payload,
    tenantId: readString(args.tenantId) ?? state.tenant.id,
    idempotencyKey: readString(args.idempotencyKey),
    scheduledFor: args.scheduledFor ?? "2026-04-30T12:00:00.000Z",
    status: "pending" as const,
  };
  state.jobs.push(job);

  return {
    jobType: args.jobType,
    jobId: job.id,
    duplicate: false,
    idempotencyKey: job.idempotencyKey,
  };
}

function recordJourneyEvent(state: JourneyState, args: {
  engagementId: string;
  eventType: string;
  payload: Record<string, unknown>;
}) {
  const event = {
    id: `evt-${state.nextEventNumber++}`,
    engagementId: args.engagementId,
    eventType: args.eventType,
    payload: args.payload,
  };
  state.events.push(event);
  return event.id;
}

function buildJourneyIndex(state: JourneyState) {
  const sourceSnapshot = parseAcceleratorPublishedSnapshot(state.sourcePortalState);
  const candidateSnapshot = parseAcceleratorPublishedSnapshot(state.candidatePortalState);
  if (!sourceSnapshot || !candidateSnapshot) {
    throw new Error("Failed to parse founder journey snapshots into a tenant index.");
  }

  const records = [
    buildTenantPortfolioIndexRecord({
      tenantId: state.tenant.id,
      portalId: state.sourcePortal.id,
      portalSlug: state.sourcePortal.slug,
      portalName: state.sourcePortal.name,
      snapshot: sourceSnapshot,
      founderClaimed: true,
      updatedAt: sourceSnapshot.publishedAt,
      lastActivityAt: sourceSnapshot.publishedAt,
    }),
    buildTenantPortfolioIndexRecord({
      tenantId: state.tenant.id,
      portalId: state.candidatePortal.id,
      portalSlug: state.candidatePortal.slug,
      portalName: state.candidatePortal.name,
      snapshot: candidateSnapshot,
      founderClaimed: false,
      updatedAt: candidateSnapshot.publishedAt,
      lastActivityAt: candidateSnapshot.publishedAt,
    }),
  ];

  return buildTenantPortfolioIndex({
    tenant: {
      id: state.tenant.id,
      slug: state.tenant.slug,
      name: state.tenant.name,
      hostname: state.tenant.hostname,
    },
    records,
    generatedAt: new Date().toISOString(),
    source: "controller_projection",
  });
}

function runTenantRefresh(state: JourneyState, reason: string) {
  const index = buildJourneyIndex(state);
  state.projectedIndex = index;
  state.capabilityProjection = {
    tenantId: state.tenant.id,
    indexGeneratedAt: index.generatedAt,
    generatedAt: index.generatedAt,
    recordCount: index.recordCount,
    matchEdges: buildTenantFounderMatchEdges({
      index,
    }),
    insights: [],
    recommendations: [],
    lastReason: reason,
  };

  state.jobs = state.jobs.map((job) => (
    job.jobType === "accelerator.tenant-index.refresh"
      ? { ...job, status: "completed" as const }
      : job
  ));
}

function buildFounderConnectionSummary(state: JourneyState) {
  const currentMatchCount = state.capabilityProjection?.matchEdges.filter((edge) => (
    edge.sourcePortalId === state.sourcePortal.id
  )).length ?? 0;
  const refreshPending = state.jobs.some((job) => (
    job.jobType === "accelerator.tenant-index.refresh" && job.status === "pending"
  ));

  return {
    audits: [],
    health: {
      overallStatus: "healthy",
      healthyCount: currentMatchCount > 0 ? 1 : 0,
      needsAttentionCount: currentMatchCount === 0 ? 1 : 0,
      pendingAsyncCount: refreshPending ? 1 : 0,
      blockedCount: 0,
      blockers: [],
      nextStep: refreshPending ? "Tenant refresh pending" : null,
    },
    currentMatchCount,
    zeroMatchState: currentMatchCount === 0,
    refreshPending,
    highlightedWidgetId: refreshPending ? "venture_summary" : null,
  };
}

describe("founder journey smoke flow", () => {
  let journey: JourneyState;
  let db: ReturnType<typeof createSupabaseMock> & {
    auth: {
      admin: {
        getUserById: ReturnType<typeof vi.fn>;
      };
    };
  };

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    journey = buildJourneyState();

    db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-portfolio" }, error: null };
      }

      if (state.table === "engagements" && state.action === "update") {
        const tenantId = readFilterValue(state.filters, "eq", "tenant_id");
        const engagementId = readFilterValue(state.filters, "eq", "id");
        if (tenantId === journey.tenant.id && engagementId === journey.sourcePortal.id) {
          const values = (state.values ?? {}) as Record<string, unknown>;
          journey.sourcePortal.name = readString(values.name) ?? journey.sourcePortal.name;
          journey.sourcePortalState = values.portal_state ?? journey.sourcePortalState;
        }

        return { data: state.values, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "insert") {
        return { data: { id: `source-${journey.nextSourceNumber++}` }, error: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: `consent-${journey.nextConsentNumber++}` }, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: `observation-${journey.nextObservationNumber++}` }, error: null };
      }

      if (state.table === "background_jobs" && state.action === "insert") {
        const values = (state.values ?? {}) as Record<string, unknown>;
        const idempotencyKey = readString(values.idempotency_key);
        if (idempotencyKey && journey.jobs.some((job) => job.idempotencyKey === idempotencyKey)) {
          return {
            data: null,
            error: {
              code: "23505",
              message: "duplicate key value violates unique constraint",
            },
          };
        }

        const inserted = enqueueJourneyJob(journey, {
          jobType: readString(values.job_type) ?? "unknown",
          payload: (values.payload ?? {}) as Record<string, unknown>,
          tenantId: readString(values.tenant_id),
          idempotencyKey,
          scheduledFor: readString(values.scheduled_for),
        });

        return {
          data: {
            id: inserted.jobId,
            scheduled_for: readString(values.scheduled_for) ?? "2026-04-30T12:00:00.000Z",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    }, (rpcState) => {
      const args = (rpcState.args ?? {}) as Record<string, unknown>;

      if (rpcState.fn === "insert_engagement_event") {
        return {
          data: recordJourneyEvent(journey, {
            engagementId: readString(args.p_engagement_id) ?? journey.sourcePortal.id,
            eventType: readString(args.p_event_type) ?? "unknown",
            payload: ((args.p_payload ?? {}) as Record<string, unknown>),
          }),
          error: null,
        };
      }

      if (rpcState.fn === "accelerator_apply_portal_mutation") {
        journey.sourcePortal.name = readString(args.p_portal_name) ?? journey.sourcePortal.name;
        journey.sourcePortalState = args.p_portal_state ?? journey.sourcePortalState;

        const eventIds = Array.isArray(args.p_events)
          ? args.p_events.map((entry) => {
              const record = (entry ?? {}) as Record<string, unknown>;
              return recordJourneyEvent(journey, {
                engagementId: journey.sourcePortal.id,
                eventType: readString(record.eventType) ?? "unknown",
                payload: ((record.payload ?? {}) as Record<string, unknown>),
              });
            })
          : [];

        const jobs = Array.isArray(args.p_background_jobs)
          ? args.p_background_jobs.map((entry) => {
              const record = (entry ?? {}) as Record<string, unknown>;
              return enqueueJourneyJob(journey, {
                jobType: readString(record.jobType) ?? "unknown",
                payload: ((record.payload ?? {}) as Record<string, unknown>),
                tenantId: readString(record.tenantId),
                idempotencyKey: readString(record.idempotencyKey),
                scheduledFor: readString(record.scheduledFor),
              });
            })
          : [];

        return {
          data: {
            eventIds,
            jobs,
          },
          error: null,
        };
      }

      return { data: null, error: null };
    }), {
      auth: {
        admin: {
          getUserById: vi.fn().mockResolvedValue({
            data: {
              user: {
                email: "reviewer@example.com",
              },
            },
            error: null,
          }),
        },
      },
    });

    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: journey.founderUser,
          },
          error: null,
        }),
      },
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: journey.tenant.id,
      slug: journey.tenant.slug,
      name: journey.tenant.name,
      ownerUserId: journey.reviewerUserId,
      status: "active",
      hostname: journey.tenant.hostname,
      domainKind: "subdomain",
      isPrimary: true,
    });
    resolveTenantByHostnameMock.mockResolvedValue(null);
    resolveTenantPrimaryUserIdMock.mockResolvedValue(journey.reviewerUserId);
    getHostnameFromRequestMock.mockReturnValue("localhost");
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadPublishedAcceleratorTemplateRowForTenantMock.mockResolvedValue({
      id: "template-1",
      active_published_version_id: "template-version-1",
    });
    createTenantPortalMock.mockResolvedValue({
      id: journey.sourcePortal.id,
      slug: journey.sourcePortal.slug,
      share_token: journey.sourcePortal.shareToken,
    });
    buildPortalUrlMock.mockImplementation((_hostname: string, slug: string, shareToken: string | null) => (
      `http://localhost/${slug}${shareToken ? `?token=${shareToken}` : ""}`
    ));
    loadAcceleratorPortalContextMock.mockImplementation(async () => (
      buildSourcePortalContext(journey, false)
    ));
    loadFounderPortalEditingSessionMock.mockImplementation(async ({ slug }: { slug: string }) => {
      if (slug !== journey.sourcePortal.slug) {
        return {
          ok: false,
          status: 404,
          error: "Portal not found",
        };
      }

      const context = buildSourcePortalContext(journey, true);
      const profile = buildFounderProfileDraft(context.snapshot.acceleratorDataPack);

      return {
        ok: true,
        session: {
          canEdit: true,
          reason: null,
          founderClaimed: true,
          savedToAccount: true,
          emailMatchesFounder: true,
          founderEmail: journey.founderUser.email,
          currentUserEmail: journey.founderUser.email,
          profile,
          activeProposal: null,
          activeContextSubmission: null,
          connection: buildFounderConnectionSummary(journey),
          rollout: {
            tenantRolloutState: "enabled",
            featureFlags: {
              founder_context_agent: true,
              founder_ai_search: true,
              founder_intro_recommendations: true,
              mentor_matching: false,
              operator_recommendation_panel: true,
              proposal_review_v2: true,
              network_health_dashboard: true,
            },
            experimentAssignments: {},
            assignments: [],
          },
          context,
        },
      };
    });
    generateFounderContextualizationProposalMock.mockImplementation(async (args) => {
      const proposal = buildPortfolioEnrichmentProposal({
        portalId: args.submission.portalId,
        submission: args.submission,
        currentDraft: args.draft,
        updates: {
          startupIndustries: "Climate Tech",
        },
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          widgetId: args.widgetId ?? null,
          submissionKind: args.submission.kind,
        },
      });

      return {
        completion: {
          provider: "openai",
          model: "gpt-4o-mini",
        },
        proposal,
        updates: {
          startupIndustries: "Climate Tech",
        },
      };
    });
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: journey.tenant.id,
      rolloutState: "enabled",
      features: {
        founder_context_agent: {
          key: "founder_context_agent",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
        founder_ai_search: {
          key: "founder_ai_search",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
        founder_intro_recommendations: {
          key: "founder_intro_recommendations",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
        mentor_matching: {
          key: "mentor_matching",
          enabled: false,
          rolloutState: "enabled",
          source: "default",
          reason: "Disabled for founder journey smoke coverage.",
        },
        operator_recommendation_panel: {
          key: "operator_recommendation_panel",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
        proposal_review_v2: {
          key: "proposal_review_v2",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
        network_health_dashboard: {
          key: "network_health_dashboard",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled for founder journey smoke coverage.",
        },
      },
      experimentControls: [],
      updatedAt: null,
    });
    loadTenantPortfolioIndexMock.mockImplementation(async () => journey.projectedIndex);
    loadPersistedTenantCapabilityProjectionMock.mockImplementation(async () => journey.capabilityProjection);
    requestAnalyticsHealthRefreshMock.mockResolvedValue(null);
  });

  it("walks intake to visible tenant-refresh-backed founder matching as one journey", async () => {
    const { POST: intakePost } = await import("@/app/api/intake/founder/route");
    const intakeResponse = await intakePost(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
      body: JSON.stringify(buildIntakePayload()),
    }));
    const intakeJson = await intakeResponse.json();

    expect(intakeResponse.status).toBe(201);
    expect(intakeJson.portalReady).toMatchObject({
      status: "delivered_in_app",
      ctaLabel: "Open networking portal",
      ctaUrl: "http://localhost/sora-health?token=share-123",
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeTruthy();
    expect(journey.jobs.some((job) => (
      job.jobType === "accelerator.tenant-index.refresh"
      && (job.payload.reason === "accelerator_founder_intake_received")
    ))).toBe(true);

    runTenantRefresh(journey, "accelerator_founder_intake_received");

    const { GET: founderNetworkGet } = await import("@/app/api/t/portal/[slug]/founder-network/route");
    const beforeMatchResponse = await founderNetworkGet(
      new NextRequest("http://localhost/api/t/portal/sora-health/founder-network?token=share-123"),
      { params: Promise.resolve({ slug: journey.sourcePortal.slug }) },
    );
    const beforeMatchJson = await beforeMatchResponse.json();

    expect(beforeMatchResponse.status).toBe(200);
    expect(beforeMatchJson.matches).toEqual([]);
    expect(beforeMatchJson.connection).toMatchObject({
      currentMatchCount: 0,
      zeroMatchState: true,
      refreshPending: false,
    });

    const { POST: aiNotePost } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const aiNoteResponse = await aiNotePost(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: journey.sourcePortal.shareToken,
        widgetId: "venture_summary",
        note: "We are sharpening the startup positioning around climate resilience buyers.",
      }),
    }), { params: Promise.resolve({ slug: journey.sourcePortal.slug }) });
    const aiNoteJson = await aiNoteResponse.json();

    expect(aiNoteResponse.status).toBe(200);
    expect(aiNoteJson.proposal).toMatchObject({
      status: "proposed",
    });
    expect(aiNoteJson.proposal.changes).toEqual(expect.arrayContaining([
      expect.objectContaining({
        draftKey: "startupIndustries",
        proposedValue: "Climate Tech",
      }),
    ]));

    const { POST: proposalReviewPost } = await import("@/app/api/t/portal/[slug]/founder-profile/proposals/route");
    const proposalReviewResponse = await proposalReviewPost(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/proposals", {
      method: "POST",
      body: JSON.stringify({
        token: journey.sourcePortal.shareToken,
        proposalId: aiNoteJson.proposal.id,
        action: "confirm",
      }),
    }), { params: Promise.resolve({ slug: journey.sourcePortal.slug }) });
    const proposalReviewJson = await proposalReviewResponse.json();

    expect(proposalReviewResponse.status).toBe(200);
    expect(proposalReviewJson.proposal).toMatchObject({
      id: aiNoteJson.proposal.id,
      status: "confirmed",
    });
    expect(proposalReviewJson.profile.startupIndustries).toBe("Climate Tech");

    const pendingRefreshJob = journey.jobs.find((job) => (
      job.jobType === "accelerator.tenant-index.refresh"
      && job.status === "pending"
      && (job.payload.reason === "founder_ai_enrichment_confirmed")
    ));
    expect(pendingRefreshJob).toBeTruthy();

    const staleMatchResponse = await founderNetworkGet(
      new NextRequest("http://localhost/api/t/portal/sora-health/founder-network?token=share-123"),
      { params: Promise.resolve({ slug: journey.sourcePortal.slug }) },
    );
    const staleMatchJson = await staleMatchResponse.json();

    expect(staleMatchResponse.status).toBe(200);
    expect(staleMatchJson.matches).toEqual([]);
    expect(staleMatchJson.connection).toMatchObject({
      currentMatchCount: 0,
      zeroMatchState: true,
      refreshPending: true,
    });

    runTenantRefresh(journey, "founder_ai_enrichment_confirmed");

    const refreshedMatchResponse = await founderNetworkGet(
      new NextRequest("http://localhost/api/t/portal/sora-health/founder-network?token=share-123"),
      { params: Promise.resolve({ slug: journey.sourcePortal.slug }) },
    );
    const refreshedMatchJson = await refreshedMatchResponse.json();

    expect(refreshedMatchResponse.status).toBe(200);
    expect(refreshedMatchJson.matches).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: journey.candidatePortal.id,
        startupName: journey.candidatePortal.name,
        founderName: "Bianca Reed",
        reasons: expect.arrayContaining([
          "Shared industry fit: Climate Tech",
        ]),
      }),
    ]));
    expect(refreshedMatchJson.connection).toMatchObject({
      currentMatchCount: 1,
      zeroMatchState: false,
      refreshPending: false,
    });
  });
});
