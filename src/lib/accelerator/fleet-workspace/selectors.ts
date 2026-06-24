import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import type {
  AcceleratorFleetWorkspaceActivity,
  AcceleratorFleetWorkspaceData,
  AcceleratorFleetWorkspaceFleet,
  AcceleratorFleetWorkspacePortal,
  AcceleratorFounderActivityEventType,
} from "./types";

type FleetRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  status?: string | null;
  metadata?: unknown;
  sort_order?: number | null;
};

type EngagementRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  fleet_id?: string | null;
  portal_template_version_id?: string | null;
  updated_at?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
  client_name?: string | null;
};

type EngagementEventRow = {
  engagement_id: string;
  event_type?: string | null;
  payload?: unknown;
  created_at?: string | null;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function classifyReadiness(score: number | null) {
  if (score === null) return "Needs inputs";
  if (score >= 85) return "Investor-ready";
  if (score >= 55) return "Developing";
  return "Needs inputs";
}

function defaultFounderActivitySummary(eventType: AcceleratorFounderActivityEventType | string) {
  switch (eventType) {
    case "accelerator_founder_intake_received":
      return "Founder intake submitted.";
    case "portal_saved":
      return "Portal saved to founder account.";
    case "founder_portal_updated":
      return "Founder profile edited.";
    case "founder_context_submitted":
      return "Founder submitted new context for review.";
    case "founder_ai_enrichment_proposed":
      return "AI proposal prepared for founder review.";
    case "founder_ai_note_ingested":
      return "AI note applied to founder profile.";
    default:
      return eventType
        .split("_")
        .filter(Boolean)
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(" ");
  }
}

function summarizeFounderActivity(event: EngagementEventRow) {
  const payload = asRecord(event.payload);
  return (
    readString(payload.summary)
    ?? readString(payload.reason)
    ?? readString(payload.message)
    ?? defaultFounderActivitySummary(event.event_type ?? "activity_recorded")
  );
}

function buildFounderActivityMap(events: EngagementEventRow[]) {
  const activityByEngagementId = new Map<string, AcceleratorFleetWorkspaceActivity[]>();

  const sortedEvents = [...events].sort((left, right) => {
    const leftTime = Date.parse(readString(left.created_at) ?? "");
    const rightTime = Date.parse(readString(right.created_at) ?? "");
    if (Number.isNaN(leftTime) && Number.isNaN(rightTime)) return 0;
    if (Number.isNaN(leftTime)) return 1;
    if (Number.isNaN(rightTime)) return -1;
    return rightTime - leftTime;
  });

  for (const event of sortedEvents) {
    const engagementId = readString(event.engagement_id);
    if (!engagementId) continue;

    const bucket = activityByEngagementId.get(engagementId) ?? [];
    if (bucket.length >= 3) continue;

    bucket.push({
      summary: summarizeFounderActivity(event),
      at: readString(event.created_at),
      eventType: readString(event.event_type) ?? "activity_recorded",
    });
    activityByEngagementId.set(engagementId, bucket);
  }

  return activityByEngagementId;
}

export function mapAcceleratorPortalSummary(
  engagement: EngagementRow,
  fleetById: Map<string, FleetRow>,
  founderActivityByEngagementId: Map<string, AcceleratorFleetWorkspaceActivity[]>,
): AcceleratorFleetWorkspacePortal {
  const snapshot = parseAcceleratorPublishedSnapshot(loadPortalStateForViewer({
    portalState: engagement.portal_state,
    portalStateGated: engagement.portal_state_gated,
    viewer: {
      actorClass: "operator_owner",
    },
  }));
  const fleet = engagement.fleet_id ? fleetById.get(engagement.fleet_id) ?? null : null;
  const metadata = asRecord(fleet?.metadata);
  const readinessScore = snapshot?.acceleratorPresentation.readinessScore ?? null;
  const recentFounderActivity = founderActivityByEngagementId.get(engagement.id) ?? [];

  return {
    id: engagement.id,
    slug: engagement.slug ?? engagement.id,
    name: snapshot?.acceleratorPresentation.title ?? engagement.name ?? "Untitled startup",
    clientName: engagement.client_name ?? null,
    oneLiner: snapshot?.acceleratorDataPack.startup.oneLiner ?? snapshot?.acceleratorPresentation.subtitle ?? null,
    stage: snapshot?.acceleratorDataPack.startup.stage ?? null,
    readinessScore,
    readinessLabel: snapshot?.acceleratorPresentation.readinessLabel ?? classifyReadiness(readinessScore),
    templateVersionId: engagement.portal_template_version_id ?? snapshot?.template.versionId ?? null,
    templateName: snapshot?.template.name ?? null,
    fleetId: fleet?.id ?? null,
    fleetName: fleet?.name ?? null,
    cohort: readString(metadata.cohort),
    program: readString(metadata.program),
    updatedAt: engagement.updated_at ?? null,
    lastFounderActivityAt: recentFounderActivity[0]?.at ?? null,
    recentFounderActivity,
    published: Boolean(snapshot),
  };
}

export function buildAcceleratorFleetWorkspaceData(args: {
  tenantName?: string | null;
  fleets: FleetRow[];
  engagements: EngagementRow[];
  events?: EngagementEventRow[];
}): AcceleratorFleetWorkspaceData {
  const fleetById = new Map(args.fleets.map((fleet) => [fleet.id, fleet]));
  const founderActivityByEngagementId = buildFounderActivityMap(args.events ?? []);
  const portals = args.engagements.map((engagement) => (
    mapAcceleratorPortalSummary(engagement, fleetById, founderActivityByEngagementId)
  ));

  const fleets: AcceleratorFleetWorkspaceFleet[] = args.fleets
    .slice()
    .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
    .map((fleet) => {
      const metadata = asRecord(fleet.metadata);
      const fleetPortals = portals.filter((portal) => portal.fleetId === fleet.id);
      const templateVersionIds = Array.from(new Set(
        fleetPortals
          .map((portal) => portal.templateVersionId)
          .filter((value): value is string => typeof value === "string" && value.length > 0),
      ));

      return {
        id: fleet.id,
        slug: fleet.slug ?? fleet.id,
        name: fleet.name ?? "Untitled cohort",
        semanticRole: readString(metadata.semanticRole),
        cohort: readString(metadata.cohort),
        program: readString(metadata.program),
        status: fleet.status ?? "active",
        portalCount: fleetPortals.length,
        investorReadyCount: fleetPortals.filter((portal) => portal.readinessScore !== null && portal.readinessScore >= 85).length,
        developingCount: fleetPortals.filter((portal) => portal.readinessScore !== null && portal.readinessScore >= 55 && portal.readinessScore < 85).length,
        needsInputsCount: fleetPortals.filter((portal) => portal.readinessScore === null || portal.readinessScore < 55).length,
        latestPortalAt: fleetPortals
          .map((portal) => portal.updatedAt)
          .filter((value): value is string => typeof value === "string")
          .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ?? null,
        templateVersionIds,
      };
    });

  const investorReady = portals.filter((portal) => portal.readinessScore !== null && portal.readinessScore >= 85).length;
  const developing = portals.filter((portal) => portal.readinessScore !== null && portal.readinessScore >= 55 && portal.readinessScore < 85).length;
  const needsInputs = portals.filter((portal) => portal.readinessScore === null || portal.readinessScore < 55).length;

  return {
    tenantName: args.tenantName ?? null,
    fleets,
    portals,
    unassignedPortals: portals.filter((portal) => !portal.fleetId),
    counts: {
      fleets: fleets.length,
      portals: portals.length,
      investorReady,
      developing,
      needsInputs,
    },
  };
}
