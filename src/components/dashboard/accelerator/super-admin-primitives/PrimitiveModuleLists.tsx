"use client";

import { useState } from "react";
import { ChevronRight, Database } from "lucide-react";
import { DocumentLayerPrimitiveSublist } from "@/components/dashboard/accelerator/super-admin-primitives/DocumentLayerPrimitiveSublist";
import { PrimitiveRunTargetLink } from "@/components/dashboard/accelerator/super-admin-primitives/PrimitiveRunTargetLink";
import {
  primitivesClassNames,
  primitiveStatusTone,
} from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import { AcceleratorWorkspaceStatusPill } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  SuperAdminDocumentLayerData,
  SuperAdminPrimitiveModule,
  SuperAdminPrimitiveRun,
} from "@/lib/accelerator/platform/super-admin-primitives";

export function TenantModuleList({
  documentLayer,
  modules,
  runs,
}: {
  documentLayer: SuperAdminDocumentLayerData;
  modules: readonly SuperAdminPrimitiveModule[];
  runs: readonly SuperAdminPrimitiveRun[];
}) {
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);
  const moduleGroups = groupTenantModules(modules);
  return (
    <section className={primitivesClassNames.section}>
      <SectionHeader title="Tenant modules" />
      <div className={primitivesClassNames.moduleGroupShell}>
        <DocumentLayerPrimitiveSublist data={documentLayer} />
        {modules.length === 0 ? (
          <div className="coarray-type-note rounded-[4px] border coarray-ws-border coarray-ws-surface px-5 py-5 coarray-ws-text-muted">
            No modules are set up for this tenant yet.
          </div>
        ) : moduleGroups.map((group) => (
          <div className={primitivesClassNames.moduleGroup} key={group.key}>
            <div className={primitivesClassNames.moduleGroupHeader}>
              <span>{group.label}</span>
              <span>{group.liveCount}/{group.modules.length} live</span>
            </div>
            {group.modules.map((module) => (
              <TenantModuleCard
                expanded={expandedModuleId === module.id}
                key={module.id}
                module={module}
                onToggle={() => setExpandedModuleId(expandedModuleId === module.id ? null : module.id)}
                runs={runs.filter((run) => run.functionId === module.id)}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export function PrimitiveRuns({ runs }: { runs: readonly SuperAdminPrimitiveRun[] }) {
  return (
    <section className={primitivesClassNames.section}>
      <SectionHeader title="Server primitive runs" />
      <PrimitiveRunTable emptyCopy="No server-saved primitive runs for this tenant yet." runs={runs} />
    </section>
  );
}

function TenantModuleCard({
  expanded,
  module,
  onToggle,
  runs,
}: {
  expanded: boolean;
  module: SuperAdminPrimitiveModule;
  onToggle: () => void;
  runs: readonly SuperAdminPrimitiveRun[];
}) {
  const live = module.status === "ready" && module.bindingStatus === "connected";
  return (
    <div className={expanded ? primitivesClassNames.moduleCardExpanded : primitivesClassNames.moduleCard}>
      <button
        aria-expanded={expanded}
        className={primitivesClassNames.moduleButton}
        onClick={onToggle}
        type="button"
      >
        <div className="min-w-0">
          <div className={primitivesClassNames.moduleSummary}>
            <ChevronRight className={expanded ? "shrink-0 rotate-90 coarray-ws-text-muted transition" : "shrink-0 coarray-ws-text-muted transition"} size={15} />
            <Database className="shrink-0 coarray-ws-text-muted" size={14} />
            <span className="coarray-type-control truncate font-medium coarray-ws-text-ink">{module.label}</span>
            <AcceleratorWorkspaceStatusPill tone={live ? "success" : primitiveStatusTone(module.status)}>
              {live ? "live" : module.status}
            </AcceleratorWorkspaceStatusPill>
          </div>
          <p className={primitivesClassNames.moduleDescription}>{module.description}</p>
        </div>
        <div className={primitivesClassNames.moduleRunMeta}>
          <div className="coarray-type-mono coarray-ws-text-ink">{module.executionMode}</div>
          <div className="coarray-type-caption coarray-ws-text-faint">{module.runCount} runs</div>
        </div>
      </button>
      <div className={expanded ? "grid grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-out" : "grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out"}>
        <div className="overflow-hidden">
          <ModuleServerRuns module={module} runs={runs} />
        </div>
      </div>
    </div>
  );
}

function ModuleServerRuns({
  module,
  runs,
}: {
  module: SuperAdminPrimitiveModule;
  runs: readonly SuperAdminPrimitiveRun[];
}) {
  return (
    <div className="border-t coarray-ws-border px-7 pb-6 pt-4">
      <PrimitiveRunTable
        emptyCopy={`No server-saved runs for ${module.label} yet.`}
        runs={runs}
      />
    </div>
  );
}

function PrimitiveRunTable({
  emptyCopy,
  runs,
}: {
  emptyCopy: string;
  runs: readonly SuperAdminPrimitiveRun[];
}) {
  return (
    <div className={primitivesClassNames.panel}>
      {runs.length === 0 ? (
        <div className="coarray-type-note px-5 py-5 coarray-ws-text-muted">{emptyCopy}</div>
      ) : (
        <>
          <div className={primitivesClassNames.runHeader}>
            <span>Function</span>
            <span>Output</span>
            <span>Status</span>
            <span>Records</span>
          </div>
          {runs.slice(0, 8).map((run) => (
            <PrimitiveRunRow key={run.runId} run={run} />
          ))}
        </>
      )}
    </div>
  );
}

function PrimitiveRunRow({ run }: { run: SuperAdminPrimitiveRun }) {
  return (
    <div className={primitivesClassNames.runRow}>
      <div className="min-w-0">
        <div className={primitivesClassNames.runMobileLabel}>Function</div>
        <div className="coarray-type-mono truncate coarray-ws-text-ink">{run.action}</div>
      </div>
      <div className="min-w-0">
        <div className={primitivesClassNames.runMobileLabel}>Output</div>
        <PrimitiveRunTargetLink run={run} />
      </div>
      <div className="min-w-0">
        <div className={primitivesClassNames.runMobileLabel}>Status</div>
        <AcceleratorWorkspaceStatusPill tone={run.status === "succeeded" ? "success" : "default"}>{run.status ?? "recorded"}</AcceleratorWorkspaceStatusPill>
      </div>
      <div className="min-w-0">
        <div className={primitivesClassNames.runMobileLabel}>Records</div>
        <div className="coarray-type-caption coarray-ws-text-muted">{run.profileCount ?? 0} records</div>
      </div>
    </div>
  );
}

function groupTenantModules(modules: readonly SuperAdminPrimitiveModule[]) {
  const groups = new Map<string, SuperAdminPrimitiveModule[]>();
  for (const primitiveModule of modules) {
    const key = primitiveModule.group || "module";
    groups.set(key, [...(groups.get(key) ?? []), primitiveModule]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => moduleGroupOrder(left) - moduleGroupOrder(right) || left.localeCompare(right))
    .map(([key, groupedModules]) => ({
      key,
      label: moduleGroupLabel(key),
      liveCount: groupedModules.filter((module) => module.status === "ready" && module.bindingStatus === "connected").length,
      modules: groupedModules,
    }));
}

function moduleGroupLabel(group: string) {
  if (group === "directory_app") return "Directory";
  if (group === "runbook") return "Runbooks";
  if (group === "external_authority") return "External authority";
  if (group === "review") return "Review and approval";
  if (group === "automation") return "Automation rules";
  if (group === "recovery") return "Recovery";
  if (group === "connector") return "Connector health";
  if (group === "deliverable") return "Deliverables";
  return `${group.replaceAll("_", " ")} primitives`;
}

function moduleGroupOrder(group: string) {
  const order: Record<string, number> = {
    directory_app: 10,
    runbook: 20,
    external_authority: 30,
    review: 40,
    automation: 50,
    recovery: 60,
    connector: 70,
    deliverable: 80,
  };
  return order[group] ?? 100;
}

function SectionHeader({ title }: { title: string }) {
  return <h2 className="coarray-type-caption coarray-ws-text-faint">{title}</h2>;
}
