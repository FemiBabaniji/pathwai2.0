import { buildBfnPortfolioRenderModel } from "@/lib/accelerator/portfolio/render-model";
import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import type { TenantFounderMatchEdge } from "@/lib/accelerator/tenant-controller/schema";
import type {
  AnalyticsHealthEventRow,
  AnalyticsHealthPortalStateRecord,
  FounderProfileLifecycleSnapshot,
} from "./schema";
import { average, clamp, isMeaningfulProfileUpdateEventType, readDateMs, roundTo } from "./utils";

const POST_INTAKE_SOURCES = new Set<PortfolioMutationSource>([
  "founder_portal_update",
  "operator_update",
  "ai_enrichment",
  "controller_context",
  "client_interaction",
]);

function parseCompletenessLabel(label: string | null | undefined) {
  if (!label) return null;
  if (label === "Fully populated") return 1;
  if (label === "Needs inputs") return 0;
  const match = label.match(/^(\d+)\/(\d+) fields populated$/);
  if (!match) return null;
  const filled = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(filled) || !Number.isFinite(total) || total <= 0) return null;
  return clamp(filled / total, 0, 1);
}

export function buildAverageWidgetCompleteness(portal: AnalyticsHealthPortalStateRecord) {
  if (!portal.snapshot) return null;

  const model = buildBfnPortfolioRenderModel({
    dataPack: portal.snapshot.acceleratorDataPack,
    presentation: portal.snapshot.acceleratorPresentation,
    portfolioState: portal.portfolioState,
  });

  const values = model.widgets
    .map((widget) => parseCompletenessLabel(widget.defaultState.quality.completenessLabel))
    .filter((value): value is number => value !== null);

  const mean = average(values);
  return mean === null ? null : roundTo(mean, 4);
}

export function hasPostIntakeRefinement(portal: AnalyticsHealthPortalStateRecord) {
  const provenanceSources = Object.values(portal.portfolioState?.provenance ?? {})
    .map((item) => item.source);

  if (provenanceSources.some((source) => POST_INTAKE_SOURCES.has(source))) {
    return true;
  }

  return (portal.portfolioState?.latestActivity ?? []).some((item) => POST_INTAKE_SOURCES.has(item.source));
}

export function extractMeaningfulActivityTimes(args: {
  portal: AnalyticsHealthPortalStateRecord;
  events: readonly AnalyticsHealthEventRow[];
}) {
  const eventTimes = args.events
    .filter((event) => event.portalId === args.portal.portalId)
    .filter((event) => isMeaningfulProfileUpdateEventType(event.eventType))
    .map((event) => event.createdAt)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (readDateMs(left) ?? 0) - (readDateMs(right) ?? 0));

  const activityTimes = (args.portal.portfolioState?.latestActivity ?? [])
    .filter((item) => POST_INTAKE_SOURCES.has(item.source))
    .map((item) => item.at)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (readDateMs(left) ?? 0) - (readDateMs(right) ?? 0));

  const combined = [...eventTimes, ...activityTimes]
    .sort((left, right) => (readDateMs(left) ?? 0) - (readDateMs(right) ?? 0));

  return {
    firstMeaningfulUpdateAt: combined[0] ?? null,
    lastMeaningfulUpdateAt: combined[combined.length - 1] ?? null,
  };
}

function readIntakeAt(args: {
  portalId: string;
  events: readonly AnalyticsHealthEventRow[];
}) {
  return args.events
    .filter((event) => event.portalId === args.portalId)
    .filter((event) => (
      event.eventType === "accelerator_founder_intake_received"
      || event.eventType === "accelerator_founder_airtable_ingested"
      || event.eventType === "accelerator_intake_received"
    ))
    .map((event) => event.createdAt)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (readDateMs(left) ?? 0) - (readDateMs(right) ?? 0))[0] ?? null;
}

function readPortalReadyAt(args: {
  portalId: string;
  events: readonly AnalyticsHealthEventRow[];
  portal: AnalyticsHealthPortalStateRecord;
}) {
  const eventTime = args.events
    .filter((event) => event.portalId === args.portalId && event.eventType === "founder_networking_portal_bootstrapped")
    .map((event) => event.createdAt)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (readDateMs(left) ?? 0) - (readDateMs(right) ?? 0))[0] ?? null;

  return eventTime ?? args.portal.snapshot?.publishedAt ?? args.portal.record.publishedAt ?? null;
}

export function findTopMatch(edgeMap: ReadonlyMap<string, readonly TenantFounderMatchEdge[]>, portalId: string) {
  return edgeMap.get(portalId)?.[0] ?? null;
}

export function buildLifecycle(args: {
  portal: AnalyticsHealthPortalStateRecord;
  events: readonly AnalyticsHealthEventRow[];
  strongNetworkingProfile: boolean;
  lastMeaningfulUpdateAt: string | null;
}) : FounderProfileLifecycleSnapshot {
  const intakeAt = readIntakeAt({
    portalId: args.portal.portalId,
    events: args.events,
  });
  const portalReadyAt = readPortalReadyAt({
    portalId: args.portal.portalId,
    events: args.events,
    portal: args.portal,
  });
  const meaningfulTimes = extractMeaningfulActivityTimes({
    portal: args.portal,
    events: args.events,
  });

  const strongProfileReachedAt = !args.strongNetworkingProfile
    ? null
    : meaningfulTimes.lastMeaningfulUpdateAt
      ?? args.lastMeaningfulUpdateAt
      ?? portalReadyAt
      ?? args.portal.record.updatedAt
      ?? args.portal.record.publishedAt
      ?? null;

  return {
    intakeAt,
    portalReadyAt,
    firstMeaningfulUpdateAt: meaningfulTimes.firstMeaningfulUpdateAt,
    lastMeaningfulUpdateAt: meaningfulTimes.lastMeaningfulUpdateAt ?? args.lastMeaningfulUpdateAt,
    strongProfileReachedAt,
  };
}

export function buildEdgeMap(matchEdges: readonly TenantFounderMatchEdge[]) {
  const edgesByPortalId = new Map<string, TenantFounderMatchEdge[]>();

  for (const edge of matchEdges) {
    const bucket = edgesByPortalId.get(edge.sourcePortalId) ?? [];
    bucket.push(edge);
    edgesByPortalId.set(edge.sourcePortalId, bucket);
  }

  for (const [portalId, edges] of edgesByPortalId.entries()) {
    edgesByPortalId.set(portalId, [...edges].sort((left, right) => (
      right.score - left.score
      || ((right.confidence ?? 0) - (left.confidence ?? 0))
      || left.targetPortalId.localeCompare(right.targetPortalId)
    )));
  }

  return edgesByPortalId;
}
