import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import type { PortfolioWidgetId } from "./schema-core";

export const ACCELERATOR_WIDGET_APP_CATEGORY_LIST = [
  { id: "shared_synced", label: "Shared synced", keyRule: "Update once, sync everywhere, with audience filters." },
  { id: "descriptive", label: "Descriptive", keyRule: "Project canonical data into a polished surface." },
  { id: "request_based", label: "Request based", keyRule: "Track status, due date, owner, reminders, and completion action." },
  { id: "workflow", label: "Workflow", keyRule: "Group states, blockers, next action, and completion logic." },
  { id: "communication", label: "Communication", keyRule: "Support read receipts, targeting, expiry, and pinned content." },
  { id: "resource", label: "Resource", keyRule: "Expose versioned, approved files, links, media, or assets." },
  { id: "directory_network", label: "Directory / network", keyRule: "Represent people, orgs, relationships, matching, and connection actions." },
  { id: "integration", label: "Integration", keyRule: "Wrap external state with auth, sync direction, and clear boundaries." },
  { id: "ai_assisted", label: "AI assisted", keyRule: "Explain source data and require review before publish." },
] as const;

export type AcceleratorWidgetAppCategory = typeof ACCELERATOR_WIDGET_APP_CATEGORY_LIST[number]["id"];
export type AcceleratorWidgetAppSurface = "compact" | "mobile" | "sidebar" | "workspace";
export type AcceleratorWidgetAppIntent = "show" | "collect" | "approve" | "notify" | "download" | "schedule" | "route";
export type AcceleratorWidgetAppDataSource = "canonical_object" | "workflow_state" | "shared_content" | "integration" | "ai";
export type AcceleratorWidgetAppUpdateMode = "manual" | "synced" | "computed" | "request_driven" | "external_webhook";
export type AcceleratorWidgetAppAudience = "all_portals" | "cohort" | "one_member" | "admin_only";

export type AcceleratorWidgetAppManifest = {
  id: PortfolioWidgetId;
  category: AcceleratorWidgetAppCategory;
  categoryLabel: string;
  objectClass: AcceleratorPortalObjectClass;
  surfaces: readonly AcceleratorWidgetAppSurface[];
  surfaceContract: {
    required: readonly ["compact", "sidebar", "workspace"];
    mobileAdaptsFrom: "compact" | "workspace";
  };
  dataContract: {
    sources: readonly AcceleratorWidgetAppDataSource[];
    objectClass: AcceleratorPortalObjectClass;
    contractRoot: "datapack" | "workflow" | "integration" | "ai";
  };
  actions: readonly string[];
  permissions: {
    audiences: readonly AcceleratorWidgetAppAudience[];
    operatorScopes: readonly string[];
  };
  syncPolicy: {
    mode: AcceleratorWidgetAppUpdateMode;
    sharedAcrossPortals: boolean;
    supportsAudienceFilters: boolean;
  };
  operatorControls: {
    audience: readonly AcceleratorWidgetAppAudience[];
    intent: readonly AcceleratorWidgetAppIntent[];
    dataSource: readonly AcceleratorWidgetAppDataSource[];
    updateMode: readonly AcceleratorWidgetAppUpdateMode[];
    nextActions: readonly string[];
  };
  lifecycle: {
    installable: true;
    states: readonly string[];
  };
  contractLanguage: {
    renderRoot: `render.${string}`;
    dataRoots: readonly string[];
    actionRoot: `action.${string}`;
    requiredSurfaces: readonly ["compact", "sidebar", "workspace"];
  };
};

const CATEGORY_LABELS = Object.fromEntries(
  ACCELERATOR_WIDGET_APP_CATEGORY_LIST.map((category) => [category.id, category.label]),
) as Record<AcceleratorWidgetAppCategory, string>;

const DEFAULT_SURFACES = ["compact", "sidebar", "workspace", "mobile"] as const;
const DEFAULT_AUDIENCE = ["all_portals", "cohort", "one_member", "admin_only"] as const;

type ManifestInput = Omit<AcceleratorWidgetAppManifest, "categoryLabel" | "contractLanguage" | "surfaceContract" | "surfaces"> & {
  actionRoot?: `action.${string}`;
  dataRoots?: readonly string[];
  renderRoot?: `render.${string}`;
};

