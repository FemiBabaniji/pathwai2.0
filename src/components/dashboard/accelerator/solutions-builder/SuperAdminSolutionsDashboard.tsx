"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle2, Plus, Shield, SquareStack, Upload } from "lucide-react";
import {
  AcceleratorWorkspaceDashboardShell,
  AcceleratorWorkspaceIndexTableSurface,
  AcceleratorWorkspaceMobileNavigationButton,
  AcceleratorWorkspaceTopbar,
  AcceleratorWorkspaceUserChip,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { buildSuperAdminSolutionDesignHref } from "@/lib/accelerator/workspace-pages/solutions-routes";
import { SolutionBuilderStatus } from "@/components/dashboard/accelerator/solutions-builder/SolutionBuilderPrimitives";
import type { SolutionBuilderStatus as WorkspaceSolutionStatus } from "@/lib/accelerator/solutions-builder";
import {
  buildSuperAdminSolutionCreatedMessage,
  buildSuperAdminSolutionDraftRequestBody,
  buildSuperAdminSolutionFilterTabs,
  buildSuperAdminSolutionsPageHeaderModel,
  buildSuperAdminSolutionsTableModel,
  buildSuperAdminSolutionsTopbarModel,
  filterSuperAdminSolutions,
  type CreateSolutionFormState,
  type SuperAdminSolutionsActionId,
  type SuperAdminSolutionsFilter,
  type SuperAdminSolutionsIconId,
  type SuperAdminSolutionsRecord,
  type SuperAdminSolutionsTenantOption,
} from "@/lib/accelerator/platform/super-admin-solutions-ui-model";
import type { AcceleratorTenantDomainProvisioningSummary } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { CreateSolutionDialog } from "./CreateSolutionDialog";
import { SuperAdminGeneratedAppArtifactsSurface } from "./SuperAdminGeneratedAppArtifactsSurface";
import { SolutionsDashboardSidebar } from "./SuperAdminSolutionsDashboardSidebar";

type CreateDemoTenantInput = {
  additionalHostnames: string;
  name: string;
  primaryHostname: string;
  slug: string;
};
type VerifyTenantDomainInput = { hostname: string; tenantId: string; tenantSlug: string };
type VerifyTenantDomainPayload = {
  domain?: AcceleratorTenantDomainProvisioningSummary;
  error?: string | null;
  ready?: boolean;
};
type TenantOptionsUpdater = (
  updater: (current: readonly SuperAdminSolutionsTenantOption[]) => readonly SuperAdminSolutionsTenantOption[],
) => void;

export function SuperAdminSolutionsDashboard({
  data,
}: {
  data: AcceleratorSolutionsWorkspacePageData;
}) {
  const controller = useSuperAdminSolutionsDashboardController(data);
  return <SuperAdminSolutionsDashboardView controller={controller} data={data} />;
}

function useSuperAdminSolutionsDashboardController(data: AcceleratorSolutionsWorkspacePageData) {
  const router = useRouter();
  const [solutions, setSolutions] = useState<readonly SuperAdminSolutionsRecord[]>(data.clientPortal.solutions);
  const [tenantOptions, setTenantOptions] = useState<readonly SuperAdminSolutionsTenantOption[]>(data.clientPortal.tenantOptions);
  const [activeFilterId, setActiveFilterId] = useState<SuperAdminSolutionsFilter>("all");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(data.backend.error);
  const [busy, setBusy] = useState(false);
  const dashboardModel = useSuperAdminSolutionsDashboardModel({
    activeFilterId,
    busy,
    data,
    query,
    solutions,
  });
  const tenantActions = useSuperAdminTenantActions({ data, setStatusMessage, setTenantOptions });

  async function createSolution(input: CreateSolutionFormState) {
    setBusy(true);
    setStatusMessage(null);
    try {
      const response = await postSolutionDraft(data, input);
      const payload = await response.json() as { error?: string; solution?: SuperAdminSolutionsRecord; tenant?: { slug?: string } };
      if (!response.ok || !payload.solution) throw new Error(payload.error ?? "Failed to create solution.");
      setSolutions((current) => [payload.solution as SuperAdminSolutionsRecord, ...current.filter((item) => item.solutionSlug !== payload.solution?.solutionSlug)]);
      setActiveFilterId("all");
      setDialogOpen(false);
      setStatusMessage(buildSuperAdminSolutionCreatedMessage(payload.solution.title));
      router.push(buildSuperAdminSolutionDesignHref(payload.tenant?.slug ?? input.tenantSlug, payload.solution.solutionSlug));
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to create solution.");
    } finally {
      setBusy(false);
    }
  }

  return {
    activeFilterId,
    busy,
    createSolution,
    dialogOpen,
    mobileSidebarOpen,
    query,
    setActiveFilterId,
    setDialogOpen,
    setMobileSidebarOpen,
    setQuery,
    solutions,
    statusMessage,
    tenantOptions,
    ...dashboardModel,
    ...tenantActions,
  };
}

function useSuperAdminTenantActions({
  data,
  setStatusMessage,
  setTenantOptions,
}: {
  data: AcceleratorSolutionsWorkspacePageData;
  setStatusMessage: (value: string | null) => void;
  setTenantOptions: TenantOptionsUpdater;
}) {
  async function createDemoTenant(input: CreateDemoTenantInput) {
    setStatusMessage(null);
    const response = await postDemoTenant(data, input);
    const payload = await response.json() as { error?: string; tenant?: SuperAdminSolutionsTenantOption };
    if (!response.ok || !payload.tenant) throw new Error(payload.error ?? "Failed to create demo tenant.");
    setTenantOptions((current) => [
      payload.tenant as SuperAdminSolutionsTenantOption,
      ...current.filter((item) => item.tenantSlug !== payload.tenant?.tenantSlug),
    ]);
    setStatusMessage(buildCreatedDemoTenantMessage(payload.tenant));
    return payload.tenant;
  }

  async function verifyTenantDomain(input: VerifyTenantDomainInput) {
    const response = await postTenantDomainVerification(data, input);
    const payload = await response.json() as VerifyTenantDomainPayload;
    if (!response.ok || !payload.domain || payload.ready !== true) {
      throw new Error(payload.error ?? "DNS verification is still pending for this custom domain.");
    }
    setTenantOptions((current) => current.map((tenant) => (
      tenant.tenantId === input.tenantId || tenant.tenantSlug === input.tenantSlug
        ? replaceTenantDomain(tenant, payload.domain!)
        : tenant
    )));
    setStatusMessage(`${payload.domain.hostname} is verified and active.`);
    return payload.domain;
  }

  return { createDemoTenant, verifyTenantDomain };
}

function useSuperAdminSolutionsDashboardModel(args: {
  activeFilterId: SuperAdminSolutionsFilter;
  busy: boolean;
  data: AcceleratorSolutionsWorkspacePageData;
  query: string;
  solutions: readonly SuperAdminSolutionsRecord[];
}) {
  const topbarModel = useMemo(() => buildSuperAdminSolutionsTopbarModel(args.data), [args.data]);
  const headerModel = useMemo(
    () => buildSuperAdminSolutionsPageHeaderModel({ busy: args.busy, configured: args.data.backend.configured }),
    [args.busy, args.data.backend.configured],
  );
  const filterTabs = useMemo(() => buildSuperAdminSolutionFilterTabs(args.solutions), [args.solutions]);
  const visibleSolutions = useMemo(
    () => filterSuperAdminSolutions(args.solutions, args.activeFilterId, args.query),
    [args.activeFilterId, args.query, args.solutions],
  );
  const tableModel = useMemo(
    () => buildSuperAdminSolutionsTableModel({ solutions: visibleSolutions, tenantName: args.data.tenantName }),
    [args.data.tenantName, visibleSolutions],
  );
  const indexSurfaceModel = useMemo(() => ({
    header: headerModel,
    table: tableModel,
    toolbar: { filters: filterTabs },
  }), [filterTabs, headerModel, tableModel]);

  return { indexSurfaceModel, topbarModel };
}

function SuperAdminSolutionsDashboardView({
  controller,
  data,
}: {
  controller: ReturnType<typeof useSuperAdminSolutionsDashboardController>;
  data: AcceleratorSolutionsWorkspacePageData;
}) {
  return (
    <AcceleratorWorkspaceDashboardShell
      mobileSidebar={<SolutionsDashboardSidebar presentation="drawer" solutionCount={controller.solutions.length} tenantSlug={data.tenantSlug} />}
      mobileSidebarOpen={controller.mobileSidebarOpen}
      onMobileSidebarClose={() => controller.setMobileSidebarOpen(false)}
      sidebar={<SolutionsDashboardSidebar solutionCount={controller.solutions.length} tenantSlug={data.tenantSlug} />}
      topbar={(
        <AcceleratorWorkspaceTopbar
          actions={(
            <AcceleratorWorkspaceUserChip
              initials={controller.topbarModel.userInitials}
              label={controller.topbarModel.userLabel}
            />
          )}
          context={controller.topbarModel.context}
          current={controller.topbarModel.current}
          leading={<AcceleratorWorkspaceMobileNavigationButton onClick={() => controller.setMobileSidebarOpen(true)} />}
          scopeIcon={<Shield size={14} />}
          scopeLabel={controller.topbarModel.scopeLabel}
        />
      )}
    >
      <AcceleratorWorkspaceIndexTableSurface<
        SuperAdminSolutionsFilter,
        SuperAdminSolutionsActionId,
        SuperAdminSolutionsIconId,
        SuperAdminSolutionsIconId,
        WorkspaceSolutionStatus
      >
        activeFilterId={controller.activeFilterId}
        iconForAction={renderActionIcon}
        iconForTable={renderTableIcon}
        model={controller.indexSurfaceModel}
        notice={controller.statusMessage}
        onAction={(actionId) => {
          if (actionId === "create") controller.setDialogOpen(true);
        }}
        onFilterChange={controller.setActiveFilterId}
        onSearchChange={controller.setQuery}
        renderStatus={renderTableStatus}
        searchValue={controller.query}
      />
      <SuperAdminGeneratedAppArtifactsSurface artifacts={data.generatedArtifacts} />
      {controller.dialogOpen ? (
        <CreateSolutionDialog
          availableSourceKinds={data.clientPortal.availableSourceKinds}
          availableWidgets={data.clientPortal.availableWidgets}
          busy={controller.busy}
          onClose={() => controller.setDialogOpen(false)}
          onCreate={controller.createSolution}
          onCreateDemoTenant={controller.createDemoTenant}
          onVerifyTenantDomain={controller.verifyTenantDomain}
          tenantName={data.tenantName}
          tenantOptions={controller.tenantOptions}
          tenantSlug={data.tenantSlug}
        />
      ) : null}
    </AcceleratorWorkspaceDashboardShell>
  );
}

function replaceTenantDomain(
  tenant: SuperAdminSolutionsTenantOption,
  domain: AcceleratorTenantDomainProvisioningSummary,
): SuperAdminSolutionsTenantOption {
  const domains = tenant.domains.some((entry) => entry.hostname === domain.hostname)
    ? tenant.domains.map((entry) => (entry.hostname === domain.hostname ? domain : entry))
    : [...tenant.domains, domain];
  return { ...tenant, domains };
}

function parseHostnameList(value: string) {
  return value
    .split(/[\n,]+/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildCreatedDemoTenantMessage(tenant: SuperAdminSolutionsTenantOption) {
  const pendingCustomDomains = tenant.domains.filter(isPendingCustomDomain);
  if (pendingCustomDomains.length === 0) {
    return `Created demo tenant ${tenant.tenantName} through the tenant provisioning API.`;
  }
  const hostnames = pendingCustomDomains.map((domain) => domain.hostname).join(", ");
  const dnsTargets = Array.from(new Set(
    pendingCustomDomains
      .map((domain) => domain.dnsTarget)
      .filter((value): value is string => Boolean(value)),
  ));
  const targetLabel = dnsTargets.length > 0 ? ` Target: ${dnsTargets.join(", ")}.` : "";
  return `Created demo tenant ${tenant.tenantName}. DNS verification pending for ${hostnames}.${targetLabel}`;
}

function isPendingCustomDomain(domain: AcceleratorTenantDomainProvisioningSummary) {
  return domain.kind === "custom" && domain.sslStatus !== "active";
}

function postSolutionDraft(
  data: AcceleratorSolutionsWorkspacePageData,
  input: CreateSolutionFormState,
) {
  return fetch(data.backend.apiBasePath, {
    body: JSON.stringify(buildSuperAdminSolutionDraftRequestBody({ data, input })),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
}

function postDemoTenant(
  data: AcceleratorSolutionsWorkspacePageData,
  input: CreateDemoTenantInput,
) {
  return fetch(data.backend.tenantApiPath, {
    body: JSON.stringify({
      additionalHostnames: parseHostnameList(input.additionalHostnames),
      name: input.name,
      primaryHostname: input.primaryHostname || undefined,
      slug: input.slug || undefined,
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
}

function postTenantDomainVerification(
  data: AcceleratorSolutionsWorkspacePageData,
  input: VerifyTenantDomainInput,
) {
  return fetch(`${data.backend.tenantApiPath}/domains/verify`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
}

function renderActionIcon(iconId: SuperAdminSolutionsIconId) {
  if (iconId === "upload") return <Upload size={14} />;
  return <Plus size={14} />;
}

function renderTableIcon(iconId: SuperAdminSolutionsIconId) {
  if (iconId === "check-circle") return <CheckCircle2 size={19} />;
  return <SquareStack size={19} />;
}

function renderTableStatus(status: WorkspaceSolutionStatus) {
  return <SolutionBuilderStatus size="table" status={status} />;
}
