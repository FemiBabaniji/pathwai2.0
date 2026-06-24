"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ChevronDown, Shield } from "lucide-react";
import { SolutionsDashboardSidebar } from "@/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar";
import {
  PrimitiveModuleCatalog,
  resolveInitialModuleId,
} from "@/components/dashboard/accelerator/super-admin-primitives/PrimitiveModuleDrilldown";
import { DocumentLayerPrimitiveSublist } from "@/components/dashboard/accelerator/super-admin-primitives/DocumentLayerPrimitiveSublist";
import { PrimitiveRuns, TenantModuleList } from "@/components/dashboard/accelerator/super-admin-primitives/PrimitiveModuleLists";
import { primitivesClassNames } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import {
  AcceleratorWorkspaceDashboardShell,
  AcceleratorWorkspaceMobileNavigationButton,
  AcceleratorWorkspaceTopbar,
  AcceleratorWorkspaceUserChip,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  SuperAdminPrimitiveModule,
  SuperAdminPrimitivesPageData,
} from "@/lib/accelerator/platform/super-admin-primitives";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type PrimitivesActiveItemId = "directory" | "document-layer" | "primitives";
type PrimitivesView = "document-layer" | "module" | "modules";

export function SuperAdminPrimitivesPage({
  activeItemId = "primitives",
  data,
  initialModuleHint = null,
}: {
  activeItemId?: PrimitivesActiveItemId;
  data: SuperAdminPrimitivesPageData;
  initialModuleHint?: string | null;
}) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const view: PrimitivesView = activeItemId === "document-layer"
    ? "document-layer"
    : initialModuleHint
      ? "module"
      : "modules";

  function selectTenant(tenantSlug: string) {
    const params = new URLSearchParams({ tenantSlug });
    if (activeItemId === "directory") params.set("primitive", "directory");
    if (activeItemId === "document-layer") params.set("primitive", "document-layer");
    router.push(`/admin/accelerator/primitives?${params.toString()}`);
  }

  return (
    <AcceleratorWorkspaceDashboardShell
      mobileSidebar={<SolutionsDashboardSidebar activeItemId={activeItemId} presentation="drawer" tenantSlug={data.selectedTenant.tenantSlug} />}
      mobileSidebarOpen={mobileSidebarOpen}
      onMobileSidebarClose={() => setMobileSidebarOpen(false)}
      sidebar={<SolutionsDashboardSidebar activeItemId={activeItemId} tenantSlug={data.selectedTenant.tenantSlug} />}
      topbar={(
        <AcceleratorWorkspaceTopbar
          actions={<AcceleratorWorkspaceUserChip initials={data.platformAdminInitials} label={data.platformAdminEmail ?? "Superadmin"} />}
          context={["Accelerator"]}
          current={primitiveTopbarLabel(activeItemId)}
          leading={<AcceleratorWorkspaceMobileNavigationButton onClick={() => setMobileSidebarOpen(true)} />}
          scopeIcon={<Shield size={14} />}
          scopeLabel="Superadmin"
        />
      )}
    >
      <PrimitivesOverview data={data} initialModuleHint={initialModuleHint} onTenantChange={selectTenant} view={view} />
    </AcceleratorWorkspaceDashboardShell>
  );
}

function PrimitivesOverview({
  data,
  initialModuleHint,
  onTenantChange,
  view,
}: {
  data: SuperAdminPrimitivesPageData;
  initialModuleHint?: string | null;
  onTenantChange: (tenantSlug: string) => void;
  view: PrimitivesView;
}) {
  const initialModuleId = resolveInitialModuleId(data.modules, initialModuleHint);
  const visibleModules = view === "module"
    ? data.modules.filter((module) => module.id === initialModuleId)
    : data.modules;
  const visibleRuns = view === "module"
    ? data.recentRuns.filter((run) => run.functionId === initialModuleId)
    : data.recentRuns;
  const selectedModule = visibleModules[0] ?? null;
  return (
    <div className={primitivesClassNames.page}>
      <div className={primitivesClassNames.pageGrid}>
        {view === "document-layer" ? null : (
          <Header data={data} onTenantChange={onTenantChange} selectedModule={selectedModule} view={view} />
        )}
        {data.error ? <RuntimeError message={data.error} /> : null}
        {view === "document-layer" ? (
          <section className={primitivesClassNames.section}>
            <DocumentLayerPrimitiveSublist data={data.documentLayer} defaultExpanded />
          </section>
        ) : view === "module" ? (
          <>
            <PrimitiveModuleCatalog
              initialModuleId={initialModuleId}
              key={initialModuleId ?? "module-catalog"}
              modules={visibleModules.length > 0 ? visibleModules : data.modules}
              selectedTenant={data.selectedTenant}
              tenantOptions={data.tenantOptions}
            />
            <PrimitiveRuns runs={visibleRuns} />
          </>
        ) : (
          <TenantModuleList documentLayer={data.documentLayer} modules={visibleModules} runs={data.recentRuns} />
        )}
      </div>
    </div>
  );
}

