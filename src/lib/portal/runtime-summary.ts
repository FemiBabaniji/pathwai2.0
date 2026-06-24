import {
  readFounderPublishedRuntimeRecord,
} from "@/lib/founder/published-runtime-repository";
import type { PortalRuntimeFamily } from "./runtime-family";

type ResolvePortalRuntimeSummaryArgs = {
  tenantRuntimeFamily: PortalRuntimeFamily;
  engagementId: string;
  portalState?: unknown;
  portalStateGated?: unknown;
  publishedRuntimeFamily?: unknown;
  publishedRuntimeJson?: unknown;
  hospitalityPublishedEngagementIds?: ReadonlySet<string>;
};

export type PortalRuntimeSummary = {
  runtimeFamily: PortalRuntimeFamily;
  published: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function looksLikeHospitalityPortalState(value: unknown) {
  if (!isRecord(value)) {
    return false;
  }

  return value.runtimeFamily === "hospitality"
    || "publishedRevenueRoom" in value
    || "publishedRevenueRoomPresentation" in value
    || "revenueRoom" in value
    || "publishedClientRooms" in value;
}

export function resolvePortalRuntimeSummary(
  args: ResolvePortalRuntimeSummaryArgs,
): PortalRuntimeSummary {
  const founderRuntime = readFounderPublishedRuntimeRecord({
    id: args.engagementId,
    published_runtime_family: args.publishedRuntimeFamily,
    published_runtime_json: args.publishedRuntimeJson,
    portal_state: args.portalState,
    portal_state_gated: args.portalStateGated,
  });

  if (founderRuntime) {
    return {
      runtimeFamily: founderRuntime.runtimeFamily,
      published: true,
    };
  }

  const runtimeFamily = looksLikeHospitalityPortalState(args.portalState)
    ? "hospitality"
    : args.tenantRuntimeFamily;

  return {
    runtimeFamily,
    published: args.hospitalityPublishedEngagementIds?.has(args.engagementId) ?? false,
  };
}
