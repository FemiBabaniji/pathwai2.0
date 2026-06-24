import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type {
  QuestionnaireBlockSelection,
  QuestionnaireSelection,
  UpdateActiveQuestionnaireTemplate,
} from "./workspace-shared";
import { QuestionInspector, UploadInspector } from "./QuestionnaireQuestionUploadInspectors";
import { RequestInspector } from "./QuestionnaireRequestInspector";

export function QuestionnaireInspector({
  addRequestField,
  deleteRequestField,
  editQuestionTarget,
  editQuestionType,
  editQuestionValidationFormat,
  editQuestionValidationNumber,
  editRequestDescription,
  editRequestFieldHelpText,
  editRequestFieldOptions,
  editRequestFieldType,
  editUploadAcceptedFileTypes,
  editUploadMaxFiles,
  renameRequestBlock,
  renameRequestField,
  setQuestionHelpText,
  setQuestionLabel,
  setUploadBlockHelpText,
  setUploadBlockLabel,
  selectedBlock,
  selectedQuestion,
  showToast,
  toggleBlockRequired,
  toggleRequestFieldRequired,
  updateActiveTemplate,
}: {
  addRequestField: (block: AcceleratorQuestionnaireRequestBlock) => void;
  deleteRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editQuestionTarget: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionType: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationFormat: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationNumber: (
    question: AcceleratorQuestionnaireQuestion,
    key: "maxLength" | "minLength",
    label: string,
  ) => void;
  editRequestDescription: (block: AcceleratorQuestionnaireRequestBlock) => void;
  editRequestFieldHelpText: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldOptions: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldType: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editUploadAcceptedFileTypes: (block: AcceleratorQuestionnaireUploadBlock) => void;
  editUploadMaxFiles: (block: AcceleratorQuestionnaireUploadBlock) => void;
  renameRequestBlock: (block: AcceleratorQuestionnaireRequestBlock) => void;
  renameRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  setQuestionHelpText: (question: AcceleratorQuestionnaireQuestion, nextHelpText: string) => void;
  setQuestionLabel: (question: AcceleratorQuestionnaireQuestion, nextLabel: string) => void;
  setUploadBlockHelpText: (block: AcceleratorQuestionnaireUploadBlock, nextHelpText: string) => void;
  setUploadBlockLabel: (block: AcceleratorQuestionnaireUploadBlock, nextLabel: string) => void;
  selectedBlock: QuestionnaireBlockSelection | null;
  selectedQuestion: QuestionnaireSelection | null;
  showToast: (message: string) => void;
  toggleBlockRequired: (block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) => void;
  toggleRequestFieldRequired: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  return (
    <aside className="insp">
      {selectedQuestion ? (
        <QuestionInspector
          editQuestionTarget={editQuestionTarget}
          editQuestionType={editQuestionType}
          editQuestionValidationFormat={editQuestionValidationFormat}
          editQuestionValidationNumber={editQuestionValidationNumber}
          question={selectedQuestion.question}
          setQuestionHelpText={setQuestionHelpText}
          setQuestionLabel={setQuestionLabel}
          showToast={showToast}
          updateActiveTemplate={updateActiveTemplate}
        />
      ) : selectedBlock?.block.kind === "upload" ? (
        <UploadInspector
          block={selectedBlock.block}
          editUploadAcceptedFileTypes={editUploadAcceptedFileTypes}
          editUploadMaxFiles={editUploadMaxFiles}
          setUploadBlockHelpText={setUploadBlockHelpText}
          setUploadBlockLabel={setUploadBlockLabel}
          toggleBlockRequired={toggleBlockRequired}
        />
      ) : selectedBlock?.block.kind === "request" ? (
        <RequestInspector
          addRequestField={addRequestField}
          block={selectedBlock.block}
          deleteRequestField={deleteRequestField}
          editRequestDescription={editRequestDescription}
          editRequestFieldHelpText={editRequestFieldHelpText}
          editRequestFieldOptions={editRequestFieldOptions}
          editRequestFieldType={editRequestFieldType}
          renameRequestBlock={renameRequestBlock}
          renameRequestField={renameRequestField}
          toggleBlockRequired={toggleBlockRequired}
          toggleRequestFieldRequired={toggleRequestFieldRequired}
        />
      ) : (
        <div className="insp-body" style={{ color: "var(--ink-3)" }}>
          Select a block to edit its settings.
        </div>
      )}
    </aside>
  );
}
