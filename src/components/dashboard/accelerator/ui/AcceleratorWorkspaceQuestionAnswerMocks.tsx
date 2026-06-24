import {
  getAcceleratorWorkspaceQuestionType,
  type AcceleratorWorkspaceQuestionTypeId,
} from "./AcceleratorWorkspaceQuestionTypes";
import { AcceleratorWorkspaceQuestionAnswerMock } from "./AcceleratorWorkspaceQuestionnaireBuilder";

export function AcceleratorWorkspaceQuestionTypeAnswerMock({
  typeId,
}: {
  typeId: AcceleratorWorkspaceQuestionTypeId;
}) {
  const type = getAcceleratorWorkspaceQuestionType(typeId);

  if (typeId === "long_text") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>Member types a longer answer here...</span></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "repeating") {
    return (
      <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}>
        <span className="repeat-row">Entry 1 - field - field - field</span>
        <span className="repeat-row muted">+ Add entry</span>
      </AcceleratorWorkspaceQuestionAnswerMock>
    );
  }
  if (typeId === "tag_picker" || typeId === "multi_select") {
    return (
      <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}>
        <span className="mock-tag">Product strategy</span>
        <span className="mock-tag">Hiring</span>
        <span className="mock-tag muted">+ add tag</span>
      </AcceleratorWorkspaceQuestionAnswerMock>
    );
  }
  if (typeId === "image_upload" || typeId === "file_upload") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>Drop a file, or click to browse</span><code>{type.validationLabel}</code></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "time_series") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}>{["M-5", "M-4", "M-3", "M-2", "M-1", "Now"].map((cell) => <span key={cell}>{cell}</span>)}</AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "select") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>Choose one...</span><span>⌄</span></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "url_list") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>https://...</span><code>+ add link</code></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "number") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>0</span><code>numeric</code></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  if (typeId === "unresolved") {
    return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>Question type metadata is required before this field can render.</span></AcceleratorWorkspaceQuestionAnswerMock>;
  }
  return <AcceleratorWorkspaceQuestionAnswerMock type={type.answerMockVariant}><span>Member types a single line...</span></AcceleratorWorkspaceQuestionAnswerMock>;
}
