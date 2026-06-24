import { Rocket } from "lucide-react";
import { AcceleratorWorkspaceActionButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  buildMetricContractState,
  buildReleaseReadinessState,
  type SolutionBuilderDiffRow,
  type SolutionBuilderMetricContract,
  type SolutionBuilderModel,
} from "@/lib/accelerator/solutions-builder";
import {
  SolutionBuilderBadge,
  SolutionBuilderMetricStrip,
  SolutionBuilderMono,
  SolutionBuilderPanel,
  SolutionBuilderReadinessList,
  SolutionBuilderStatus,
  SolutionBuilderSurface,
} from "./SolutionBuilderPrimitives";

export function SolutionBuilderReleaseSurface({
  model,
}: {
  model: SolutionBuilderModel;
}) {
  const readiness = buildReleaseReadinessState(model.releaseChecks);
  const metrics = buildMetricContractState(model.metrics);

  return (
    <SolutionBuilderSurface
      actions={(
        <AcceleratorWorkspaceActionButton disabled={!readiness.canPublish || !metrics.ready}>
          <Rocket size={14} />
          Publish release v1
        </AcceleratorWorkspaceActionButton>
      )}
      description="Metric contracts, readiness checks, release diff, and approval state are explicit records."
      eyebrow="Draft / Release"
      title="Review release"
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <MetricContractsPanel metrics={model.metrics} ready={metrics.ready} />
        <ReadinessPanel model={model} passed={readiness.passedCount} required={readiness.requiredCount} />
        <DiffPanel diffRows={model.diffRows} />
        <ApprovalPanel />
      </div>
    </SolutionBuilderSurface>
  );
}

function MetricContractsPanel({
  metrics,
  ready,
}: {
  metrics: readonly SolutionBuilderMetricContract[];
  ready: boolean;
}) {
  return (
    <SolutionBuilderPanel
      title="Metric contracts"
      subtitle={ready ? "Required runtime contracts are checkable." : "Required contracts need fixes."}
    >
      <SolutionBuilderMetricStrip items={metrics} />
    </SolutionBuilderPanel>
  );
}

function ReadinessPanel({
  model,
  passed,
  required,
}: {
  model: SolutionBuilderModel;
  passed: number;
  required: number;
}) {
  return (
    <SolutionBuilderPanel title="Readiness" subtitle={`${passed} of ${required} required checks passing.`}>
      <SolutionBuilderReadinessList items={model.releaseChecks} />
    </SolutionBuilderPanel>
  );
}

function DiffPanel({
  diffRows,
}: {
  diffRows: readonly SolutionBuilderDiffRow[];
}) {
  return (
    <SolutionBuilderPanel title="Diff summary" subtitle="v0 draft to v1 release graph.">
      <div className="divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
        {diffRows.map((row) => (
          <div key={row.id} className="grid grid-cols-[34px_1fr] gap-3 px-4 py-2.5">
            <SolutionBuilderBadge tone={row.operation === "remove" ? "danger" : row.operation === "modify" ? "warning" : "success"}>
              {row.operation === "add" ? "+" : row.operation === "remove" ? "-" : "~"}
            </SolutionBuilderBadge>
            <SolutionBuilderMono>{row.value}</SolutionBuilderMono>
          </div>
        ))}
      </div>
    </SolutionBuilderPanel>
  );
}

function ApprovalPanel() {
  return (
    <SolutionBuilderPanel title="Approvals" subtitle="1 required, 1 received.">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
        <div>
          <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            Maya Rodriguez
          </div>
          <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Platform engineering - approved 14m ago
          </div>
        </div>
        <SolutionBuilderStatus status="ready" />
      </div>
    </SolutionBuilderPanel>
  );
}
