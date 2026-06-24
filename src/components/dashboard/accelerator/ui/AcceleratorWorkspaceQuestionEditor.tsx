import type { ReactNode } from "react";
import {
  getAcceleratorWorkspaceQuestionType,
  type AcceleratorWorkspaceQuestionCopy,
} from "./AcceleratorWorkspaceQuestionTypes";
import { AcceleratorWorkspaceQuestionTypeAnswerMock } from "./AcceleratorWorkspaceQuestionAnswerMocks";
import type {
  AcceleratorWorkspaceQuestionBlockModel,
} from "./AcceleratorWorkspaceQuestionBlockContract";
import {
  AcceleratorWorkspaceQuestionDetail,
  AcceleratorWorkspaceQuestionRow,
  AcceleratorWorkspaceQuestionWiring,
} from "./AcceleratorWorkspaceQuestionnaireBuilder";

export type AcceleratorWorkspaceQuestionWiringRow = {
  code?: boolean;
  label: ReactNode;
  value: ReactNode;
};

export type AcceleratorWorkspaceQuestionEditorModel = AcceleratorWorkspaceQuestionBlockModel & {
  wiringRows?: readonly AcceleratorWorkspaceQuestionWiringRow[];
};

export function AcceleratorWorkspaceQuestionBlock({
  onOpen,
  open,
  question,
}: {
  onOpen?: (open: boolean) => void;
  open: boolean;
  question: AcceleratorWorkspaceQuestionBlockModel;
}) {
  const type = getAcceleratorWorkspaceQuestionType(question.typeId);

  const surfaces = question.contract.child.surfaceContracts
    .filter((surface) => surface.parentAvailable)
    .map((surface) => `${surface.surface}:${surface.childWrites ? "writes" : "reads"}`)
    .join(",");

  return (
    <div
      className={`question-item ${open ? "open" : ""}`}
      data-parent-widget-contract={question.contract.parent.widgetId}
      data-question-contract={question.contract.child.contractHash}
      data-surface-contracts={surfaces}
      onClick={(event) => event.stopPropagation()}
    >
      <AcceleratorWorkspaceQuestionRow
        index={question.index}
        mapTo={question.fieldPath}
        name={question.label}
        onClick={() => onOpen?.(!open)}
        open={open}
        questionType={type.label}
        required={question.required}
      />
    </div>
  );
}

export function AcceleratorWorkspaceQuestionEditor({
  answerPreview,
  copy,
  disabled = false,
  dirty = false,
  onCopyChange,
  question,
}: {
  answerPreview?: ReactNode;
  copy: AcceleratorWorkspaceQuestionCopy;
  disabled?: boolean;
  dirty?: boolean;
  onCopyChange?: (patch: Partial<AcceleratorWorkspaceQuestionCopy>) => void;
  question: AcceleratorWorkspaceQuestionEditorModel;
}) {
  const type = getAcceleratorWorkspaceQuestionType(question.typeId);

  return (
    <AcceleratorWorkspaceQuestionDetail
      helper={(
        <textarea
          aria-label="Member-facing helper text"
          className="preview-helper-input"
          disabled={disabled}
          onChange={(event) => onCopyChange?.({ helper: event.currentTarget.value })}
          rows={3}
          value={copy.helper}
        />
      )}
      meta={(
        <>
          <span className={`pm-pill ${question.required ? "req" : ""}`}>{question.required ? "Required" : "Optional"}</span>
          <span>Type: {type.label}</span>
          <span>{type.validationLabel}</span>
          {dirty ? <span>Draft edit</span> : null}
        </>
      )}
      prompt={(
        <textarea
          aria-label="Member-facing question prompt"
          className="preview-prompt-input"
          disabled={disabled}
          onChange={(event) => onCopyChange?.({ prompt: event.currentTarget.value })}
          rows={2}
          value={copy.prompt}
        />
      )}
      wiring={question.wiringRows?.length ? (
        <AcceleratorWorkspaceQuestionWiring>
          <div className="question-contract">
            {question.wiringRows.map((row, index) => (
              <div key={index}>
                <span className="question-contract-label">{row.label}</span>
                {row.code ? <code>{row.value}</code> : <strong>{row.value}</strong>}
              </div>
            ))}
          </div>
        </AcceleratorWorkspaceQuestionWiring>
      ) : null}
    >
      {answerPreview ?? <AcceleratorWorkspaceQuestionTypeAnswerMock typeId={question.typeId} />}
    </AcceleratorWorkspaceQuestionDetail>
  );
}
