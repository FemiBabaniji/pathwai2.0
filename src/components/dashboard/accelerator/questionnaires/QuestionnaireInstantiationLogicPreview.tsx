"use client";

import { ArrowRight, Route } from "lucide-react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireRequestBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { readQuestionnaireSourceMappingMetadata } from "@/lib/accelerator/questionnaire-block-metadata";

export function QuestionnaireInstantiationLogicPreview({
  block,
}: {
  block: AcceleratorQuestionnaireBlock;
}) {
  const rows = readSourceMappingRows(block);
  if (rows.length === 0) return null;

  const linkedWidgetCount = new Set(rows.flatMap((row) => row.widgetIds)).size;
  const linkedFieldCount = rows.filter((row) => row.target).length;

  return (
    <div className="source-logic-card">
      <div className="source-logic-head">
        <span><Route size={12} />Instantiation logic</span>
        <code>{linkedFieldCount} fields linked · {linkedWidgetCount} widget clauses live</code>
      </div>
      <div className="source-logic-rows">
        {rows.map((row) => (
          <div className="source-logic-row" key={row.id}>
            <div className="source-logic-from">
              <span className="source-logic-label">{row.label}</span>
              <code>{row.source}</code>
            </div>
            <ArrowRight size={13} className="source-logic-arrow" />
            <div className="source-logic-to">
              <span>{row.target}</span>
              <code>{row.widgetIds.length > 0 ? row.widgetIds.join(", ") : "instantiation"}</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function readSourceMappingRows(block: AcceleratorQuestionnaireBlock) {
  if (block.kind === "request") return readRequestRows(block);

  const mapping = readQuestionnaireSourceMappingMetadata(block.kind === "question" ? block.field.metadata : block.metadata);
  if (!mapping) return [];
  return [{
    id: block.id,
    label: block.kind === "question" ? block.field.label : block.label,
    source: compactPath(mapping.sourceKind, mapping.sourceField),
    target: compactPath(mapping.objectClass, mapping.objectField),
    widgetIds: mapping.targetWidgets.map((widget) => widget.widgetId),
  }];
}

function readRequestRows(block: AcceleratorQuestionnaireRequestBlock) {
  return block.fields.flatMap((field) => {
    const mapping = readQuestionnaireSourceMappingMetadata(field.metadata);
    if (!mapping) return [];
    return [{
      id: field.id,
      label: field.label,
      source: compactPath(mapping.sourceKind, mapping.sourceField),
      target: compactPath(mapping.objectClass, mapping.objectField),
      widgetIds: mapping.targetWidgets.map((widget) => widget.widgetId),
    }];
  });
}

function compactPath(left: string | null, right: string | null) {
  if (left && right) return `${left}.${right}`;
  return left ?? right ?? "unmapped";
}
