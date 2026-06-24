import type {
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import { QuestionnaireInspectorEditableField } from "./QuestionnaireInspectorEditableField";
import {
  questionBindingLabel,
  questionTypeLabel,
  updateQuestionInSections,
} from "./workspace-shared";

export function QuestionInspector(props: {
  editQuestionTarget: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionType: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationFormat: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationNumber: (
    question: AcceleratorQuestionnaireQuestion,
    key: "maxLength" | "minLength",
    label: string,
  ) => void;
  question: AcceleratorQuestionnaireQuestion;
  setQuestionHelpText: (question: AcceleratorQuestionnaireQuestion, nextHelpText: string) => void;
  setQuestionLabel: (question: AcceleratorQuestionnaireQuestion, nextLabel: string) => void;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const {
    editQuestionTarget,
    editQuestionType,
    editQuestionValidationFormat,
    editQuestionValidationNumber,
    question,
    setQuestionHelpText,
    setQuestionLabel,
    showToast,
    updateActiveTemplate,
  } = props;

  return (
    <>
      <div className="insp-h-row">
        <div>
          <div className="insp-h-name">Block: {question.label}</div>
          <div
            className="insp-h-sub"
            onClick={() => editQuestionType(question)}
            style={{ cursor: "pointer" }}
            title="Click to change the question type."
          >
            {questionTypeLabel(question)} · syncs to <code style={{ fontFamily: "\"JetBrains Mono\", monospace", fontSize: 11 }}>{questionBindingLabel(question)}</code>
          </div>
        </div>
      </div>
      <div className="insp-body">
        <div className="insp-section">
          <div className="insp-h">Prompt</div>
          <QuestionnaireInspectorEditableField
            description="Ask founders exactly what you want answered."
            label="Prompt"
            onCommit={(nextLabel) => setQuestionLabel(question, nextLabel)}
            placeholder="Ask founders a clear question"
            value={question.label}
          />
          <div style={{ marginTop: 14 }}>
            <QuestionnaireInspectorEditableField
              description="Optional guidance, examples, or constraints."
              label="Help text"
              multiline
              onCommit={(nextHelpText) => setQuestionHelpText(question, nextHelpText)}
              placeholder="Add optional guidance or examples"
              value={question.helpText ?? ""}
            />
          </div>
        </div>

        <div className="insp-section">
          <div className="insp-h">Settings</div>
          <div className="insp-row">
            <div>
              <div className="insp-row-l">Required</div>
              <div className="insp-row-sub">Must answer to submit</div>
            </div>
            <button
              className={`toggle ${question.required ? "on" : ""}`}
              type="button"
              onClick={() => updateActiveTemplate((entry) => ({
                ...entry,
                template: {
                  ...entry.template,
                  sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
                    ...currentQuestion,
                    required: !currentQuestion.required,
                  })),
                },
              }))}
            />
          </div>
          <div className="insp-row">
            <div>
              <div className="insp-row-l">Sync target</div>
              <div className="insp-row-sub">Current questionnaire binding</div>
            </div>
            <span
              className="field-pill bfn"
              style={{ fontSize: 11, cursor: "pointer" }}
              onClick={() => editQuestionTarget(question)}
              title="Click to change the sync target."
            >
              {questionBindingLabel(question)}
            </span>
          </div>
          <div className="insp-row">
            <div>
              <div className="insp-row-l">AI extract</div>
              <div className="insp-row-sub">Keep structured inference on for this answer</div>
            </div>
            <button className="toggle on" type="button" onClick={() => showToast("Structured extraction follows the selected sync target.")} />
          </div>
        </div>

        <div className="insp-section">
          <div className="insp-h">Validation</div>
          <div
            className="insp-row"
            onClick={() => editQuestionValidationNumber(question, "minLength", "Minimum length")}
            style={{ cursor: "pointer" }}
            title="Click to edit minimum length."
          >
            <span className="insp-row-l">Min length</span>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{question.validation?.minLength ?? "Not set"}</span>
          </div>
          <div
            className="insp-row"
            onClick={() => editQuestionValidationNumber(question, "maxLength", "Maximum length")}
            style={{ cursor: "pointer" }}
            title="Click to edit maximum length."
          >
            <span className="insp-row-l">Max length</span>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{question.validation?.maxLength ?? "Not set"}</span>
          </div>
          <div
            className="insp-row"
            onClick={() => editQuestionValidationFormat(question)}
            style={{ cursor: "pointer" }}
            title="Click to edit the validation format."
          >
            <span className="insp-row-l">Format</span>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{question.validation?.format ?? "General text"}</span>
          </div>
        </div>
      </div>
    </>
  );
}

