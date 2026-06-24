import { MoreHorizontal, Plus } from "lucide-react";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import { ensureAirtableConfig } from "./workspace-shared";

export function QuestionnaireAirtableMappings({
  activeTemplateEntry,
  fieldLabel,
  showToast,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  fieldLabel: string;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const airtable = ensureAirtableConfig(activeTemplateEntry.template.integration.airtable);

  return (
    <>
      <div className="sec-head">
        <h2>Field mapping</h2>
        <span className="meta">{airtable.fieldMappings.length} fields mapped · {airtable.unmappedFields.length} unmapped</span>
      </div>
      <div className="mapping">
        <div className="mapping-head">
          <span>Airtable column</span>
          <span />
          <span>{fieldLabel}</span>
          <span style={{ textAlign: "center" }}>Type</span>
          <span />
        </div>
        {airtable.fieldMappings.map((mapping) => (
          <div className="mapping-row" key={`${mapping.sourceField}:${mapping.targetField}`}>
            <span className="field-pill airtable">{mapping.sourceField}</span>
            <span style={{ textAlign: "center", color: "var(--ink-3)" }}>→</span>
            <span className="field-pill bfn">{mapping.targetField}</span>
            <span className="map-type">{mapping.valueType}</span>
            <button className="block-act" type="button" onClick={() => {
              const action = window.prompt("Mapping action: edit or delete", "edit")?.trim().toLowerCase();
              if (!action) return;
              if (action === "delete") {
                updateActiveTemplate((entry) => ({
                  ...entry,
                  template: {
                    ...entry.template,
                    integration: {
                      airtable: {
                        ...ensureAirtableConfig(entry.template.integration.airtable),
                        fieldMappings: ensureAirtableConfig(entry.template.integration.airtable).fieldMappings.filter((currentMapping) => (
                          currentMapping.sourceField !== mapping.sourceField
                          || currentMapping.targetField !== mapping.targetField
                        )),
                      },
                    },
                  },
                }));
                return;
              }
              if (action === "edit") {
                const nextSourceField = window.prompt("Airtable column", mapping.sourceField);
                if (nextSourceField === null) return;
                const nextTargetField = window.prompt(fieldLabel, mapping.targetField);
                if (nextTargetField === null) return;
                const nextValueType = window.prompt("Type", mapping.valueType);
                if (nextValueType === null) return;
                updateActiveTemplate((entry) => ({
                  ...entry,
                  template: {
                    ...entry.template,
                    integration: {
                      airtable: {
                        ...ensureAirtableConfig(entry.template.integration.airtable),
                        fieldMappings: ensureAirtableConfig(entry.template.integration.airtable).fieldMappings.map((currentMapping) => (
                          currentMapping.sourceField === mapping.sourceField && currentMapping.targetField === mapping.targetField
                            ? {
                                sourceField: nextSourceField.trim() || mapping.sourceField,
                                targetField: nextTargetField.trim() || mapping.targetField,
                                valueType: nextValueType.trim() || mapping.valueType,
                              }
                            : currentMapping
                        )),
                      },
                    },
                  },
                }));
                return;
              }
              showToast("Use edit or delete");
            }}>
              <MoreHorizontal size={12} />
            </button>
          </div>
        ))}
        <div className="map-add">
          <span className="add-pill" onClick={() => {
            const sourceField = window.prompt("Airtable column");
            if (!sourceField) return;
            const targetField = window.prompt(fieldLabel);
            if (!targetField) return;
            const valueType = window.prompt("Type", "text");
            if (!valueType) return;
            updateActiveTemplate((entry) => ({
              ...entry,
              template: {
                ...entry.template,
                integration: {
                  airtable: {
                    ...ensureAirtableConfig(entry.template.integration.airtable),
                    fieldMappings: [
                      ...ensureAirtableConfig(entry.template.integration.airtable).fieldMappings,
                      { sourceField: sourceField.trim(), targetField: targetField.trim(), valueType: valueType.trim() },
                    ],
                  },
                },
              },
            }));
          }} style={{ cursor: "pointer" }} title="Click to add another Airtable mapping.">
            <Plus size={11} />
            Map another field
          </span>
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
      {airtable.unmappedFields.length > 0 ? (
        <p style={{ fontSize: 11.5, color: "var(--ink-3)", margin: "8px 0 0" }}>
          <span style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", background: "var(--warn)", marginRight: 4, verticalAlign: 1 }} />
          <b style={{ color: "var(--ink-2)", fontWeight: 500 }}>{airtable.unmappedFields.length} unmapped Airtable columns:</b> {airtable.unmappedFields.join(", ")}
        </p>
      ) : null}

      <div className="sec-head" style={{ marginTop: 32 }}>
        <h2>Recent syncs</h2>
      </div>
      <div className="response-list">
        {airtable.recentSyncs.map((sync) => (
          <div className="response-row" key={sync.id}>
            <div>
              <div className="response-title">{sync.summary}</div>
              {sync.detail ? <div className="response-sub">{sync.detail}</div> : null}
            </div>
            <div className="response-meta">{sync.occurredAtLabel}</div>
            <div className={`response-badge ${sync.status === "warning" ? "warn" : "ok"}`}>{sync.status === "warning" ? "Warning" : "Healthy"}</div>
          </div>
        ))}
      </div>
    </>
  );
}
