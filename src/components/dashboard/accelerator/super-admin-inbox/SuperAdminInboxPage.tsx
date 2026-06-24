"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ChevronDown, Route, Shield } from "lucide-react";
import { SolutionsDashboardSidebar } from "@/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar";
import {
  AcceleratorWorkspaceDashboardShell,
  AcceleratorWorkspaceMobileNavigationButton,
  AcceleratorWorkspaceTopbar,
  AcceleratorWorkspaceUserChip,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  SuperAdminInboxPageData,
  SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import { computeSuperAdminInboxTriageCompleteness } from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { CapturePanel } from "./SuperAdminInboxCapturePanel";
import { inboxClassNames } from "./SuperAdminInboxTokens";
import { WorkQueuePanel } from "./SuperAdminInboxQueuePanel";

export function SuperAdminInboxPage({ data }: { data: SuperAdminInboxPageData }) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  function selectTenant(tenantSlug: string) {
    router.push(`/admin/accelerator/inbox?${new URLSearchParams({ tenantSlug }).toString()}`);
  }

  return (
    <AcceleratorWorkspaceDashboardShell
      mobileSidebar={<SolutionsDashboardSidebar activeItemId="inbox" presentation="drawer" runbookCount={countGeneratedRunbooks(data.workItems)} tenantSlug={data.selectedTenant.tenantSlug} />}
      mobileSidebarOpen={mobileSidebarOpen}
      onMobileSidebarClose={() => setMobileSidebarOpen(false)}
      sidebar={<SolutionsDashboardSidebar activeItemId="inbox" runbookCount={countGeneratedRunbooks(data.workItems)} tenantSlug={data.selectedTenant.tenantSlug} />}
      topbar={(
        <AcceleratorWorkspaceTopbar
          actions={<AcceleratorWorkspaceUserChip initials={data.platformAdminInitials} label={data.platformAdminEmail ?? "Superadmin"} />}
          context={["Accelerator"]}
          current="Inbox"
          leading={<AcceleratorWorkspaceMobileNavigationButton onClick={() => setMobileSidebarOpen(true)} />}
          scopeIcon={<Shield size={14} />}
          scopeLabel="Superadmin"
        />
      )}
    >
      <InboxOverview data={data} onTenantChange={selectTenant} />
    </AcceleratorWorkspaceDashboardShell>
  );
}

function countGeneratedRunbooks(items: readonly SuperAdminInboxWorkItem[]) {
  return items.filter((item) => Boolean(item.runbookArtifact)).length;
}

function InboxOverview({
  data,
  onTenantChange,
}: {
  data: SuperAdminInboxPageData;
  onTenantChange: (tenantSlug: string) => void;
}) {
  const [items, setItems] = useState<SuperAdminInboxWorkItem[]>([...data.workItems]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(data.workItems[0]?.id ?? null);
  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? items[0] ?? null,
    [items, selectedItemId],
  );

  function upsertItem(nextItem: SuperAdminInboxWorkItem) {
    setItems((current) => [
      nextItem,
      ...current.filter((item) => item.id !== nextItem.id),
    ]);
    setSelectedItemId(nextItem.id);
  }

  return (
    <div className={inboxClassNames.page}>
      <div className={inboxClassNames.pageGrid}>
        <Header
          data={data}
          itemCount={items.length}
          onTenantChange={onTenantChange}
          selectedItem={selectedItem}
        />
        {data.error ? <RuntimeError message={data.error} /> : null}
        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="grid content-start gap-6">
            <CapturePanel
              backendReady={data.backendConfigured && !data.error}
              defaultOpen={items.length === 0}
              memberOptions={data.memberOptions}
              onCaptured={upsertItem}
              selectedTenant={data.selectedTenant}
            />
            <TriageContractPanel selectedItem={selectedItem} />
          </aside>
          <WorkQueuePanel
            items={items}
            onPromoted={upsertItem}
            onSelect={setSelectedItemId}
            selectedItem={selectedItem}
            selectedTenant={data.selectedTenant}
          />
        </div>
      </div>
    </div>
  );
}

function TriageContractPanel({ selectedItem }: { selectedItem: SuperAdminInboxWorkItem | null }) {
  const completeness = computeSuperAdminInboxTriageCompleteness(selectedItem);
  return (
    <section className={inboxClassNames.panel}>
      <div className={inboxClassNames.panelHeader}>
        <div className="flex items-center gap-2 coarray-type-control font-medium coarray-ws-text-ink">
          <Route className="coarray-ws-text-muted" size={15} />
          Readiness
        </div>
        <p className={inboxClassNames.bodyText}>
          The selected work item is not automation-ready until these are explicit.
        </p>
      </div>
      <div className="grid gap-2 px-5 py-4">
        {completeness.fields.map((field) => (
          <div className="grid grid-cols-[18px_1fr_auto] items-center gap-2 rounded-[4px] border coarray-ws-border px-3 py-2" key={field.key}>
            <CheckCircle2 className={field.complete ? "coarray-ws-text-success" : "coarray-ws-text-faint"} size={14} />
            <span className="coarray-type-note coarray-ws-text-ink">{field.label}</span>
            <span className={inboxClassNames.mono}>{field.complete ? "set" : "missing"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Header({
  data,
  itemCount,
  onTenantChange,
  selectedItem,
}: {
  data: SuperAdminInboxPageData;
  itemCount: number;
  onTenantChange: (tenantSlug: string) => void;
  selectedItem: SuperAdminInboxWorkItem | null;
}) {
  return (
    <header className={inboxClassNames.header}>
      <div>
        <div className={inboxClassNames.headerMeta}>
          <strong className="font-medium coarray-ws-text-ink">{data.selectedTenant.tenantSlug}</strong>
          <span className="mx-2 coarray-ws-text-faint">/</span>
          Inbox
        </div>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <h1 className="coarray-type-page-title">Inbox</h1>
          <div className="flex flex-wrap items-center gap-2 pb-1.5">
            <HeaderChip label={`${itemCount} item${itemCount === 1 ? "" : "s"}`} />
            <HeaderChip label={selectedItem ? selectedItem.automationStage.replaceAll("_", " ") : "empty"} />
            <HeaderChip label="90-day handoff" />
          </div>
        </div>
        <p className="coarray-type-body mt-4 max-w-3xl">
          Capture manual EA work, preserve the shipped artifact, then graduate repeatable patterns into runbooks and handoff plans.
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

function HeaderChip({ label }: { label: string }) {
  return (
    <span className={inboxClassNames.monoPill}>
      {label}
    </span>
  );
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
    <label className="grid gap-1">
      <span className={inboxClassNames.caption}>Tenant</span>
      <span className="relative">
        <select
          className={inboxClassNames.formInput}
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
    <div className={`flex items-start gap-2 ${inboxClassNames.error}`}>
      <AlertTriangle className="mt-0.5 shrink-0" size={15} />
      <span>{message}</span>
    </div>
  );
}