export function UploadInspector(props: {
  block: AcceleratorQuestionnaireUploadBlock;
  editUploadAcceptedFileTypes: (block: AcceleratorQuestionnaireUploadBlock) => void;
  editUploadMaxFiles: (block: AcceleratorQuestionnaireUploadBlock) => void;
  setUploadBlockHelpText: (block: AcceleratorQuestionnaireUploadBlock, nextHelpText: string) => void;
  setUploadBlockLabel: (block: AcceleratorQuestionnaireUploadBlock, nextLabel: string) => void;
  toggleBlockRequired: (block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) => void;
}) {
  const {
    block,
    editUploadAcceptedFileTypes,
    editUploadMaxFiles,
    setUploadBlockHelpText,
    setUploadBlockLabel,
    toggleBlockRequired,
  } = props;

  return (
    <>
      <div className="insp-h-row">
        <div>
          <div className="insp-h-name">Block: {block.label}</div>
          <div className="insp-h-sub">Document block · syncs to <code style={{ fontFamily: "\"JetBrains Mono\", monospace", fontSize: 11 }}>portal.documents</code></div>
        </div>
      </div>
      <div className="insp-body">
        <div className="insp-section">
          <div className="insp-h">Prompt</div>
          <QuestionnaireInspectorEditableField
            description="Name the document founders should upload."
            label="Title"
            onCommit={(nextLabel) => setUploadBlockLabel(block, nextLabel)}
            placeholder="Tell founders what to upload"
            value={block.label}
          />
          <div style={{ marginTop: 14 }}>
            <QuestionnaireInspectorEditableField
              description="Explain the document, format, or evidence you need."
              label="Help text"
              multiline
              onCommit={(nextHelpText) => setUploadBlockHelpText(block, nextHelpText)}
              placeholder="Explain which document or evidence to upload"
              value={block.helpText ?? ""}
            />
          </div>
        </div>

        <div className="insp-section">
          <div className="insp-h">Settings</div>
          <div className="insp-row">
            <div>
              <div className="insp-row-l">Required</div>
              <div className="insp-row-sub">Must upload before submit</div>
            </div>
            <button
              className={`toggle ${block.required ? "on" : ""}`}
              type="button"
              onClick={() => toggleBlockRequired(block)}
            />
          </div>
        </div>

        <div className="insp-section">
          <div className="insp-h">Files</div>
          <div className="insp-row" onClick={() => editUploadAcceptedFileTypes(block)} style={{ cursor: "pointer" }}>
            <div>
              <div className="insp-row-l">Accepted types</div>
              <div className="insp-row-sub">Extensions allowed in the portal</div>
            </div>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{block.acceptedFileTypes.join(", ")}</span>
          </div>
          <div className="insp-row" onClick={() => editUploadMaxFiles(block)} style={{ cursor: "pointer" }}>
            <div>
              <div className="insp-row-l">Max files</div>
              <div className="insp-row-sub">How many uploads this block accepts</div>
            </div>
            <span style={{ fontSize: 12, color: "var(--ink-2)" }}>{block.maxFiles}</span>
          </div>
        </div>
      </div>
    </>
  );
}
