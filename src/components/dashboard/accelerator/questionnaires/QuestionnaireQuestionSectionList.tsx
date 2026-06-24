import { Copy, MoreHorizontal } from "lucide-react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import {
  type AcceleratorQuestionnaireBlockActionId,
  listQuestionnaireBlockActions,
  runQuestionnaireBlockAction,
} from "@/lib/accelerator/questionnaire-block-action-primitives";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { AcceleratorWorkspaceAction } from "@/lib/accelerator/workspace-action-primitives";
import type { UpdateActiveQuestionnaireTemplate, VisibleQuestionCollection } from "./workspace-shared";
import { updateBlockInSections, visibleSections } from "./workspace-shared";
import { AcceleratorWorkspaceActionButtons } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceActionButtons";
import { QuestionnaireAddBlockButton } from "./QuestionnaireAddBlockButton";
import { QuestionnaireBlockPrimitive } from "./QuestionnaireBlockPrimitive";
import { QuestionnairePrimitiveInlineEditor } from "./QuestionnairePrimitiveInlineEditor";

export function QuestionnaireQuestionSectionList({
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
    <>
      {visibleSections(activeTemplateEntry.template).map((section) => {
        const visibleQuestionIds = new Set(
          visibleQuestionPairs.pairs
            .filter((pair) => pair.section.id === section.id)
            .map((pair) => pair.question.id),
        );
        const visibleBlocks = section.blocks.filter((block) => (
          block.kind !== "question" || visibleQuestionIds.has(block.field.id)
        ));
        const requiredCount = section.blocks.filter((block) => block.kind === "question" ? block.field.required : block.required).length;
        return (
          <div key={section.id}>
            <div className="sec-head" style={{ marginTop: section.id === visibleSections(activeTemplateEntry.template)[0]?.id ? 0 : 32 }}>
              <h2 onDoubleClick={() => renameActiveSection(section)} title="Double-click to rename this section.">
                {section.title}
              </h2>
              <span className="meta" onClick={() => openSectionActions(section)} style={{ cursor: "pointer" }} title="Click to edit the section description or delete the section.">
                {section.blocks.length} block{section.blocks.length === 1 ? "" : "s"}
                {requiredCount === section.blocks.length ? " · all required" : ""}
              </span>
            </div>

            {visibleBlocks.map((block, index) => {
              const isSelected = effectiveSelectedQuestionId === (block.kind === "question" ? block.field.id : block.id);
              const blockActions = (
                <BlockActions
                  block={block}
                  deleteBlock={deleteBlock}
                  duplicateQuestion={duplicateQuestion}
                  duplicateRequestBlock={duplicateRequestBlock}
                  duplicateUploadBlock={duplicateUploadBlock}
                  openQuestionActions={openQuestionActions}
                  sectionBlockCount={section.blocks.length}
                  sectionId={section.id}
                />
              );
              const updateBlock = (nextBlock: AcceleratorQuestionnaireBlock) => {
                updateActiveTemplate((entry) => ({
                  ...entry,
                  template: {
                    ...entry.template,
                    sections: updateBlockInSections(entry.template.sections, block.id, () => nextBlock),
                  },
                }));
              };

              if (block.kind === "question") {
                const question = block.field;
                return (
                  <div key={block.id}>
                    {isSelected ? (
                      <QuestionnairePrimitiveInlineEditor
                        actions={blockActions}
                        block={block}
                        onBlockChange={updateBlock}
                      />
                    ) : (
                      <QuestionnaireBlockPrimitive
                        actions={blockActions}
                        block={block}
                        onEditHelpText={() => editQuestionHelpText(question)}
                        onEditLabel={() => renameQuestion(question)}
                        onEditOptions={() => editQuestionOptions(question)}
                        onSelect={() => setSelectedQuestionId(question.id)}
                        selected={isSelected}
                      />
                    )}
                    {index !== visibleBlocks.length - 1 ? (
                      <div className="add-block">
                        <div className="add-line" />
                        <QuestionnaireAddBlockButton
                          onSelect={(type) => insertBlock({ afterQuestionId: question.id, sectionId: section.id, type })}
                        />
                        <div className="add-line" />
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <div key={block.id}>
                  {isSelected ? (
                    <QuestionnairePrimitiveInlineEditor
                      actions={blockActions}
                      block={block}
                      onBlockChange={updateBlock}
                    />
                  ) : (
                    <QuestionnaireBlockPrimitive
                      actions={blockActions}
                      block={block}
                      onSelect={() => setSelectedQuestionId(block.id)}
                      selected={isSelected}
                    />
                  )}
                  {index !== visibleBlocks.length - 1 ? (
                    <div className="add-block">
                      <div className="add-line" />
                      <QuestionnaireAddBlockButton
                        onSelect={(type) => insertBlock({ afterQuestionId: block.id, sectionId: section.id, type })}
                      />
                      <div className="add-line" />
                    </div>
                  ) : null}
                </div>
              );
            })}

            <div className="add-block">
              <div className="add-line" />
              <QuestionnaireAddBlockButton
                onSelect={(type) => insertBlock({
                  afterQuestionId: visibleBlocks.at(-1)?.id ?? section.blocks.at(-1)?.id ?? null,
                  sectionId: section.id,
                  type,
                })}
              />
              <div className="add-line" />
            </div>
          </div>
        );
      })}

      {visibleQuestionPairs.hiddenCount > 0 ? (
        <div style={{ textAlign: "center", padding: 12, fontSize: 12, color: "var(--ink-3)" }}>
          {visibleQuestionPairs.pairs.length} of {activeTemplateEntry.questionCount} blocks shown ·
          <button
            type="button"
            onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: {
                ...entry.template,
                ui: {
                  ...entry.template.ui,
                  builderVisibleQuestionCount: null,
                },
              },
            }))}
            style={{ background: "transparent", border: "none", color: "var(--ink)", textDecoration: "underline", cursor: "pointer" }}
          >
            Show all
          </button>
        </div>
      ) : null}
    </>
  );
}

