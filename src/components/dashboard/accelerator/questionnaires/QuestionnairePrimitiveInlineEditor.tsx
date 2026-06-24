"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { readQuestionnaireBlockAnswerType } from "@/lib/accelerator/questionnaire-block-metadata";
import { QuestionnaireBlockPrimitive } from "./QuestionnaireBlockPrimitive";
import {
  AnswerTypeField,
  ChoiceOptionsField,
  DocumentPromptField,
  InlineComposerSection,
  QuestionPromptField,
  RequestPromptFields,
} from "./QuestionnairePrimitiveInlineEditorFields";
import {
  appendQuestionBlockOption,
  buildFallbackField,
  ensureField,
  removeQuestionBlockOptionById,
  updateQuestionBlockAnswerType,
  updateQuestionBlockOptionLabel,
  type ChoiceEditorState,
} from "./QuestionnairePrimitiveInlineEditorUtils";

export function QuestionnairePrimitiveInlineEditor({
  actions,
  block,
  className = "selected",
  helpTextContent,
  onBlockChange,
}: {
  actions?: ReactNode;
  block: AcceleratorQuestionnaireBlock;
  className?: string;
  helpTextContent?: ReactNode | null;
  onBlockChange: (block: AcceleratorQuestionnaireBlock) => void;
}) {
  if (block.kind === "question") {
    return (
      <QuestionInlineEditor
        actions={actions}
        block={block}
        className={className}
        helpTextContent={helpTextContent}
        onChange={onBlockChange}
      />
    );
  }

  if (block.kind === "upload") {
    return (
      <ImageInlineEditor
        actions={actions}
        block={block}
        className={className}
        helpTextContent={helpTextContent}
        onChange={onBlockChange}
      />
    );
  }

  return (
    <RequestInlineEditor
      actions={actions}
      block={block}
      className={className}
      helpTextContent={helpTextContent}
      onChange={onBlockChange}
    />
  );
}

function QuestionInlineEditor({
  actions,
  block,
  className,
  helpTextContent,
  onChange,
}: {
  actions?: ReactNode;
  block: AcceleratorQuestionnaireQuestionBlock;
  className?: string;
  helpTextContent?: ReactNode | null;
  onChange: (block: AcceleratorQuestionnaireQuestionBlock) => void;
}) {
  const focusTargetRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const choiceInputRef = useRef<HTMLInputElement | null>(null);
  const answerType = readQuestionnaireBlockAnswerType(block) ?? "text";
  const [choiceEditor, setChoiceEditor] = useState<ChoiceEditorState | null>(null);

  useEffect(() => {
    if (!choiceEditor || !choiceInputRef.current) return;
    choiceInputRef.current.focus();
  }, [choiceEditor]);

  function openChoiceEditor(option: AcceleratorQuestionnaireQuestion["options"][number]) {
    setChoiceEditor({
      optionId: option.id,
      value: option.label,
      mode: "edit",
    });
  }

  function openNewChoiceEditor() {
    setChoiceEditor({
      optionId: null,
      value: "",
      mode: "new",
    });
  }

  function commitChoiceEditor(nextValue?: string) {
    if (!choiceEditor) return;
    const normalized = (nextValue ?? choiceEditor.value).trim();

    if (choiceEditor.mode === "edit" && choiceEditor.optionId) {
      if (normalized.length > 0) {
        onChange(updateQuestionBlockOptionLabel(block, choiceEditor.optionId, normalized));
      }
      setChoiceEditor(null);
      return;
    }

    if (normalized.length > 0) {
      onChange(appendQuestionBlockOption(block, normalized));
    }
    setChoiceEditor(null);
  }

  function dismissChoiceEditor() {
    if (!choiceEditor) return;
    if (choiceEditor.mode === "edit" && choiceEditor.optionId) {
      onChange(removeQuestionBlockOptionById(block, choiceEditor.optionId));
    }
    setChoiceEditor(null);
  }

  return (
    <QuestionnaireBlockPrimitive
      actions={actions}
      block={block}
      className={className}
      helpTextContent={helpTextContent}
      inputContent={(
        <div className="space-y-1">
          <InlineComposerSection
            description="Founders will see this exactly as written in the portal."
            label="Question to send"
          >
            <QuestionPromptField
              focusTargetRef={focusTargetRef}
              onChange={(value) => onChange({
                ...block,
                field: { ...block.field, label: value },
              })}
              value={block.field.label}
            />
          </InlineComposerSection>

          {answerType === "select" || answerType === "multi" ? (
            <InlineComposerSection
              description="These choices appear in the portal in the order shown here."
              label="Options"
            >
              <ChoiceOptionsField
                answerType={answerType}
                choiceEditor={choiceEditor}
                choiceInputRef={choiceInputRef}
                onAddOption={openNewChoiceEditor}
                onCancelOrRemoveOption={dismissChoiceEditor}
                onChoiceEditorBlur={commitChoiceEditor}
                onChoiceEditorChange={(value) => setChoiceEditor((current) => current ? { ...current, value } : current)}
                onChoiceEditorCommit={commitChoiceEditor}
                onEditOption={openChoiceEditor}
                options={block.field.options}
              />
            </InlineComposerSection>
          ) : null}
        </div>
      )}
      labelContent={block.field.label || "Question"}
      metaContent={(
        <AnswerTypeField
          answerType={answerType}
          onChange={(nextAnswerType) => {
            setChoiceEditor(null);
            onChange(updateQuestionBlockAnswerType(block, nextAnswerType));
          }}
        />
      )}
      onSelect={() => focusTargetRef.current?.focus()}
      showSyncPill={false}
    />
  );
}

