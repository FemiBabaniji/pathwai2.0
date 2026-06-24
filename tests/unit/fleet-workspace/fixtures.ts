import type { FleetOverrideAuditEvent, FleetSurfacePolicyValue } from "@/lib/hospitality/fleet-storage/types";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { buildLoadedHospitalityTemplate } from "@/lib/hospitality/repositories/template-repository";
import type { FleetConfigureLifecycleSeed } from "@/lib/hospitality/fleet-workspace/page-data";
import type { Audience } from "@/lib/hospitality/scope/audience";
import { getFleetStageMeta } from "@/lib/hospitality/fleet-workspace/selectors";
import type { FleetWorkspaceSeed } from "@/lib/hospitality/fleet-workspace/types";

type SeedOverrides = Partial<FleetWorkspaceSeed> & {
  audience?: Audience;
};

function buildOwnerPortalStateFixture(args: {
  roomName: string;
  currentPhase: string;
  ownerName: string;
  propertyAddress: string;
  targetYield: string;
}) {
  const template = buildLoadedHospitalityTemplate({
    templateSlug: "owner",
    templateRef: "hospitality-owner-v1",
  });

  if (!template) return null;

  return buildHospitalityPortalState({
    template,
    roomName: args.roomName,
    currentPhase: args.currentPhase,
    ownerName: "Santiago Serrano",
    seedData: {
      owner_name: args.ownerName,
      client_name: args.ownerName,
      owner_email: `${args.ownerName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`,
      property_address: args.propertyAddress,
      unit_size: "2 bed / 2 bath",
      furnishings: "Fully furnished",
      target_yield: args.targetYield,
    },
    publishedBy: {
      id: "user-1",
      email: "santiago@example.com",
      name: "Santiago Serrano",
    },
  });
}

function buildFleetPortalTemplate(audience: Audience) {
  if (audience === "owners") {
    return buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "hospitality-owner-v1",
    });
  }

  if (audience === "corporate") {
    return buildLoadedHospitalityTemplate({
      templateSlug: "corporate",
      templateRef: "hospitality-corporate-v1",
    });
  }

  return null;
}

