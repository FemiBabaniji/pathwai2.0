"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, ChevronDown, ChevronRight, Plus, Shield } from "lucide-react";
import { SolutionsDashboardSidebar } from "@/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar";
import { primitivesClassNames } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import {
  AcceleratorWorkspaceDashboardShell,
  AcceleratorWorkspaceMobileNavigationButton,
  AcceleratorWorkspaceTopbar,
  AcceleratorWorkspaceUserChip,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { DrilldownSection } from "@/components/dashboard/accelerator/super-admin-inbox/SuperAdminInboxDisclosure";
import {
  buildRunbookFunctionContract,
  formatToken,
  readHandoff,
  readRunbook,
} from "@/components/dashboard/accelerator/super-admin-inbox/SuperAdminInboxRunbookArtifacts";
import { PromptFunctionFlowEditor } from "@/components/dashboard/accelerator/super-admin-runbooks/PromptFunctionFlowEditor";
import { runbookClassNames } from "@/components/dashboard/accelerator/super-admin-runbooks/SuperAdminRunbooksTokens";
import type { SuperAdminRunbooksPageData } from "@/lib/accelerator/platform/super-admin-runbooks";
import type { SuperAdminInboxWorkItem } from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export function SuperAdminRunbooksPage({ data }: { data: SuperAdminRunbooksPageData }) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [runbooks, setRunbooks] = useState<SuperAdminInboxWorkItem[]>([...data.runbooks]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = useMemo(
    () => runbooks.find((item) => item.id === selectedId) ?? null,
    [runbooks, selectedId],
  );
  const handoffCount = runbooks.filter((item) => Boolean(item.handoffPlan)).length;

  function updateRunbook(nextItem: SuperAdminInboxWorkItem) {
    setRunbooks((current) => current.map((item) => item.id === nextItem.id ? nextItem : item));
    setSelectedId(nextItem.id);
  }

  function selectTenant(tenantSlug: string) {
    router.push(`/admin/accelerator/runbooks?${new URLSearchParams({ tenantSlug }).toString()}`);
  }

  return (
    <AcceleratorWorkspaceDashboardShell
      mobileSidebar={<SolutionsDashboardSidebar activeItemId="runbooks" presentation="drawer" runbookCount={runbooks.length} tenantSlug={data.selectedTenant.tenantSlug} />}
      mobileSidebarOpen={mobileSidebarOpen}
      onMobileSidebarClose={() => setMobileSidebarOpen(false)}
      sidebar={<SolutionsDashboardSidebar activeItemId="runbooks" runbookCount={runbooks.length} tenantSlug={data.selectedTenant.tenantSlug} />}
      topbar={(
        <AcceleratorWorkspaceTopbar
          actions={<AcceleratorWorkspaceUserChip initials={data.platformAdminInitials} label={data.platformAdminEmail ?? "Superadmin"} />}
          context={["Accelerator"]}
          current="Runbooks"
          leading={<AcceleratorWorkspaceMobileNavigationButton onClick={() => setMobileSidebarOpen(true)} />}
          scopeIcon={<Shield size={14} />}
          scopeLabel="Superadmin"
        />
      )}
    >
      <main className={runbookClassNames.page}>
        <div className={runbookClassNames.pageGrid}>
          <RunbooksHeader
            data={data}
            handoffCount={handoffCount}
            onBack={selectedItem ? () => setSelectedId(null) : null}
            runbookCount={runbooks.length}
            selectedItem={selectedItem}
            onTenantChange={selectTenant}
          />
          {data.error ? <RuntimeError message={data.error} /> : null}
          {selectedItem ? (
            <RunbookDetail
              item={selectedItem}
              onUpdated={updateRunbook}
              selectedTenantSlug={data.selectedTenant.tenantSlug}
            />
          ) : (
            <RunbooksTable
              items={runbooks}
              onSelect={setSelectedId}
              tenantSlug={data.selectedTenant.tenantSlug}
            />
          )}
        </div>
      </main>
    </AcceleratorWorkspaceDashboardShell>
  );
}

function RunbooksHeader({
  data,
  handoffCount,
  onBack,
  runbookCount,
  selectedItem,
  onTenantChange,
}: {
  data: SuperAdminRunbooksPageData;
  handoffCount: number;
  onBack: (() => void) | null;
  runbookCount: number;
  selectedItem: SuperAdminInboxWorkItem | null;
  onTenantChange: (tenantSlug: string) => void;
}) {
  const selectedRunbook = readRunbook(selectedItem?.runbookArtifact ?? null);
  const selectedTitleParts = splitRunbookTitle(selectedRunbook?.workflowName ?? null);
  return (
    <header className={runbookClassNames.header}>
      <div className="min-w-0">
        <div className={runbookClassNames.headerMeta}>
          <strong className="font-medium coarray-ws-text-ink">{data.selectedTenant.tenantSlug}</strong>
          <span className="mx-2 coarray-ws-text-faint">/</span>
          {selectedItem ? "Runbook" : "Runbooks"}
        </div>
        <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
          <h1 className={selectedItem ? "max-w-5xl truncate whitespace-nowrap text-[40px] font-medium leading-[46px] tracking-[0] coarray-ws-text-ink" : runbookClassNames.title}>
            {selectedTitleParts.title}
          </h1>
          {selectedItem ? (
            <>
              <HeaderChip label={formatToken(selectedRunbook?.owner ?? "hybrid")} />
              {selectedItem.handoffPlan ? <HeaderChip label="handoff-ready" /> : null}
            </>
          ) : (
            <>
              <HeaderChip label={`${runbookCount} generated`} />
              <HeaderChip label={`${handoffCount} handoff-ready`} />
              <Link
                aria-label="Add runbook"
                className="inline-grid h-9 w-9 place-items-center rounded-[4px] coarray-ws-primary-control transition"
                href={`/admin/accelerator/inbox?tenantSlug=${encodeURIComponent(data.selectedTenant.tenantSlug)}`}
                title="Add runbook"
              >
                <Plus aria-hidden="true" size={17} />
              </Link>
            </>
          )}
        </div>
        <p className="coarray-type-body mt-2 max-w-[760px]">
          {selectedItem ? selectedItem.requestedOutcome : "Turn repeated EA work into a governed prompt function."}
        </p>
        {selectedItem && selectedTitleParts.metadata ? (
          <div className="mt-2 coarray-type-mono coarray-ws-text-faint">{selectedTitleParts.metadata}</div>
        ) : null}
      </div>
      <div className="grid gap-4 lg:w-[320px] lg:justify-self-end">
        <div className="h-6 text-right">
          {onBack ? (
            <button className="coarray-type-note font-medium coarray-ws-text-muted transition hover:coarray-ws-text-ink" onClick={onBack} type="button">Back to runbooks</button>
          ) : null}
        </div>
        <TenantSelect
          onChange={onTenantChange}
          selectedTenant={data.selectedTenant}
          tenantOptions={data.tenantOptions}
        />
      </div>
    </header>
  );
}

function RunbooksTable({
  items,
  onSelect,
  tenantSlug,
}: {
  items: readonly SuperAdminInboxWorkItem[];
  onSelect: (id: string) => void;
  tenantSlug: string;
}) {
  if (items.length === 0) {
    return <EmptyRunbooks tenantSlug={tenantSlug} />;
  }
  return (
    <section className={primitivesClassNames.section}>
      <h2 className="coarray-type-caption coarray-ws-text-faint">Runbook modules</h2>
      <div className="grid gap-2">
        {items.map((item) => {
          const runbook = readRunbook(item.runbookArtifact);
          const titleParts = splitRunbookTitle(runbook?.workflowName ?? item.title);
          return (
            <div className={primitivesClassNames.moduleCard} key={item.id}>
              <button
                className={primitivesClassNames.moduleButton}
                onClick={() => onSelect(item.id)}
                type="button"
              >
                <div className="min-w-0">
                  <div className={primitivesClassNames.moduleSummary}>
                    <ChevronRight className="shrink-0 coarray-ws-text-muted transition" size={15} />
                    <BookOpen className="shrink-0 coarray-ws-text-muted" size={14} />
                    <span className="coarray-type-control truncate font-medium coarray-ws-text-ink">{titleParts.title}</span>
                    {item.handoffPlan ? <HeaderChip label="handoff-ready" /> : null}
                  </div>
                  <p className={primitivesClassNames.moduleDescription}>{item.requestedOutcome}</p>
                </div>
                <div className="text-left md:text-right">
                  <div className="coarray-type-mono coarray-ws-text-ink">{formatToken(runbook?.owner ?? "hybrid")}</div>
                  <div className="coarray-type-caption mt-1 coarray-ws-text-faint">{item.memberLabel ?? "Tenant-wide"} · {formatShortDate(item.updatedAt)}</div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RunbookDetail({
  item,
  onUpdated,
  selectedTenantSlug,
}: {
  item: SuperAdminInboxWorkItem;
  onUpdated: (item: SuperAdminInboxWorkItem) => void;
  selectedTenantSlug: string;
}) {
  const [open, setOpen] = useState<"advanced" | null>(null);
  const runbook = readRunbook(item.runbookArtifact);
  const handoff = readHandoff(item.handoffPlan);
  if (!runbook) return null;
  const functionContract = buildRunbookFunctionContract({
    expectedArtifact: item.triage.expectedArtifact,
    runbook,
  });
  return (
    <section className="grid gap-5">
      <div className="grid gap-5">
        <PromptFunctionFlowEditor
          contract={functionContract}
          item={item}
          onUpdated={onUpdated}
          selectedTenantSlug={selectedTenantSlug}
        />
        <DrilldownSection
          meta="SOP, approvals, handoff"
          open={open === "advanced"}
          title="Advanced"
          onToggle={() => setOpen((current) => current === "advanced" ? null : "advanced")}
        >
          <CompactColumns
            columns={[
              ["SOP", runbook.stepByStepSop],
              ["Required inputs", runbook.requiredInputs],
              ["Approval points", runbook.approvalPoints],
              ["Failure cases", runbook.failureCases],
              ["Handoff", handoff ? handoff.trainingChecklist : ["Generate handoff after the prompt function is stable."]],
            ]}
          />
        </DrilldownSection>
      </div>
    </section>
  );
}

function CompactColumns({ columns }: { columns: readonly [string, readonly string[]][] }) {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      {columns.map(([title, items]) => (
        <div className={runbookClassNames.detailPanel} key={title}>
          <div className={sectionLabelClassName}>{title}</div>
          <NumberedList items={items} />
        </div>
      ))}
    </div>
  );
}

function NumberedList({ items }: { items: readonly string[] }) {
  if (items.length === 0) return <p className="coarray-type-caption mt-2 coarray-ws-text-faint">Nothing recorded.</p>;
  return (
    <ol className="mt-2 grid gap-1">
      {items.map((item, index) => (
        <li className="grid grid-cols-[20px_1fr] gap-2 coarray-type-caption" key={`${item}-${index}`}>
          <span className="coarray-type-mono coarray-ws-text-faint">{index + 1}</span>
          <span className="coarray-ws-text-ink">{item}</span>
        </li>
      ))}
    </ol>
  );
}

function EmptyRunbooks({ tenantSlug }: { tenantSlug: string }) {
  return (
    <section className={runbookClassNames.emptyPanel}>
      <div>
        <div className={runbookClassNames.titleSmall}>Create the first runbook from Inbox</div>
        <p className="coarray-type-note mt-2 coarray-ws-text-muted">Capture EA work, record the shipped outcome, then generate a reusable SOP.</p>
        <Link className="mt-5 inline-flex h-10 items-center rounded-[4px] coarray-ws-primary-control px-4 coarray-type-control transition" href={`/admin/accelerator/inbox?tenantSlug=${encodeURIComponent(tenantSlug)}`}>Open Inbox</Link>
      </div>
    </section>
  );
}

function HeaderChip({ label }: { label: string }) {
  return <span className="rounded-[4px] border coarray-ws-border coarray-ws-surface px-2 py-1 coarray-type-mono coarray-ws-text-muted">{label}</span>;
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
    <label className={runbookClassNames.field}>
      <span className={runbookClassNames.caption}>Tenant</span>
      <span className="relative">
        <select className={runbookClassNames.select} onChange={(event) => onChange(event.target.value)} value={selectedTenant.tenantSlug}>
          {tenantOptions.map((tenant) => <option key={tenant.tenantSlug} value={tenant.tenantSlug}>{tenant.tenantName}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 coarray-ws-text-faint" size={14} />
      </span>
    </label>
  );
}

function RuntimeError({ message }: { message: string }) {
  return (
    <div className="coarray-type-note flex items-start gap-2 rounded-[4px] border coarray-ws-border-danger coarray-ws-danger-surface px-4 py-3 coarray-ws-text-danger">
      <AlertTriangle className="mt-0.5 shrink-0" size={15} />
      <span>{message}</span>
    </div>
  );
}

function formatShortDate(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

function splitRunbookTitle(value: string | null) {
  const fallback = value ?? "Runbooks";
  const match = fallback.match(/^(.*?)(?:\s+(\d{4}-\d{2}-\d{2}T\S+))$/);
  if (!match) return { metadata: null, title: fallback };
  return {
    metadata: match[2],
    title: match[1],
  };
}

const sectionLabelClassName = runbookClassNames.caption;
