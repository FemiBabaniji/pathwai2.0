"use client";

import { ArrowLeft, ArrowRight, Shield } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AcceleratorWorkspaceActionLink,
  AcceleratorWorkspaceBuilderHeader,
  AcceleratorWorkspaceMetricContractsSurface,
  AcceleratorWorkspaceNotice,
  AcceleratorWorkspaceStatusPill,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type ReadyDesignData = AcceleratorSolutionDesignWorkspacePageData & {
  builder: NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
  solution: NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;
};

export function SolutionMetricContractsWorkspace({ data }: { data: ReadyDesignData }) {
  const [solution, setSolution] = useState(data.solution);
  const [savingContractId, setSavingContractId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const builder = useMemo(() => buildSolutionPortalBlockDesignerState({
    solution,
    tenantName: data.tenantName,
    widgets: data.availableWidgets,
  }), [data.availableWidgets, data.tenantName, solution]);

  async function editContract(contractId: string, patch: { operator: "gte" | "lte"; threshold: string }) {
    const metricContracts = solution.metricContracts.map((contract) => (
      contract.contractId === contractId
        ? { ...contract, operator: patch.operator, threshold: patch.threshold }
        : contract
    ));
    setSavingContractId(contractId);
    setStatusMessage("Saving metric contract through accelerator.solution.define_metrics...");
    try {
      const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}`, {
        body: JSON.stringify({
          tenantSlug: data.tenantSlug,
          metricContracts,
          metadata: {
            updatedFromSurface: "solution_metric_contract_editor",
          },
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      const payload = await response.json() as {
        error?: string;
        solution?: typeof solution;
      };
      if (!response.ok || !payload.solution) throw new Error(payload.error ?? "Failed to save metric contract.");
      setSolution(payload.solution);
      setStatusMessage("Metric contract persisted to solution_metric_contracts.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save metric contract.");
    } finally {
      setSavingContractId(null);
    }
  }

  return (
    <>
      <AcceleratorWorkspaceBuilderHeader
        actions={(
          <>
            <AcceleratorWorkspaceActionLink href={data.stageHrefs.design} size="page">
              <ArrowLeft size={20} />
              Back to design
            </AcceleratorWorkspaceActionLink>
            <AcceleratorWorkspaceActionLink href={data.stageHrefs.release} size="page" variant="primary">
              Continue
              <ArrowRight size={20} />
              Release
            </AcceleratorWorkspaceActionLink>
          </>
        )}
        breadcrumbs={["Solutions"]}
        scopeIcon={<Shield size={16} />}
        scopeLabel="Superadmin"
        status={<AcceleratorWorkspaceStatusPill size="table">{statusLabel(solution.status)}</AcceleratorWorkspaceStatusPill>}
        title={solution.title}
      />
      <AcceleratorWorkspaceMetricContractsSurface
        disabled={Boolean(savingContractId)}
        onEditContract={editContract}
        rows={builder.metricContracts}
        savingContractId={savingContractId}
      />
      {statusMessage ? <AcceleratorWorkspaceNotice>{statusMessage}</AcceleratorWorkspaceNotice> : null}
    </>
  );
}

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
