import {
  AcceleratorWorkspacePortalWidgetLibraryDropdown,
  AcceleratorWorkspaceQuestionnaireIntro,
  AcceleratorWorkspaceQuestionnaireMeta,
  AcceleratorWorkspaceQuestionnaireSearchField,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { SolutionDesignQuestionInspector } from "./SolutionDesignQuestionInspector";
import { SolutionDesignQuestionnaireGroups } from "./SolutionDesignQuestionnaireGroups";
import type {
  SolutionDesignQuestionnaireController,
} from "./SolutionDesignQuestionnaireController";

export function SolutionDesignQuestionnaireQuestionsPanel({
  busy,
  controller,
  onAddBlock,
  onDragBlockStart,
  onDropBlock,
  onMoveBlock,
  onRemoveBlock,
  onSelectBlock,
  selectedWidgetId,
}: {
  busy: boolean;
  controller: SolutionDesignQuestionnaireController;
  onAddBlock?: (widgetId: string) => void;
  onDragBlockStart?: (widgetId: string) => void;
  onDropBlock?: (targetWidgetId: string) => void;
  onMoveBlock?: (widgetId: string, direction: "down" | "up") => void;
  onRemoveBlock?: (widgetId: string) => void;
  onSelectBlock?: (widgetId: string) => void;
  selectedWidgetId?: string | null;
}) {
  const selectedQuestion = controller.selectedQuestion;

  if (controller.questionnaire.isBlank) {
    return (
      <QuestionnaireBlankState
        busy={busy}
        controller={controller}
        onAddBlock={onAddBlock}
      />
    );
  }

  return (
    <>
      <QuestionnaireIntro controller={controller} />
      <div className={`questionnaire-workspace ${selectedQuestion ? "has-inspector" : ""}`}>
        <div className="questionnaire-table-column">
          <div className="sec-head">
            <h2>Questionnaire groups</h2>
            <span className="meta">{controller.visibleGroups.length} shown</span>
          </div>
          <SolutionDesignQuestionnaireGroups
            busy={busy}
            groups={controller.visibleGroups}
            onDragBlockStart={onDragBlockStart}
            onDropBlock={onDropBlock}
            onMoveBlock={onMoveBlock}
            onOpenQuestion={controller.setOpenQuestionKey}
            onRemoveBlock={onRemoveBlock}
            onSelectBlock={onSelectBlock}
            openQuestionKey={controller.openQuestionKey}
            query={controller.query.trim().toLowerCase()}
            selectedWidgetId={selectedWidgetId}
          />
          {controller.visibleGroups.length === 0 ? (
            <div className="empty-question-row">No questionnaire groups match &ldquo;{controller.query}&rdquo;.</div>
          ) : null}
          <AddWidgetQuestions
            busy={busy}
            controller={controller}
            onAddBlock={onAddBlock}
          />
        </div>
        {selectedQuestion ? (
          <SolutionDesignQuestionInspector
            onClose={() => controller.setOpenQuestionKey(null)}
            onCopyChange={(patch) => controller.updateQuestionCopy(selectedQuestion, patch)}
            onDiscard={() => controller.discardQuestionCopy(selectedQuestion)}
            onSave={(copy) => controller.saveQuestionCopy(selectedQuestion, copy)}
            question={selectedQuestion}
            questionCopy={controller.getQuestionCopy(selectedQuestion)}
            questionDirty={controller.isQuestionDirty(selectedQuestion)}
            saving={controller.savingQuestionKey === selectedQuestion.key}
          />
        ) : null}
      </div>
    </>
  );
}

function QuestionnaireBlankState({
  busy,
  controller,
  onAddBlock,
}: {
  busy: boolean;
  controller: SolutionDesignQuestionnaireController;
  onAddBlock?: (widgetId: string) => void;
}) {
  return (
    <div className="portal-builder-blank-sheet">
      <div className="portal-builder-blank-eyebrow">Questionnaire</div>
      <h1>New member intake</h1>
      <p>Choose the first widget. Its required member questions become editable blocks here.</p>
      <div className="portal-builder-blank-add">
        <AddWidgetQuestions busy={busy} controller={controller} onAddBlock={onAddBlock} />
      </div>
    </div>
  );
}

function QuestionnaireIntro({
  controller,
}: {
  controller: SolutionDesignQuestionnaireController;
}) {
  const questionnaire = controller.questionnaire;

  return (
    <AcceleratorWorkspaceQuestionnaireIntro
      eyebrow="Portal builder questionnaire"
      meta={(
        <AcceleratorWorkspaceQuestionnaireMeta
          items={[
            <><b>{questionnaire.groups.length}</b> groups</>,
            <><b>{questionnaire.questionCount}</b> questions</>,
            <><b>{questionnaire.contractReady} / {questionnaire.contractTotal}</b> widget contracts ready</>,
          ]}
          search={(
            <AcceleratorWorkspaceQuestionnaireSearchField
              onChange={controller.setQuery}
              value={controller.query}
            />
          )}
          status={questionnaire.contractReady < questionnaire.contractTotal ? "Contract pending" : "Ready to instantiate"}
          tone={questionnaire.contractReady < questionnaire.contractTotal ? "warn" : "ready"}
        />
      )}
      title="Member instantiation intake"
    />
  );
}

function AddWidgetQuestions({
  busy,
  controller,
  onAddBlock,
}: {
  busy: boolean;
  controller: SolutionDesignQuestionnaireController;
  onAddBlock?: (widgetId: string) => void;
}) {
  return (
    <div className="add-block add-widget-wrap">
      <div className="add-line" />
      <AcceleratorWorkspacePortalWidgetLibraryDropdown
        buttonLabel="Add widget questions"
        busy={busy}
        onAdd={onAddBlock}
        options={controller.questionnaire.widgetLibraryOptions}
      />
      <div className="add-line" />
    </div>
  );
}