function manifest(input: ManifestInput): AcceleratorWidgetAppManifest {
  const {
    actionRoot,
    dataRoots: explicitDataRoots,
    renderRoot,
    ...manifestInput
  } = input;
  const dataRoots = explicitDataRoots ?? (input.dataContract.contractRoot === "datapack"
    ? ["datapack"]
    : input.dataContract.contractRoot === "workflow"
      ? ["workflow", `workflow.${input.id}`]
      : [input.dataContract.contractRoot]);
  return {
    ...manifestInput,
    categoryLabel: CATEGORY_LABELS[input.category],
    contractLanguage: {
      actionRoot: actionRoot ?? `action.${input.id}`,
      dataRoots,
      renderRoot: renderRoot ?? `render.${input.id}`,
      requiredSurfaces: ["compact", "sidebar", "workspace"],
    },
    surfaceContract: { mobileAdaptsFrom: "compact", required: ["compact", "sidebar", "workspace"] },
    surfaces: DEFAULT_SURFACES,
  };
}

function descriptive(id: PortfolioWidgetId, objectClass: AcceleratorPortalObjectClass, actions: readonly string[] = []) {
  return manifest({
    actions,
    category: "descriptive",
    dataContract: { contractRoot: "datapack", objectClass, sources: ["canonical_object"] },
    id,
    lifecycle: { installable: true, states: ["draft", "bound", "published"] },
    objectClass,
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object"],
      intent: ["show", "route"],
      nextActions: actions,
      updateMode: ["manual", "computed"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "widget.publish"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: false },
  });
}

