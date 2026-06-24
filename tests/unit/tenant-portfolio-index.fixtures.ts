import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import { buildImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/published-snapshot";
import { createSupabaseMock } from "../helpers/supabase";

export type TenantIndexFixtureTenantRow = {
  id: string;
  slug: string;
  name: string;
  status: string;
  metadata: {
    vertical: string;
  };
};

export type TenantIndexFixtureDomainRow = {
  tenant_id: string;
  hostname: string;
  is_primary: boolean;
};

export type TenantIndexFixtureEngagementRow = {
  id: string;
  tenant_id: string;
  slug: string;
  name: string;
  phase: string;
  updated_at: string | null;
  published_runtime_family?: "accelerator" | "immigration" | null;
  published_runtime_json?: unknown;
  published_runtime_updated_at?: string | null;
  portal_state: unknown;
};

export type TenantIndexProjectionRow = {
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  tenant_hostname?: string | null;
  source?: "published_snapshot" | "controller_projection";
  record_count?: number;
  projection_json: unknown;
  projection_json_light?: unknown;
  generated_at?: string | null;
  refreshed_at?: string | null;
};

export type TenantCapabilityProjectionRow = {
  tenant_id: string;
  index_generated_at?: string | null;
  generated_at?: string | null;
  record_count?: number;
  match_edge_count?: number;
  insight_count?: number;
  recommendation_count?: number;
  match_edges_json: unknown;
  insights_json: unknown;
  recommendations_json: unknown;
  last_reason?: string | null;
};

function cloneDataPack(dataPack: AcceleratorDataPack): AcceleratorDataPack {
  return JSON.parse(JSON.stringify(dataPack)) as AcceleratorDataPack;
}

export function buildAcceleratorPublishedSnapshot(args?: {
  startupName?: string;
  founderName?: string | null;
  founderRole?: string | null;
  publishedAt?: string;
  sparse?: boolean;
  addScheduleLink?: boolean;
}) : AcceleratorPublishedSnapshot {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = cloneDataPack(buildBfnSamplePortalDataPack());

  if (args?.startupName) {
    dataPack.startup.name = args.startupName;
    dataPack.startup.companyName = `${args.startupName} Inc.`;
  }

  if (args?.founderName !== undefined) {
    dataPack.founder.name = args.founderName;
  }

  if (args?.founderRole !== undefined) {
    dataPack.founder.role = args.founderRole;
  }

  if (args?.sparse) {
    dataPack.founder.bio = null;
    dataPack.pitch.summary = null;
    dataPack.startup.oneLiner = null;
    dataPack.startup.overview = null;
    dataPack.startup.industries = [];
    dataPack.networking.openTo = [];
    dataPack.networking.supportAreas = [];
    dataPack.networking.supportQuestions = [];
    dataPack.networking.mentorExpertise = [];
    dataPack.networking.expertiseOffered = [];
    dataPack.networking.peerTopics = [];
    dataPack.networking.strengths = [];
    dataPack.networking.growthAreas = [];
    dataPack.networking.qualitiesSought = [];
    dataPack.networking.currentTools = [];
    dataPack.program.goals = [];
  }

  if (args?.addScheduleLink) {
    dataPack.documents.resources.push({
      label: "Schedule a call",
      description: "Calendly booking link",
      href: "https://calendly.com/example/founder-intro",
      kind: "link",
    });
  }

  const presentation = buildBfnSamplePortalPresentation(template, dataPack);

  return {
    runtimeFamily: "accelerator",
    publishedAt: args?.publishedAt ?? "2026-04-30T12:00:00.000Z",
    vertical: "accelerator",
    template: {
      id: template.templateId,
      versionId: template.versionId,
      slug: template.slug,
      ref: template.ref,
      name: template.name,
      summary: template.summary,
      version: template.version,
      draft: template.draft,
    },
    acceleratorDataPack: dataPack,
    portalDataPack: dataPack,
    acceleratorPresentation: presentation,
    portfolioState: null,
    portalLedger: null,
  };
}

export function buildImmigrationWorkspacePublishedSnapshot(args?: {
  portalName?: string;
  clientName?: string;
  ownerName?: string;
  currentStage?: string;
  publishedAt?: string;
}): ImmigrationWorkspacePublicSnapshot {
  const template = buildBfnSamplePortalTemplate();
  const descriptor = buildImmigrationWorkspacePublishedDescriptor({
    publishedAt: args?.publishedAt ?? "2026-05-04T09:00:00.000Z",
    claimEmail: "priya.singh@example.com",
    portalName: args?.portalName ?? "Priya Singh Immigration Workspace",
    clientName: args?.clientName ?? "Priya Singh",
    ownerName: args?.ownerName ?? "Immigration Workspace Demo Team",
    template: {
      tenantId: "tenant-1",
      templateId: template.templateId,
      versionId: template.versionId,
      slug: template.slug,
      ref: template.ref,
      name: "Immigration Workspace",
      summary: "Matter-native immigration workspace",
      version: template.version,
      draft: template.draft,
      productConfig: null,
    },
  });

  return {
    ...descriptor,
    workspace: {
      matter: {
        id: "matter-1",
        displayName: args?.portalName ?? "Priya Singh Immigration Workspace",
        clientName: args?.clientName ?? "Priya Singh",
        matterType: "Express Entry",
        pathway: "Express Entry",
        stream: "Canadian Experience Class",
        fileNumber: "EE-12345",
        jurisdiction: "Canada",
        currentMacroStage: "assessment",
        currentStage: (args?.currentStage ?? "eligibility_assessment") as "eligibility_assessment",
        riskStatus: "watch",
        verificationStatus: "in_review",
        deadlineAt: "2026-06-30T00:00:00.000Z",
        summary: "Collecting the remaining evidence and clarifications needed before profile completion.",
      },
      currentFamilyMemberId: "person-1",
      people: [
        {
          id: "person-1",
          roleKey: "principal_applicant",
          displayName: args?.clientName ?? "Priya Singh",
          relationshipLabel: "Primary applicant",
          email: "priya.singh@example.com",
          citizenship: "India",
          residenceCountry: "Canada",
          accompanying: true,
          checklistProgress: {
            uploadedCount: 2,
            requiredCount: 4,
            openRequestCount: 2,
          },
        },
      ],
      requests: [
        {
          id: "request-1",
          personId: "person-1",
          stageKey: "eligibility_assessment",
          kind: "document_upload",
          title: "Upload police certificate",
          description: "We still need the India-issued police certificate for the principal applicant.",
          priority: "high",
          blocking: true,
          status: "requested",
          dueAt: "2026-05-15T00:00:00.000Z",
          questionnaireTemplate: null,
          documentClass: "police_certificate",
        },
      ],
      documents: [],
      appointments: [
        {
          id: "appointment-1",
          title: "Book a consultant call",
          appointmentType: "consultation",
          status: "open",
          scheduledAt: null,
          locationLabel: null,
          bookingUrl: "https://cal.com/immigration-demo/case-review",
        },
      ],
      reviewTasks: [],
      activity: [],
      cards: [],
      drillTargets: {},
      stageCatalog: [
        {
          key: "eligibility_assessment",
          macroStageKey: "assessment",
          label: "Eligibility assessment",
          status: "active",
          sortOrder: 1,
          targetDate: "2026-05-15T00:00:00.000Z",
        },
      ],
      stageSummary: {
        completedCount: 0,
        totalCount: 4,
        activeLabel: "Eligibility assessment",
      },
    },
  };
}

export function buildTenantIndexFixture(args?: {
  vertical?: string;
  tenantStatus?: string;
  engagements?: TenantIndexFixtureEngagementRow[];
  projection?: TenantIndexProjectionRow | null;
  capabilityProjection?: TenantCapabilityProjectionRow | null;
  projectionSelectError?: { message: string } | null;
}) {
  const tenant: TenantIndexFixtureTenantRow = {
    id: "tenant-1",
    slug: "bfn-uoft",
    name: "BFN Incubator UofT",
    status: args?.tenantStatus ?? "active",
    metadata: {
      vertical: args?.vertical ?? "accelerator",
    },
  };

  const domain: TenantIndexFixtureDomainRow = {
    tenant_id: tenant.id,
    hostname: "bfn-uoft.coarray.com",
    is_primary: true,
  };

  return {
    tenant,
    domain,
    engagements: args?.engagements ?? [],
    projection: args?.projection ?? null,
    capabilityProjection: args?.capabilityProjection ?? null,
    projectionSelectError: args?.projectionSelectError ?? null,
  };
}

export function buildEngagementRow(args: {
  id: string;
  slug: string;
  name: string;
  updatedAt: string | null;
  portalState: unknown;
  publishedRuntimeFamily?: "accelerator" | "immigration" | null;
  publishedRuntimeJson?: unknown;
  publishedRuntimeUpdatedAt?: string | null;
  tenantId?: string;
  phase?: string;
}) : TenantIndexFixtureEngagementRow {
  return {
    id: args.id,
    tenant_id: args.tenantId ?? "tenant-1",
    slug: args.slug,
    name: args.name,
    phase: args.phase ?? "active",
    updated_at: args.updatedAt,
    published_runtime_family: args.publishedRuntimeFamily ?? null,
    published_runtime_json: args.publishedRuntimeJson,
    published_runtime_updated_at: args.publishedRuntimeUpdatedAt ?? args.updatedAt,
    portal_state: args.portalState,
  };
}

function readFilterValue(
  filters: Array<{ op: string; column?: string; value?: unknown }>,
  op: string,
  column: string,
) {
  return filters.find((filter) => filter.op === op && filter.column === column)?.value;
}

export function createTenantIndexDb(fixture: ReturnType<typeof buildTenantIndexFixture>) {
  return createSupabaseMock((state) => {
    if (state.table === "tenants" && state.action === "select") {
      const slugFilter = readFilterValue(state.filters, "eq", "slug");
      const idFilter = readFilterValue(state.filters, "eq", "id");
      if (slugFilter === undefined && idFilter === undefined) {
        return { data: [fixture.tenant], error: null };
      }

      const matches = slugFilter === fixture.tenant.slug || idFilter === fixture.tenant.id;
      return { data: matches ? fixture.tenant : null, error: null };
    }

    if (state.table === "tenant_domains" && state.action === "select") {
      const tenantId = readFilterValue(state.filters, "eq", "tenant_id");
      const isPrimary = readFilterValue(state.filters, "eq", "is_primary");
      const matches = tenantId === fixture.tenant.id && isPrimary === true;
      return { data: matches ? fixture.domain : null, error: null };
    }

    if (state.table === "accelerator_tenant_index_projections") {
      if (state.action === "select") {
        if (fixture.projectionSelectError) {
          return { data: null, error: fixture.projectionSelectError };
        }

        const tenantId = readFilterValue(state.filters, "eq", "tenant_id");
        const matches = tenantId === fixture.tenant.id;
        return { data: matches ? fixture.projection : null, error: null };
      }

      if (state.action === "upsert") {
        return { data: state.values, error: null };
      }
    }

    if (state.table === "accelerator_tenant_capability_projections") {
      if (state.action === "select") {
        const tenantId = readFilterValue(state.filters, "eq", "tenant_id");
        const matches = tenantId === fixture.tenant.id;
        return { data: matches ? fixture.capabilityProjection : null, error: null };
      }

      if (state.action === "upsert") {
        return { data: state.values, error: null };
      }
    }

    if (state.table === "engagements" && state.action === "select") {
      const tenantId = readFilterValue(state.filters, "eq", "tenant_id");
      const archivedPhase = readFilterValue(state.filters, "neq", "phase");

      const rows = fixture.engagements
        .filter((row) => row.tenant_id === tenantId)
        .filter((row) => row.phase !== archivedPhase)
        .sort((left, right) => {
          const leftTime = left.updated_at ? Date.parse(left.updated_at) : 0;
          const rightTime = right.updated_at ? Date.parse(right.updated_at) : 0;
          return rightTime - leftTime;
        });

      return { data: rows, error: null };
    }

    return { data: null, error: null };
  });
}
