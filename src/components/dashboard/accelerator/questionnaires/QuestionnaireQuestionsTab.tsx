import type {
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { QuestionnaireInstantiationSubwayMap } from "./QuestionnaireInstantiationSubwayMap";
import { QuestionnaireQuestionSectionList } from "./QuestionnaireQuestionSectionList";
import { QuestionnaireQuestionsHero } from "./QuestionnaireQuestionsHero";
import type { UpdateActiveQuestionnaireTemplate, VisibleQuestionCollection } from "./workspace-shared";

export function QuestionnaireQuestionsTab({
  activeTemplateEntry,
  deleteBlock,
  duplicateQuestion,
  duplicateRequestBlock,
  duplicateUploadBlock,
  editQuestionHelpText,
  editQuestionOptions,
  effectiveSelectedQuestionId,
  insertBlock,
  openQuestionActions,
  openSectionActions,
  renameActiveSection,
  renameQuestion,
  setSelectedQuestionId,
  showToast,
  updateActiveTemplate,
  visibleQuestionPairs,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  deleteBlock: (args: { blockId: string; label: string; sectionId: string }) => void;
  duplicateQuestion: (question: AcceleratorQuestionnaireQuestion, sectionId: string) => void;
  duplicateRequestBlock: (block: AcceleratorQuestionnaireRequestBlock, sectionId: string) => void;
  duplicateUploadBlock: (block: AcceleratorQuestionnaireUploadBlock, sectionId: string) => void;
  editQuestionHelpText: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionOptions: (question: AcceleratorQuestionnaireQuestion) => void;
  effectiveSelectedQuestionId: string | null;
  insertBlock: (args: { afterQuestionId: string | null; sectionId: string; type: "question" | "document" | "request" | "section" }) => void;
  openQuestionActions: (args: { question: AcceleratorQuestionnaireQuestion; sectionId: string }) => void;
  openSectionActions: (section: AcceleratorQuestionnaireSection) => void;
  renameActiveSection: (section: AcceleratorQuestionnaireSection) => void;
  renameQuestion: (question: AcceleratorQuestionnaireQuestion) => void;
  setSelectedQuestionId: (questionId: string | null) => void;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
  visibleQuestionPairs: VisibleQuestionCollection;
}) {
  return (
    <div className="builder-body narrow">
      <QuestionnaireQuestionsHero
        activeTemplateEntry={activeTemplateEntry}
        showToast={showToast}
        updateActiveTemplate={updateActiveTemplate}
      />
      <QuestionnaireInstantiationSubwayMap sections={activeTemplateEntry.template.sections} />
      <QuestionnaireQuestionSectionList
        activeTemplateEntry={activeTemplateEntry}
        deleteBlock={deleteBlock}
        duplicateQuestion={duplicateQuestion}
        duplicateRequestBlock={duplicateRequestBlock}
        duplicateUploadBlock={duplicateUploadBlock}
        editQuestionHelpText={editQuestionHelpText}
        editQuestionOptions={editQuestionOptions}
        effectiveSelectedQuestionId={effectiveSelectedQuestionId}
        insertBlock={insertBlock}
        openQuestionActions={openQuestionActions}
        openSectionActions={openSectionActions}
        renameActiveSection={renameActiveSection}
        renameQuestion={renameQuestion}
        setSelectedQuestionId={setSelectedQuestionId}
        showToast={showToast}
        updateActiveTemplate={updateActiveTemplate}
        visibleQuestionPairs={visibleQuestionPairs}
      />
    </div>
  );
}
