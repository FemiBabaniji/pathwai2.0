import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";

export function RequestInspector(props: {
  addRequestField: (block: AcceleratorQuestionnaireRequestBlock) => void;
  block: AcceleratorQuestionnaireRequestBlock;
  deleteRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestDescription: (block: AcceleratorQuestionnaireRequestBlock) => void;
  editRequestFieldHelpText: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldOptions: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldType: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  renameRequestBlock: (block: AcceleratorQuestionnaireRequestBlock) => void;
  renameRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  toggleBlockRequired: (block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) => void;
  toggleRequestFieldRequired: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
}) {
  const {
    addRequestField,
    block,
    deleteRequestField,
    editRequestDescription,
    editRequestFieldHelpText,
    editRequestFieldOptions,
    editRequestFieldType,
    renameRequestBlock,
    renameRequestField,
    toggleBlockRequired,
    toggleRequestFieldRequired,
  } = props;

  return (
    <>
      <div className="insp-h-row">
        <div>
          <div className="insp-h-name">Block: {block.title}</div>
          <div className="insp-h-sub">Request block · {block.fields.length} reusable field{block.fields.length === 1 ? "" : "s"}</div>
        </div>
      </div>
      <div className="insp-body">
        <div className="insp-section">
          <div className="insp-h">Settings</div>
          <div className="insp-row" onClick={() => renameRequestBlock(block)} style={{ cursor: "pointer" }}>
            <div>
              <div className="insp-row-l">Title</div>
              <div className="insp-row-sub">Founder-facing request title</div>
            </div>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{block.title}</span>
          </div>
          <div className="insp-row" onClick={() => editRequestDescription(block)} style={{ cursor: "pointer" }}>
            <div>
              <div className="insp-row-l">Description</div>
              <div className="insp-row-sub">Explain what help details you need</div>
            </div>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{block.description ?? "Optional"}</span>
          </div>
          <div className="insp-row">
            <div>
              <div className="insp-row-l">Required</div>
              <div className="insp-row-sub">Founder must complete this mini-form</div>
            </div>
            <button
              className={`toggle ${block.required ? "on" : ""}`}
              type="button"
              onClick={() => toggleBlockRequired(block)}
            />
          </div>
        </div>

        <div className="insp-section">
          <div className="insp-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Mini-form fields</span>
            <button className="field-pill" type="button" onClick={() => addRequestField(block)}>Add field</button>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {block.fields.map((field) => (
              <div key={field.id} style={{ border: "0.5px solid var(--line)", borderRadius: 8, overflow: "hidden" }}>
                <div className="insp-row" onClick={() => renameRequestField(block, field)} style={{ cursor: "pointer" }}>
                  <div>
                    <div className="insp-row-l">{field.label}</div>
                    <div className="insp-row-sub">{field.type.replace(/_/g, " ")}</div>
                  </div>
                  <button className="field-pill" type="button" onClick={(event) => {
                    event.stopPropagation();
                    deleteRequestField(block, field);
                  }}>
                    Remove
                  </button>
                </div>
                <div className="insp-row" onClick={() => editRequestFieldHelpText(block, field)} style={{ cursor: "pointer" }}>
                  <span className="insp-row-l">Help text</span>
                  <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{field.helpText ?? "Optional"}</span>
                </div>
                <div className="insp-row" onClick={() => editRequestFieldType(block, field)} style={{ cursor: "pointer" }}>
                  <span className="insp-row-l">Type</span>
                  <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{field.type}</span>
                </div>
                {(field.type === "single_select" || field.type === "multi_select") ? (
                  <div className="insp-row" onClick={() => editRequestFieldOptions(block, field)} style={{ cursor: "pointer" }}>
                    <span className="insp-row-l">Options</span>
                    <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{field.options.length} configured</span>
                  </div>
                ) : null}
                <div className="insp-row">
                  <div>
                    <div className="insp-row-l">Required</div>
                    <div className="insp-row-sub">Must be answered inside the mini-form</div>
                  </div>
                  <button
                    className={`toggle ${field.required ? "on" : ""}`}
                    type="button"
                    onClick={() => toggleRequestFieldRequired(block, field)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