function ImageInlineEditor({
  actions,
  block,
  className,
  helpTextContent,
  onChange,
}: {
  actions?: ReactNode;
  block: AcceleratorQuestionnaireUploadBlock;
  className?: string;
  helpTextContent?: ReactNode | null;
  onChange: (block: AcceleratorQuestionnaireUploadBlock) => void;
}) {
  const focusTargetRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  return (
    <QuestionnaireBlockPrimitive
      actions={actions}
      block={block}
      className={className}
      helpTextContent={helpTextContent}
      inputContent={(
        <InlineComposerSection
          description="Use a direct, concrete prompt so founders know what to upload."
          label="Document to request"
        >
          <DocumentPromptField
            focusTargetRef={focusTargetRef}
            onChange={(value) => onChange({ ...block, label: value })}
            value={block.label}
          />
        </InlineComposerSection>
      )}
      labelContent={block.label || "Document request"}
      onSelect={() => focusTargetRef.current?.focus()}
      showSyncPill={false}
    />
  );
}

function RequestInlineEditor({
  actions,
  block,
  className,
  helpTextContent,
  onChange,
}: {
  actions?: ReactNode;
  block: AcceleratorQuestionnaireRequestBlock;
  className?: string;
  helpTextContent?: ReactNode | null;
  onChange: (block: AcceleratorQuestionnaireRequestBlock) => void;
}) {
  const field = block.fields[0] ?? buildFallbackField();
  const focusTargetRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  return (
    <QuestionnaireBlockPrimitive
      actions={actions}
      block={block}
      className={className}
      helpTextContent={helpTextContent}
      inputContent={(
        <InlineComposerSection
          description="This is the main ask founders see before they respond."
          label="Request to send"
        >
          <RequestPromptFields
            fieldLabel={field.label}
            focusTargetRef={focusTargetRef}
            title={block.title}
            onFieldLabelChange={(value) => onChange({
              ...block,
              fields: block.fields.length > 0
                ? block.fields.map((currentField, index) => index === 0 ? { ...currentField, label: value } : currentField)
                : [{ ...field, label: value }],
            })}
            onTitleChange={(value) => onChange({
              ...block,
              title: value,
              fields: ensureField(block.fields, field),
            })}
          />
        </InlineComposerSection>
      )}
      labelContent={block.title || "Request"}
      onSelect={() => focusTargetRef.current?.focus()}
      showSyncPill={false}
    />
  );
}
