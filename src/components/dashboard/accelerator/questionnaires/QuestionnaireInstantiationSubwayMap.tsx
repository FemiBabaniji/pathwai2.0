"use client";

import { ArrowRight, Boxes, GitBranch, Route, Workflow } from "lucide-react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { readQuestionnaireSourceMappingMetadata } from "@/lib/accelerator/questionnaire-block-metadata";
import type { FounderQuestionnaireWidgetMappingTarget } from "@/lib/accelerator/portfolio/schema";

type SubwayField = {
  fieldId: string;
  label: string;
  objectClass: string | null;
  objectField: string | null;
  required: boolean;
  sourceField: string | null;
  sourceKind: string | null;
  widgets: readonly FounderQuestionnaireWidgetMappingTarget[];
};

type SubwayRequestBlock = {
  blockId: string;
  fieldCount: number;
  fields: readonly SubwayField[];
  mappingId: string | null;
  objectClass: string | null;
  required: boolean;
  sourceKind: string | null;
  title: string;
};

type SubwayWidgetTarget = {
  blockId: string | null;
  fields: readonly SubwayField[];
  instanceId: string | null;
  projectionPrimitiveId: string | null;
  runtimeKind: string | null;
  widgetId: string;
};

export function QuestionnaireInstantiationSubwayMap({
  sections,
}: {
  sections: readonly AcceleratorQuestionnaireSection[];
}) {
  const requestBlocks = buildRequestBlocks(sections);
  if (requestBlocks.length === 0) return null;

  const widgetTargets = buildWidgetTargets(requestBlocks);
  const sourceOnlyFields = requestBlocks.flatMap((block) => block.fields).filter((field) => field.widgets.length === 0);
  const requiredCount = requestBlocks.reduce((sum, block) => sum + block.fields.filter((field) => field.required).length, 0);
  const fieldCount = requestBlocks.reduce((sum, block) => sum + block.fieldCount, 0);
  const workflowId = requestBlocks[0]?.fields.find((field) => field.sourceKind)?.sourceKind
    ? "accelerator.workflow.source_event_ingestion"
    : "accelerator.source.capture";

  return (
    <section className="inst-subway" aria-label="Portal instantiation mapping">
      <div className="inst-subway-head">
        <div>
          <p className="inst-subway-eyebrow"><Route size={12} /> Member instantiation subway</p>
          <h2>Question blocks route into portal object data</h2>
        </div>
        <div className="inst-subway-stats">
          <span>{requestBlocks.length} request block{requestBlocks.length === 1 ? "" : "s"}</span>
          <span>{fieldCount} fields</span>
          <span>{requiredCount} required</span>
          <span>{widgetTargets.length} widget target{widgetTargets.length === 1 ? "" : "s"}</span>
        </div>
      </div>

      <div className="inst-chain">
        {[
          "signed-in member submits",
          "accelerator.source.capture",
          workflowId,
          requestBlocks[0]?.objectClass ? `${requestBlocks[0].objectClass} object` : "portal object",
          "widget projections",
        ].map((step, index, steps) => (
          <div className="inst-chain-step" key={step}>
            <span>{step}</span>
            {index < steps.length - 1 ? <ArrowRight size={13} /> : null}
          </div>
        ))}
      </div>

      <div className="inst-subway-grid">
        <div className="inst-track">
          <div className="inst-track-label"><GitBranch size={12} /> Request blocks</div>
          {requestBlocks.map((block, index) => (
            <article className="inst-stop" key={block.blockId}>
              <span className="inst-stop-dot">{index + 1}</span>
              <div className="inst-stop-body">
                <div className="inst-stop-top">
                  <h3>{block.title}</h3>
                  <code>{block.sourceKind ?? "source"}</code>
                </div>
                <p>{block.mappingId ?? block.blockId}</p>
                <div className="inst-field-chips">
                  {block.fields.map((field) => (
                    <span className={field.required ? "required" : ""} key={field.fieldId}>
                      {field.label}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="inst-targets">
          <div className="inst-track-label"><Boxes size={12} /> Associated portal blocks</div>
          {widgetTargets.map((target) => (
            <article className="inst-target" key={targetKey(target)}>
              <div className="inst-target-head">
                <h3>{target.widgetId}</h3>
                <span>{target.runtimeKind ?? "widget"}</span>
              </div>
              <p>
                {target.blockId ?? target.instanceId ?? "runtime block"}
                {target.projectionPrimitiveId ? ` · ${target.projectionPrimitiveId}` : ""}
              </p>
              <div className="inst-field-routes">
                {target.fields.map((field) => (
                  <div className="inst-field-route" key={`${targetKey(target)}:${field.fieldId}`}>
                    <code>{field.sourceField ?? field.fieldId}</code>
                    <ArrowRight size={11} />
                    <code>{compactPath(field.objectClass, field.objectField)}</code>
                  </div>
                ))}
              </div>
            </article>
          ))}

          {sourceOnlyFields.length > 0 ? (
            <article className="inst-target muted">
              <div className="inst-target-head">
                <h3>Instantiation identity</h3>
                <span><Workflow size={11} /> source-only</span>
              </div>
              <p>Fields that identify or activate the member object before widgets project data.</p>
              <div className="inst-field-routes">
                {sourceOnlyFields.map((field) => (
                  <div className="inst-field-route" key={`source-only:${field.fieldId}`}>
                    <code>{field.sourceField ?? field.fieldId}</code>
                    <ArrowRight size={11} />
                    <code>{compactPath(field.objectClass, field.objectField)}</code>
                  </div>
                ))}
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function buildRequestBlocks(sections: readonly AcceleratorQuestionnaireSection[]) {
  return sections.flatMap((section) => section.blocks.flatMap((block) => {
    if (block.kind !== "request") return [];
    const rows = readRequestBlockRows(block);
    if (rows.length === 0) return [];
    const blockMapping = readQuestionnaireSourceMappingMetadata(block.metadata);
    return [{
      blockId: block.id,
      fieldCount: block.fields.length,
      fields: rows,
      mappingId: blockMapping?.mappingId ?? rows[0]?.sourceKind ?? null,
      objectClass: blockMapping?.objectClass ?? rows[0]?.objectClass ?? null,
      required: block.required,
      sourceKind: blockMapping?.sourceKind ?? rows[0]?.sourceKind ?? null,
      title: block.title,
    } satisfies SubwayRequestBlock];
  }));
}

function readRequestBlockRows(block: AcceleratorQuestionnaireRequestBlock) {
  const blockMapping = readQuestionnaireSourceMappingMetadata(block.metadata);
  return block.fields.flatMap((field) => {
    const mapping = readQuestionnaireSourceMappingMetadata(field.metadata) ?? blockMapping;
    if (!mapping) return [];
    return [{
      fieldId: field.id,
      label: field.label,
      objectClass: mapping.objectClass,
      objectField: mapping.objectField,
      required: field.required,
      sourceField: mapping.sourceField,
      sourceKind: mapping.sourceKind,
      widgets: mapping.targetWidgets,
    } satisfies SubwayField];
  });
}

function buildWidgetTargets(blocks: readonly SubwayRequestBlock[]) {
  const targets = new Map<string, SubwayWidgetTarget>();
  for (const field of blocks.flatMap((block) => block.fields)) {
    for (const widget of field.widgets) {
      const key = `${widget.widgetId}:${widget.instanceId ?? ""}:${widget.blockId ?? ""}`;
      const current = targets.get(key);
      targets.set(key, {
        blockId: widget.blockId,
        fields: [...(current?.fields ?? []), field],
        instanceId: widget.instanceId,
        projectionPrimitiveId: widget.projectionPrimitiveId,
        runtimeKind: widget.runtimeKind,
        widgetId: widget.widgetId,
      });
    }
  }
  return [...targets.values()];
}

function targetKey(target: SubwayWidgetTarget) {
  return `${target.widgetId}:${target.instanceId ?? ""}:${target.blockId ?? ""}`;
}

function compactPath(left: string | null, right: string | null) {
  if (left && right) return `${left}.${right}`;
  return left ?? right ?? "unmapped";
}
