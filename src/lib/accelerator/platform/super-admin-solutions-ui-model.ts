import type {
  AcceleratorGeneratedAppArtifactSummary,
  AcceleratorSolutionAvailableWidget,
  AcceleratorSolutionsWorkspacePageData,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type { SolutionBuilderStatus as WorkspaceSolutionStatus } from "@/lib/accelerator/solutions-builder";
import type { AcceleratorWorkspaceEntityTableModel } from "@/lib/accelerator/workspace-table-primitives";
import {
  buildSuperAdminTemplateMetadata,
  resolveSuperAdminSolutionTemplate,
  resolveSuperAdminTemplateWidgetIds,
  SUPER_ADMIN_SOLUTION_TEMPLATES,
  type SuperAdminSolutionsIconId,
  type SuperAdminSolutionsTone,
  type SuperAdminSolutionTemplate,
  type SuperAdminSolutionTemplateId,
} from "./super-admin-solution-template-catalog";

export type SuperAdminSolutionsRecord = AcceleratorSolutionsWorkspacePageData["clientPortal"]["solutions"][number];
export type SuperAdminSolutionsTenantOption = AcceleratorSolutionsWorkspacePageData["clientPortal"]["tenantOptions"][number];
export type SuperAdminSolutionsFilter = "all" | "drafts" | "published" | "running";
export type SuperAdminSolutionsActionId = "create" | "import";
export type SuperAdminGeneratedArtifactIconId = "artifact" | "warning";
export type SuperAdminGeneratedArtifactStatus = AcceleratorGeneratedAppArtifactSummary["displayStatus"];
export { SUPER_ADMIN_SOLUTION_TEMPLATES };
export type { SuperAdminSolutionsIconId, SuperAdminSolutionsTone, SuperAdminSolutionTemplateId };

export type CreateSolutionFormState = {
  selectedWidgetIds: string[];
  solutionSlug: string;
  sourceKinds: string[];
  templateIntent: string;
  tenantSlug: string;
  title: string;
};

type SuperAdminSolutionsActionModel = { disabled?: boolean; iconId: SuperAdminSolutionsIconId; id: SuperAdminSolutionsActionId; label: string; title?: string; variant: "primary" | "secondary" };

export const SUPER_ADMIN_SOLUTIONS_COLUMNS = [
  { key: "solution", label: "Solution", width: "32%" },
  { key: "tenant", label: "Tenant", width: "20%" },
  { key: "status", label: "Status", width: "12%" },
  { key: "release", label: "Release", width: "10%" },
  { key: "lastRun", label: "Last run", width: "14%" },
  { key: "freshness", label: "Freshness", width: "12%" },
] as const;

export function buildSuperAdminSolutionsTopbarModel(data: AcceleratorSolutionsWorkspacePageData) {
  return {
    context: ["Accelerator"],
    current: "Solutions",
    scopeLabel: "Superadmin",
    userInitials: data.platformAdminInitials,
    userLabel: data.platformAdminEmail ?? "Platform admin",
  };
}

export function buildSuperAdminSolutionsPageHeaderModel(args: {
  busy: boolean;
  configured: boolean;
}) {
  return {
    actions: [
      {
        disabled: true,
        iconId: "upload",
        id: "import",
        label: "Import",
        title: "Import requires a dedicated accelerator.solution.import primitive before it can mutate data.",
        variant: "secondary",
      },
      {
        disabled: args.busy || !args.configured,
        iconId: "plus",
        id: "create",
        label: "New solution",
        variant: "primary",
      },
    ] satisfies SuperAdminSolutionsActionModel[],
    description: "Templates, tenant bindings, and instantiation runs",
    title: "Solutions",
  };
}

export function buildSuperAdminSolutionFilterTabs(
  solutions: readonly SuperAdminSolutionsRecord[],
) {
  return [
    { count: solutions.length, id: "all", label: "All" },
    { count: solutions.filter(isDraftLikeSolution).length, id: "drafts", label: "Drafts" },
    { count: solutions.filter(isPublishedLikeSolution).length, id: "published", label: "Published" },
    { count: solutions.filter((solution) => solution.status === "instantiated").length, id: "running", label: "Running" },
  ] satisfies readonly { count: number; id: SuperAdminSolutionsFilter; label: string }[];
}

export function filterSuperAdminSolutions(
  solutions: readonly SuperAdminSolutionsRecord[],
  activeFilterId: SuperAdminSolutionsFilter,
  query: string,
) {
  const normalized = query.trim().toLowerCase();
  return solutions.filter((solution) => {
    if (!matchesFilter(solution, activeFilterId)) return false;
    if (!normalized) return true;
    return [
      solution.title,
      solution.solutionSlug,
      solution.status,
      solution.objectClass,
      solution.sourceKinds.join(" "),
      solution.selectedWidgetIds.join(" "),
    ].join(" ").toLowerCase().includes(normalized);
  });
}

export function buildSuperAdminSolutionsTableModel(args: {
  solutions: readonly SuperAdminSolutionsRecord[];
  tenantName: string;
}): AcceleratorWorkspaceEntityTableModel<SuperAdminSolutionsIconId, WorkspaceSolutionStatus> {
  return {
    columns: SUPER_ADMIN_SOLUTIONS_COLUMNS,
    emptyMessage: "No solutions match this view. Create a draft to persist the first row.",
    minWidth: "860px",
    rows: args.solutions.map((solution) => ({
      cells: [
        {
          icon: {
            id: solution.status === "draft" ? "square-stack" : "check-circle",
            tone: solutionIconTone(solution.status),
          },
          kind: "entity",
          subtitle: solution.solutionSlug,
          title: solution.title,
        },
        {
          badge: {
            label: initialsForName(args.tenantName),
            tone: tenantBadgeTone(solution.status),
          },
          kind: "inlineEntity",
          label: args.tenantName,
        },
        { kind: "status", status: toWorkspaceStatus(solution.status) },
        { kind: "value", tone: "mono", value: formatReleaseLabel(solution) },
        { kind: "value", value: formatRelativeTime(solution.publishedAt ?? solution.updatedAt) },
        { kind: "value", value: formatFreshness(solution) },
      ],
      id: solution.solutionDesignSessionId,
    })),
  };
}

export const SUPER_ADMIN_GENERATED_ARTIFACT_COLUMNS = [
  { key: "artifact", label: "Artifact", width: "24%" },
  { key: "status", label: "Status", width: "11%" },
  { key: "lastRun", label: "Last run", width: "12%" },
  { key: "route", label: "Route", width: "17%" },
  { key: "operator", label: "Operator route", width: "15%" },
  { key: "logs", label: "Logs / errors", width: "21%" },
] as const;

export function buildSuperAdminGeneratedArtifactsTableModel(
  artifacts: readonly AcceleratorGeneratedAppArtifactSummary[],
): AcceleratorWorkspaceEntityTableModel<SuperAdminGeneratedArtifactIconId, SuperAdminGeneratedArtifactStatus> {
  return {
    columns: SUPER_ADMIN_GENERATED_ARTIFACT_COLUMNS,
    emptyMessage: "No generated app artifacts or directory generator runs have been recorded for this tenant.",
    minWidth: "1040px",
    rows: artifacts.map((artifact) => ({
      cells: [
        {
          icon: {
            id: artifact.displayStatus === "failed" ? "warning" : "artifact",
            tone: generatedArtifactIconTone(artifact.displayStatus),
          },
          kind: "entity",
          subtitle: `${artifact.scope.label} / ${shortId(artifact.invocationId)}`,
          title: `${artifact.appSlug ?? "app"} / ${artifact.artifactId ? shortId(artifact.artifactId) : "run-only"}`,
        },
        { kind: "status", status: artifact.displayStatus },
        { kind: "value", tone: "mono", value: formatTimestamp(artifact.lastRunAt) },
        {
          href: artifact.routePath,
          kind: "link",
          label: artifact.routePath ?? "not produced",
          tone: "mono",
        },
        {
          href: artifact.operatorRoutePath,
          kind: "link",
          label: artifact.operatorRoutePath ?? "not produced",
          tone: "mono",
        },
        {
          kind: "value",
          value: artifact.errorMessage ?? (artifact.logs.slice(0, 4).join(" / ") || "No persisted log entries"),
        },
      ],
      id: artifact.artifactId ?? artifact.invocationId,
    })),
  };
}

export function buildCreateSolutionDialogSeed(tenantName: string) {
  const title = `${tenantName} portal app`;
  return {
    selectedTemplateId: resolveSuperAdminSolutionTemplate(null).id,
    solutionSlug: slugifySuperAdminSolutionTitle(title),
    title,
  };
}

export function buildCreateSolutionDialogModel(args: {
  availableSourceKinds: readonly string[];
  availableWidgets: readonly AcceleratorSolutionAvailableWidget[];
  selectedTemplateId: SuperAdminSolutionTemplateId;
  selectedTenantSlug: string;
  solutionSlug: string;
  tenantOptions: readonly SuperAdminSolutionsTenantOption[];
  tenantName: string;
  title: string;
}) {
  const selectedTemplate = resolveSuperAdminSolutionTemplate(args.selectedTemplateId);
  const selectedTenant = args.tenantOptions.find((tenant) => tenant.tenantSlug === args.selectedTenantSlug)
    ?? args.tenantOptions[0]
    ?? { domains: [], initials: initialsForName(args.tenantName), tenantEnvironment: "production" as const, tenantId: "", tenantName: args.tenantName, tenantSlug: "" };
  const availableSourceKinds = new Set(args.availableSourceKinds);
  const sourceKinds = selectedTemplate.sourceKinds.filter((kind) => availableSourceKinds.has(kind));

  return {
    clientClassField: { label: "Object class", value: selectedTemplate.objectClass },
    description: "Creates a draft. You can publish it later.",
    footerActions: {
      cancel: "Cancel",
      create: "Create draft",
    },
    nameField: { label: "Name", value: args.title },
    selectedWidgetIds: resolveTemplateWidgetIds(selectedTemplate, args.availableWidgets),
    sourceKinds,
    templateGrid: {
      label: "Start from template",
      options: SUPER_ADMIN_SOLUTION_TEMPLATES,
      selectedTemplateId: selectedTemplate.id,
    },
    tenantField: {
      createDemoLabel: "Create demo tenant",
      domains: selectedTenant.domains,
      initials: selectedTenant.initials,
      label: "Tenant",
      options: args.tenantOptions,
      selectedTenantEnvironment: selectedTenant.tenantEnvironment,
      selectedTenantId: selectedTenant.tenantId,
      selectedTenantSlug: selectedTenant.tenantSlug,
      value: selectedTenant.tenantEnvironment === "demo"
        ? `${selectedTenant.tenantName} (Demo)`
        : selectedTenant.tenantName,
    },
    title: "New solution",
    validation: {
      canCreate: Boolean(args.title.trim() && selectedTenant.tenantSlug),
      solutionSlug: args.solutionSlug,
    },
  };
}

export function buildSuperAdminSolutionDraftRequestBody(args: {
  data: AcceleratorSolutionsWorkspacePageData;
  input: CreateSolutionFormState;
}) {
  const template = resolveSuperAdminSolutionTemplate(args.input.templateIntent);
  return {
    objectClass: template.objectClass,
    metadata: {
      createdFromSurface: "super_admin_solutions_dashboard",
      ...buildSuperAdminTemplateMetadata(template),
    },
    selectedWidgetIds: args.input.selectedWidgetIds,
    solutionSlug: args.input.solutionSlug,
    solutionType: template.portalKind,
    sourceKinds: args.input.sourceKinds,
    tenantSlug: args.input.tenantSlug,
    title: args.input.title,
  };
}

export function buildSuperAdminSolutionCreatedMessage(title: string) {
  return `Created ${title} through accelerator.solution.create_draft.`;
}

export function slugifySuperAdminSolutionTitle(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function resolveTemplateWidgetIds(
  template: SuperAdminSolutionTemplate,
  widgets: readonly AcceleratorSolutionAvailableWidget[],
) {
  return resolveSuperAdminTemplateWidgetIds(template, widgets);
}

function matchesFilter(solution: SuperAdminSolutionsRecord, filter: SuperAdminSolutionsFilter) {
  if (filter === "all") return true;
  if (filter === "drafts") return isDraftLikeSolution(solution);
  if (filter === "published") return isPublishedLikeSolution(solution);
  return solution.status === "instantiated";
}

function isDraftLikeSolution(solution: SuperAdminSolutionsRecord) {
  return solution.status === "draft" || solution.status === "validated";
}

function isPublishedLikeSolution(solution: SuperAdminSolutionsRecord) {
  return solution.status === "published" || solution.status === "instantiated";
}

function formatReleaseLabel(solution: SuperAdminSolutionsRecord) {
  const blueprintRelease = solution.blueprintRelease && typeof solution.blueprintRelease === "object" && !Array.isArray(solution.blueprintRelease)
    ? solution.blueprintRelease as { primitiveReleaseId?: unknown }
    : null;
  if (typeof blueprintRelease?.primitiveReleaseId === "string") {
    return blueprintRelease.primitiveReleaseId.replace("accelerator-release:", "v");
  }
  if (solution.blueprintReleaseId) return shortId(solution.blueprintReleaseId);
  return "draft";
}

function formatRelativeTime(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  const time = date.getTime();
  if (Number.isNaN(time)) return "-";
  const seconds = Math.max(1, Math.round((Date.now() - time) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function formatFreshness(solution: SuperAdminSolutionsRecord) {
  if (solution.status === "draft" || !solution.validation.ok) return "-";
  return formatRelativeTime(solution.updatedAt).replace(" ago", "");
}

function initialsForName(value: string) {
  const words = value.split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map((word) => word[0]?.toUpperCase()).join("");
  return initials || "SA";
}

function solutionIconTone(status: SuperAdminSolutionsRecord["status"]): SuperAdminSolutionsTone {
  if (status === "published" || status === "instantiated") return "success";
  if (status === "validated") return "info";
  if (status === "failed" || status === "archived") return "default";
  return "accent";
}

function tenantBadgeTone(status: SuperAdminSolutionsRecord["status"]): SuperAdminSolutionsTone {
  if (status === "published" || status === "instantiated") return "success";
  if (status === "validated") return "info";
  return "accent";
}

function toWorkspaceStatus(status: SuperAdminSolutionsRecord["status"]): WorkspaceSolutionStatus {
  switch (status) {
    case "archived":
      return "rolled_back";
    case "failed":
      return "failed";
    case "instantiated":
      return "instantiated";
    case "published":
      return "published";
    case "validated":
      return "ready";
    case "draft":
    default:
      return "draft";
  }
}

function generatedArtifactIconTone(status: SuperAdminGeneratedArtifactStatus) {
  if (status === "published" || status === "generated" || status === "succeeded") return "success";
  if (status === "started") return "info";
  return "default";
}

function formatTimestamp(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function shortId(value: string) {
  const parts = value.split("_").filter(Boolean);
  return parts.at(-1)?.slice(0, 6) ?? value.slice(0, 6);
}