export const ACCELERATOR_WIDGET_APP_MANIFESTS = {
  announcements_feed: manifest({
    actionRoot: "action.announcements",
    actions: ["mark_read", "open_cta"],
    category: "communication",
    dataContract: { contractRoot: "workflow", objectClass: "announcement", sources: ["shared_content", "workflow_state"] },
    dataRoots: ["workflow.announcements", "workflow.meta"],
    id: "announcements_feed",
    lifecycle: { installable: true, states: ["draft", "published", "pinned", "expired", "archived"] },
    objectClass: "announcement",
    operatorControls: {
      audience: ["all_portals", "cohort", "one_member"],
      dataSource: ["shared_content", "workflow_state"],
      intent: ["notify", "route"],
      nextActions: ["mark_read", "open_cta"],
      updateMode: ["synced", "external_webhook", "manual"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "announcement.publish"] },
    syncPolicy: { mode: "synced", sharedAcrossPortals: true, supportsAudienceFilters: true },
  }),
  contact: descriptive("contact", "member", ["open_contact"]),
  documents: manifest({
    actionRoot: "action.documents",
    actions: ["open_document", "download"],
    category: "resource",
    dataContract: { contractRoot: "workflow", objectClass: "document_asset", sources: ["canonical_object", "workflow_state"] },
    dataRoots: ["workflow.documents", "workflow.pitch"],
    id: "documents",
    lifecycle: { installable: true, states: ["empty", "uploaded", "reviewed", "published"] },
    objectClass: "document_asset",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "workflow_state"],
      intent: ["show", "download", "approve"],
      nextActions: ["open_document", "download"],
      updateMode: ["computed", "request_driven"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "document.review"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  founder_identity: descriptive("founder_identity", "member", ["share_profile", "message_clicked"]),
  founder_snapshot: descriptive("founder_snapshot", "member"),
  intro_video: manifest({
    actions: ["open_video"],
    category: "resource",
    dataContract: { contractRoot: "datapack", objectClass: "company", sources: ["canonical_object", "integration"] },
    id: "intro_video",
    lifecycle: { installable: true, states: ["empty", "linked", "published"] },
    objectClass: "company",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "integration"],
      intent: ["show", "route"],
      nextActions: ["open_video"],
      updateMode: ["manual", "synced"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure"] },
    syncPolicy: { mode: "manual", sharedAcrossPortals: false, supportsAudienceFilters: false },
  }),
  latest_activity: manifest({
    actionRoot: "action.latest_activity",
    actions: ["open_activity"],
    category: "workflow",
    dataContract: { contractRoot: "workflow", objectClass: "request", sources: ["workflow_state"] },
    dataRoots: ["workflow.meta.latestActivity", "workflow.requests"],
    id: "latest_activity",
    lifecycle: { installable: true, states: ["empty", "active", "stale"] },
    objectClass: "request",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["workflow_state"],
      intent: ["show", "route"],
      nextActions: ["open_activity"],
      updateMode: ["computed"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  media_kit: manifest({
    actionRoot: "action.media",
    actions: ["download", "open_version"],
    category: "resource",
    dataContract: { contractRoot: "workflow", objectClass: "media_asset", sources: ["canonical_object", "workflow_state"] },
    dataRoots: ["workflow.media", "workflow.member"],
    id: "media_kit",
    lifecycle: { installable: true, states: ["draft", "awaiting_review", "approved", "published"] },
    objectClass: "media_asset",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "workflow_state"],
      intent: ["show", "download", "approve"],
      nextActions: ["download", "open_version"],
      updateMode: ["computed", "request_driven"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "media.approve"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  metric_strip: descriptive("metric_strip", "company"),
  open_to: manifest({
    actionRoot: "action.open_to",
    actions: ["open_connection_request"],
    category: "directory_network",
    dataContract: { contractRoot: "workflow", objectClass: "member", sources: ["canonical_object", "workflow_state"] },
    dataRoots: ["datapack.networking", "workflow.open_to_connection_request"],
    id: "open_to",
    lifecycle: { installable: true, states: ["empty", "active", "matched"] },
    objectClass: "member",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "workflow_state"],
      intent: ["show", "route"],
      nextActions: ["open_connection_request"],
      updateMode: ["computed", "request_driven"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "network.manage"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  program_goals: descriptive("program_goals", "member"),
  readiness_scorecard: manifest({
    actionRoot: "action.readiness",
    actions: ["open_check", "open_source_widget"],
    category: "workflow",
    dataContract: { contractRoot: "workflow", objectClass: "member", sources: ["canonical_object", "workflow_state"] },
    dataRoots: ["workflow.readiness", "workflow.tasks", "workflow.media"],
    id: "readiness_scorecard",
    lifecycle: { installable: true, states: ["incomplete", "blocked", "ready"] },
    objectClass: "member",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "workflow_state"],
      intent: ["show", "route", "approve"],
      nextActions: ["open_check", "open_source_widget"],
      updateMode: ["computed"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "readiness.review"] },
    syncPolicy: { mode: "computed", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  tasks_list: manifest({
    actionRoot: "action.tasks",
    actions: ["complete_task", "open_source_widget"],
    category: "request_based",
    dataContract: { contractRoot: "workflow", objectClass: "task", sources: ["workflow_state"] },
    dataRoots: ["workflow.tasks"],
    id: "tasks_list",
    lifecycle: { installable: true, states: ["open", "due", "overdue", "completed"] },
    objectClass: "task",
    operatorControls: {
      audience: ["cohort", "one_member", "admin_only"],
      dataSource: ["workflow_state"],
      intent: ["collect", "approve", "route"],
      nextActions: ["complete_task", "open_source_widget"],
      updateMode: ["request_driven", "computed"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "task.manage"] },
    syncPolicy: { mode: "request_driven", sharedAcrossPortals: false, supportsAudienceFilters: true },
  }),
  venture_summary: descriptive("venture_summary", "company"),
  venture_website: manifest({
    actions: ["open_website"],
    category: "integration",
    dataContract: { contractRoot: "integration", objectClass: "company", sources: ["canonical_object", "integration"] },
    id: "venture_website",
    lifecycle: { installable: true, states: ["unlinked", "linked", "published"] },
    objectClass: "company",
    operatorControls: {
      audience: DEFAULT_AUDIENCE,
      dataSource: ["canonical_object", "integration"],
      intent: ["show", "route"],
      nextActions: ["open_website"],
      updateMode: ["manual", "external_webhook"],
    },
    permissions: { audiences: DEFAULT_AUDIENCE, operatorScopes: ["widget.configure", "integration.manage"] },
    syncPolicy: { mode: "manual", sharedAcrossPortals: false, supportsAudienceFilters: false },
  }),
} as const satisfies Record<PortfolioWidgetId, AcceleratorWidgetAppManifest>;

export function getAcceleratorWidgetAppManifest(widgetId: PortfolioWidgetId) {
  return ACCELERATOR_WIDGET_APP_MANIFESTS[widgetId];
}

export function listAcceleratorWidgetAppManifests() {
  return Object.values(ACCELERATOR_WIDGET_APP_MANIFESTS);
}

export function getAcceleratorWidgetAppCategoryLabel(category: AcceleratorWidgetAppCategory) {
  return CATEGORY_LABELS[category];
}
