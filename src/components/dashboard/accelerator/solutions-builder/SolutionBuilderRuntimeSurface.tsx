import { Copy, RefreshCw, Square } from "lucide-react";
import { AcceleratorWorkspaceActionButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableColumn,
  AcceleratorWorkspaceTableRow,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import {
  buildTemporalRunState,
  readRunStepStatusTone,
  type SolutionBuilderModel,
  type SolutionBuilderRunStep,
} from "@/lib/accelerator/solutions-builder";
import {
  SolutionBuilderBadge,
  SolutionBuilderMetricStrip,
  SolutionBuilderMono,
  SolutionBuilderPanel,
  SolutionBuilderSurface,
} from "./SolutionBuilderPrimitives";

const RUN_COLUMNS: readonly AcceleratorWorkspaceTableColumn[] = [
  { key: "activity", label: "Activity", width: "34%" },
  { key: "primitive", label: "Primitive", width: "34%" },
  { key: "status", label: "Status", width: "14%" },
  { key: "duration", label: "Duration", width: "18%" },
];

export function SolutionBuilderRuntimeSurface({
  model,
}: {
  model: SolutionBuilderModel;
}) {
  const runState = buildTemporalRunState(model.runSteps);

  return (
    <SolutionBuilderSurface
      actions={(
        <>
          <AcceleratorWorkspaceActionButton>
            <Square size={13} />
            Cancel
          </AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionButton disabled={!runState.replayRequired}>
            <RefreshCw size={13} />
            Replay
          </AcceleratorWorkspaceActionButton>
        </>
      )}
      description="Temporal progress, installed portal link, and tenant runtime stay separate from builder mutation code."
      eyebrow={`Run / ${model.runId}`}
      title="Runtime instantiation"
    >
      <div className="space-y-4">
        <TemporalRunPanel model={model} progressLabel={runState.progressLabel} />
        <InstalledLinkPanel model={model} />
        <TenantRuntimePanel model={model} />
      </div>
    </SolutionBuilderSurface>
  );
}

function TemporalRunPanel({
  model,
  progressLabel,
}: {
  model: SolutionBuilderModel;
  progressLabel: string;
}) {
  return (
    <SolutionBuilderPanel
      title="Temporal workflow"
      subtitle={`workflow.solution_instantiation - ${progressLabel}`}
    >
      <div className="p-3">
        <AcceleratorWorkspaceTable columns={RUN_COLUMNS} minWidth="760px">
          {model.runSteps.map((step) => (
            <RunStepRow key={step.id} step={step} />
          ))}
        </AcceleratorWorkspaceTable>
      </div>
    </SolutionBuilderPanel>
  );
}

function RunStepRow({ step }: { step: SolutionBuilderRunStep }) {
  return (
    <AcceleratorWorkspaceTableRow>
      <AcceleratorWorkspaceTableCell>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            {step.activity}
          </div>
          <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {step.detail}
          </div>
        </div>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderMono>{step.primitive}</SolutionBuilderMono>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderBadge tone={readRunStepStatusTone(step.status)}>{step.status}</SolutionBuilderBadge>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderMono>{step.durationLabel}</SolutionBuilderMono>
      </AcceleratorWorkspaceTableCell>
    </AcceleratorWorkspaceTableRow>
  );
}

function InstalledLinkPanel({ model }: { model: SolutionBuilderModel }) {
  return (
    <SolutionBuilderPanel title="Installed link" subtitle="Public URL is read from tenant binding state.">
      <div className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            Cedar Trust member portfolio is live
          </div>
          <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Installed v1 - pi_cedar_001 - runtime state from solution_tenant_bindings.public_url
          </div>
        </div>
        <AcceleratorWorkspaceActionButton>
          <Copy size={13} />
          {model.tenantRuntime.publicUrl}
        </AcceleratorWorkspaceActionButton>
      </div>
    </SolutionBuilderPanel>
  );
}

function TenantRuntimePanel({ model }: { model: SolutionBuilderModel }) {
  return (
    <SolutionBuilderPanel
      title={`${model.tenantRuntime.tenantName} member runtime`}
      subtitle={`Read-only snapshot for ${model.tenantRuntime.memberName}.`}
    >
      <SolutionBuilderMetricStrip items={model.tenantRuntime.widgets} />
    </SolutionBuilderPanel>
  );
}
