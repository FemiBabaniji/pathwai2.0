export const ASK_PUBLISHED_RUNTIME_STALENESS_THRESHOLD_MS = 60 * 1000;

type RuntimeFreshnessArgs = {
  canonSyncedAt?: string | null;
  portalStateUpdatedAt?: string | null;
  now?: Date;
  thresholdMs?: number;
};

export type AskRuntimeFreshness = {
  canonSyncedAt: string | null;
  portalStateUpdatedAt: string | null;
  canonAgeMs: number | null;
  portalLeadMs: number | null;
  shouldFlagPortalLead: boolean;
  shouldFallbackToPublishedRuntime: boolean;
  contextLine: string | null;
  fallbackLine: string | null;
};

function readTimestampMs(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatUtcMinute(value: string | null) {
  const parsed = readTimestampMs(value);
  if (parsed === null) return "unknown";
  return `${new Date(parsed).toISOString().slice(0, 16)}Z`;
}

function formatAgeLabel(ms: number | null) {
  if (ms === null || ms < 0) return null;
  if (ms < 60 * 1000) return `${Math.max(1, Math.round(ms / 1000))}s ago`;
  if (ms < 60 * 60 * 1000) return `${Math.max(1, Math.round(ms / (60 * 1000)))}min ago`;
  if (ms < 24 * 60 * 60 * 1000) return `${Math.max(1, Math.round(ms / (60 * 60 * 1000)))}h ago`;
  return `${Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)))}d ago`;
}

function formatLagLabel(ms: number | null) {
  if (ms === null || ms < 0) return null;
  if (ms < 2 * 60 * 1000) return `${Math.max(1, Math.round(ms / 1000))}s`;
  if (ms < 60 * 60 * 1000) return `${Math.max(1, Math.round(ms / (60 * 1000)))}m`;
  if (ms < 24 * 60 * 60 * 1000) return `${Math.max(1, Math.round(ms / (60 * 60 * 1000)))}h`;
  return `${Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)))}d`;
}

export function buildAskRuntimeFreshness(args: RuntimeFreshnessArgs): AskRuntimeFreshness {
  const thresholdMs = args.thresholdMs ?? ASK_PUBLISHED_RUNTIME_STALENESS_THRESHOLD_MS;
  const nowMs = args.now?.getTime() ?? Date.now();
  const canonSyncedAt = args.canonSyncedAt ?? null;
  const portalStateUpdatedAt = args.portalStateUpdatedAt ?? null;
  const canonSyncedAtMs = readTimestampMs(canonSyncedAt);
  const portalStateUpdatedAtMs = readTimestampMs(portalStateUpdatedAt);
  const canonAgeMs = canonSyncedAtMs === null ? null : Math.max(0, nowMs - canonSyncedAtMs);
  const portalLeadMs = canonSyncedAtMs === null || portalStateUpdatedAtMs === null
    ? null
    : portalStateUpdatedAtMs - canonSyncedAtMs;
  const shouldFlagPortalLead = portalLeadMs !== null && portalLeadMs > thresholdMs;
  const shouldFallbackToPublishedRuntime = Boolean(
    canonAgeMs !== null
    && canonAgeMs > thresholdMs
    && (portalStateUpdatedAtMs === null || shouldFlagPortalLead),
  );
  const portalAgeLabel = portalStateUpdatedAtMs === null
    ? null
    : formatAgeLabel(Math.max(0, nowMs - portalStateUpdatedAtMs));
  const portalSuffix = shouldFlagPortalLead ? " — portal newer" : "";
  const contextLine = canonSyncedAt === null && portalStateUpdatedAt === null
    ? null
    : `Canon last synced: ${formatUtcMinute(canonSyncedAt)}; portal state last updated: ${formatUtcMinute(portalStateUpdatedAt)}${portalAgeLabel ? ` (${portalAgeLabel}${portalSuffix})` : ""}.`;
  const fallbackLine = shouldFallbackToPublishedRuntime
    ? `⚠ Canon stale by ${formatLagLabel(shouldFlagPortalLead ? portalLeadMs : canonAgeMs) ?? "unknown"}; reading published runtime directly.`
    : null;

  return {
    canonSyncedAt,
    portalStateUpdatedAt,
    canonAgeMs,
    portalLeadMs,
    shouldFlagPortalLead,
    shouldFallbackToPublishedRuntime,
    contextLine,
    fallbackLine,
  };
}
