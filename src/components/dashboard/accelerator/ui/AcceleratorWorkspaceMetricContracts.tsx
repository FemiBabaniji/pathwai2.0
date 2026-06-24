"use client";

import { Clock3, FileCheck2, Quote, RefreshCcw, Repeat2, Send } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  workspaceMetricContractsClassNames,
  workspaceWidgetToneClassNames,
  type WorkspaceWidgetTone,
} from "./AcceleratorWorkspaceBuilderTokens";

export type AcceleratorWorkspaceMetricContractRowModel = {
  contractId: string;
  description: string;
  evaluatedBy: string;
  metricKey: string;
  operator: "gte" | "lte";
  primitive: string;
  requiredForPublish: boolean;
  threshold: string;
  title: string;
  tone: WorkspaceWidgetTone;
  writesTo: string;
};

export function AcceleratorWorkspaceMetricContractsSurface({
  disabled = false,
  onEditContract,
  rows,
  savingContractId = null,
}: {
  disabled?: boolean;
  onEditContract?: (contractId: string, patch: { operator: "gte" | "lte"; threshold: string }) => void;
  rows: readonly AcceleratorWorkspaceMetricContractRowModel[];
  savingContractId?: string | null;
}) {
  return (
    <main className={workspaceMetricContractsClassNames.page}>
      <div className={workspaceMetricContractsClassNames.sectionIntro}>
        <div className={workspaceMetricContractsClassNames.sectionLabel}>Metric contracts</div>
        <p className={workspaceMetricContractsClassNames.subtitle}>
          Thresholds the runtime must satisfy. Failures surface as degraded status and Temporal run events.
        </p>
      </div>
      <div className={workspaceMetricContractsClassNames.contractList} data-contract-table="solution_metric_contracts">
        {rows.map((row) => (
          <AcceleratorWorkspaceMetricContractRow
            disabled={disabled}
            key={row.contractId}
            onEditContract={onEditContract}
            row={row}
            saving={savingContractId === row.contractId}
          />
        ))}
      </div>
    </main>
  );
}

function AcceleratorWorkspaceMetricContractRow({
  disabled,
  onEditContract,
  row,
  saving,
}: {
  disabled: boolean;
  onEditContract?: (contractId: string, patch: { operator: "gte" | "lte"; threshold: string }) => void;
  row: AcceleratorWorkspaceMetricContractRowModel;
  saving: boolean;
}) {
  const [operator, setOperator] = useState(row.operator);
  const [threshold, setThreshold] = useState(row.threshold);
  const editable = Boolean(onEditContract);

  useEffect(() => {
    setOperator(row.operator);
    setThreshold(row.threshold);
  }, [row.operator, row.threshold]);

  function commit(nextOperator = operator, nextThreshold = threshold) {
    if (!editable || disabled) return;
    const normalized = nextThreshold.trim();
    if (nextOperator === row.operator && normalized === row.threshold) return;
    onEditContract?.(row.contractId, { operator: nextOperator, threshold: normalized });
  }

  return (
    <div
      className={workspaceMetricContractsClassNames.row}
      data-evaluated-by={row.evaluatedBy}
      data-metric-contract-id={row.contractId}
      data-primitive={row.primitive}
      data-required-for-publish={row.requiredForPublish}
      data-writes-to={row.writesTo}
    >
      <span className={`${workspaceMetricContractsClassNames.icon} ${workspaceWidgetToneClassNames[row.tone]}`}>
        {iconFor(row.metricKey)}
      </span>
      <div className={workspaceMetricContractsClassNames.body}>
        <div className={workspaceMetricContractsClassNames.title}>{row.title}</div>
        <div className={workspaceMetricContractsClassNames.description}>
          {row.description} <CodeText>{row.evaluatedBy}</CodeText>
        </div>
        <div className={workspaceMetricContractsClassNames.primitive}>{row.primitive} {"->"} {row.writesTo}</div>
      </div>
      {editable ? (
        <div className={workspaceMetricContractsClassNames.editor}>
          <select
            aria-label={`${row.title} operator`}
            className={`${workspaceMetricContractsClassNames.editorField} ${workspaceMetricContractsClassNames.editorSelect}`}
            disabled={disabled}
            onChange={(event) => {
              const nextOperator = event.target.value === "gte" ? "gte" : "lte";
              setOperator(nextOperator);
              commit(nextOperator, threshold);
            }}
            value={operator}
          >
            <option value="lte">{"\u2264"}</option>
            <option value="gte">{"\u2265"}</option>
          </select>
          <input
            aria-label={`${row.title} threshold`}
            className={`${workspaceMetricContractsClassNames.editorField} ${workspaceMetricContractsClassNames.editorInput}`}
            disabled={disabled}
            onBlur={(event) => commit(operator, event.currentTarget.value)}
            onChange={(event) => setThreshold(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit(operator, event.currentTarget.value);
            }}
            value={threshold}
          />
          {saving ? <span className={workspaceMetricContractsClassNames.status}>Saving</span> : null}
        </div>
      ) : (
        <span className={workspaceMetricContractsClassNames.threshold}>
          <span className={workspaceMetricContractsClassNames.thresholdOp}>{operatorLabel(row.operator)}</span>
          {row.threshold}
        </span>
      )}
    </div>
  );
}

function CodeText({ children }: { children: ReactNode }) {
  return <code className={workspaceMetricContractsClassNames.metaCode}>{children}</code>;
}

function iconFor(metricKey: string) {
  if (metricKey === "projection_freshness") return <RefreshCcw size={14} />;
  if (metricKey === "document_coverage") return <FileCheck2 size={14} />;
  if (metricKey === "request_completion") return <Send size={14} />;
  if (metricKey === "citation_accuracy") return <Quote size={14} />;
  if (metricKey === "operator_replay_rate") return <Repeat2 size={14} />;
  return <Clock3 size={14} />;
}

function operatorLabel(operator: "gte" | "lte") {
  return operator === "lte" ? "\u2264" : "\u2265";
}
