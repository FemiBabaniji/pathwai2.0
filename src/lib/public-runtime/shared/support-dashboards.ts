import {
  PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS,
  type PublicPortalObservabilityEvent,
} from "./observability";

type PublicPortalDashboardVisualization = "timeseries" | "table" | "stat";
type PublicPortalObservabilityDimension = typeof PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS[number];

type PublicPortalDashboardField =
  | PublicPortalObservabilityDimension
  | "pathname"
  | "portalSlug"
  | "statusCode"
  | "reason"
  | "operation"
  | "budgetStatus"
  | "jobId"
  | "replayOfJobId"
  | "telemetryKey"
  | "legacySeamId";

type PublicPortalDashboardPanel = {
  title: string;
  visualization: PublicPortalDashboardVisualization;
  eventFilter: readonly PublicPortalObservabilityEvent[];
  breakdown: readonly PublicPortalDashboardField[];
  metric: "count";
  goal: string;
};

export type PublicPortalSupportDashboard = {
  id: string;
  title: string;
  goal: string;
  defaultWindow: "24h" | "7d" | "30d";
  eventFilter: readonly PublicPortalObservabilityEvent[];
  requiredDimensions: readonly PublicPortalObservabilityDimension[];
  groupBy: readonly PublicPortalDashboardField[];
  query: string;
  panels: readonly PublicPortalDashboardPanel[];
};

function definePublicPortalSupportDashboards<const Dashboards extends readonly PublicPortalSupportDashboard[]>(
  dashboards: Dashboards,
) {
  return dashboards;
}

const REQUIRED_DIMENSIONS = PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS;