function BlockActions({
  block,
  deleteBlock,
  duplicateQuestion,
  duplicateRequestBlock,
  duplicateUploadBlock,
  openQuestionActions,
  sectionBlockCount,
  sectionId,
}: {
  block: AcceleratorQuestionnaireBlock;
  deleteBlock: (args: { blockId: string; label: string; sectionId: string }) => void;
  duplicateQuestion: (question: AcceleratorQuestionnaireQuestion, sectionId: string) => void;
  duplicateRequestBlock: (block: AcceleratorQuestionnaireRequestBlock, sectionId: string) => void;
  duplicateUploadBlock: (block: AcceleratorQuestionnaireUploadBlock, sectionId: string) => void;
  openQuestionActions: (args: { question: AcceleratorQuestionnaireQuestion; sectionId: string }) => void;
  sectionBlockCount: number;
  sectionId: string;
}) {
  const actions = listQuestionnaireBlockActions({
    block,
    sectionBlockCount,
  });

  return (
    <AcceleratorWorkspaceActionButtons
      actions={actions}
      buttonClassName="block-act"
      className="block-actions"
      iconForAction={renderBlockActionIcon}
      onAction={(actionId) => runQuestionnaireBlockAction(actionId, { block, sectionBlockCount }, {
        configureQuestion: (question) => openQuestionActions({ question, sectionId }),
        deleteBlock: (currentBlock) => deleteBlock({
          blockId: currentBlock.id,
          label: currentBlock.kind === "upload" ? currentBlock.label : currentBlock.title,
          sectionId,
        }),
        duplicateBlock: (currentBlock) => {
          if (currentBlock.kind === "question") {
            duplicateQuestion(currentBlock.field, sectionId);
            return;
          }
          if (currentBlock.kind === "upload") {
            duplicateUploadBlock(currentBlock, sectionId);
            return;
          }
          duplicateRequestBlock(currentBlock, sectionId);
        },
      })}
    />
  );
}

function renderBlockActionIcon(
  action: AcceleratorWorkspaceAction<AcceleratorQuestionnaireBlockActionId>,
) {
  return action.id === "duplicate"
    ? <Copy size={12} />
    : <MoreHorizontal size={12} />;
}
