import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceQuestionBlock,
  AcceleratorWorkspaceQuestionListHeader,
  AcceleratorWorkspaceQuestionnaireGroup,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { SolutionDesignQuestionGroupModel } from "./SolutionDesignQuestionnaireModel";

export function SolutionDesignQuestionnaireGroups({
  busy,
  groups,
  onDragBlockStart,
  onDropBlock,
  onMoveBlock,
  onOpenQuestion,
  onRemoveBlock,
  onSelectBlock,
  openQuestionKey,
  query,
  selectedWidgetId,
}: {
  busy: boolean;
  groups: readonly SolutionDesignQuestionGroupModel[];
  onDragBlockStart?: (widgetId: string) => void;
  onDropBlock?: (targetWidgetId: string) => void;
  onMoveBlock?: (widgetId: string, direction: "down" | "up") => void;
  onOpenQuestion: (questionKey: string | null) => void;
  onRemoveBlock?: (widgetId: string) => void;
  onSelectBlock?: (widgetId: string) => void;
  openQuestionKey: string | null;
  query: string;
  selectedWidgetId?: string | null;
}) {
  return (
    <div className="questionnaire-groups">
      {groups.map((group, index) => (
        <QuestionnaireGroupRow
          busy={busy}
          group={group}
          key={group.id}
          onDragBlockStart={onDragBlockStart}
          onDropBlock={onDropBlock}
          onMoveBlock={onMoveBlock}
          onOpenQuestion={onOpenQuestion}
          onRemoveBlock={onRemoveBlock}
          onSelectBlock={onSelectBlock}
          openQuestionKey={openQuestionKey}
          openRow={selectedWidgetId === group.widgetId || (!selectedWidgetId && index === 0) || query.length > 0}
        />
      ))}
    </div>
  );
}

function QuestionnaireGroupRow({
  busy,
  group,
  onDragBlockStart,
  onDropBlock,
  onMoveBlock,
  onOpenQuestion,
  onRemoveBlock,
  onSelectBlock,
  openQuestionKey,
  openRow,
}: {
  busy: boolean;
  group: SolutionDesignQuestionGroupModel;
  onDragBlockStart?: (widgetId: string) => void;
  onDropBlock?: (targetWidgetId: string) => void;
  onMoveBlock?: (widgetId: string, direction: "down" | "up") => void;
  onOpenQuestion: (questionKey: string | null) => void;
  onRemoveBlock?: (widgetId: string) => void;
  onSelectBlock?: (widgetId: string) => void;
  openQuestionKey: string | null;
  openRow: boolean;
}) {
  return (
    <AcceleratorWorkspaceQuestionnaireGroup
      actions={<GroupActions busy={busy} group={group} onMoveBlock={onMoveBlock} onRemoveBlock={onRemoveBlock} />}
      count={group.countLabel}
      data-contract-language={group.block.contractLanguage.schema}
      data-contract-language-hash={group.block.contractLanguage.language_hash}
      data-contract-runtime-dsl={group.block.contractLanguage.runtime_dsl}
      data-contract-summary={group.block.contractLanguage.summary}
      data-parent-widget-contract={group.contracts[0]?.parent.widgetId ?? group.widgetId}
      data-primitive-contract={group.surfaces}
      data-render-surfaces={group.surfaces}
      data-question-group-contract={group.contracts.map((contract) => contract.groupId).join(",")}
      data-question-group-children={group.contracts.reduce((sum, contract) => sum + contract.children.length, 0)}
      data-widget-library-contract="react_component_registry"
      data-widget-library-row={group.widgetId}
      draggable={Boolean(onDragBlockStart && onDropBlock)}
      onDragOver={(event) => event.preventDefault()}
      onDragStart={() => onDragBlockStart?.(group.widgetId)}
      onDrop={() => onDropBlock?.(group.widgetId)}
      onToggle={() => {
        onSelectBlock?.(group.widgetId);
        onOpenQuestion(null);
      }}
      open={openRow}
      source={group.sourceLabel}
      sourceTone={group.sourceTone}
      status={group.status}
      statusTone={group.statusTone}
      subtitle={group.subtitle}
      title={group.title}
    >
      {group.questions.length ? (
        <>
          <AcceleratorWorkspaceQuestionListHeader />
          {group.questions.map((question) => (
            <AcceleratorWorkspaceQuestionBlock
              key={question.key}
              onOpen={(nextOpen) => onOpenQuestion(nextOpen ? question.key : null)}
              open={openQuestionKey === question.key}
              question={question}
            />
          ))}
        </>
      ) : (
        <div className="input-ghost">This group has no required member intake fields.</div>
      )}
    </AcceleratorWorkspaceQuestionnaireGroup>
  );
}

function GroupActions({
  busy,
  group,
  onMoveBlock,
  onRemoveBlock,
}: {
  busy: boolean;
  group: SolutionDesignQuestionGroupModel;
  onMoveBlock?: (widgetId: string, direction: "down" | "up") => void;
  onRemoveBlock?: (widgetId: string) => void;
}) {
  return (
    <div className="block-actions" onClick={(event) => event.stopPropagation()}>
      <AcceleratorWorkspaceActionButton disabled={busy || group.block.order <= 1} onClick={() => onMoveBlock?.(group.widgetId, "up")}>
        <ArrowUp size={14} />
      </AcceleratorWorkspaceActionButton>
      <AcceleratorWorkspaceActionButton disabled={busy} onClick={() => onMoveBlock?.(group.widgetId, "down")}>
        <ArrowDown size={14} />
      </AcceleratorWorkspaceActionButton>
      <AcceleratorWorkspaceActionButton disabled={busy} onClick={() => onRemoveBlock?.(group.widgetId)}>
        <Trash2 size={14} />
      </AcceleratorWorkspaceActionButton>
    </div>
  );
}