export function buildFleetWorkspaceSeed(overrides: SeedOverrides = {}): FleetWorkspaceSeed {
  const audience = overrides.audience ?? "owners";
  const ownerInquiryPortalState = audience === "owners"
    ? buildOwnerPortalStateFixture({
        roomName: "Owner Alpha owner room",
        currentPhase: "discovery",
        ownerName: "Halberg Family",
        propertyAddress: "1 Smoke Test Way, Toronto",
        targetYield: "$7,500/mo",
      })
    : null;
  const ownerRevenuePortalState = audience === "owners"
    ? buildOwnerPortalStateFixture({
        roomName: "Owner Beta owner room",
        currentPhase: "proposal",
        ownerName: "Mercer Holdings",
        propertyAddress: "21 King St W, Toronto",
        targetYield: "$8,500/mo",
      })
    : null;

  return {
    audience,
    tenantRole: overrides.tenantRole ?? "admin",
    viewerId: overrides.viewerId ?? "user-1",
    policy: overrides.policy ?? buildFleetSurfacePolicy({
      responseSlaHours: 12,
      defaultOwnerLabel: "Unassigned",
      autoAdvanceOnGateMet: true,
      idleThresholdDays: 21,
    }),
    portalTemplate: overrides.portalTemplate ?? buildFleetPortalTemplate(audience),
    fleet: overrides.fleet ?? {
      id: `fleet-${audience}`,
      slug: audience,
      name: `${audience} fleet`,
      description: null,
      updatedAt: "2026-04-20T00:00:00.000Z",
      status: "active",
    },
    lifecycle: overrides.lifecycle ?? {
      hasPublishedDefinition: true,
      stages: getFleetStageMeta(audience),
      publishedAt: "2026-04-20T00:00:00.000Z",
    },
    engagements: overrides.engagements ?? [
      {
        id: "eng-owner-1",
        slug: "owner-alpha",
        name: "Owner Alpha",
        fleetSlug: "owners",
        clientId: "client-1",
        clientName: "Halberg Family",
        updatedAt: "2026-04-25T12:00:00.000Z",
        ownerId: "owner-1",
        portalState: ownerInquiryPortalState,
      },
      {
        id: "eng-owner-2",
        slug: "owner-beta",
        name: "Owner Beta",
        fleetSlug: "owners",
        clientId: "client-2",
        clientName: "Mercer Holdings",
        updatedAt: "2026-04-10T12:00:00.000Z",
        ownerId: "owner-1",
        portalState: ownerRevenuePortalState,
      },
      {
        id: "eng-corp-1",
        slug: "corp-gamma",
        name: "Corporate Gamma",
        fleetSlug: "corporate",
        clientId: "client-3",
        clientName: "Orbit Travel",
        updatedAt: "2026-04-22T12:00:00.000Z",
        ownerId: "owner-2",
        portalState: null,
      },
    ],
    records: overrides.records ?? [
      {
        id: "record-owner-1",
        engagementId: "eng-owner-1",
        stage: audience === "cleaners" ? "assigned" : audience === "corporate" ? "intro" : audience === "investors" ? "intro" : "inquiry",
        qualificationStatus: "qualified",
        readinessStatus: "launch_ready",
        blockedReason: null,
        assignedOperatorId: "user-1",
        signatureState: "not_sent",
        updatedAt: "2026-04-25T12:00:00.000Z",
      },
      {
        id: "record-owner-2",
        engagementId: "eng-owner-2",
        stage: audience === "cleaners" ? "completed" : audience === "corporate" ? "commercial_fit" : audience === "investors" ? "diligence" : "revenue_fit",
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: audience === "cleaners" ? "Completion sign-off missing" : "Waiting on management agreement",
        assignedOperatorId: "user-2",
        signatureState: "viewed",
        updatedAt: "2026-04-08T12:00:00.000Z",
      },
      {
        id: "record-corp-1",
        engagementId: "eng-corp-1",
        stage: "intro",
        qualificationStatus: "in_review",
        readinessStatus: "setup_heavy",
        blockedReason: null,
        assignedOperatorId: "user-3",
        signatureState: "not_sent",
        updatedAt: "2026-04-22T12:00:00.000Z",
      },
    ],
    assessments: overrides.assessments ?? [
      { id: "a-1", lifecycleRecordId: "record-owner-1", domain: "legal_viability", decision: "ok", status: "applied", supersededAt: null, decidedAt: "2026-04-24T10:00:00.000Z", rationale: null },
      { id: "a-2", lifecycleRecordId: "record-owner-1", domain: "commercial_signal", decision: "ok", status: "applied", supersededAt: null, decidedAt: "2026-04-24T10:10:00.000Z", rationale: null },
      { id: "a-3", lifecycleRecordId: "record-owner-1", domain: "fit_signal", decision: "ok", status: "applied", supersededAt: null, decidedAt: "2026-04-24T10:20:00.000Z", rationale: null },
      { id: "a-4", lifecycleRecordId: "record-owner-1", domain: "readiness_status", decision: "fast_track", status: "applied", supersededAt: null, decidedAt: "2026-04-24T10:30:00.000Z", rationale: null },
      { id: "a-5", lifecycleRecordId: "record-owner-2", domain: "legal_viability", decision: "ok", status: "applied", supersededAt: null, decidedAt: "2026-04-01T10:00:00.000Z", rationale: null },
      { id: "a-6", lifecycleRecordId: "record-owner-2", domain: "fit_signal", decision: "needs_review", status: "applied", supersededAt: null, decidedAt: "2026-04-01T10:20:00.000Z", rationale: "Needs more evidence" },
      { id: "a-7", lifecycleRecordId: "record-owner-2", domain: "commercial_signal", decision: "ok", status: "applied", supersededAt: null, decidedAt: "2026-04-01T10:30:00.000Z", rationale: null },
      { id: "a-8", lifecycleRecordId: "record-owner-2", domain: "readiness_status", decision: "ready_with_inputs", status: "applied", supersededAt: null, decidedAt: "2026-04-01T10:40:00.000Z", rationale: "Owner follow-up needed" },
    ],
    events: overrides.events ?? [
      { id: "e-1", lifecycleRecordId: "record-owner-1", eventCode: "stage_entered", transitionToStage: audience === "cleaners" ? "assigned" : audience === "corporate" ? "intro" : audience === "investors" ? "intro" : "inquiry", createdAt: "2026-04-25T09:00:00.000Z" },
      { id: "e-2", lifecycleRecordId: "record-owner-2", eventCode: "stage_entered", transitionToStage: audience === "cleaners" ? "completed" : audience === "corporate" ? "commercial_fit" : audience === "investors" ? "diligence" : "revenue_fit", createdAt: "2026-04-01T09:00:00.000Z" },
      { id: "e-3", lifecycleRecordId: "record-corp-1", eventCode: "stage_entered", transitionToStage: "intro", createdAt: "2026-04-22T09:00:00.000Z" },
    ],
  };
}

export function buildFleetSurfacePolicy(
  overrides: Partial<FleetSurfacePolicyValue> = {},
): FleetSurfacePolicyValue {
  return {
    ...overrides,
  };
}

export function buildFleetAuditEvent(
  overrides: Partial<FleetOverrideAuditEvent> = {},
): FleetOverrideAuditEvent {
  return {
    id: overrides.id ?? "audit-1",
    sessionId: overrides.sessionId ?? "session-1",
    tenantId: overrides.tenantId ?? "tenant-1",
    fleetId: overrides.fleetId ?? "fleet-owners",
    eventCode: overrides.eventCode ?? "fleet_config_change",
    diffs: overrides.diffs ?? [],
    actorId: overrides.actorId ?? "user-1",
    rationale: overrides.rationale ?? "Updated owners lifecycle policy",
    createdAt: overrides.createdAt ?? "2026-04-26T12:00:00.000Z",
  };
}

export function buildFleetConfigureLifecycleSeed(
  overrides: Partial<FleetConfigureLifecycleSeed> = {},
): FleetConfigureLifecycleSeed {
  const workspace = overrides.workspace ?? buildFleetWorkspaceSeed();
  return {
    workspace,
    initialPolicy: overrides.initialPolicy ?? buildFleetSurfacePolicy(),
    audit: overrides.audit ?? [],
    previewHref: overrides.previewHref ?? `/dashboard/portal-preview/${workspace.engagements[0]?.id ?? "eng-owner-1"}`,
    fetchedAt: overrides.fetchedAt ?? "2026-04-26T12:00:00.000Z",
  };
}