function Header({
  data,
  onTenantChange,
  selectedModule,
  view,
}: {
  data: SuperAdminPrimitivesPageData;
  onTenantChange: (tenantSlug: string) => void;
  selectedModule: SuperAdminPrimitiveModule | null;
  view: PrimitivesView;
}) {
  const title = primitivesPageTitle({ selectedModule, view });
  const description = primitivesPageDescription(view);
  return (
    <header className={primitivesClassNames.header}>
      <div>
        <div className={primitivesClassNames.headerMeta}>
          <strong className="font-medium coarray-ws-text-ink">{data.selectedTenant.tenantSlug}</strong>
          <span className="mx-2 coarray-ws-text-faint">/</span>
          {primitivesHeaderMeta(view)}
        </div>
        <h1 className={primitivesClassNames.title}>{title}</h1>
        <p className="coarray-type-body mt-3 max-w-[760px]">
          {description}
        </p>
      </div>
      <TenantSelect
        onChange={onTenantChange}
        selectedTenant={data.selectedTenant}
        tenantOptions={data.tenantOptions}
      />
    </header>
  );
}

function primitiveTopbarLabel(activeItemId: PrimitivesActiveItemId) {
  if (activeItemId === "directory") return "Directory";
  if (activeItemId === "document-layer") return "Document layer";
  return "Primitives";
}

function primitivesHeaderMeta(view: PrimitivesView) {
  if (view === "document-layer") return "Document layer";
  if (view === "module") return "Drill-down";
  return "Primitives";
}

function primitivesPageTitle({
  selectedModule,
  view,
}: {
  selectedModule: SuperAdminPrimitiveModule | null;
  view: PrimitivesView;
}) {
  if (view === "document-layer") return "Document layer";
  if (view === "module") return selectedModule?.label ?? "Primitive drill-down";
  return "Primitive modules";
}

function primitivesPageDescription(view: PrimitivesView) {
  if (view === "document-layer") {
    return "Configure the document-to-data-layer primitive sublist for tenant members.";
  }
  if (view === "module") {
    return "Inspect the selected primitive, its runtime connection, and the server-side run set.";
  }
  return "Modules set up for this tenant, grouped into reusable primitive sublists.";
}

function TenantSelect({
  onChange,
  selectedTenant,
  tenantOptions,
}: {
  onChange: (tenantSlug: string) => void;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  return (
    <label className={primitivesClassNames.field}>
      <span className={primitivesClassNames.caption}>Tenant</span>
      <span className="relative">
        <select
          className={primitivesClassNames.select}
          onChange={(event) => onChange(event.target.value)}
          value={selectedTenant.tenantSlug}
        >
          {tenantOptions.map((tenant) => (
            <option key={tenant.tenantSlug} value={tenant.tenantSlug}>
              {tenant.tenantName}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 coarray-ws-text-faint" size={14} />
      </span>
    </label>
  );
}

function RuntimeError({ message }: { message: string }) {
  return (
    <div className="coarray-type-note flex items-start gap-2 rounded-[4px] border coarray-ws-border-danger coarray-ws-danger-surface px-5 py-4 coarray-ws-text-danger">
      <AlertTriangle className="mt-0.5 shrink-0" size={15} />
      <span>{message}</span>
    </div>
  );
}