export const PUBLIC_PORTAL_SUPPORT_DASHBOARDS = definePublicPortalSupportDashboards([
  {
    id: "wrong_family_hits",
    title: "Wrong-Family Hits",
    goal: "Show every request that hit the wrong public runtime namespace and where it should have gone instead.",
    defaultWindow: "24h",
    eventFilter: [
      "public_portal_family_rejected",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "canonicalPath",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "pathname",
      "statusCode",
    ],
    query: 'event = "public_portal_family_rejected"',
    panels: [
      {
        title: "Reject Volume Over Time",
        visualization: "timeseries",
        eventFilter: ["public_portal_family_rejected"],
        breakdown: ["routeFamily", "runtimeFamily", "statusCode"],
        metric: "count",
        goal: "Track drift between requested and actual family by hour.",
      },
      {
        title: "Top Wrong-Family Targets",
        visualization: "table",
        eventFilter: ["public_portal_family_rejected"],
        breakdown: ["pathname", "canonicalPath", "tenantId", "portalId"],
        metric: "count",
        goal: "Explain which concrete requests are still hitting the wrong namespace.",
      },
    ],
  },
  {
    id: "legacy_seam_hits",
    title: "Legacy Seam Hits",
    goal: "Track every live fallback, redirect seam, and compatibility adapter that still serves traffic.",
    defaultWindow: "7d",
    eventFilter: [
      "legacy_seam_hit",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "telemetryKey",
      "legacySeamId",
      "routeFamily",
      "runtimeFamily",
      "canonicalPath",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "pathname",
    ],
    query: 'event = "legacy_seam_hit"',
    panels: [
      {
        title: "Legacy Hit Volume By Seam",
        visualization: "table",
        eventFilter: ["legacy_seam_hit"],
        breakdown: ["legacySeamId", "telemetryKey", "routeFamily", "runtimeFamily"],
        metric: "count",
        goal: "Show which registered seam still needs traffic drained before deletion.",
      },
      {
        title: "Legacy Hit Paths",
        visualization: "table",
        eventFilter: ["legacy_seam_hit"],
        breakdown: ["pathname", "canonicalPath", "tenantId", "portalId"],
        metric: "count",
        goal: "Give support the original request path and canonical replacement for each seam hit.",
      },
    ],
  },
  {
    id: "redirect_counts",
    title: "Redirect Counts",
    goal: "Measure shared-boundary redirects that still bounce users from non-canonical page paths to the correct family surface.",
    defaultWindow: "24h",
    eventFilter: [
      "public_portal_family_redirect",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "canonicalPath",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "pathname",
      "statusCode",
    ],
    query: 'event = "public_portal_family_redirect"',
    panels: [
      {
        title: "Redirect Volume Over Time",
        visualization: "timeseries",
        eventFilter: ["public_portal_family_redirect"],
        breakdown: ["routeFamily", "runtimeFamily"],
        metric: "count",
        goal: "Track how often the shared page boundary is still correcting old links.",
      },
      {
        title: "Top Redirect Sources",
        visualization: "table",
        eventFilter: ["public_portal_family_redirect"],
        breakdown: ["pathname", "canonicalPath", "tenantId", "portalId"],
        metric: "count",
        goal: "Show which incoming paths still need caller cleanup or communication.",
      },
    ],
  },
  {
    id: "descriptor_mismatches",
    title: "Descriptor Mismatches",
    goal: "Track requests where persisted runtime metadata disagreed with the parsed current-contract runtime snapshot.",
    defaultWindow: "7d",
    eventFilter: [
      "public_portal_descriptor_mismatch",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "reason",
      "canonicalPath",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "pathname",
      "statusCode",
    ],
    query: 'event = "public_portal_descriptor_mismatch"',
    panels: [
      {
        title: "Mismatch Volume Over Time",
        visualization: "timeseries",
        eventFilter: ["public_portal_descriptor_mismatch"],
        breakdown: ["routeFamily", "runtimeFamily", "reason"],
        metric: "count",
        goal: "Show whether persisted runtime metadata drift is still entering the live public load path.",
      },
      {
        title: "Mismatched Runtime Records",
        visualization: "table",
        eventFilter: ["public_portal_descriptor_mismatch"],
        breakdown: ["portalId", "tenantId", "routeFamily", "runtimeFamily", "reason"],
        metric: "count",
        goal: "Give support and migration operators the exact portal runtime records that need normalization.",
      },
    ],
  },
  {
    id: "document_policy_denials",
    title: "Document Policy Denials",
    goal: "Show unsafe immigration document access attempts by policy reason so support can explain exactly why a read was blocked.",
    defaultWindow: "24h",
    eventFilter: [
      "public_portal_document_access_denied",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "reason",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "canonicalPath",
    ],
    query: 'event = "public_portal_document_access_denied" and runtimeFamily = "immigration"',
    panels: [
      {
        title: "Denials By Reason",
        visualization: "table",
        eventFilter: ["public_portal_document_access_denied"],
        breakdown: ["reason", "tenantId", "portalId", "routeFamily"],
        metric: "count",
        goal: "Separate unsafe states like retention expiry, missing scans, and owner-only enforcement.",
      },
      {
        title: "Denied Resource Paths",
        visualization: "table",
        eventFilter: ["public_portal_document_access_denied"],
        breakdown: ["resourceId", "canonicalPath", "portalId", "actorId"],
        metric: "count",
        goal: "Help support trace exactly which document request path was blocked.",
      },
    ],
  },
  {
    id: "document_processing_failures",
    title: "Document Processing Failures",
    goal: "Track immigration document processing failures, including replay attempts, from the same public-runtime event stream.",
    defaultWindow: "7d",
    eventFilter: [
      "public_portal_document_processed",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "reason",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "jobId",
      "replayOfJobId",
      "canonicalPath",
    ],
    query: 'event = "public_portal_document_processed" and runtimeFamily = "immigration" and reason != null',
    panels: [
      {
        title: "Failure Volume Over Time",
        visualization: "timeseries",
        eventFilter: ["public_portal_document_processed"],
        breakdown: ["runtimeFamily", "routeFamily"],
        metric: "count",
        goal: "Show whether failures are coming from user-triggered processing or background worker recovery.",
      },
      {
        title: "Replayable Failure Queue",
        visualization: "table",
        eventFilter: ["public_portal_document_processed"],
        breakdown: ["jobId", "replayOfJobId", "reason", "portalId"],
        metric: "count",
        goal: "Expose which failed processing runs are first attempts versus replays.",
      },
    ],
  },
  {
    id: "document_latency_breaches",
    title: "Document Latency Breaches",
    goal: "Measure immigration document actions that exceeded their access, upload, or processing budgets.",
    defaultWindow: "24h",
    eventFilter: [
      "public_portal_document_access_granted",
      "public_portal_document_uploaded",
      "public_portal_document_processed",
    ],
    requiredDimensions: REQUIRED_DIMENSIONS,
    groupBy: [
      "routeFamily",
      "runtimeFamily",
      "operation",
      "budgetStatus",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "canonicalPath",
    ],
    query: 'budgetStatus = "breached" and runtimeFamily = "immigration"',
    panels: [
      {
        title: "Breaches By Operation",
        visualization: "timeseries",
        eventFilter: [
          "public_portal_document_access_granted",
          "public_portal_document_uploaded",
          "public_portal_document_processed",
        ],
        breakdown: ["operation", "routeFamily"],
        metric: "count",
        goal: "Tell whether the budget problem is access, upload, or background processing.",
      },
      {
        title: "Slowest Runtime Paths",
        visualization: "table",
        eventFilter: [
          "public_portal_document_access_granted",
          "public_portal_document_uploaded",
          "public_portal_document_processed",
        ],
        breakdown: ["resourceId", "canonicalPath", "portalId", "operation"],
        metric: "count",
        goal: "Give support the exact document path and operation class behind slow requests.",
      },
    ],
  },
] as const);
