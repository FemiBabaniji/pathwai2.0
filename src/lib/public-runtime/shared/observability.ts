import { getLogger, updateObservabilityContext } from "@/lib/observability/logger";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { resolvePortalRuntimeFamilyFromPathname } from "./routes";

export type PublicPortalRouteFamily = PortalRuntimeFamily;

export type PublicPortalObservabilityEvent =
  | "public_portal_boundary_resolved"
  | "public_portal_boundary_lookup_failed"
  | "public_portal_family_redirect"
  | "public_portal_family_rejected"
  | "public_portal_descriptor_mismatch"
  | "public_portal_access_resolved"
  | "public_portal_access_denied"
  | "public_portal_document_access_granted"
  | "public_portal_document_access_denied"
  | "public_portal_document_uploaded"
  | "public_portal_document_processed"
  | "public_portal_document_deleted"
  | "legacy_seam_hit";

export const PUBLIC_PORTAL_OBSERVABILITY_EVENTS = [
  "public_portal_boundary_resolved",
  "public_portal_boundary_lookup_failed",
  "public_portal_family_redirect",
  "public_portal_family_rejected",
  "public_portal_descriptor_mismatch",
  "public_portal_access_resolved",
  "public_portal_access_denied",
  "public_portal_document_access_granted",
  "public_portal_document_access_denied",
  "public_portal_document_uploaded",
  "public_portal_document_processed",
  "public_portal_document_deleted",
  "legacy_seam_hit",
] as const satisfies readonly PublicPortalObservabilityEvent[];

export const PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS = [
  "runtimeFamily",
  "tenantId",
  "portalId",
  "actorId",
  "resourceId",
  "routeFamily",
  "canonicalPath",
] as const;

export function resolvePublicPortalRouteFamily(args: {
  pathname?: string | null;
  routeFamily?: PublicPortalRouteFamily | null;
}) {
  if (args.routeFamily) {
    return args.routeFamily;
  }

  return resolvePortalRuntimeFamilyFromPathname(args.pathname ?? null);
}

export function recordPublicPortalObservabilityEvent(args: {
  event: PublicPortalObservabilityEvent;
  message: string;
  pathname?: string | null;
  routeFamily?: PublicPortalRouteFamily | null;
  runtimeFamily?: PortalRuntimeFamily | null;
  tenantId?: string | null;
  portalId?: string | null;
  actorId?: string | null;
  resourceId?: string | null;
  portalSlug?: string | null;
  canonicalPath?: string | null;
  canonicalApiPath?: string | null;
  statusCode?: number | null;
  detail?: string | null;
  accessMode?: string | null;
  reason?: string | null;
  boundaryResolutionMs?: number | null;
  descriptorResolutionMs?: number | null;
  descriptorResolutionCount?: number | null;
  telemetryKey?: string | null;
  legacySeamId?: string | null;
  component?: string;
  extra?: Record<string, unknown>;
}) {
  if (process.env.NODE_ENV === "test") {
    return;
  }

  const routeFamily = resolvePublicPortalRouteFamily({
    pathname: args.pathname,
    routeFamily: args.routeFamily ?? null,
  });

  updateObservabilityContext({
    tenantId: args.tenantId ?? null,
    runtimeFamily: args.runtimeFamily ?? null,
    routeFamily: routeFamily ?? null,
    portalId: args.portalId ?? null,
    actorId: args.actorId ?? null,
    resourceId: args.resourceId ?? null,
    canonicalPath: args.canonicalPath ?? null,
  });

  const logger = getLogger({
    component: args.component ?? "public-runtime.boundary",
    routeFamily: routeFamily ?? null,
    runtimeFamily: args.runtimeFamily ?? null,
    tenantId: args.tenantId ?? null,
    portalId: args.portalId ?? null,
    actorId: args.actorId ?? null,
    resourceId: args.resourceId ?? null,
    canonicalPath: args.canonicalPath ?? null,
  });

  logger.info({
    event: args.event,
    pathname: args.pathname ?? null,
    routeFamily: routeFamily ?? null,
    runtimeFamily: args.runtimeFamily ?? null,
    tenantId: args.tenantId ?? null,
    portalId: args.portalId ?? null,
    actorId: args.actorId ?? null,
    resourceId: args.resourceId ?? null,
    portalSlug: args.portalSlug ?? null,
    canonicalPath: args.canonicalPath ?? null,
    canonicalApiPath: args.canonicalApiPath ?? null,
    statusCode: args.statusCode ?? null,
    accessMode: args.accessMode ?? null,
    detail: args.detail ?? null,
    reason: args.reason ?? null,
    boundaryResolutionMs: args.boundaryResolutionMs ?? null,
    descriptorResolutionMs: args.descriptorResolutionMs ?? null,
    descriptorResolutionCount: args.descriptorResolutionCount ?? null,
    telemetryKey: args.telemetryKey ?? null,
    legacySeamId: args.legacySeamId ?? null,
    ...(args.extra ?? {}),
  }, args.message);
}
