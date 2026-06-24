import {
  buildAcceleratorSourceEvent,
  persistAcceleratorSourceEvent,
  resolveAcceleratorPortalObjectIdentity,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectIdentityResolution,
  type AcceleratorSourceEvent,
  type AcceleratorSourceEventStore,
  type AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import type { ClientPortalDesignSession } from "./design-sessions";

export const ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_SCHEMA = "accelerator.client_portal.ingestion_port";
export const ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_VERSION = 1;

export type ClientPortalIngestionPoint =
  | "portal_form"
  | "document_upload"
  | "airtable_row"
  | "csv_import"
  | "webhook_api"
  | "manual_edit"
  | "message"
  | "portal_activity";

export type ClientPortalIngestionPort = {
  schema: typeof ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_SCHEMA;
  version: typeof ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_VERSION;
  ingestionPoint: ClientPortalIngestionPoint;
  sourceKind: AcceleratorSourceKind;
  target: "member_fields" | "client_fields" | "document" | "evidence" | "activity";
  primitiveRoute: "accelerator.source.capture";
  requiresSourceEventBeforeObjectWrite: true;
};

export type ClientPortalIngestionRouteResult = {
  sourceEvent: AcceleratorSourceEvent;
  identityResolution: AcceleratorPortalObjectIdentityResolution;
};

export const CLIENT_PORTAL_INGESTION_PORTS: readonly ClientPortalIngestionPort[] = [{
  schema: ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_SCHEMA,
  version: ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_VERSION,
  ingestionPoint: "portal_form",
  sourceKind: "portal_form",
  target: "member_fields",
  primitiveRoute: "accelerator.source.capture",
  requiresSourceEventBeforeObjectWrite: true,
}, ingestionPort("document_upload", "portal_upload", "document"),
ingestionPort("airtable_row", "airtable", "client_fields"),
ingestionPort("csv_import", "csv", "client_fields"),
ingestionPort("webhook_api", "webhook", "activity"),
ingestionPort("manual_edit", "manual", "client_fields"),
ingestionPort("message", "message", "evidence"),
ingestionPort("portal_activity", "portal_activity", "activity")];

export function listClientPortalIngestionPorts() {
  return [...CLIENT_PORTAL_INGESTION_PORTS];
}

export function buildClientPortalInputSourceEvent(args: {
  session: ClientPortalDesignSession;
  ingestionPoint: ClientPortalIngestionPoint;
  payload: Record<string, unknown>;
  externalId?: string | null;
  acceptedAt?: string | null;
}) {
  const port = getIngestionPort(args.ingestionPoint);
  return buildAcceleratorSourceEvent({
    sourceKind: port.sourceKind,
    tenantId: args.session.tenantId,
    portalId: args.session.portalId,
    externalId: args.externalId ?? readExternalId(args.payload),
    acceptedAt: args.acceptedAt ?? null,
    normalizedPayload: {
      ...args.payload,
      objectClass: args.session.objectClass,
      portalMode: args.session.portalMode,
      ingestionPoint: args.ingestionPoint,
    },
  });
}

export async function routeClientPortalInputToObjectIdentity(args: {
  session: ClientPortalDesignSession;
  ingestionPoint: ClientPortalIngestionPoint;
  payload: Record<string, unknown>;
  sourceEventStore: AcceleratorSourceEventStore;
  candidates?: readonly AcceleratorPortalObject[];
  externalId?: string | null;
  acceptedAt?: string | null;
}): Promise<ClientPortalIngestionRouteResult> {
  const sourceEvent = buildClientPortalInputSourceEvent(args);
  await persistAcceleratorSourceEvent(args.sourceEventStore, sourceEvent);
  return {
    sourceEvent,
    identityResolution: resolveAcceleratorPortalObjectIdentity({
      sourceEvent,
      objectClass: args.session.objectClass,
      candidates: args.candidates ?? [],
    }),
  };
}

export function assertClientPortalIngestionRequiresSourceEvents(ports = CLIENT_PORTAL_INGESTION_PORTS) {
  const offenders = ports.filter((port) => !port.requiresSourceEventBeforeObjectWrite);
  if (offenders.length > 0) {
    throw new Error(`Ingestion ports bypass source events: ${offenders.map((port) => port.ingestionPoint).join(", ")}`);
  }
  return ports;
}

function ingestionPort(
  ingestionPoint: ClientPortalIngestionPoint,
  sourceKind: AcceleratorSourceKind,
  target: ClientPortalIngestionPort["target"],
): ClientPortalIngestionPort {
  return {
    schema: ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_SCHEMA,
    version: ACCELERATOR_CLIENT_PORTAL_INGESTION_PORT_VERSION,
    ingestionPoint,
    sourceKind,
    target,
    primitiveRoute: "accelerator.source.capture",
    requiresSourceEventBeforeObjectWrite: true,
  };
}

function getIngestionPort(ingestionPoint: ClientPortalIngestionPoint) {
  const port = CLIENT_PORTAL_INGESTION_PORTS.find((candidate) => candidate.ingestionPoint === ingestionPoint);
  if (!port) throw new Error(`Unknown client portal ingestion point: ${ingestionPoint}`);
  return port;
}

function readExternalId(payload: Record<string, unknown>) {
  const externalId = payload.recordId ?? payload.documentId ?? payload.activityId ?? payload.submissionId ?? payload.externalId;
  return typeof externalId === "string" ? externalId : null;
}
